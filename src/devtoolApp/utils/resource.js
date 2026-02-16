import * as networkResourceActions from 'devtoolApp/store/networkResource';
import * as staticResourceActions from 'devtoolApp/store/staticResource';
import { flashStatus } from 'devtoolApp/store/ui';
import { resolveURLToPath, extractOriginDomain } from './file';
import { debounce, logIfDev } from './general';
import * as downloadLogActions from '../store/downloadLog';

export const SOURCES = {
  STATIC: 'STATIC',
  NETWORK: 'NETWORK',
};

// ─── 3D & Binary Asset MIME types to prioritize ───────────────────────────────
const BINARY_MIME_TYPES = [
  'model/gltf-binary', // .glb
  'model/gltf+json', // .gltf
  'application/octet-stream', // .bin, .glb, .fbx
  'application/wasm', // .wasm
  'application/x-fbx', // .fbx
  'model/obj', // .obj
  'model/stl', // .stl
  'font/woff2', // .woff2
  'font/woff', // .woff
  'font/ttf', // .ttf
  'application/x-font-ttf', // .ttf (legacy)
  'application/font-woff', // .woff (legacy)
  'application/font-woff2', // .woff2 (legacy)
];

// ─── Binary file extensions to force binary handling ──────────────────────────
const BINARY_URL_EXTENSIONS = /\.(glb|gltf|obj|bin|fbx|stl|dae|3ds|wasm|drc|hdr|exr|ktx|ktx2|basis|woff|woff2|ttf|eot|otf)(\?|#|$)/i;

// ─── Helper: Detect if a resource is a binary/3D asset ────────────────────────
const isBinaryResource = (url, type) => {
  // Check by URL extension
  if (url && BINARY_URL_EXTENSIONS.test(url)) {
    return true;
  }
  // Check by MIME type
  if (type && BINARY_MIME_TYPES.some((mime) => type.includes(mime))) {
    return true;
  }
  return false;
};

export const flashStatusDebounced = debounce((dispatch, message, timeout = 1000) => {
  logIfDev(`[FLASH STATUS]: ${message}`);
  dispatch(flashStatus(message, timeout));
}, 50);

export const processNetworkResourceToStore = (dispatch, res) => {
  flashStatusDebounced(dispatch, `[NETWORK] Processing: ${res.request?.url || `No Url`}`);
  if (res.request?.url && !res.request.url.match(`^(debugger:|chrome-extension:|ws:)`)) {
    res.getContent((content, encoding) => {
      const uriDataTypeMatches = res.request.url.match(/^data:(?<dataType>.*?);/);
      const uriDataType = uriDataTypeMatches?.groups?.dataType;
      const mimeType = res.response?.content?.mimeType;
      const contentTypeHeader = res.response?.headers?.find((i) => i.name.toLowerCase().includes('content-type'));
      const contentTypeMatches = contentTypeHeader?.value?.match(/^(?<contentType>.*?);/);
      const contentType = contentTypeMatches?.groups?.contentType;
      const type = uriDataType || mimeType || contentType;

      // Extract origin domain for localhost path rewriting
      const originDomain = extractOriginDomain(res.request.url);

      // ── Detect binary/3D asset and flag it ──────────────────────────────
      const isBinary = isBinaryResource(res.request.url, type);
      if (isBinary) {
        console.log('[DEVTOOL]', '🧊 3D/Binary asset detected:', res.request.url);
      }

      // For binary assets from CDN/external URLs, map the origin domain
      // so they can be localized later during zip creation
      const assetOriginDomain = extractOriginDomain(res.request.url);

      dispatch(
        networkResourceActions.addNetworkResource({
          source: SOURCES.NETWORK,
          url: res.request.url,
          type,
          content,
          encoding,
          origin: res,
          originDomain,
          assetOriginDomain,
          isBinaryAsset: isBinary,
          saveAs: resolveURLToPath(res.request.url, type, content),
        })
      );
    });
  }
};

export const processStaticResourceToStore = (dispatch, res) => {
  if (!res.url.match(`^(debugger:|chrome-extension:|ws:)`)) {
    flashStatusDebounced(dispatch, `[STATIC] Processing a resource: ${res.url || `No Url`}`);
    res.getContent(async (content, encoding) => {
      // Extract origin domain for localhost path rewriting
      const originDomain = extractOriginDomain(res.url);

      // ── Detect binary/3D asset and flag it ──────────────────────────────
      const isBinary = isBinaryResource(res.url, res.type);
      if (isBinary) {
        console.log('[DEVTOOL]', '🧊 3D/Binary asset detected:', res.url);
      }

      const assetOriginDomain = extractOriginDomain(res.url);

      const meta = {
        source: SOURCES.STATIC,
        url: res.url,
        type: res.type,
        content,
        encoding,
        origin: res,
        originDomain,
        assetOriginDomain,
        isBinaryAsset: isBinary,
        saveAs: resolveURLToPath(res.url, res.type, content),
      };

      // If content is a promise
      if (content?.then) {
        try {
          meta.content = await content;
        } catch {
          meta.content = null;
          meta.failed = true;
        }
      }

      // If no content, try to fetch directly (especially important for 3D assets)
      if (!meta.content && res.url.startsWith('http')) {
        console.debug(`[STATIC] ${res.url} No content from memory, try to fetch content directly: `, res.url);
        fetch(res.url)
          .then(async (retryRequest) => {
            if (retryRequest.ok) {
              meta.content = await retryRequest.blob();
              // Re-check binary status on blob content
              if (isBinary) {
                console.log('[DEVTOOL]', '🧊 3D/Binary asset fetched as blob:', res.url);
              }
            } else {
              meta.failed = true;
            }
            dispatch(staticResourceActions.addStaticResource(meta));
          })
          .catch((err) => {
            console.log(`[STATIC]: Error ${res.url}`, err);
            meta.failed = true;
            dispatch(staticResourceActions.addStaticResource(meta));
          });
      } else {
        dispatch(staticResourceActions.addStaticResource(meta));
      }
    });
  }
};

export const logResourceByUrl = (dispatch, url, resources) => {
  console.debug(`[ALL] Now log resource state from url: `, url);
  dispatch(
    downloadLogActions.addLogItem({
      url: url,
      logs: resources.map((i) => ({
        failed: i.failed,
        hasContent: !!i.content,
        isBinaryAsset: i.isBinaryAsset || false,
        url: i.url,
        saveAs: i.saveAs,
      })),
    })
  );
};
