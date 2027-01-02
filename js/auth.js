/**
 * KOLEVO Authentication Module — Supabase Auth
 * Pure Vanilla JavaScript (no frameworks, no build-time secrets).
 *
 * Authentication & Database provider: standalone KOLEVO Supabase project.
 * Supports Email/Password sign-up & sign-in, Google OAuth, email verification
 * (6-digit OTP only for signup), resend verification, password reset & update,
 * persistent sessions, and authenticated API calls via Supabase Bearer JWTs.
 *
 * IMPORTANT SECURITY NOTES:
 * - Only PUBLIC browser keys belong in this file (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
 * - NEVER put `SUPABASE_SECRET_KEY`, `service_role`, or any private secret in frontend code.
 */
(function() {
    "use strict";

    const PLACEHOLDER_PREFIX = "REPLACE_WITH_";

    const DEFAULT_CONFIG = {
        // Public Supabase Project URL (e.g. "https://<project-ref>.supabase.co")
        SUPABASE_URL: "REPLACE_WITH_SUPABASE_PROJECT_URL",
        // Public Supabase Publishable (or anon) key — NEVER a service_role or secret key
        SUPABASE_PUBLISHABLE_KEY: "REPLACE_WITH_SUPABASE_PUBLISHABLE_KEY",
        // Public Google OAuth 2.0 Web Client ID (ends in .apps.googleusercontent.com — NEVER the Client Secret)
        GOOGLE_CLIENT_ID: "REPLACE_WITH_GOOGLE_OAUTH_WEB_CLIENT_ID",
        // Local/production app routes (resolved dynamically against current origin)
        LOGIN_PATH: "./login.html",
        REGISTER_PATH: "./register.html",
        APP_PATH: "./app.html",
    };

    // Optional override via global object set before loading this script
    const runtimeConfig = Object.assign({},
        DEFAULT_CONFIG,
        typeof window.KOLEVO_AUTH_CONFIG === "object" && window.KOLEVO_AUTH_CONFIG ?
        window.KOLEVO_AUTH_CONFIG : {}
    );
    if (
        typeof runtimeConfig.googleClientId === "string" &&
        runtimeConfig.googleClientId.trim() &&
        isPlaceholder(runtimeConfig.GOOGLE_CLIENT_ID)
    ) {
        runtimeConfig.GOOGLE_CLIENT_ID = runtimeConfig.googleClientId.trim();
    }

    const SUPABASE_SDK_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
    const GOOGLE_GIS_CDN = "https://accounts.google.com/gsi/client";
    const RECOVERY_FLAG_KEY = "kolevo_password_recovery_pending";

    let initPromise = null;
    let supabaseClient = null;
    let supabaseLoadPromise = null;
    let googleGisLoadPromise = null;
    let activeGoogleRawNonce = "";
    let activeGoogleContext = null;
    let googleSignInBusy = false;
    let currentSession = null;
    let authSubscription = null;
    let recoveryDetected = false;
    let lastInitError = null;
    const authListeners = [];

    /* ------------------------------------------------------------------------
       Validation & Safe Helpers
       ------------------------------------------------------------------------ */
    function isPlaceholder(value) {
        const str = String(value || "").trim();
        return (!str ||
            str.startsWith(PLACEHOLDER_PREFIX) ||
            str === "YOUR_SUPABASE_URL" ||
            str === "YOUR_SUPABASE_PUBLISHABLE_KEY"
        );
    }

    function looksLikeSecretKey(value) {
        const str = String(value || "").trim();
        return (
            /^sb_secret_/i.test(str) ||
            /service_role/i.test(str) ||
            /^sk_(test|live)_/i.test(str) ||
            /^whsec_/i.test(str) ||
            /^GOCSPX-/i.test(str)
        );
    }

    function isValidGoogleClientId(value) {
        const str = String(value || "").trim();
        if (!str || isPlaceholder(str) || looksLikeSecretKey(str)) return false;
        return /^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/i.test(str);
    }

    function assertNoSecretsInConfig() {
        const checks = [
            ["SUPABASE_URL", runtimeConfig.SUPABASE_URL],
            ["SUPABASE_PUBLISHABLE_KEY", runtimeConfig.SUPABASE_PUBLISHABLE_KEY],
            ["GOOGLE_CLIENT_ID", runtimeConfig.GOOGLE_CLIENT_ID],
            ["googleClientId", runtimeConfig.googleClientId],
        ];
        for (let i = 0; i < checks.length; i++) {
            const name = checks[i][0];
            const val = checks[i][1];
            if (looksLikeSecretKey(val)) {
                throw new Error(
                    "Unsafe secret key detected in " +
                    name +
                    ". Remove it immediately and use only public browser keys in frontend files."
                );
            }
        }
    }

    function isValidHttpUrl(url) {
        try {
            const parsed = new URL(String(url || "").trim());
            return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch (_err) {
            return false;
        }
    }

    function sanitizeImageUrl(url) {
        const str = String(url || "").trim();
        if (!str) return "";
        try {
            const parsed = new URL(str);
            if (parsed.protocol === "https:" || parsed.protocol === "http:") {
                return parsed.href;
            }
            return "";
        } catch (_err) {
            return "";
        }
    }

    function isSupabaseConfigured() {
        const url = String(runtimeConfig.SUPABASE_URL || "").trim();
        const key = String(runtimeConfig.SUPABASE_PUBLISHABLE_KEY || "").trim();
        if (isPlaceholder(url) || isPlaceholder(key) || looksLikeSecretKey(key)) return false;
        return isValidHttpUrl(url);
    }

    function getGoogleClientId() {
        const raw =
            typeof runtimeConfig.googleClientId === "string" && runtimeConfig.googleClientId.trim() ?
            runtimeConfig.googleClientId.trim() :
            String(runtimeConfig.GOOGLE_CLIENT_ID || "").trim();
        return isValidGoogleClientId(raw) ? raw : "";
    }

    function isGoogleConfigured() {
        return Boolean(getGoogleClientId());
    }

    function getConfigStatus() {
        const missing = [];
        if (!isSupabaseConfigured()) {
            if (isPlaceholder(runtimeConfig.SUPABASE_URL) || !isValidHttpUrl(runtimeConfig.SUPABASE_URL)) {
                missing.push("SUPABASE_URL");
            }
            if (isPlaceholder(runtimeConfig.SUPABASE_PUBLISHABLE_KEY)) {
                missing.push("SUPABASE_PUBLISHABLE_KEY");
            }
        }
        const clientId = getGoogleClientId();
        if (!clientId) {
            missing.push("googleClientId");
        }
        return {
            supabaseConfigured: isSupabaseConfigured(),
            supabaseReady: Boolean(supabaseClient),
            googleConfigured: Boolean(clientId),
            googleClientId: clientId,
            missing: missing,
            error: lastInitError,
        };
    }

    function loadScriptOnce(src, existingSelector, options) {
        const opts = options || {};
        const crossOriginMode = typeof opts.crossOrigin === "string" && opts.crossOrigin ? opts.crossOrigin : "";
        const timeoutMs = typeof opts.timeoutMs === "number" && opts.timeoutMs > 0 ? opts.timeoutMs : 15000;

        return new Promise(function(resolve, reject) {
            let settled = false;
            let timerId = null;

            function finishOk(el) {
                if (settled) return;
                settled = true;
                if (timerId !== null) clearTimeout(timerId);
                if (el) el.setAttribute("data-loaded", "true");
                resolve();
            }

            function finishErr(el, message) {
                if (settled) return;
                settled = true;
                if (timerId !== null) clearTimeout(timerId);
                if (el && el.getAttribute("data-loaded") !== "true" && el.parentNode) {
                    el.parentNode.removeChild(el);
                }
                reject(new Error(message));
            }

            const existing = existingSelector ? document.querySelector(existingSelector) : null;
            if (existing) {
                if (existing.getAttribute("data-loaded") === "true") {
                    resolve();
                    return;
                }
                if (existing.getAttribute("data-failed") === "true") {
                    if (existing.parentNode) existing.parentNode.removeChild(existing);
                } else {
                    timerId = setTimeout(function() {
                        existing.setAttribute("data-failed", "true");
                        finishErr(existing, "Timed out loading script from " + src);
                    }, timeoutMs);
                    existing.addEventListener("load", function() { finishOk(existing); }, { once: true });
                    existing.addEventListener("error", function() {
                        existing.setAttribute("data-failed", "true");
                        finishErr(existing, "Could not load script from " + src);
                    }, { once: true });
                    return;
                }
            }

            const script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.defer = true;
            if (crossOriginMode) {
                script.crossOrigin = crossOriginMode;
            }
            timerId = setTimeout(function() {
                script.setAttribute("data-failed", "true");
                finishErr(script, "Timed out loading script from " + src);
            }, timeoutMs);
            script.addEventListener("load", function() {
                finishOk(script);
            }, { once: true });
            script.addEventListener("error", function() {
                script.setAttribute("data-failed", "true");
                finishErr(script, "Could not load script from " + src);
            }, { once: true });
            document.head.appendChild(script);
        });
    }

    function formatAuthError(err) {
        if (!err) return "Authentication failed. Please try again.";
        const raw = String(err.message || err.error_description || err.error || "").trim();
        if (!raw) return "Authentication failed. Please try again.";
        if (/awaiting account deletion|currently being processed/i.test(raw)) {
            return "Your account deletion request is currently being processed. Please contact KOLEVO support if you need assistance.";
        }
        if (/invalid login credentials/i.test(raw)) {
            return "Incorrect email or password. If you previously deleted this account, create a new account.";
        }
        if (/email not confirmed/i.test(raw)) {
            return "Your email address has not been verified yet. Check your inbox or request a new verification email.";
        }
        if (/user already registered/i.test(raw)) {
            return "An account with this email address already exists. Try signing in instead.";
        }
        if (/password should be at least/i.test(raw)) {
            return raw;
        }
        if (/otp.*expired|token has expired|invalid.*token/i.test(raw)) {
            return "That verification code is invalid or expired. Request a new one and try again.";
        }
        if (/nonce/i.test(raw)) {
            return "Google sign-in security check could not be verified. Please click the Google button to try again.";
        }
        if (/origin_mismatch|invalid_client|unauthorized_client/i.test(raw)) {
            return "Google sign-in is not authorized for this domain yet. Verify GOOGLE_CLIENT_ID and Authorized JavaScript Origins.";
        }
        if (/popup_closed|cancelled|canceled|dismissed/i.test(raw)) {
            return "Google sign-in was cancelled. Click the button again whenever you're ready.";
        }
        if (/passed nonce.*invalid|id token.*invalid|bad id token/i.test(raw)) {
            return "Your Google sign-in token could not be verified. Please try signing in again.";
        }
        return raw;
    }

    function absoluteUrl(relativeOrAbsolute) {
        return new URL(relativeOrAbsolute, window.location.href).href;
    }

    function withQueryParam(rawUrl, key, value) {
        const parsed = new URL(rawUrl, window.location.href);
        parsed.searchParams.set(key, value);
        return parsed.href;
    }

    function clearLegacyLocalSessionMarkers() {
        try {
            localStorage.removeItem("kolevo_demo_session_v2");
            sessionStorage.removeItem("kolevo_demo_session_v2");
            sessionStorage.removeItem(RECOVERY_FLAG_KEY);
        } catch (_err) { /* ignore storage errors */ }
    }

    function markRecoveryPending(pending) {
        recoveryDetected = Boolean(pending);
        try {
            if (pending) sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
            else sessionStorage.removeItem(RECOVERY_FLAG_KEY);
        } catch (_err) { /* ignore */ }
    }

    function isPasswordRecoveryPending() {
        if (recoveryDetected) return true;
        try {
            return sessionStorage.getItem(RECOVERY_FLAG_KEY) === "1";
        } catch (_err) {
            return false;
        }
    }

    function emitAuthChange(event, session) {
        for (let i = 0; i < authListeners.length; i++) {
            try {
                authListeners[i](event, session, getCurrentUser());
            } catch (_err) { /* ignore listener errors */ }
        }
    }

    function onAuthStateChange(listener) {
        if (typeof listener !== "function") return function() {};
        authListeners.push(listener);
        return function() {
            const idx = authListeners.indexOf(listener);
            if (idx !== -1) authListeners.splice(idx, 1);
        };
    }

    function mapSupabaseUser(u) {
        if (!u || !u.id) return null;
        const meta = u.user_metadata && typeof u.user_metadata === "object" ? u.user_metadata : {};
        const appMeta = u.app_metadata && typeof u.app_metadata === "object" ? u.app_metadata : {};
        const email = String(u.email || "").trim();
        const fullName =
            String(meta.full_name || meta.name || "").trim() ||
            (email ? email.split("@")[0] : "Student");
        const avatarUrl = sanitizeImageUrl(meta.avatar_url || meta.picture || "");
        const providers = Array.isArray(appMeta.providers) ?
            appMeta.providers.slice() :
            appMeta.provider ? [String(appMeta.provider)] : [];

        return {
            id: u.id,
            fullName: fullName,
            firstName: fullName.split(/\s+/)[0] || "Student",
            lastName: fullName.split(/\s+/).slice(1).join(" "),
            email: email,
            emailConfirmed: Boolean(u.email_confirmed_at),
            imageUrl: avatarUrl,
            providers: providers,
            metadata: meta,
            createdAt: u.created_at || "",
        };
    }

    /* ------------------------------------------------------------------------
       Same-Origin Public Config Hydration (fetches ONLY publishable keys)
       ------------------------------------------------------------------------ */
    async function hydratePublicConfigFromServer(forceRetry) {
        const hasSupportMeta = typeof runtimeConfig.SUPPORT_EMAIL === "string" && runtimeConfig.SUPPORT_EMAIL.trim();
        if (!forceRetry && isSupabaseConfigured() && isGoogleConfigured() && hasSupportMeta) return;
        try {
            const res = await fetch("/api/config", {
                method: "GET",
                headers: { Accept: "application/json" },
                cache: "no-store",
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!data || typeof data !== "object") return;

            if (!isSupabaseConfigured()) {
                if (typeof data.supabaseUrl === "string") {
                    const url = data.supabaseUrl.trim();
                    if (isValidHttpUrl(url)) runtimeConfig.SUPABASE_URL = url;
                }
                if (typeof data.supabasePublishableKey === "string") {
                    const spk = data.supabasePublishableKey.trim();
                    if (spk && !looksLikeSecretKey(spk)) runtimeConfig.SUPABASE_PUBLISHABLE_KEY = spk;
                }
            }
            if (!isGoogleConfigured() && typeof data.googleClientId === "string") {
                const clientId = data.googleClientId.trim();
                if (isValidGoogleClientId(clientId)) {
                    runtimeConfig.GOOGLE_CLIENT_ID = clientId;
                    runtimeConfig.googleClientId = clientId;
                }
            }
            if (typeof data.supportEmail === "string" && data.supportEmail.trim()) {
                runtimeConfig.SUPPORT_EMAIL = data.supportEmail.trim();
            }
            if (typeof data.supportWhatsappNumber === "string" && data.supportWhatsappNumber.trim()) {
                let digits = data.supportWhatsappNumber.replace(/\D/g, "");
                if (digits.length === 11 && digits.startsWith("0")) digits = "234" + digits.slice(1);
                runtimeConfig.SUPPORT_WHATSAPP_NUMBER = digits || "2348155887584";
            } else if (!runtimeConfig.SUPPORT_WHATSAPP_NUMBER) {
                runtimeConfig.SUPPORT_WHATSAPP_NUMBER = "2348155887584";
            }
        } catch (_err) {
            // Static-only hosting without /api/config leaves existing values intact cleanly.
        }
    }

    /* ------------------------------------------------------------------------
       Supabase SDK Bootstrap & Persistent Auth Session
       ------------------------------------------------------------------------ */
    async function loadSupabaseSdk() {
        if (window.supabase && typeof window.supabase.createClient === "function") {
            return window.supabase;
        }
        if (!supabaseLoadPromise) {
            supabaseLoadPromise = loadScriptOnce(
                SUPABASE_SDK_CDN,
                'script[src*="supabase-js"]', { crossOrigin: "anonymous" }
            ).then(function() {
                if (!window.supabase || typeof window.supabase.createClient !== "function") {
                    throw new Error("Supabase JS SDK loaded, but createClient is unavailable.");
                }
                return window.supabase;
            });
        }
        return supabaseLoadPromise;
    }

    function detectUrlRecoveryHint() {
        try {
            const search = new URLSearchParams(window.location.search);
            if (search.get("auth") === "recovery" || search.get("type") === "recovery") {
                return true;
            }
            const hashStr = window.location.hash ? window.location.hash.replace(/^#/, "") : "";
            if (hashStr) {
                const hashParams = new URLSearchParams(hashStr);
                if (hashParams.get("type") === "recovery") {
                    return true;
                }
            }
        } catch (_err) { /* ignore URL parse issues */ }
        return false;
    }

    function init() {
        if (initPromise) return initPromise;

        initPromise = (async function() {
            lastInitError = null;
            assertNoSecretsInConfig();
            await hydratePublicConfigFromServer();
            assertNoSecretsInConfig();

            if (!isSupabaseConfigured()) {
                return getConfigStatus();
            }

            if (detectUrlRecoveryHint()) {
                markRecoveryPending(true);
            }

            const sdk = await loadSupabaseSdk();
            if (!supabaseClient) {
                supabaseClient = sdk.createClient(
                    String(runtimeConfig.SUPABASE_URL).trim(),
                    String(runtimeConfig.SUPABASE_PUBLISHABLE_KEY).trim(), {
                        auth: {
                            persistSession: true,
                            autoRefreshToken: true,
                            detectSessionInUrl: true,
                            flowType: "pkce",
                            storage: {
                                getItem: function(key) {
                                    try { return localStorage.getItem(key); } catch (_err) { return null; }
                                },
                                setItem: function(key, value) {
                                    try { localStorage.setItem(key, value); } catch (_err) { /* storage may be unavailable */ }
                                },
                                removeItem: function(key) {
                                    try { localStorage.removeItem(key); } catch (_err) { /* ignore */ }
                                },
                            },
                        },
                    }
                );

                const listenerResult = supabaseClient.auth.onAuthStateChange(function(event, session) {
                    currentSession = session || null;
                    if (event === "PASSWORD_RECOVERY") {
                        markRecoveryPending(true);
                    } else if (event === "SIGNED_OUT") {
                        markRecoveryPending(false);
                    }
                    emitAuthChange(event, currentSession);
                });
                authSubscription =
                    listenerResult && listenerResult.data ? listenerResult.data.subscription : null;
            }

            const sessionRes = await supabaseClient.auth.getSession();
            if (sessionRes.error) {
                lastInitError = formatAuthError(sessionRes.error);
            } else {
                currentSession = sessionRes.data ? sessionRes.data.session : null;
            }

            return getConfigStatus();
        })().catch(function(err) {
            lastInitError = formatAuthError(err);
            return getConfigStatus();
        });

        return initPromise;
    }

    async function getSupabaseClient() {
        await init();
        if (!isSupabaseConfigured()) {
            throw new Error(
                "Supabase Auth is not configured yet. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY."
            );
        }
        if (!supabaseClient) {
            throw new Error(lastInitError || "Supabase Auth failed to initialize.");
        }
        return supabaseClient;
    }

    function requireSupabaseReady() {
        if (!isSupabaseConfigured()) {
            throw new Error(
                "Supabase Auth is not configured yet. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in your environment."
            );
        }
        if (!supabaseClient) {
            throw new Error(
                lastInitError || "Supabase Auth failed to initialize. Check your Supabase URL and publishable key."
            );
        }
    }

    function isAuthenticated() {
        return Boolean(currentSession && currentSession.user && currentSession.access_token);
    }

    function getCurrentUser() {
        if (!isAuthenticated()) return null;
        return mapSupabaseUser(currentSession.user);
    }

    async function getSessionToken() {
        await init();
        if (!supabaseClient) return null;
        const res = await supabaseClient.auth.getSession();
        if (res.error) return null;
        currentSession = res.data ? res.data.session : null;
        return currentSession && currentSession.access_token ? currentSession.access_token : null;
    }

    /* ------------------------------------------------------------------------
       Auth Callback & Route Guard Helpers
       ------------------------------------------------------------------------ */
    function stripAuthParamsFromUrl() {
        try {
            const url = new URL(window.location.href);
            const keys = ["code", "error", "error_code", "error_description", "auth", "type"];
            let changed = false;
            for (let i = 0; i < keys.length; i++) {
                if (url.searchParams.has(keys[i])) {
                    url.searchParams.delete(keys[i]);
                    changed = true;
                }
            }
            if (url.hash && /access_token=|refresh_token=|error_description=|type=recovery/.test(url.hash)) {
                url.hash = "";
                changed = true;
            }
            if (changed) {
                window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
            }
        } catch (_err) { /* ignore history errors */ }
    }

    async function handleRedirectCallbackIfPresent() {
        await init();
        if (!supabaseClient) return { handled: false };

        const search = new URLSearchParams(window.location.search);
        const hashStr = window.location.hash ? window.location.hash.replace(/^#/, "") : "";
        const hashParams = new URLSearchParams(hashStr);

        const errDesc = search.get("error_description") || hashParams.get("error_description");
        const errCode = search.get("error") || hashParams.get("error");
        if (errDesc || errCode) {
            stripAuthParamsFromUrl();
            throw new Error(errDesc || errCode || "Authentication could not be completed.");
        }

        const isRecovery =
            search.get("auth") === "recovery" ||
            search.get("type") === "recovery" ||
            hashParams.get("type") === "recovery" ||
            isPasswordRecoveryPending();

        const code = search.get("code");
        let exchanged = false;
        if (code) {
            // With detectSessionInUrl: true, supabase-js may already have exchanged the code.
            const existing = await supabaseClient.auth.getSession();
            if (existing.data && existing.data.session) {
                currentSession = existing.data.session;
                exchanged = true;
            } else {
                const res = await supabaseClient.auth.exchangeCodeForSession(code);
                if (res.error) {
                    stripAuthParamsFromUrl();
                    throw res.error;
                }
                currentSession = res.data ? res.data.session : null;
                exchanged = true;
            }
        }

        const hasHashTokens = Boolean(hashParams.get("access_token") || hashParams.get("refresh_token"));
        if (hasHashTokens || isRecovery || exchanged) {
            const latest = await supabaseClient.auth.getSession();
            if (latest.data && latest.data.session) {
                currentSession = latest.data.session;
            }
            if (isRecovery) {
                markRecoveryPending(true);
            }
            stripAuthParamsFromUrl();
            return {
                handled: true,
                authenticated: isAuthenticated(),
                recovery: isRecovery,
            };
        }

        return { handled: false, authenticated: isAuthenticated(), recovery: false };
    }

    async function requireAuth(options) {
        const opts = options || {};
        const loginUrl = opts.loginUrl || runtimeConfig.LOGIN_PATH;
        const status = await init();
        if (!status.supabaseConfigured) {
            return { configured: false, authenticated: false, status: status };
        }
        if (!status.supabaseReady) {
            return { configured: true, authenticated: false, status: status, error: status.error };
        }

        // Handle email confirmation / OAuth redirects landing directly on app.html
        try {
            const cb = await handleRedirectCallbackIfPresent();
            if (cb.recovery && isAuthenticated()) {
                window.location.replace(withQueryParam(loginUrl, "auth", "recovery"));
                return { configured: true, authenticated: false, status: status, recovery: true };
            }
        } catch (err) {
            return { configured: true, authenticated: false, status: status, error: formatAuthError(err) };
        }

        const latest = await supabaseClient.auth.getSession();
        currentSession = latest.data ? latest.data.session : null;

        if (!isAuthenticated()) {
            clearLegacyLocalSessionMarkers();
            if (opts.redirect !== false) {
                window.location.replace(loginUrl);
            }
            return { configured: true, authenticated: false, status: status };
        }
        try {
            await assertAccountNotPendingDeletion();
        } catch (err) {
            if (err && err.code === "account_deletion_pending") {
                if (opts.redirect !== false) {
                    window.location.replace(withQueryParam(loginUrl, "deletion", "pending"));
                }
                return {
                    configured: true,
                    authenticated: false,
                    pendingDeletion: true,
                    referenceCode: err.referenceCode || "",
                    error: err.message,
                    status: status,
                };
            }
            // Non-blocking on transient network issues; server routes still enforce 403 ACCOUNT_DELETION_PENDING.
        }
        return { configured: true, authenticated: true, user: getCurrentUser(), status: status };
    }

    /* ------------------------------------------------------------------------
       Supabase Authentication Operations
       ------------------------------------------------------------------------ */
    async function assertAccountNotPendingDeletion() {
        if (!currentSession || !currentSession.access_token) return;
        const response = await fetch("./api/account/deletion-status", {
            method: "GET",
            headers: { Authorization: "Bearer " + currentSession.access_token, Accept: "application/json" },
            cache: "no-store",
        });
        const result = await response.json().catch(function() { return {}; });
        if (response.status === 403 && result && result.code === "ACCOUNT_DELETION_PENDING") {
            try { await supabaseClient.auth.signOut({ scope: "local" }); } catch (_err) { /* clear local session below */ }
            currentSession = null;
            const pendingError = new Error(result.error || "Your account deletion request is currently being processed. Please contact KOLEVO support if you need assistance.");
            pendingError.code = "account_deletion_pending";
            pendingError.referenceCode = result.referenceCode || "";
            throw pendingError;
        }
        if (!response.ok) {
            throw new Error(result.error || "Could not verify your account status. Please try again.");
        }
        if (result.pending) {
            try { await supabaseClient.auth.signOut({ scope: "local" }); } catch (_err) { /* clear local session below */ }
            currentSession = null;
            const pendingError = new Error(result.message || "Your account deletion request is currently being processed. Please contact KOLEVO support if you need assistance.");
            pendingError.code = "account_deletion_pending";
            pendingError.referenceCode = result.referenceCode || "";
            throw pendingError;
        }
    }

    async function signIn(params) {
        await init();
        requireSupabaseReady();

        const rawEmail = String(
            (params && (params.email || params.identifier)) || ""
        ).trim();
        const password = String((params && params.password) || "");

        if (!rawEmail || !password) {
            throw new Error("Please enter both your email address and password.");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
            throw new Error("Please enter a valid email address.");
        }

        const res = await supabaseClient.auth.signInWithPassword({
            email: rawEmail,
            password: password,
        });

        if (res.error) {
            const err = new Error(formatAuthError(res.error));
            if (/email not confirmed/i.test(String(res.error.message || ""))) {
                err.code = "email_not_confirmed";
                err.email = rawEmail;
            }
            throw err;
        }

        currentSession = res.data ? res.data.session : null;
        if (!currentSession || !currentSession.user) {
            throw new Error("Sign-in succeeded, but no active session was returned.");
        }
        await assertAccountNotPendingDeletion();
        markRecoveryPending(false);
        return { status: "complete", user: getCurrentUser() };
    }

    /* ------------------------------------------------------------------------
       Google Identity Services (GIS) + Supabase signInWithIdToken
       ------------------------------------------------------------------------ */
    function bytesToHex(bytes) {
        let out = "";
        for (let i = 0; i < bytes.length; i++) {
            out += bytes[i].toString(16).padStart(2, "0");
        }
        return out;
    }

    async function generateNoncePair() {
        const subtle =
            typeof window !== "undefined" &&
            window.crypto &&
            window.crypto.subtle &&
            typeof window.crypto.subtle.digest === "function" ?
            window.crypto.subtle :
            null;
        if (!subtle || !window.crypto.getRandomValues) {
            throw new Error(
                "Secure browser cryptography (Web Crypto API) is required for Google sign-in."
            );
        }

        const randomBytes = new Uint8Array(32);
        window.crypto.getRandomValues(randomBytes);
        const rawNonce = bytesToHex(randomBytes);

        const encoded = new TextEncoder().encode(rawNonce);
        const digest = await subtle.digest("SHA-256", encoded);
        const hashedNonce = bytesToHex(new Uint8Array(digest));

        return {
            rawNonce: rawNonce,
            hashedNonce: hashedNonce,
        };
    }

    async function loadGoogleIdentityScript() {
        if (
            window.google &&
            window.google.accounts &&
            window.google.accounts.id &&
            typeof window.google.accounts.id.initialize === "function"
        ) {
            return window.google.accounts.id;
        }
        if (!googleGisLoadPromise) {
            googleGisLoadPromise = loadScriptOnce(
                    GOOGLE_GIS_CDN,
                    'script[src*="accounts.google.com/gsi/client"]'
                )
                .then(function() {
                    if (!window.google ||
                        !window.google.accounts ||
                        !window.google.accounts.id ||
                        typeof window.google.accounts.id.initialize !== "function" ||
                        typeof window.google.accounts.id.renderButton !== "function"
                    ) {
                        throw new Error("Google Identity Services loaded, but google.accounts.id is unavailable.");
                    }
                    return window.google.accounts.id;
                })
                .catch(function(err) {
                    googleGisLoadPromise = null;
                    throw err;
                });
        }
        return googleGisLoadPromise;
    }

    function computeGoogleButtonWidth(container) {
        if (!container) return 320;
        const rectWidth = container.getBoundingClientRect ? container.getBoundingClientRect().width : 0;
        let measured = Math.floor(container.clientWidth || rectWidth || 0);
        if (!measured && container.parentElement) {
            const parentStyle = window.getComputedStyle ? window.getComputedStyle(container.parentElement) : null;
            const padLeft = parentStyle ? parseFloat(parentStyle.paddingLeft) || 0 : 0;
            const padRight = parentStyle ? parseFloat(parentStyle.paddingRight) || 0 : 0;
            measured = Math.floor((container.parentElement.clientWidth || 0) - padLeft - padRight);
        }
        return Math.max(200, Math.min(400, measured || 360));
    }

    async function ensureProfileAfterGoogleSignIn(user, getProfileDraft) {
        let existingProfile = null;
        try {
            existingProfile = await fetchProfile();
        } catch (fetchErr) {
            return { profile: null, syncWarning: formatAuthError(fetchErr) };
        }

        // Existing account / duplicate profile safeguard: preserve stored records & settings.
        if (existingProfile && typeof existingProfile === "object") {
            return { profile: existingProfile, syncWarning: null };
        }

        const draft = typeof getProfileDraft === "function" ? getProfileDraft() : null;
        const service = String((draft && (draft.service_type || draft.selectedService)) || (draft && Array.isArray(draft.services) && draft.services[0]) || "siwes").trim().toLowerCase();
        const payload = {
            service: ["siwes", "swep", "projects"].includes(service) ? service : "siwes",
            full_name: (draft && draft.full_name) || (user && user.fullName) || "",
            settings: Object.assign({ onboardingCompleted: false, serviceSelected: Boolean(draft && draft.selectedService), onboardingStep: 2 }, (draft && draft.settings) || {}),
        };
        if (draft && draft.institution) payload.institution = draft.institution;
        if (draft && draft.department) payload.department = draft.department;
        if (draft && draft.level) payload.level = draft.level;
        if (draft && draft.matric_id) payload.matric_id = draft.matric_id;
        if (draft && draft.service_setup && typeof draft.service_setup === "object") payload.service_setup = draft.service_setup;

        try {
            const synced = await syncProfile(payload);
            return { profile: synced, syncWarning: null };
        } catch (syncErr) {
            return { profile: null, syncWarning: formatAuthError(syncErr) };
        }
    }

    async function refreshGoogleIdentityNonce() {
        if (!activeGoogleContext || !isGoogleConfigured()) return;
        const ctx = activeGoogleContext;
        const gis = await loadGoogleIdentityScript();
        const pair = await generateNoncePair();
        activeGoogleRawNonce = pair.rawNonce;

        const clientId = getGoogleClientId();
        if (!clientId) return;

        gis.initialize({
            client_id: clientId,
            callback: handleGoogleCredentialResponse,
            nonce: pair.hashedNonce,
            auto_select: false,
            cancel_on_tap_outside: true,
            ux_mode: "popup",
            context: ctx.context || "signin",
            itp_support: true,
        });

        if (ctx.container) {
            ctx.container.innerHTML = "";
            gis.renderButton(ctx.container, {
                type: "standard",
                theme: ctx.theme || "outline",
                size: ctx.size || "large",
                text: ctx.text || "continue_with",
                shape: ctx.shape || "rectangular",
                logo_alignment: "left",
                width: computeGoogleButtonWidth(ctx.container),
            });
        }
    }

    async function handleGoogleCredentialResponse(response) {
        const ctx = activeGoogleContext || {};
        if (googleSignInBusy) return;

        // Immediately consume & clear the active raw nonce so it can never be reused.
        const usedRawNonce = activeGoogleRawNonce;
        activeGoogleRawNonce = "";

        if (!response || typeof response.credential !== "string" || !response.credential.trim()) {
            try {
                await refreshGoogleIdentityNonce();
            } catch (_err) { /* ignore refresh failure on cancel */ }
            if (typeof ctx.onCancel === "function") {
                ctx.onCancel();
            } else if (typeof ctx.onError === "function") {
                ctx.onError(new Error("Google sign-in was cancelled before completing."));
            }
            return;
        }

        if (!usedRawNonce) {
            try {
                await refreshGoogleIdentityNonce();
            } catch (_err) { /* ignore refresh failure */ }
            if (typeof ctx.onError === "function") {
                ctx.onError(new Error("Google sign-in nonce expired. Please click the Google button again."));
            }
            return;
        }

        googleSignInBusy = true;
        if (typeof ctx.onPending === "function") {
            ctx.onPending(true);
        }

        try {
            await init();
            requireSupabaseReady();

            const res = await supabaseClient.auth.signInWithIdToken({
                provider: "google",
                token: response.credential.trim(),
                nonce: usedRawNonce,
            });

            if (res.error) {
                throw res.error;
            }

            currentSession = res.data ? res.data.session : null;
            if (!currentSession || !currentSession.user) {
                throw new Error("Google sign-in succeeded, but no active Supabase session was created.");
            }

            markRecoveryPending(false);

            // Fetch authoritative authenticated user object from Supabase Auth.
            let authUser = currentSession.user;
            try {
                const userRes = await supabaseClient.auth.getUser();
                if (!userRes.error && userRes.data && userRes.data.user) {
                    authUser = userRes.data.user;
                }
            } catch (_userErr) {
                // Retain currentSession.user when getUser is temporarily unavailable.
            }

            await assertAccountNotPendingDeletion();
            const mappedUser = mapSupabaseUser(authUser);
            const profileResult = await ensureProfileAfterGoogleSignIn(mappedUser, ctx.getProfileDraft);

            if (typeof ctx.onSuccess === "function") {
                await ctx.onSuccess(mappedUser, profileResult.profile, profileResult.syncWarning);
            }
        } catch (err) {
            try {
                await refreshGoogleIdentityNonce();
            } catch (_refreshErr) { /* ignore secondary refresh error */ }
            if (typeof ctx.onError === "function") {
                ctx.onError(err);
            }
        } finally {
            googleSignInBusy = false;
            if (typeof ctx.onPending === "function") {
                ctx.onPending(false);
            }
        }
    }

    async function renderGoogleSignInButton(options) {
        const opts = options || {};
        const container = opts.container;
        if (!container) {
            return { rendered: false, reason: "missing_container" };
        }

        await init();
        if (!isSupabaseConfigured()) {
            return { rendered: false, reason: "missing_supabase" };
        }
        if (!supabaseClient) {
            return { rendered: false, reason: "supabase_error", error: lastInitError };
        }
        if (!isGoogleConfigured()) {
            // Recover cleanly if the initial /api/config request hit a transient cold-start error.
            await hydratePublicConfigFromServer(true);
        }
        if (!isGoogleConfigured()) {
            return { rendered: false, reason: "missing_google_client_id" };
        }

        activeGoogleContext = {
            container: container,
            context: opts.context || "signin",
            theme: opts.theme || "outline",
            size: opts.size || "large",
            text: opts.text || "continue_with",
            shape: opts.shape || "rectangular",
            getProfileDraft: typeof opts.getProfileDraft === "function" ? opts.getProfileDraft : null,
            onPending: typeof opts.onPending === "function" ? opts.onPending : null,
            onSuccess: typeof opts.onSuccess === "function" ? opts.onSuccess : null,
            onError: typeof opts.onError === "function" ? opts.onError : null,
            onCancel: typeof opts.onCancel === "function" ? opts.onCancel : null,
        };

        try {
            await refreshGoogleIdentityNonce();
            return { rendered: true, reason: null };
        } catch (err) {
            activeGoogleRawNonce = "";
            return {
                rendered: false,
                reason: "script_error",
                error: formatAuthError(err),
            };
        }
    }

    async function signInWithGoogle() {
        await init();
        requireSupabaseReady();
        if (!isGoogleConfigured()) {
            await hydratePublicConfigFromServer(true);
        }
        if (!isGoogleConfigured()) {
            throw new Error(
                "Google sign-in is unavailable because /api/config did not return a valid googleClientId."
            );
        }
        throw new Error(
            "Use the official Google Sign-In button on this page to continue with Google."
        );
    }

    async function signUp(params) {
        await init();
        requireSupabaseReady();

        const data = params || {};
        const email = String(data.email || "").trim();
        const password = String(data.password || "");
        const fullName = String(data.fullName || "").trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Please enter a valid email address.");
        }
        const meta = Object.assign({},
            data.metadata && typeof data.metadata === "object" ? data.metadata : {}, {
                full_name: fullName,
            }
        );
        delete meta.username;

        const res = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                emailRedirectTo: absoluteUrl(runtimeConfig.APP_PATH),
                data: meta,
            },
        });

        // A registered email is not silently reused for another KOLEVO registration.
        const user = res.data ? res.data.user : null;
        const duplicateEmail = Boolean(
            (res.error && /already registered|already exists|user_already_exists/i.test(String(res.error.message || ""))) ||
            (user && Array.isArray(user.identities) && user.identities.length === 0)
        );
        if (duplicateEmail) {
            throw new Error("An account with this email address already exists.");
        }
        if (res.error) throw res.error;

        currentSession = res.data ? res.data.session : null;
        if (currentSession && currentSession.user) {
            return {
                status: "complete",
                requiresVerification: false,
                email: email,
                user: getCurrentUser(),
            };
        }

        return {
            status: "needs_email_verification",
            requiresVerification: true,
            email: email,
        };
    }

    async function verifyEmailCode(paramsOrCode, optionalEmail) {
        await init();
        requireSupabaseReady();

        const isObj = paramsOrCode && typeof paramsOrCode === "object";
        const code = String(isObj ? paramsOrCode.code || "" : paramsOrCode || "").trim();
        const email = String(isObj ? paramsOrCode.email || "" : optionalEmail || "").trim();

        if (!email) throw new Error("Missing email address for verification. Try signing up or logging in again.");
        if (!/^\d{6}$/.test(code)) {
            throw new Error("Enter the six-digit verification code from your KOLEVO email.");
        }

        // Supabase verifies email signup OTPs with type: "email".
        const res = await supabaseClient.auth.verifyOtp({
            email: email,
            token: code,
            type: "email",
        });

        if (res.error) {
            throw res.error;
        }

        currentSession = res.data ? res.data.session : null;
        if (currentSession && currentSession.user) {
            return { status: "complete", user: getCurrentUser() };
        }
        return { status: "verified", user: null };
    }

    async function resendEmailVerification(email) {
        await init();
        requireSupabaseReady();

        const trimmed = String(email || "").trim();
        if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            throw new Error("Enter a valid email address to resend verification.");
        }

        const res = await supabaseClient.auth.resend({
            type: "signup",
            email: trimmed,
            options: {
                emailRedirectTo: absoluteUrl(runtimeConfig.APP_PATH),
            },
        });
        if (res.error) {
            throw res.error;
        }
        return { sent: true };
    }

    async function requestPasswordReset(email) {
        await init();
        requireSupabaseReady();

        const trimmed = String(email || "").trim();
        if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            throw new Error("Enter a valid account email address.");
        }

        const redirectTo = withQueryParam(absoluteUrl(runtimeConfig.LOGIN_PATH), "auth", "recovery");
        const res = await supabaseClient.auth.resetPasswordForEmail(trimmed, {
            redirectTo: redirectTo,
        });
        if (res.error) {
            throw res.error;
        }
        return { sent: true, email: trimmed };
    }

    async function completePasswordReset(params) {
        await init();
        requireSupabaseReady();

        const email = String((params && params.email) || "").trim();
        const code = String((params && params.code) || "").trim();
        const password = String((params && params.password) || "");

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Enter the email address associated with your KOLEVO account.");
        }
        if (!/^\d{6}$/.test(code)) {
            throw new Error("Enter the six-digit password reset code sent to your email.");
        }
        // A recovery OTP must be verified before Supabase allows the password update.
        const verifyRes = await supabaseClient.auth.verifyOtp({
            email: email,
            token: code,
            type: "recovery",
        });
        if (verifyRes.error) {
            throw verifyRes.error;
        }

        currentSession = verifyRes.data ? verifyRes.data.session : currentSession;
        if (!currentSession) {
            throw new Error("The recovery code was accepted, but no recovery session was created. Request a new code and try again.");
        }

        const updateRes = await supabaseClient.auth.updateUser({ password: password });
        if (updateRes.error) {
            throw updateRes.error;
        }

        markRecoveryPending(false);
        const latest = await supabaseClient.auth.getSession();
        currentSession = latest.data ? latest.data.session : currentSession;
        return { status: "complete", user: getCurrentUser() };
    }

    async function updatePassword(params) {
        await init();
        requireSupabaseReady();

        const currentPassword = String((params && params.currentPassword) || "");
        const newPassword = String((params && params.newPassword) || "");
        const skipCurrentCheck = Boolean(params && params.skipCurrentCheck);

        const user = getCurrentUser();
        if (!user) {
            throw new Error("You must be signed in to update your password.");
        }

        const usesEmailProvider = user.providers.indexOf("email") !== -1;
        if (!skipCurrentCheck && usesEmailProvider && currentPassword) {
            const checkRes = await supabaseClient.auth.signInWithPassword({
                email: user.email,
                password: currentPassword,
            });
            if (checkRes.error) {
                throw new Error("Current password is incorrect.");
            }
            currentSession = checkRes.data ? checkRes.data.session : currentSession;
        }

        const res = await supabaseClient.auth.updateUser({ password: newPassword });
        if (res.error) {
            throw res.error;
        }
        markRecoveryPending(false);
        return { updated: true, user: getCurrentUser() };
    }

    async function signOut(options) {
        const redirectUrl = (options && options.redirectUrl) || runtimeConfig.LOGIN_PATH;
        clearLegacyLocalSessionMarkers();
        markRecoveryPending(false);

        if (supabaseClient) {
            try {
                await supabaseClient.auth.signOut();
            } catch (_err) {
                // Proceed with redirect even if session was already invalidated remotely.
            }
        }
        currentSession = null;

        if (!options || options.redirect !== false) {
            window.location.replace(redirectUrl);
        }
    }

    /* ------------------------------------------------------------------------
       Authenticated Server API Helpers (Bearer Supabase Auth JWT)
       ------------------------------------------------------------------------ */
    function getActiveService() {
        try {
            const value = String(localStorage.getItem("kolevo_active_service_v1") || "").trim().toLowerCase();
            return ["siwes", "swep", "projects"].indexOf(value) !== -1 ? value : "siwes";
        } catch (_err) { return "siwes"; }
    }

    async function fetchProfile(service) {
        const token = await getSessionToken();
        if (!token) throw new Error("Sign in required before loading profile.");
        const selectedService = ["siwes", "swep", "projects"].indexOf(String(service || "").toLowerCase()) !== -1 ? String(service).toLowerCase() : getActiveService();
        const res = await fetch("./api/me?service=" + encodeURIComponent(selectedService), {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: "Bearer " + token,
            },
            cache: "no-store",
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            throw new Error((data && data.error) || "Could not load profile from server.");
        }
        return data.profile || null;
    }

    async function syncProfile(profilePayload) {
        const token = await getSessionToken();
        if (!token) throw new Error("Sign in required before syncing profile.");
        const payload = Object.assign({}, profilePayload || {});
        if (!["siwes", "swep", "projects"].includes(String(payload.service || "").toLowerCase())) {
            payload.service = getActiveService();
        }
        const res = await fetch("./api/profile/sync", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token,
            },
            body: JSON.stringify(payload),
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            throw new Error((data && data.error) || "Could not sync profile with server.");
        }
        return data.profile || null;
    }




    async function getAccountDeletionStatus() {
        const token = await getSessionToken();
        if (!token) return { pending: false, supportEmail: runtimeConfig.SUPPORT_EMAIL || "poakinosho@gmail.com", supportWhatsappNumber: runtimeConfig.SUPPORT_WHATSAPP_NUMBER || "" };
        const res = await fetch("./api/account/deletion-status", {
            method: "GET",
            headers: { Authorization: "Bearer " + token, Accept: "application/json" },
            cache: "no-store",
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            throw new Error((data && data.error) || "Could not check account deletion status.");
        }
        return data;
    }

    async function requestAccountDeletion(options) {
        const token = await getSessionToken();
        if (!token) throw new Error("Sign in required before submitting a deletion request.");
        const opts = options && typeof options === "object" ? options : {};
        const channel = String(opts.channel || "email").toLowerCase() === "whatsapp" ? "whatsapp" : "email";
        const reason = String(opts.reason || "").trim().slice(0, 600);
        const res = await fetch("./api/account/deletion-request", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token,
                Accept: "application/json",
            },
            body: JSON.stringify({ channel: channel, reason: reason }),
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            const err = new Error((data && data.error) || "Could not submit account deletion request.");
            if (data && data.code) err.code = data.code;
            throw err;
        }
        return data;
    }

    async function deleteAccount() {
        throw new Error("Immediate account deletion is disabled. Submit a deletion request from Settings so support can verify and process it.");
    }

    // Expose clean Supabase Auth interface on window.KOLEVO_AUTH
    window.KOLEVO_AUTH = {
        config: runtimeConfig,
        init: init,
        getConfigStatus: getConfigStatus,
        isSupabaseConfigured: isSupabaseConfigured,
        isGoogleConfigured: isGoogleConfigured,
        getGoogleClientId: getGoogleClientId,
        isAuthenticated: isAuthenticated,
        isPasswordRecoveryPending: isPasswordRecoveryPending,
        getCurrentUser: getCurrentUser,
        // Compatibility alias used by the current application workspace.
        getUser: getCurrentUser,
        getSessionToken: getSessionToken,
        getAccessToken: getSessionToken,
        getSupabaseClient: getSupabaseClient,
        onAuthStateChange: onAuthStateChange,
        handleRedirectCallbackIfPresent: handleRedirectCallbackIfPresent,
        requireAuth: requireAuth,
        signIn: signIn,
        signInWithGoogle: signInWithGoogle,
        renderGoogleSignInButton: renderGoogleSignInButton,
        generateNoncePair: generateNoncePair,
        signUp: signUp,
        verifyEmailCode: verifyEmailCode,
        resendEmailVerification: resendEmailVerification,
        requestPasswordReset: requestPasswordReset,
        completePasswordReset: completePasswordReset,
        updatePassword: updatePassword,
        signOut: signOut,
        fetchProfile: fetchProfile,
        syncProfile: syncProfile,
        getAccountDeletionStatus: getAccountDeletionStatus,
        requestAccountDeletion: requestAccountDeletion,
        deleteAccount: deleteAccount,
        formatAuthError: formatAuthError,
        sanitizeImageUrl: sanitizeImageUrl,
    };

    // Prevent unused lint warning for authSubscription lifecycle hook
    void authSubscription;
})();

