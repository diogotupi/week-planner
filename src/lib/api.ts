const TOKEN_KEY = 'week-planner-token';

/** Vazio na Vercel (mesmo domínio); no GitHub Pages aponta para a API da Vercel. */
export function apiUrl(path: string): string {
  return `${import.meta.env.VITE_API_BASE ?? ''}${path}`;
}

export function isSyncEnabled(): boolean {
  return import.meta.env.VITE_SYNC_ENABLED !== 'false';
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(apiUrl(path), { ...options, headers });
}
