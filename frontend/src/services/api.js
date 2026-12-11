import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api/v1';

const DEFAULT_TIMEOUT_MS = 65000;
const EXTENDED_TIMEOUT_MS = 75000;
const MAX_SAFE_RETRIES = 2;
const RETRY_DELAYS_MS = [2000, 4000];
const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isTransientColdStartError(error) {
  const status = error.response?.status;
  return (
    !error.response ||
    error.code === 'ECONNABORTED' ||
    error.code === 'ERR_NETWORK' ||
    TRANSIENT_STATUS_CODES.has(status)
  );
}

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('issueflow-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }

  // Allow extended timeout for AI generation and file upload requests
  const url = config.url || '';
  if (!config._customTimeout && (url.startsWith('/ai') || url.startsWith('/files'))) {
    config.timeout = EXTENDED_TIMEOUT_MS;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;
    const method = (config.method || 'get').toLowerCase();
    const isSafeMethod = method === 'get' || method === 'head';
    const isTransient = isTransientColdStartError(error);

    // Retry only safe, idempotent read requests on transient network/gateway cold-start errors
    if (isSafeMethod && isTransient && !config._skipRetry) {
      const retryCount = config._retryCount || 0;
      if (retryCount < MAX_SAFE_RETRIES) {
        config._retryCount = retryCount + 1;
        const delayMs = RETRY_DELAYS_MS[retryCount] || 4000;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return api(config);
      }
    }

    const payload = error.response?.data?.error;
    let message =
      payload?.message || error.message || 'Network error while communicating with server.';

    if (isTransient && !payload?.message) {
      message =
        error.code === 'ECONNABORTED'
          ? 'Request timed out while waiting for the server. If the server was asleep, please try again in a few seconds.'
          : 'The server is waking up or temporarily unreachable. Please wait a few seconds and try again.';
    }

    if (status === 401 && !config.url?.includes('/auth/login')) {
      try {
        localStorage.removeItem('issueflow-token');
      } catch {
        // ignore
      }
    }

    return Promise.reject({
      status,
      message,
      details: payload?.details || [],
      isColdStartOrNetwork: isTransient,
    });
  }
);

let warmUpPromise = null;

/**
 * Fires a lightweight, non-blocking GET /health request to wake up a sleeping
 * free-tier backend while the user is on the login screen.
 */
export function warmUpBackend() {
  if (!warmUpPromise) {
    warmUpPromise = api
      .get('/health', { timeout: 60000, _skipRetry: true, _customTimeout: true })
      .catch(() => null)
      .finally(() => {
        // Allow future warm-up pings after 10 minutes
        setTimeout(() => {
          warmUpPromise = null;
        }, 10 * 60 * 1000);
      });
  }
  return warmUpPromise;
}
