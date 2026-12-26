import type {IncomingMessage, ServerResponse} from 'node:http';
import {createApiApp} from '../server/api-app.js';

// Disable Vercel's automatic body parser so express.raw() receives the exact
// unmodified request stream for Clerk/Svix webhook signature verification.
export const config = {
  api: {
    bodyParser: false,
  },
};

const app = createApiApp();

const ROUTE_PARAM = '__kolevo_path';

function normalizeApiUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl || '/api', 'http://localhost');
  const mappedPath = parsed.searchParams.get(ROUTE_PARAM);

  if (mappedPath !== null) {
    parsed.searchParams.delete(ROUTE_PARAM);
    const cleanPath = mappedPath.replace(/^\/+/, '');
    const qs = parsed.searchParams.toString();
    return `/api${cleanPath ? `/${cleanPath}` : ''}${qs ? `?${qs}` : ''}`;
  }

  // If Vercel forwarded /api/index without the mapped param, normalize to /api
  if (parsed.pathname === '/api/index' || parsed.pathname === '/api/index/') {
    const qs = parsed.searchParams.toString();
    return `/api${qs ? `?${qs}` : ''}`;
  }

  return `${parsed.pathname}${parsed.search}`;
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  req.url = normalizeApiUrl(req.url || '/api');
  app(req, res);
}
