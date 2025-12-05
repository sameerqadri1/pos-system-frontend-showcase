/**
 * Resolve the RTK Query / axios API base URL.
 * Electron injects __ELECTRON_API_BASE_URL__ via preload at runtime.
 */
export function getApiBaseUrl() {
  if (typeof window !== 'undefined' && window.__ELECTRON_API_BASE_URL__) {
    const url = window.__ELECTRON_API_BASE_URL__;
    return url.endsWith('/') ? url : `${url}/`;
  }

  if (import.meta.env.VITE_API_URL) {
    return `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/`;
  }

  return 'http://127.0.0.1:5000/api/';
}
