import {
  apiUrl,
  clearAuthToken,
  getAuthToken,
  isSyncEnabled,
  setAuthToken,
} from './lib/api';

export interface User {
  username: string;
  password: string;
  displayName: string;
}

export const USERS: User[] = [
  { username: 'camila', password: '123456', displayName: 'Camila' },
  { username: 'diogo', password: '123456', displayName: 'Diogo' },
  { username: 'matheuzin', password: '123456', displayName: 'Matheuzin' },
];

const SESSION_KEY = 'week-planner-session';

function findUser(username: string): User | undefined {
  const normalized = username.trim().toLowerCase();
  return USERS.find((u) => u.username === normalized);
}

export function validateLogin(username: string, password: string): User | null {
  const user = findUser(username);
  if (!user || user.password !== password) return null;
  return user;
}

export function getSession(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSession(username: string): void {
  localStorage.setItem(SESSION_KEY, username);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getDisplayName(username: string): string {
  return findUser(username)?.displayName ?? username;
}

export async function signIn(
  username: string,
  password: string,
): Promise<{ user: User | null; error?: string }> {
  const user = validateLogin(username, password);
  if (!user) {
    return { user: null, error: 'Login ou senha incorretos.' };
  }

  if (isSyncEnabled()) {
    try {
      const response = await fetch(apiUrl('/api/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          return { user: null, error: 'Login ou senha incorretos.' };
        }
        return { user: null, error: 'Não foi possível conectar. Tenta de novo.' };
      }

      const data = (await response.json()) as { token: string };
      if (!data.token) {
        return { user: null, error: 'Não foi possível conectar. Tenta de novo.' };
      }
      setAuthToken(data.token);
    } catch {
      return { user: null, error: 'Não foi possível conectar. Tenta de novo.' };
    }
  }

  setSession(user.username);
  return { user };
}

export async function signOut(): Promise<void> {
  clearSession();
  clearAuthToken();
}

export async function restoreSession(): Promise<string | null> {
  const session = getSession();
  if (!session) return null;
  if (isSyncEnabled() && !getAuthToken()) {
    clearSession();
    return null;
  }
  return session;
}
