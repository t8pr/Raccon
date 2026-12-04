const TOKEN_KEY = "raccoon_access_token";
const listeners = new Set();

function notify(token) {
  listeners.forEach((listener) => listener(token));
}

export function subscribeTokenChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  notify(token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  notify(null);
}