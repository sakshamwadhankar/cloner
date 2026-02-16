import { useCallback, useEffect, useRef } from 'react';
import * as uiActions from '../store/ui';
import { downloadZipFile, resolveDuplicatedResources } from '../utils/file';
import { logResourceByUrl } from '../utils/resource';
import { resetNetworkResource } from '../store/networkResource';
import { resetStaticResource } from '../store/staticResource';
import { INITIAL_STATE as UI_INITIAL_STATE } from '../store/ui';
import useStore from '../store';

// ─── Configuration ────────────────────────────────────────────────────────────
const SMART_WAIT_MIN_MS = 5000; // Minimum wait time after page load
const SMART_WAIT_MAX_MS = 15000; // Maximum wait time (safety timeout)
const SMART_WAIT_POLL_MS = 500; // How often to check for loading spinners
const POST_SCROLL_SETTLE_MS = 3000; // Wait after scrolling for lazy assets to load
const CANVAS_EXTRA_WAIT_MS = 4000; // Extra wait when <canvas>/WebGL is detected

// Common loading/spinner selectors found on websites
const LOADING_SELECTORS = [
  '.spinner',
  '#loading',
  '.loader',
  '.loading',
  '.preloader',
  '#preloader',
  '.sk-spinner',
  '.loading-overlay',
  '.page-loader',
  '.load-screen',
  '[data-loading]',
  '.lds-ring',
  '.lds-spinner',
  '.pace',
  '.pace-active',
  '#page-loading',
  '.loading-screen',
];

// ─── Helper: Execute script inside the inspected tab ──────────────────────────
const evalInInspectedWindow = (code) => {
  return new Promise((resolve, reject) => {
    chrome.devtools.inspectedWindow.eval(code, (result, exceptionInfo) => {
      if (exceptionInfo) {
        console.warn('[DEVTOOL] evalInInspectedWindow error:', exceptionInfo);
        resolve(null); // Don't reject — graceful fallback
      } else {
        resolve(result);
      }
    });
  });
};

// ─── Detect Canvas & WebGL presence ───────────────────────────────────────────
const detectCanvasOrWebGL = async (dispatch) => {
  const canvasCheckCode = `
    (function() {
      var canvases = document.querySelectorAll('canvas');
      if (canvases.length === 0) return { hasCanvas: false, hasWebGL: false, count: 0 };

      var hasWebGL = false;
      for (var i = 0; i < canvases.length; i++) {
        try {
          var gl = canvases[i].getContext('webgl') ||
                   canvases[i].getContext('webgl2') ||
                   canvases[i].getContext('experimental-webgl');
          if (gl) { hasWebGL = true; break; }
        } catch(e) {}
      }
      return { hasCanvas: true, hasWebGL: hasWebGL, count: canvases.length };
    })()
  `;

  const result = await evalInInspectedWindow(canvasCheckCode);
  if (result && result.hasCanvas) {
    console.log('[DEVTOOL]', '🎮 Canvas detected:', result.count, 'element(s). WebGL:', result.hasWebGL);
    dispatch(
      uiActions.setStatus(
        `🎮 Detected ${result.count} canvas element(s)${result.hasWebGL ? ' with WebGL/Three.js' : ''} — extending wait for 3D render...`
      )
    );
  }
  return result;
};

// ─── Smart Wait: Wait for loading screens to disappear ────────────────────────
const smartWaitForPageReady = async (dispatch) => {
  dispatch(uiActions.setStatus('⏳ Waiting for page to fully load...'));

  const startTime = Date.now();

  // Step 1: Wait for document.readyState === 'complete'
  let readyStateComplete = false;
  while (!readyStateComplete && Date.now() - startTime < SMART_WAIT_MAX_MS) {
    const state = await evalInInspectedWindow('document.readyState');
    if (state === 'complete') {
      readyStateComplete = true;
    } else {
      await new Promise((r) => setTimeout(r, SMART_WAIT_POLL_MS));
    }
  }

  // Step 2: Wait for common loading selectors to disappear
  dispatch(uiActions.setStatus('⏳ Waiting for loading screen to disappear...'));

  const selectorCheckCode = `
    (function() {
      var selectors = ${JSON.stringify(LOADING_SELECTORS)};
      for (var i = 0; i < selectors.length; i++) {
        var el = document.querySelector(selectors[i]);
        if (el) {
          var style = window.getComputedStyle(el);
          if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
            return true;
          }
        }
      }
      return false;
    })()
  `;

  let loadersVisible = true;
  while (loadersVisible && Date.now() - startTime < SMART_WAIT_MAX_MS) {
    loadersVisible = await evalInInspectedWindow(selectorCheckCode);
    if (loadersVisible) {
      await new Promise((r) => setTimeout(r, SMART_WAIT_POLL_MS));
    }
  }

  // Step 3: Detect Canvas/WebGL and extend wait if needed
  const canvasInfo = await detectCanvasOrWebGL(dispatch);
  if (canvasInfo && canvasInfo.hasCanvas) {
    dispatch(
      uiActions.setStatus(`🎮 Waiting ${CANVAS_EXTRA_WAIT_MS / 1000}s for Three.js/WebGL render to complete...`)
    );
    await new Promise((r) => setTimeout(r, CANVAS_EXTRA_WAIT_MS));
  }

  // Step 4: Ensure minimum wait time has passed
  const elapsed = Date.now() - startTime;
  if (elapsed < SMART_WAIT_MIN_MS) {
    dispatch(
      uiActions.setStatus(
        `⏳ Waiting ${Math.ceil((SMART_WAIT_MIN_MS - elapsed) / 1000)}s for assets to settle...`
      )
    );
    await new Promise((r) => setTimeout(r, SMART_WAIT_MIN_MS - elapsed));
  }

  dispatch(uiActions.setStatus('✅ Page is ready!'));
};

// ─── Auto-Scroll: Scroll page top→bottom→top to trigger lazy loading ──────────
const autoScrollPage = async (dispatch) => {
  dispatch(uiActions.setStatus('📜 Scrolling page to capture lazy-loaded assets...'));

  const scrollCode = `
    (function() {
      return new Promise(function(resolve) {
        var totalHeight = Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.offsetHeight
        );
        var viewportHeight = window.innerHeight;
        var currentPosition = 0;
        var stepSize = Math.floor(viewportHeight * 0.8);
        var scrollDelay = 200;

        function scrollDown() {
          if (currentPosition < totalHeight) {
            currentPosition += stepSize;
            window.scrollTo({ top: currentPosition, behavior: 'auto' });
            setTimeout(scrollDown, scrollDelay);
          } else {
            setTimeout(scrollBackToTop, 500);
          }
        }

        function scrollBackToTop() {
          window.scrollTo({ top: 0, behavior: 'auto' });
          setTimeout(function() { resolve('done'); }, 300);
        }

        scrollDown();
      });
    })()
  `;

  await evalInInspectedWindow(scrollCode);

  dispatch(
    uiActions.setStatus(
      `📜 Scroll complete! Waiting ${POST_SCROLL_SETTLE_MS / 1000}s for lazy assets to load...`
    )
  );
  await new Promise((r) => setTimeout(r, POST_SCROLL_SETTLE_MS));

  dispatch(uiActions.setStatus('✅ Lazy-loaded assets captured!'));
};

// ─── Main Hook ────────────────────────────────────────────────────────────────
export const useAppSaveAllResource = () => {
  const { state, dispatch } = useStore();
  const { networkResource, staticResource } = state;
  const networkResourceRef = useRef(networkResource);
  const staticResourceRef = useRef(staticResource);
  const {
    downloadList,
    option: { ignoreNoContentFile, beautifyFile },
    ui: { tab },
  } = state;

  const handleOnSave = useCallback(async () => {
    dispatch(uiActions.setIsSaving(true));
    for (let i = 0; i < downloadList.length; i++) {
      const downloadItem = downloadList[i];
      dispatch(uiActions.setSavingIndex(i));
      await new Promise(async (resolve) => {
        let loaded = true;
        if (i > 0 || tab?.url !== downloadItem.url) {
          loaded = await new Promise((r) => {
            const tabChangeHandler = (tabId, changeInfo) => {
              if (tabId !== chrome.devtools.inspectedWindow.tabId || !changeInfo || !changeInfo.status) {
                return;
              }
              if (changeInfo.status === 'loading') {
                return;
              }
              if (changeInfo.status === 'complete') {
                setTimeout(() => {
                  r(true);
                }, 2000);
              } else {
                r(false);
              }
              chrome.tabs.onUpdated.removeListener(tabChangeHandler);
            };
            chrome.tabs.onUpdated.addListener(tabChangeHandler);
            setTimeout(function () {
              dispatch(uiActions.setTab({ url: downloadItem.url }));
              chrome.tabs.update(chrome.devtools.inspectedWindow.tabId, { url: downloadItem.url });
            }, 500);
          });
        }

        if (!loaded) {
          resolve();
          return;
        }

        // ── Step 1: Smart Wait — wait for loading screens + Canvas/WebGL render ──
        await smartWaitForPageReady(dispatch);

        // ── Step 2: Auto-Scroll — trigger lazy-loaded content ───────────
        await autoScrollPage(dispatch);

        // ── Step 3: Post-Scroll Capture — refresh resource refs ─────────
        dispatch(uiActions.setStatus('📦 Preparing download with all captured assets...'));

        const toDownload = resolveDuplicatedResources([
          ...(networkResourceRef.current || []),
          ...(staticResourceRef.current || []),
        ]);

        // Log 3D/binary assets separately for debugging
        const binaryAssets = toDownload.filter((t) => t.isBinaryAsset);
        console.log(
          '[DEVTOOL] Total resources:',
          toDownload.length,
          '| 3D/Binary assets:',
          binaryAssets.length,
          binaryAssets.map((b) => b.saveAs?.name)
        );

        if (toDownload.length) {
          dispatch(uiActions.setStatus(`📦 Compressing ${toDownload.length} files into ZIP...`));
          downloadZipFile(
            toDownload,
            { ignoreNoContentFile, beautifyFile },
            (item, isDone) => {
              dispatch(uiActions.setStatus(`Compressed: ${item.url} Processed: ${isDone}`));
            },
            () => {
              logResourceByUrl(dispatch, downloadItem.url, toDownload);
              if (i + 1 !== downloadList.length) {
                dispatch(resetNetworkResource());
                dispatch(resetStaticResource());
              }
              resolve();
            }
          );
        } else {
          dispatch(uiActions.setStatus('⚠️ No resources found to download.'));
          resolve();
        }
      });
    }
    dispatch(uiActions.setStatus(UI_INITIAL_STATE.status));
    dispatch(uiActions.setIsSaving(false));
  }, [state, dispatch, tab]);

  useEffect(() => {
    networkResourceRef.current = networkResource;
  }, [networkResource]);

  useEffect(() => {
    staticResourceRef.current = staticResource;
  }, [staticResource]);

  return { handleOnSave };
};
