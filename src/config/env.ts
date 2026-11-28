// Centralized frontend environment, auth header, and sanitization utilities

const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};

const rawApiUrl: string | undefined = metaEnv.VITE_API_URL || metaEnv.VITE_API_BASE_URL;

export const API_BASE_URL: string =
  rawApiUrl && rawApiUrl.trim().length > 0
    ? rawApiUrl.replace(/\/+$/, '')
    : typeof window !== 'undefined' && window.location.hostname.includes('vercel.app')
      ? 'https://rajdjadhav-notehub-backend.hf.space/api'
      : '/api';

export const SOCKET_URL: string =
  API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')
    ? API_BASE_URL.replace(/\/api$/, '')
    : typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:5300';

export const GOOGLE_CLIENT_ID: string =
  metaEnv.VITE_GOOGLE_CLIENT_ID ||
  '735398806253-8188r766j4d70l14671u2c46k6o2538i.apps.googleusercontent.com';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  if (typeof window !== 'undefined' && window.sessionStorage) {
    if (token) {
      window.sessionStorage.setItem('notehub_token', token);
    } else {
      window.sessionStorage.removeItem('notehub_token');
    }
  }
}

export function getAuthToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return window.sessionStorage.getItem('notehub_token');
  }
  return null;
}

export function getAuthHeaders(includeContentType = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

const BLOCKED_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea',
  'button', 'select', 'option', 'svg', 'math', 'base', 'meta', 'link', 'applet'
]);

/**
 * Strip executable elements, inline event handlers, and unsafe URI schemes from HTML previews.
 */
export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  if (typeof DOMParser === 'undefined') {
    return dirty.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(dirty, 'text/html');

  const walkAndClean = (root: Element | null) => {
    if (!root) return;
    const children = Array.from(root.children);
    for (const el of children) {
      const tag = el.tagName.toLowerCase();
      if (BLOCKED_TAGS.has(tag)) {
        el.remove();
        continue;
      }
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || name === 'srcdoc') {
          el.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'src' || name === 'xlink:href') &&
          (val.startsWith('javascript:') || val.startsWith('vbscript:') || val.startsWith('data:text/html'))
        ) {
          el.removeAttribute(attr.name);
        }
      }
      walkAndClean(el);
    }
  };

  walkAndClean(doc.body);
  return doc.body.innerHTML;
}
