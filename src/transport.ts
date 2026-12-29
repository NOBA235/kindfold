// Capture platform fetch once, before installing the agent's network restrictions.
export const nativeFetch = window.fetch.bind(window);
export function sendToRelay(options: RequestInit) {
  return nativeFetch(`${ORIGINS.owner}/session`, options);
}
