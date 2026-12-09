import type { VercelRequest, VercelResponse } from '@vercel/node';

// O site do GitHub Pages chama esta API de outro domínio.
const ALLOWED_ORIGINS = new Set(['https://diogotupi.github.io']);

/** Aplica CORS. Retorna true quando a requisição já foi respondida (preflight). */
export function handleCors(req: VercelRequest, res: VercelResponse): boolean {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}
