import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';
import type {Request, Response, NextFunction} from 'express';
import {createClerkClient, verifyToken} from '@clerk/backend';
import {createClient} from '@supabase/supabase-js';
import type {SupabaseClient} from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';
const WEBHOOK_TOLERANCE_SECONDS = 300; // 5-minute replay window
const ALLOWED_SERVICES = new Set(['siwes', 'swep', 'projects']);

/* --------------------------------------------------------------------------
   Environment Variable Boundaries (Private keys stay strictly server-side)
   -------------------------------------------------------------------------- */
function readEnv(name: string): string {
  const value = String(process.env[name] || '').trim();
  if (
    !value ||
    value.startsWith('REPLACE_WITH_') ||
    value.startsWith('SERVER_ONLY_REPLACE_WITH_') ||
    value === 'MY_GEMINI_API_KEY' ||
    value === 'MY_APP_URL'
  ) {
    return '';
  }
  return value;
}

function looksLikePrivateSecret(value: string): boolean {
  const str = String(value || '').trim();
  return (
    /^sk_(test|live)_/i.test(str) ||
    /^sb_secret_/i.test(str) ||
    /^whsec_/i.test(str) ||
    /service_role/i.test(str)
  );
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Public browser values (safe to return via GET /api/config)
function getPublicConfig() {
  const clerkPublishableKey = readEnv('CLERK_PUBLISHABLE_KEY');
  const supabaseUrl = readEnv('SUPABASE_URL');
  const supabasePublishableKey = readEnv('SUPABASE_PUBLISHABLE_KEY');

  const safeClerkPk =
    /^pk_(test|live)_/.test(clerkPublishableKey) &&
    !looksLikePrivateSecret(clerkPublishableKey)
      ? clerkPublishableKey
      : '';

  const safeSupabaseUrl = isValidHttpUrl(supabaseUrl) ? supabaseUrl : '';
  const safeSupabasePk =
    supabasePublishableKey && !looksLikePrivateSecret(supabasePublishableKey)
      ? supabasePublishableKey
      : '';

  return {
    clerkConfigured: Boolean(safeClerkPk),
    supabaseConfigured: Boolean(safeSupabaseUrl && safeSupabasePk),
    clerkPublishableKey: safeClerkPk,
    supabaseUrl: safeSupabaseUrl,
    supabasePublishableKey: safeSupabasePk,
  };
}

// Server-only lazy Supabase admin client (uses SUPABASE_SERVICE_ROLE_KEY)
let supabaseAdminClient: SupabaseClient | null = null;
function getSupabaseAdmin(): SupabaseClient | null {
  const url = readEnv('SUPABASE_URL');
  const serviceRoleKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!isValidHttpUrl(url) || !serviceRoleKey) {
    return null;
  }
  if (!supabaseAdminClient) {
    supabaseAdminClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return supabaseAdminClient;
}

// Server-only lazy Clerk backend client (uses CLERK_SECRET_KEY)
function getClerkAdmin() {
  const secretKey = readEnv('CLERK_SECRET_KEY');
  if (!secretKey) return null;
  return createClerkClient({secretKey});
}

/* --------------------------------------------------------------------------
   Svix / Clerk Webhook Signature Verification (HMAC-SHA256 + timingSafeEqual)
   -------------------------------------------------------------------------- */
function verifyClerkWebhookSignature(
  rawBody: Buffer,
  headers: {svixId: string; svixTimestamp: string; svixSignature: string},
  webhookSecret: string,
): boolean {
  const {svixId, svixTimestamp, svixSignature} = headers;
  if (!svixId || !svixTimestamp || !svixSignature || !webhookSecret) {
    return false;
  }

  const tsNum = Number(svixTimestamp);
  if (!Number.isFinite(tsNum)) {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsNum) > WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const normalizedSecret = webhookSecret.startsWith('whsec_')
    ? webhookSecret.slice(6)
    : webhookSecret;
  let secretBytes: Buffer;
  try {
    secretBytes = Buffer.from(normalizedSecret, 'base64');
  } catch {
    return false;
  }
  if (secretBytes.length === 0) {
    return false;
  }

  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody.toString('utf8')}`;
  const expectedSig = crypto
    .createHmac('sha256', secretBytes)
    .update(signedPayload, 'utf8')
    .digest();

  const candidates = svixSignature.split(' ').map((part) => part.trim()).filter(Boolean);
  for (const candidate of candidates) {
    const commaIdx = candidate.indexOf(',');
    if (commaIdx === -1) continue;
    const version = candidate.slice(0, commaIdx);
    const sigB64 = candidate.slice(commaIdx + 1);
    if (version !== 'v1' || !sigB64) continue;
    let candidateBytes: Buffer;
    try {
      candidateBytes = Buffer.from(sigB64, 'base64');
    } catch {
      continue;
    }
    if (
      candidateBytes.length === expectedSig.length &&
      crypto.timingSafeEqual(candidateBytes, expectedSig)
    ) {
      return true;
    }
  }
  return false;
}

/* --------------------------------------------------------------------------
   Clerk Bearer JWT Auth Middleware (Server-side verification)
   -------------------------------------------------------------------------- */
type AuthenticatedRequest = Request & {
  clerkUserId?: string;
};

async function requireClerkSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const secretKey = readEnv('CLERK_SECRET_KEY');
  if (!secretKey) {
    res.status(503).json({
      error: 'Server authentication is not configured yet.',
    });
    return;
  }

  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : '';
  if (!token) {
    res.status(401).json({error: 'Authentication required.'});
    return;
  }

  try {
    const payload = await verifyToken(token, {secretKey});
    if (!payload || typeof payload.sub !== 'string' || !payload.sub.trim()) {
      res.status(401).json({error: 'Invalid authentication token.'});
      return;
    }
    req.clerkUserId = payload.sub;
    next();
  } catch {
    res.status(401).json({error: 'Invalid or expired authentication token.'});
  }
}

/* --------------------------------------------------------------------------
   Input Validation Helpers
   -------------------------------------------------------------------------- */
function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanServices(value: unknown): string[] {
  if (!Array.isArray(value)) return ['siwes'];
  const out = value
    .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
    .filter((item) => ALLOWED_SERVICES.has(item));
  const unique = Array.from(new Set(out));
  return unique.length > 0 ? unique : ['siwes'];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/* --------------------------------------------------------------------------
   Express Application
   -------------------------------------------------------------------------- */
async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (no wildcard CORS on authenticated routes)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    next();
  });

  // ------------------------------------------------------------------------
  // 1. Clerk Webhook Route — uses express.raw() BEFORE express.json()
  //    so signature verification runs over the exact raw bytes.
  // ------------------------------------------------------------------------
  app.post(
    '/api/webhooks/clerk',
    express.raw({type: 'application/json', limit: '1mb'}),
    async (req: Request, res: Response) => {
      const webhookSecret = readEnv('CLERK_WEBHOOK_SECRET');
      if (!webhookSecret) {
        res.status(503).json({
          error: 'Webhook verification is not configured.',
        });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const valid = verifyClerkWebhookSignature(
        rawBody,
        {
          svixId: String(req.headers['svix-id'] || ''),
          svixTimestamp: String(req.headers['svix-timestamp'] || ''),
          svixSignature: String(req.headers['svix-signature'] || ''),
        },
        webhookSecret,
      );

      if (!valid) {
        res.status(401).json({error: 'Invalid webhook signature.'});
        return;
      }

      let event: Record<string, unknown>;
      try {
        event = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
      } catch {
        res.status(400).json({error: 'Invalid JSON webhook payload.'});
        return;
      }

      const eventType = typeof event.type === 'string' ? event.type : '';
      const eventData = isPlainObject(event.data) ? event.data : null;
      const clerkUserId = eventData && typeof eventData.id === 'string' ? eventData.id.trim() : '';

      if (!eventType || !clerkUserId) {
        res.status(400).json({error: 'Malformed webhook event payload.'});
        return;
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        res.status(503).json({
          error: 'Database service is not configured yet.',
        });
        return;
      }

      try {
        if (eventType === 'user.created' || eventType === 'user.updated') {
          const emailList = Array.isArray(eventData?.email_addresses)
            ? (eventData?.email_addresses as Array<Record<string, unknown>>)
            : [];
          const primaryId =
            typeof eventData?.primary_email_address_id === 'string'
              ? eventData.primary_email_address_id
              : '';
          const primaryEmailObj =
            emailList.find((item) => item && item.id === primaryId) || emailList[0];
          const email =
            primaryEmailObj && typeof primaryEmailObj.email_address === 'string'
              ? cleanText(primaryEmailObj.email_address, 254)
              : '';

          const firstName = cleanText(eventData?.first_name, 100);
          const lastName = cleanText(eventData?.last_name, 100);
          const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
          const username = cleanText(eventData?.username, 80);
          const avatarUrl =
            typeof eventData?.image_url === 'string' && isValidHttpUrl(eventData.image_url)
              ? eventData.image_url.trim().slice(0, 1000)
              : '';

          const upsertPayload: Record<string, unknown> = {
            clerk_user_id: clerkUserId,
            email: email || null,
            full_name: fullName || username || 'Student',
            username: username || null,
            avatar_url: avatarUrl || null,
            updated_at: new Date().toISOString(),
          };
          if (eventType === 'user.created') {
            upsertPayload.role = 'student';
          }

          const {error} = await supabaseAdmin
            .from('profiles')
            .upsert(upsertPayload, {onConflict: 'clerk_user_id'});

          if (error) {
            res.status(500).json({error: 'Could not sync user profile.'});
            return;
          }
        } else if (eventType === 'user.deleted') {
          const {error} = await supabaseAdmin
            .from('profiles')
            .delete()
            .eq('clerk_user_id', clerkUserId);

          if (error) {
            res.status(500).json({error: 'Could not remove deleted user profile.'});
            return;
          }
        }

        res.status(200).json({received: true, eventType});
      } catch {
        res.status(500).json({error: 'Webhook processing failed.'});
      }
    },
  );

  // Standard JSON parser for all remaining API routes
  app.use(express.json({limit: '256kb'}));

  // ------------------------------------------------------------------------
  // 2. Public Runtime Config (ONLY publishable/public keys — NEVER secrets)
  // ------------------------------------------------------------------------
  app.get('/api/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(getPublicConfig());
  });

  // ------------------------------------------------------------------------
  // 3. Authenticated User Profile Endpoints (Clerk JWT verified server-side)
  // ------------------------------------------------------------------------
  app.get('/api/me', requireClerkSession, async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.clerkUserId;
    if (!userId) {
      res.status(401).json({error: 'Authentication required.'});
      return;
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({
        error: 'Database service is not configured yet.',
      });
      return;
    }

    try {
      const {data, error} = await supabaseAdmin
        .from('profiles')
        .select(
          'clerk_user_id, email, full_name, username, avatar_url, role, institution, institution_type, department, level, matric_id, services, service_setup, settings, updated_at',
        )
        .eq('clerk_user_id', userId)
        .maybeSingle();

      if (error) {
        res.status(500).json({error: 'Could not load profile.'});
        return;
      }

      res.status(200).json({profile: data || null});
    } catch {
      res.status(500).json({error: 'Could not load profile.'});
    }
  });

  app.post(
    '/api/profile/sync',
    requireClerkSession,
    async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.clerkUserId;
      if (!userId) {
        res.status(401).json({error: 'Authentication required.'});
        return;
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        res.status(503).json({
          error: 'Database service is not configured yet.',
        });
        return;
      }

      const body = isPlainObject(req.body) ? req.body : {};
      // Allowlist only safe student-editable profile fields.
      // Never accept clerk_user_id, role, or privilege flags from the client.
      const safeRow: Record<string, unknown> = {
        clerk_user_id: userId,
        updated_at: new Date().toISOString(),
      };

      if (typeof body.full_name === 'string') {
        const cleanedFullName = cleanText(body.full_name, 140);
        if (cleanedFullName) safeRow.full_name = cleanedFullName;
      }
      if (typeof body.username === 'string') safeRow.username = cleanText(body.username, 80) || null;
      if (typeof body.institution === 'string') safeRow.institution = cleanText(body.institution, 180) || null;
      if (typeof body.institution_type === 'string') safeRow.institution_type = cleanText(body.institution_type, 80) || null;
      if (typeof body.department === 'string') safeRow.department = cleanText(body.department, 140) || null;
      if (typeof body.level === 'string') safeRow.level = cleanText(body.level, 60) || null;
      if (typeof body.matric_id === 'string') safeRow.matric_id = cleanText(body.matric_id, 80) || null;
      if (Array.isArray(body.services)) safeRow.services = cleanServices(body.services);
      if (isPlainObject(body.service_setup)) safeRow.service_setup = body.service_setup;
      if (isPlainObject(body.settings)) safeRow.settings = body.settings;

      try {
        const {data: existing, error: fetchErr} = await supabaseAdmin
          .from('profiles')
          .select('clerk_user_id')
          .eq('clerk_user_id', userId)
          .maybeSingle();

        if (fetchErr) {
          res.status(500).json({error: 'Could not verify existing profile.'});
          return;
        }

        if (!existing) {
          safeRow.role = 'student';
        }

        const {data, error} = await supabaseAdmin
          .from('profiles')
          .upsert(safeRow, {onConflict: 'clerk_user_id'})
          .select(
            'clerk_user_id, email, full_name, username, avatar_url, role, institution, institution_type, department, level, matric_id, services, service_setup, settings, updated_at',
          )
          .single();

        if (error) {
          res.status(500).json({error: 'Could not save profile.'});
          return;
        }

        res.status(200).json({profile: data});
      } catch {
        res.status(500).json({error: 'Could not save profile.'});
      }
    },
  );

  // Self-service account deletion (requires server-side Clerk + Supabase secrets)
  app.delete(
    '/api/account',
    requireClerkSession,
    async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.clerkUserId;
      if (!userId) {
        res.status(401).json({error: 'Authentication required.'});
        return;
      }

      const clerkAdmin = getClerkAdmin();
      const supabaseAdmin = getSupabaseAdmin();
      if (!clerkAdmin || !supabaseAdmin) {
        res.status(503).json({
          error: 'Account deletion service is not configured yet.',
        });
        return;
      }

      try {
        const {error: dbErr} = await supabaseAdmin
          .from('profiles')
          .delete()
          .eq('clerk_user_id', userId);
        if (dbErr) {
          res.status(500).json({error: 'Could not remove account records.'});
          return;
        }

        await clerkAdmin.users.deleteUser(userId);
        res.status(200).json({deleted: true});
      } catch {
        res.status(500).json({error: 'Could not complete account deletion.'});
      }
    },
  );

  // Reject unknown API routes with JSON 404 (never fall through to HTML)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  // ------------------------------------------------------------------------
  // Frontend Serving (Vite middleware in dev, dist/ static files in prod)
  // ------------------------------------------------------------------------
  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use((req, res, next) => {
      // Never serve source maps or hidden dotfiles in production
      if (req.path.endsWith('.map') || /(^|\/)\./.test(req.path)) {
        res.status(404).end();
        return;
      }
      next();
    });
    app.use(express.static(distDir, {dotfiles: 'ignore'}));
    app.get('/', (_req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath) && indexPath.startsWith(distDir + path.sep)) {
        res.sendFile(indexPath);
        return;
      }
      res.status(404).end();
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    // Log startup status only — never print credential values
    process.stdout.write(`KOLEVO server listening on http://localhost:${PORT}\n`);
  });
}

startServer().catch((err) => {
  process.stderr.write(`Failed to start server: ${err instanceof Error ? err.message : 'Unknown error'}\n`);
  process.exit(1);
});
