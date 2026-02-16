import prettier from 'prettier';
import htmlParser from 'prettier/parser-html';
import babelParser from 'prettier/parser-babel';
import postCssParser from 'prettier/parser-postcss';
import * as zip from '@zip.js/zip.js';

// ─── Professional Prettier Settings ───────────────────────────────────────────
const PRETTIER_OPTS = {
  tabWidth: 2,
  useTabs: false,
  printWidth: 120,
  singleQuote: true,
  trailingComma: 'es5',
  bracketSpacing: true,
};

// ─── Tracking Script Patterns (removed during localhost optimization) ─────────
const TRACKING_SCRIPT_PATTERNS = [
  /google-analytics\.com/i,
  /googletagmanager\.com/i,
  /gtag\s*\(/i,
  /ga\s*\(\s*['"]create['"]/i,
  /connect\.facebook\.net/i,
  /fbevents\.js/i,
  /fbq\s*\(/i,
  /hotjar\.com/i,
  /clarity\.ms/i,
  /segment\.com\/analytics/i,
  /cdn\.amplitude\.com/i,
  /plausible\.io/i,
  /mixpanel\.com/i,
  /doubleclick\.net/i,
  /adsbygoogle/i,
];

// ─── Critical file extensions that should NEVER be skipped ────────────────────
const CRITICAL_EXTENSIONS = [
  // Web essentials
  '.json', '.webmanifest', '.xml', '.ico', '.svg',
  // Fonts
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  // 3D models & binary assets
  '.glb', '.gltf', '.obj', '.bin', '.fbx', '.stl', '.dae', '.3ds',
  // WebAssembly
  '.wasm',
  // Textures & HDR
  '.hdr', '.exr', '.ktx', '.ktx2', '.basis',
  // Draco compressed geometry
  '.drc',
];

// ─── Binary extensions that must NEVER be passed through prettier/text ────────
const BINARY_EXTENSIONS = [
  // 3D models
  'glb', 'bin', 'fbx', 'stl', '3ds', 'drc',
  // WebAssembly
  'wasm',
  // Fonts
  'woff', 'woff2', 'ttf', 'eot', 'otf',
  // Images (safety net — usually base64 encoded)
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'ico', 'tif', 'tiff',
  // HDR / Compressed textures
  'hdr', 'exr', 'ktx', 'ktx2', 'basis',
  // Audio/Video
  'mp3', 'mp4', 'webm', 'ogg', 'wav', 'flac', 'avi', 'mov',
  // Archives
  'zip', 'gz', 'tar', 'rar', '7z',
  // PDF
  'pdf',
];

// ─── Helper: Check if a filename has a binary extension ───────────────────────
const isBinaryFile = (filename) => {
  if (!filename) return false;
  const ext = filename.toLowerCase().match(/\.([0-9a-z]+)$/);
  return ext ? BINARY_EXTENSIONS.includes(ext[1]) : false;
};

// ─── Helper: Extract origin domain from a URL string ─────────────────────────
export const extractOriginDomain = (url) => {
  try {
    if (!url || !url.startsWith('http')) return null;
    const parsed = new URL(url);
    return parsed.origin; // e.g. "https://example.com"
  } catch {
    return null;
  }
};

// ─── Helper: Remove tracking scripts from HTML content ────────────────────────
const removeTrackingScripts = (html) => {
  return html.replace(/<script[\s\S]*?<\/script>/gi, (match) => {
    for (const pattern of TRACKING_SCRIPT_PATTERNS) {
      if (pattern.test(match)) {
        console.log('[DEVTOOL]', 'Removed tracking script:', match.substring(0, 80) + '...');
        return `<!-- [Removed Tracking Script] -->`;
      }
    }
    return match;
  });
};

// ─── Helper: Rewrite absolute URLs to relative paths for localhost ─────────────
const rewriteAbsoluteUrlsToRelative = (html, originDomain) => {
  if (!originDomain) return html;

  const escapedOrigin = originDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const originRegex = new RegExp(escapedOrigin + '/', 'g');
  html = html.replace(originRegex, './');

  // Handle protocol-relative URLs
  try {
    const domainHost = new URL(originDomain).host;
    const protocolRelativeRegex = new RegExp(`//${domainHost.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`, 'g');
    html = html.replace(protocolRelativeRegex, './');
  } catch {
    // ignore parse errors
  }

  // Clean up double dots: "././" → "./"
  html = html.replace(/\.\/(\.\/)+/g, './');

  return html;
};

// ─── resolveURLToPath ─────────────────────────────────────────────────────────
export const resolveURLToPath = (cUrl, cType, cContent) => {
  let filepath, filename, isDataURI;
  let foundIndex = cUrl.search(/:\/\//);

  // Check the url whether it is a link or a string of text data
  if (foundIndex === -1 || foundIndex >= 10) {
    isDataURI = true;
    console.log('[DEVTOOL]', 'Data URI Detected!!!!!');
    if (cUrl.indexOf('data:') === 0) {
      let dataURIInfo = cUrl
        .split(';')[0]
        .split(',')[0]
        .substring(0, 30)
        .replace(/[^A-Za-z0-9]/g, '.');
      filename = dataURIInfo + '.' + Math.random().toString(16).substring(2) + '.txt';
    } else {
      filename = 'data.' + Math.random().toString(16).substring(2) + '.txt';
    }
    filepath = '_DataURI/' + filename;
  } else {
    isDataURI = false;
    if (cUrl.split('://')[0].includes('http')) {
      filepath = cUrl.split('://')[1];
    } else {
      filepath = cUrl.replace('://', '---');
    }

    // ── Clean query strings & hash fragments ──────────────────────────────
    // Strip ?v=1.2, ?ver=5.9, ?v=99, #hash etc. but PRESERVE meaningful path segments
    // (e.g., wp-content/uploads/2024/01/ stays intact)
    // (e.g., models/scene.glb?v=99 → models/scene.glb)
    filepath = filepath.split('?')[0].split('#')[0];

    if (filepath.charAt(filepath.length - 1) === '/') {
      filepath = filepath + 'index.html';
    }
    filename = filepath.substring(filepath.lastIndexOf('/') + 1);
  }

  // Get Rid of QueryString after ;
  filename = filename.split(';')[0];

  // Also strip any remaining query strings or hashes from filename
  filename = filename.split('?')[0].split('#')[0];

  filepath = filepath.substring(0, filepath.lastIndexOf('/') + 1) + filename;

  const noExtension = filename.search(/\./) === -1;
  if (noExtension) {
    let haveExtension = null;
    if (cType && cContent) {
      // Special Case for Images with Base64
      if (cType.indexOf('image') !== -1) {
        if (cContent.charAt(0) === '/') {
          filepath = filepath + '.jpg';
          haveExtension = 'jpg';
        }
        if (cContent.charAt(0) === 'R') {
          filepath = filepath + '.gif';
          haveExtension = 'gif';
        }
        if (cContent.charAt(0) === 'i') {
          filepath = filepath + '.png';
          haveExtension = 'png';
        }
        if (cContent.charAt(0) === 'U') {
          filepath = filepath + '.webp';
          haveExtension = 'webp';
        }
      }
      // Stylesheet | CSS
      if (cType.indexOf('stylesheet') !== -1 || cType.indexOf('css') !== -1) {
        filepath = filepath + '.css';
        haveExtension = 'css';
      }
      // JSON
      if (cType.indexOf('json') !== -1) {
        filepath = filepath + '.json';
        haveExtension = 'json';
      }
      // Javascript
      if (cType.indexOf('javascript') !== -1) {
        filepath = filepath + '.js';
        haveExtension = 'js';
      }
      // HTML
      if (cType.indexOf('html') !== -1) {
        filepath = filepath + '.html';
        haveExtension = 'html';
      }
      // Web Manifest
      if (cType.indexOf('manifest') !== -1) {
        filepath = filepath + '.webmanifest';
        haveExtension = 'webmanifest';
      }
      // 3D Models — glTF
      if (cType.indexOf('gltf') !== -1 || cType.indexOf('model') !== -1) {
        filepath = filepath + '.gltf';
        haveExtension = 'gltf';
      }
      // Binary / Octet-stream — keep as .bin
      if (cType.indexOf('octet-stream') !== -1) {
        filepath = filepath + '.bin';
        haveExtension = 'bin';
      }
      // WebAssembly
      if (cType.indexOf('wasm') !== -1) {
        filepath = filepath + '.wasm';
        haveExtension = 'wasm';
      }

      if (!haveExtension) {
        filepath = filepath + '.html';
        haveExtension = 'html';
      }
    } else {
      filepath = filepath + '.html';
      haveExtension = 'html';
    }
    console.log(
      '[DEVTOOL]',
      'File without extension: ',
      filename,
      'Will process as: ',
      filename + '.' + haveExtension,
      filepath
    );
    filename = filename + '.' + haveExtension;
  }

  // Remove path violation case
  filepath = filepath
    .replace(/:|\\|=|\*|\.$|"|'|\?|~|\||<|>/g, '')
    .replace(/\/\//g, '/')
    .replace(/(\s|\.)\//g, '/')
    .replace(/\/(\s|\.)/g, '/');

  filename = filename.replace(/:|\\|=|\*|\.$|"|'|\?|~|\||<|>/g, '');

  // Decode URI
  if (filepath.indexOf('%') !== -1) {
    try {
      filepath = decodeURIComponent(filepath);
      filename = decodeURIComponent(filename);
    } catch (err) {
      console.log('[DEVTOOL]', err);
    }
  }

  // Strip double slashes
  while (filepath.includes('//')) {
    filepath = filepath.replace('//', '/');
  }

  // Strip the first slash '/src/...' -> 'src/...'
  if (filepath.charAt(0) === '/') {
    filepath = filepath.slice(1);
  }

  return {
    path: filepath,
    name: filename,
    dataURI: isDataURI && cUrl,
  };
};

export const resolveDuplicatedResources = (resourceList = []) => {
  const resolvedListByKey = {};
  const result = [];
  const resourceListUniqByUrl = Object.values(
    resourceList.reduce(
      (list, res) => ({
        ...list,
        ...(!list[res.url] || !list[res.url].content || res.content
          ? {
            [res.url]: res,
          }
          : {}),
      }),
      {}
    )
  );
  resourceListUniqByUrl
    .filter((r) => r && r.saveAs && r.saveAs.path && r.saveAs.name)
    .sort((rA, rB) => rA.saveAs.path.localeCompare(rB.saveAs.path))
    .forEach((r) => {
      resolvedListByKey[r.saveAs.path] = (resolvedListByKey[r.saveAs.path] || []).concat([r]);
    });
  Object.values(resolvedListByKey).forEach((rGroup) => {
    result.push(
      ...(rGroup.length < 2
        ? rGroup
        : rGroup.map((r, rIndex) =>
          rIndex === 0
            ? r
            : {
              ...r,
              saveAs: {
                ...r.saveAs,
                name: r.saveAs.name.replace(/(\.)(?!.*\.)/g, ` (${rIndex}).`),
                path: r.saveAs.path.replace(/(\.)(?!.*\.)/g, ` (${rIndex}).`),
              },
            }
        ))
    );
  });
  return result;
};

export const downloadZipFile = (toDownload, options, eachDoneCallback, callback) => {
  const blobWrite = new zip.BlobWriter('application/zip');
  const zipWriter = new zip.ZipWriter(blobWrite);

  // Detect the origin domain from the first HTTP resource for relative-path rewriting
  const firstHttpItem = toDownload.find((item) => item.url && item.url.startsWith('http'));
  const originDomain = firstHttpItem ? extractOriginDomain(firstHttpItem.url) : null;
  const enhancedOptions = { ...options, originDomain };

  addItemsToZipWriter(
    zipWriter,
    toDownload,
    enhancedOptions,
    eachDoneCallback,
    downloadCompleteZip.bind(this, zipWriter, blobWrite, callback)
  );
};

// Create a reader of the content for zip
export const getContentRead = (item) => {
  if (item.encoding === 'base64') {
    return new zip.Data64URIReader(item.content || 'No Content: ' + item.url);
  }
  if (item.content instanceof Blob) {
    return new zip.BlobReader(item.content);
  }
  return new zip.TextReader(item.content || 'No Content: ' + item.url);
};

// ─── Iterative zip writer (replaces recursive version for performance) ────────
export const addItemsToZipWriter = (zipWriter, items, options, eachDoneCallback, callback) => {
  let index = 0;
  const YIELD_EVERY = 50; // Yield to browser every N files to prevent UI hang

  const processNext = () => {
    const processBatch = () => {
      if (index >= items.length) {
        callback();
        return;
      }

      const item = items[index];
      index++;

      if (!item) {
        processBatch();
        return;
      }

      // ── STRICT BINARY BYPASS ────────────────────────────────────────────
      // 3D models (.glb, .bin, .fbx, .wasm), fonts (.woff2), images, etc.
      // must NEVER be passed through prettier or any text formatter.
      // This prevents binary data corruption.
      const fileIsBinary = isBinaryFile(item.saveAs?.name) || item.encoding === 'base64' || item.content instanceof Blob;

      // ── Beautification (text files only) ────────────────────────────────
      if (options?.beautifyFile && !fileIsBinary && !!item.content && typeof item.content === 'string') {
        try {
          const fileExt = item.saveAs?.name?.match(/\.([0-9a-z]+)(?:[?#]|$)/);
          const ext = fileExt ? fileExt[1] : '';
          switch (ext) {
            case 'js': {
              console.log('[DEVTOOL]', item.saveAs?.name, ' will be beautified!');
              item.content = prettier.format(item.content, {
                parser: 'babel',
                plugins: [babelParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            case 'json': {
              console.log('[DEVTOOL]', item.saveAs?.name, ' will be beautified!');
              item.content = prettier.format(item.content, {
                parser: 'json',
                plugins: [babelParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            case 'html': {
              console.log('[DEVTOOL]', item.saveAs?.name, ' will be beautified!');

              // Step 1: Remove tracking scripts
              item.content = removeTrackingScripts(item.content);

              // Step 2: Rewrite absolute URLs to relative paths for localhost
              if (options.originDomain) {
                item.content = rewriteAbsoluteUrlsToRelative(item.content, options.originDomain);
              }

              // Step 3: Prettier format
              item.content = prettier.format(item.content, {
                parser: 'html',
                plugins: [htmlParser, babelParser, postCssParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            case 'css': {
              console.log('[DEVTOOL]', item.saveAs?.name, ' will be beautified!');
              item.content = prettier.format(item.content, {
                parser: 'css',
                plugins: [postCssParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            case 'scss': {
              console.log('[DEVTOOL]', item.saveAs?.name, ' will be beautified!');
              item.content = prettier.format(item.content, {
                parser: 'scss',
                plugins: [postCssParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            case 'gltf': {
              // .gltf is JSON-based, safe to beautify
              console.log('[DEVTOOL]', item.saveAs?.name, ' (glTF JSON) will be beautified!');
              item.content = prettier.format(item.content, {
                parser: 'json',
                plugins: [babelParser],
                ...PRETTIER_OPTS,
              });
              break;
            }
            // NOTE: .glb, .bin, .fbx, .wasm etc. are caught by the binary bypass above
          }
        } catch (err) {
          // Graceful fallback: save raw content if beautification fails
          console.warn('[DEVTOOL]', 'Beautification failed for', item.saveAs?.name, '— saving raw version.', err);
        }
      }

      // Check whether base64 encoding is valid
      if (item.encoding === 'base64') {
        try {
          atob(item.content);
        } catch (err) {
          console.log('[DEVTOOL]', item.url, ' is not base64 encoding, try to encode to base64.');
          try {
            item.content = btoa(item.content);
          } catch (err) {
            console.log('[DEVTOOL]', item.url, ' failed to encode to base64, fallback to text.');
            item.encoding = null;
          }
        }
      }

      // Create a reader of the content for zip
      const resolvedContent = getContentRead(item);

      // Item has no content
      const isNoContent = !item.content;
      const ignoreNoContentFile = !!options?.ignoreNoContentFile;

      // ── Never skip critical file types even when ignoreNoContentFile is on ──
      const fileExtLower = (item.saveAs?.name || '').toLowerCase();
      const isCriticalFile = CRITICAL_EXTENSIONS.some((ext) => fileExtLower.endsWith(ext));

      if (isNoContent && ignoreNoContentFile && !isCriticalFile) {
        console.log('[DEVTOOL]', 'EXCLUDED: ', item.url);
        eachDoneCallback(item, true);
        processBatch();
      } else {
        if (resolvedContent.size > 0 || resolvedContent['blobReader']?.size > 0) {
          zipWriter.add(item.saveAs.path, resolvedContent).finally(() => {
            eachDoneCallback(item, true);
            if (index % YIELD_EVERY === 0 && index < items.length) {
              requestAnimationFrame(processBatch);
            } else {
              processBatch();
            }
          });
          return;
        } else {
          console.log('[DEVTOOL]', 'EXCLUDED: ', item.url);
          eachDoneCallback(item, false);
          processBatch();
        }
      }
    };

    processBatch();
  };

  processNext();
};

export const downloadCompleteZip = (zipWriter, blobWriter, callback) => {
  zipWriter.close();
  blobWriter.getData().then((blob) => {
    chrome.tabs.get(chrome.devtools.inspectedWindow.tabId, function (tab) {
      let url = new URL(tab.url);
      let filename = url.hostname ? url.hostname.replace(/([^A-Za-z0-9.])/g, '_') : 'all';
      let a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename + '.zip';
      a.click();
      callback();
    });
  });
};
