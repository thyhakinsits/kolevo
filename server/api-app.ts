import express from 'express';
import type {Request, Response, NextFunction} from 'express';
import {createClient} from '@supabase/supabase-js';
import type {SupabaseClient} from '@supabase/supabase-js';

const ALLOWED_SERVICES = new Set(['siwes', 'swep', 'projects']);
const PROFILE_COLUMNS =
  'user_id, email, full_name, username, avatar_url, role, institution, institution_type, department, level, matric_id, services, service_setup, settings, created_at, updated_at';

/* --------------------------------------------------------------------------
   Environment Variable Boundaries (Private keys stay strictly server-side)
   -------------------------------------------------------------------------- */
export function readEnv(name: string): string {
  const value = String(process.env[name] || '').trim();
  if (
    !value ||
    value.startsWith('REPLACE_WITH_') ||
    value.startsWith('SERVER_ONLY_REPLACE_WITH_')
  ) {
    return '';
  }
  return value;
}

function getSupabaseUrl(): string {
  return readEnv('SUPABASE_URL');
}

function getSupabasePublishableKey(): string {
  return readEnv('SUPABASE_PUBLISHABLE_KEY');
}

function getSupabaseSecretKey(): string {
  return readEnv('SUPABASE_SECRET_KEY');
}

function getGoogleClientId(): string {
  return readEnv('GOOGLE_CLIENT_ID');
}

function looksLikePrivateSecret(value: string): boolean {
  const str = String(value || '').trim();
  return (
    /^sb_secret_/i.test(str) ||
    /service_role/i.test(str) ||
    /^sk_(test|live)_/i.test(str) ||
    /^whsec_/i.test(str) ||
    /^GOCSPX-/i.test(str)
  );
}

function isValidGoogleClientId(value: string): boolean {
  const str = String(value || '').trim();
  if (!str || looksLikePrivateSecret(str)) return false;
  return /^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/i.test(str);
}

function looksLikePublicKey(value: string): boolean {
  const str = String(value || '').trim();
  return /^sb_publishable_/i.test(str) || /^pk_(test|live)_/i.test(str);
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
export function getPublicConfig() {
  const supabaseUrl = getSupabaseUrl();
  const supabasePublishableKey = getSupabasePublishableKey();
  const googleClientId = getGoogleClientId();

  const safeSupabaseUrl = isValidHttpUrl(supabaseUrl) ? supabaseUrl : '';
  const safeSupabasePk =
    supabasePublishableKey && !looksLikePrivateSecret(supabasePublishableKey)
      ? supabasePublishableKey
      : '';
  const safeGoogleClientId = isValidGoogleClientId(googleClientId)
    ? googleClientId
    : '';

  return {
    supabaseConfigured: Boolean(safeSupabaseUrl && safeSupabasePk),
    supabaseUrl: safeSupabaseUrl,
    supabasePublishableKey: safeSupabasePk,
    googleConfigured: Boolean(safeGoogleClientId),
    googleClientId: safeGoogleClientId,
  };
}

// Public-key Supabase client for server-side JWT verification via auth.getUser(token)
let supabaseAuthClient: SupabaseClient | null = null;
let supabaseAuthCacheKey = '';

function getSupabaseAuthVerifier(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const publishableKey = getSupabasePublishableKey();
  if (
    !isValidHttpUrl(url) ||
    !publishableKey ||
    looksLikePrivateSecret(publishableKey)
  ) {
    return null;
  }
  const cacheKey = `${url}::${publishableKey.slice(0, 12)}:${publishableKey.length}`;
  if (!supabaseAuthClient || supabaseAuthCacheKey !== cacheKey) {
    supabaseAuthClient = createClient(url, publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    supabaseAuthCacheKey = cacheKey;
  }
  return supabaseAuthClient;
}

// Server-only lazy Supabase admin client (uses SUPABASE_SECRET_KEY)
let supabaseAdminClient: SupabaseClient | null = null;
let supabaseAdminCacheKey = '';

function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  if (!isValidHttpUrl(url) || !secretKey || looksLikePublicKey(secretKey)) {
    return null;
  }
  const cacheKey = `${url}::${secretKey.slice(0, 12)}:${secretKey.length}`;
  if (!supabaseAdminClient || supabaseAdminCacheKey !== cacheKey) {
    supabaseAdminClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    supabaseAdminCacheKey = cacheKey;
  }
  return supabaseAdminClient;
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
  // Enforce exactly one active service per account.
  return unique.length > 0 ? [unique[0]] : ['siwes'];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/* --------------------------------------------------------------------------
   Supabase Bearer JWT Auth Middleware (Server-side verification)
   -------------------------------------------------------------------------- */
type VerifiedAuthUser = {
  id: string;
  email: string;
  emailConfirmed: boolean;
  fullName: string;
  username: string;
  avatarUrl: string;
};

type AuthenticatedRequest = Request & {
  authUser?: VerifiedAuthUser;
};

async function requireSupabaseSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authVerifier = getSupabaseAuthVerifier();
  if (!authVerifier) {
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
    const {data, error} = await authVerifier.auth.getUser(token);
    const user = data?.user;
    if (error || !user || typeof user.id !== 'string' || !user.id.trim()) {
      res.status(401).json({error: 'Invalid or expired authentication token.'});
      return;
    }

    const meta = isPlainObject(user.user_metadata) ? user.user_metadata : {};
    const email = cleanText(user.email, 254);
    const fullName =
      cleanText(meta.full_name, 140) ||
      cleanText(meta.name, 140) ||
      cleanText(meta.username, 80) ||
      (email ? email.split('@')[0] : 'Student');
    const username = cleanText(meta.username, 80);
    const rawAvatar =
      typeof meta.avatar_url === 'string'
        ? meta.avatar_url
        : typeof meta.picture === 'string'
          ? meta.picture
          : '';
    const avatarUrl =
      rawAvatar && isValidHttpUrl(rawAvatar) ? rawAvatar.trim().slice(0, 1000) : '';

    req.authUser = {
      id: user.id,
      email,
      emailConfirmed: Boolean(user.email_confirmed_at),
      fullName,
      username,
      avatarUrl,
    };
    next();
  } catch {
    res.status(401).json({error: 'Invalid or expired authentication token.'});
  }
}

/* --------------------------------------------------------------------------
   Legacy Profile Linking Helper (non-destructive, verified email only)
   -------------------------------------------------------------------------- */
async function findAndLinkLegacyProfile(
  supabaseAdmin: SupabaseClient,
  authUser: VerifiedAuthUser,
): Promise<Record<string, unknown> | null> {
  if (!authUser.emailConfirmed || !authUser.email) {
    return null;
  }

  const {data: legacyRows, error: lookupErr} = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .is('user_id', null)
    .ilike('email', escapeLikePattern(authUser.email))
    .limit(2);

  // Only link automatically if there is a single unambiguous unlinked record.
  if (lookupErr || !Array.isArray(legacyRows) || legacyRows.length !== 1) {
    return null;
  }

  const matchEmail = cleanText(legacyRows[0].email, 254);
  if (!matchEmail || matchEmail.toLowerCase() !== authUser.email.toLowerCase()) {
    return null;
  }

  const updateFields: Record<string, unknown> = {
    user_id: authUser.id,
    updated_at: new Date().toISOString(),
  };
  if (!legacyRows[0].avatar_url && authUser.avatarUrl) {
    updateFields.avatar_url = authUser.avatarUrl;
  }

  const {data: linked, error: linkErr} = await supabaseAdmin
    .from('profiles')
    .update(updateFields)
    .is('user_id', null)
    .ilike('email', escapeLikePattern(authUser.email))
    .select(PROFILE_COLUMNS)
    .maybeSingle();

  if (linkErr) {
    return null;
  }
  return (linked as Record<string, unknown> | null) || null;
}

/* --------------------------------------------------------------------------
   Shared Express API Application (used by both local server.ts and Vercel api/)
   -------------------------------------------------------------------------- */
export function createApiApp(): express.Express {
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

  // Standard JSON parser for all API routes
  app.use(express.json({limit: '256kb'}));

  // ------------------------------------------------------------------------
  // 1. Public Runtime Config (ONLY publishable/public keys — NEVER secrets)
  // ------------------------------------------------------------------------
  app.get('/api/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(getPublicConfig());
  });

  // ------------------------------------------------------------------------
  // 2. Authenticated User Profile Endpoints (Supabase Auth JWT verified)
  // ------------------------------------------------------------------------
  app.get('/api/me', requireSupabaseSession, async (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = req.authUser;
    if (!authUser) {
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
        .select(PROFILE_COLUMNS)
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error) {
        res.status(500).json({error: 'Could not load profile.'});
        return;
      }

      let profile = data as Record<string, unknown> | null;
      if (!profile) {
        profile = await findAndLinkLegacyProfile(supabaseAdmin, authUser);
      }

      res.status(200).json({profile: profile || null});
    } catch {
      res.status(500).json({error: 'Could not load profile.'});
    }
  });

  app.post(
    '/api/profile/sync',
    requireSupabaseSession,
    async (req: AuthenticatedRequest, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = req.authUser;
      if (!authUser) {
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
      // Never accept user_id, role, email, or privilege flags from the client.
      const safeRow: Record<string, unknown> = {
        user_id: authUser.id,
        updated_at: new Date().toISOString(),
      };

      if (authUser.email) {
        safeRow.email = authUser.email;
      }
      if (authUser.avatarUrl) {
        safeRow.avatar_url = authUser.avatarUrl;
      }

      if (typeof body.full_name === 'string') {
        const cleanedFullName = cleanText(body.full_name, 140);
        if (cleanedFullName) safeRow.full_name = cleanedFullName;
      }
      if (typeof body.username === 'string') {
        safeRow.username = cleanText(body.username, 80) || null;
      }
      if (typeof body.institution === 'string') {
        safeRow.institution = cleanText(body.institution, 180) || null;
      }
      if (typeof body.institution_type === 'string') {
        safeRow.institution_type = cleanText(body.institution_type, 80) || null;
      }
      if (typeof body.department === 'string') {
        safeRow.department = cleanText(body.department, 140) || null;
      }
      if (typeof body.level === 'string') {
        safeRow.level = cleanText(body.level, 60) || null;
      }
      if (typeof body.matric_id === 'string') {
        safeRow.matric_id = cleanText(body.matric_id, 80) || null;
      }
      if (Array.isArray(body.services)) {
        safeRow.services = cleanServices(body.services);
      }
      if (isPlainObject(body.service_setup)) {
        safeRow.service_setup = body.service_setup;
      }
      if (isPlainObject(body.settings)) {
        safeRow.settings = body.settings;
      }

      try {
        let {data: existing, error: fetchErr} = await supabaseAdmin
          .from('profiles')
          .select('user_id, full_name, avatar_url, settings, service_setup, services')
          .eq('user_id', authUser.id)
          .maybeSingle();

        if (fetchErr) {
          res.status(500).json({error: 'Could not verify existing profile.'});
          return;
        }

        if (!existing) {
          const linked = await findAndLinkLegacyProfile(supabaseAdmin, authUser);
          if (linked) {
            existing = {
              user_id: String(linked.user_id || authUser.id),
              full_name: typeof linked.full_name === 'string' ? linked.full_name : '',
              avatar_url: typeof linked.avatar_url === 'string' ? linked.avatar_url : null,
              settings: isPlainObject(linked.settings) ? linked.settings : {},
              service_setup: isPlainObject(linked.service_setup) ? linked.service_setup : {},
              services: Array.isArray(linked.services) ? linked.services : [],
            };
          }
        }

        if (!existing) {
          safeRow.role = 'student';
          if (!safeRow.full_name) {
            safeRow.full_name = authUser.fullName || 'Student';
          }
        } else {
          if (existing.avatar_url && safeRow.avatar_url) {
            delete safeRow.avatar_url;
          }
          // Preserve existing settings keys (e.g. onboardingCompleted) on partial updates.
          if (isPlainObject(safeRow.settings) && isPlainObject(existing.settings)) {
            safeRow.settings = {
              ...existing.settings,
              ...(safeRow.settings as Record<string, unknown>),
            };
          }
          // Preserve legacy service_setup sub-keys (e.g. supervisorContact) when updating a service.
          if (isPlainObject(safeRow.service_setup) && isPlainObject(existing.service_setup)) {
            const mergedSetup: Record<string, unknown> = {...existing.service_setup};
            for (const [svcKey, incomingVal] of Object.entries(
              safeRow.service_setup as Record<string, unknown>,
            )) {
              const existingVal = (existing.service_setup as Record<string, unknown>)[svcKey];
              mergedSetup[svcKey] =
                isPlainObject(existingVal) && isPlainObject(incomingVal)
                  ? {...existingVal, ...incomingVal}
                  : incomingVal;
            }
            safeRow.service_setup = mergedSetup;
          }
        }

        const {data, error} = await supabaseAdmin
          .from('profiles')
          .upsert(safeRow, {onConflict: 'user_id'})
          .select(PROFILE_COLUMNS)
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

  // Self-service account deletion (requires server-side SUPABASE_SECRET_KEY)
  app.delete(
    '/api/account',
    requireSupabaseSession,
    async (req: AuthenticatedRequest, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = req.authUser;
      if (!authUser) {
        res.status(401).json({error: 'Authentication required.'});
        return;
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        res.status(503).json({
          error: 'Account deletion service is not configured yet.',
        });
        return;
      }

      try {
        const {error: dbErr} = await supabaseAdmin
          .from('profiles')
          .delete()
          .eq('user_id', authUser.id);
        if (dbErr) {
          res.status(500).json({error: 'Could not remove account records.'});
          return;
        }

        const {error: authErr} = await supabaseAdmin.auth.admin.deleteUser(authUser.id);
        if (authErr) {
          res.status(500).json({error: 'Could not delete authentication account.'});
          return;
        }

        res.status(200).json({deleted: true});
      } catch {
        res.status(500).json({error: 'Could not complete account deletion.'});
      }
    },
  );

  // Reject unknown API routes with JSON 404 (never fall through to HTML)
  app.use('/api', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({error: 'API endpoint not found.'});
  });

  return app;
}
