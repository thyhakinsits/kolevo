/**
 * KOLEVO Authentication Module — Supabase Auth
 * Pure Vanilla JavaScript (no frameworks, no build-time secrets).
 *
 * Authentication & Database provider: standalone KOLEVO Supabase project.
 * Supports Email/Password sign-up & sign-in, Google OAuth, email verification
 * (magic link + 6-digit OTP code), resend verification, password reset & update,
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
        // Local/production app routes (resolved dynamically against current origin)
        LOGIN_PATH: "./login.html",
        REGISTER_PATH: "./register.html",
        APP_PATH: "./app.html",
    };

    // Optional override via global object set before loading this script
    const runtimeConfig = Object.assign({},
        DEFAULT_CONFIG,
        typeof window.KOLEVO_AUTH_CONFIG === "object" && window.KOLEVO_AUTH_CONFIG ?
        window.KOLEVO_AUTH_CONFIG :
        {}
    );

    const SUPABASE_SDK_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
    const RECOVERY_FLAG_KEY = "kolevo_password_recovery_pending";

    let initPromise = null;
    let supabaseClient = null;
    let supabaseLoadPromise = null;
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
            /^whsec_/i.test(str)
        );
    }

    function assertNoSecretsInConfig() {
        const checks = [
            ["SUPABASE_URL", runtimeConfig.SUPABASE_URL],
            ["SUPABASE_PUBLISHABLE_KEY", runtimeConfig.SUPABASE_PUBLISHABLE_KEY],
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
        return {
            supabaseConfigured: isSupabaseConfigured(),
            supabaseReady: Boolean(supabaseClient),
            missing: missing,
            error: lastInitError,
        };
    }

    function loadScriptOnce(src, existingSelector) {
        return new Promise(function(resolve, reject) {
            const existing = existingSelector ? document.querySelector(existingSelector) : null;
            if (existing) {
                if (existing.getAttribute("data-loaded") === "true") {
                    resolve();
                    return;
                }
                existing.addEventListener("load", function() { resolve(); }, { once: true });
                existing.addEventListener("error", function() {
                    reject(new Error("Failed to load script: " + src));
                }, { once: true });
                return;
            }

            const script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.crossOrigin = "anonymous";
            script.addEventListener("load", function() {
                script.setAttribute("data-loaded", "true");
                resolve();
            }, { once: true });
            script.addEventListener("error", function() {
                reject(new Error("Could not load Supabase SDK from " + src));
            }, { once: true });
            document.head.appendChild(script);
        });
    }

    function formatAuthError(err) {
        if (!err) return "Authentication failed. Please try again.";
        const raw = String(err.message || err.error_description || err.error || "").trim();
        if (!raw) return "Authentication failed. Please try again.";
        if (/invalid login credentials/i.test(raw)) {
            return "Incorrect email or password. Please check your credentials and try again.";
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
            String(meta.username || "").trim() ||
            (email ? email.split("@")[0] : "Student");
        const avatarUrl = sanitizeImageUrl(meta.avatar_url || meta.picture || "");
        const providers = Array.isArray(appMeta.providers) ?
            appMeta.providers.slice() :
            appMeta.provider ?
            [String(appMeta.provider)] :
            [];

        return {
            id: u.id,
            fullName: fullName,
            firstName: fullName.split(/\s+/)[0] || "Student",
            lastName: fullName.split(/\s+/).slice(1).join(" "),
            email: email,
            emailConfirmed: Boolean(u.email_confirmed_at),
            username: String(meta.username || "").trim(),
            imageUrl: avatarUrl,
            providers: providers,
            metadata: meta,
            createdAt: u.created_at || "",
        };
    }

    /* ------------------------------------------------------------------------
       Same-Origin Public Config Hydration (fetches ONLY publishable keys)
       ------------------------------------------------------------------------ */
    async function hydratePublicConfigFromServer() {
        if (isSupabaseConfigured()) return;
        try {
            const res = await fetch("./api/config", {
                method: "GET",
                headers: { Accept: "application/json" },
                cache: "no-store",
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!data || typeof data !== "object") return;

            if (isPlaceholder(runtimeConfig.SUPABASE_URL) && typeof data.supabaseUrl === "string") {
                const url = data.supabaseUrl.trim();
                if (isValidHttpUrl(url)) runtimeConfig.SUPABASE_URL = url;
            }
            if (
                isPlaceholder(runtimeConfig.SUPABASE_PUBLISHABLE_KEY) &&
                typeof data.supabasePublishableKey === "string"
            ) {
                const spk = data.supabasePublishableKey.trim();
                if (spk && !looksLikeSecretKey(spk)) runtimeConfig.SUPABASE_PUBLISHABLE_KEY = spk;
            }
        } catch (_err) {
            // Static-only hosting without /api/config leaves placeholders intact cleanly.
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
                'script[src*="supabase-js"]'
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
        return { configured: true, authenticated: true, user: getCurrentUser(), status: status };
    }

    /* ------------------------------------------------------------------------
       Supabase Authentication Operations
       ------------------------------------------------------------------------ */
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
        markRecoveryPending(false);
        return { status: "complete", user: getCurrentUser() };
    }

    async function signInWithGoogle() {
        await init();
        requireSupabaseReady();

        const redirectTo = absoluteUrl(runtimeConfig.APP_PATH);
        const res = await supabaseClient.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: redirectTo,
                queryParams: {
                    access_type: "offline",
                    prompt: "select_account",
                },
            },
        });

        if (res.error) {
            throw res.error;
        }
        return res.data;
    }

    async function signUp(params) {
        await init();
        requireSupabaseReady();

        const data = params || {};
        const email = String(data.email || "").trim();
        const password = String(data.password || "");
        const fullName = String(data.fullName || "").trim();
        const username = String(data.username || "").trim();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Please enter a valid email address.");
        }
        if (password.length < 8) {
            throw new Error("Password must be at least 8 characters long.");
        }

        const meta = Object.assign({},
            data.metadata && typeof data.metadata === "object" ? data.metadata : {}, {
                full_name: fullName,
                username: username,
            }
        );

        const res = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                emailRedirectTo: absoluteUrl(runtimeConfig.APP_PATH),
                data: meta,
            },
        });

        if (res.error) {
            throw res.error;
        }

        // Supabase returns an empty identities array when email already exists and confirmation is enabled.
        const user = res.data ? res.data.user : null;
        if (user && Array.isArray(user.identities) && user.identities.length === 0) {
            throw new Error("An account with this email address already exists. Please sign in instead.");
        }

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

        if (!code) throw new Error("Enter the verification code sent to your email.");
        if (!email) throw new Error("Missing email address for verification. Try signing up or logging in again.");

        const res = await supabaseClient.auth.verifyOtp({
            email: email,
            token: code,
            type: "signup",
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

        if (password.length < 8) {
            throw new Error("New password must be at least 8 characters.");
        }

        if (code) {
            if (!email) throw new Error("Enter your email address along with the recovery code.");
            const verifyRes = await supabaseClient.auth.verifyOtp({
                email: email,
                token: code,
                type: "recovery",
            });
            if (verifyRes.error) {
                throw verifyRes.error;
            }
            currentSession = verifyRes.data ? verifyRes.data.session : currentSession;
        }

        const updateRes = await supabaseClient.auth.updateUser({
            password: password,
        });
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

        if (newPassword.length < 8) {
            throw new Error("New password must be at least 8 characters.");
        }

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
    async function fetchProfile() {
        const token = await getSessionToken();
        if (!token) throw new Error("Sign in required before loading profile.");
        const res = await fetch("./api/me", {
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
        const res = await fetch("./api/profile/sync", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token,
            },
            body: JSON.stringify(profilePayload || {}),
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            throw new Error((data && data.error) || "Could not sync profile with server.");
        }
        return data.profile || null;
    }

    async function deleteAccount() {
        const token = await getSessionToken();
        if (!token) throw new Error("Sign in required before deleting account.");
        const res = await fetch("./api/account", {
            method: "DELETE",
            headers: {
                Authorization: "Bearer " + token,
            },
        });
        const data = await res.json().catch(function() { return {}; });
        if (!res.ok) {
            throw new Error((data && data.error) || "Could not delete account.");
        }
        clearLegacyLocalSessionMarkers();
        if (supabaseClient) {
            try { await supabaseClient.auth.signOut({ scope: "local" }); } catch (_err) { /* ignore */ }
        }
        currentSession = null;
        return data;
    }

    // Expose clean Supabase Auth interface on window.KOLEVO_AUTH
    window.KOLEVO_AUTH = {
        config: runtimeConfig,
        init: init,
        getConfigStatus: getConfigStatus,
        isSupabaseConfigured: isSupabaseConfigured,
        isAuthenticated: isAuthenticated,
        isPasswordRecoveryPending: isPasswordRecoveryPending,
        getCurrentUser: getCurrentUser,
        getSessionToken: getSessionToken,
        getSupabaseClient: getSupabaseClient,
        onAuthStateChange: onAuthStateChange,
        handleRedirectCallbackIfPresent: handleRedirectCallbackIfPresent,
        requireAuth: requireAuth,
        signIn: signIn,
        signInWithGoogle: signInWithGoogle,
        signUp: signUp,
        verifyEmailCode: verifyEmailCode,
        resendEmailVerification: resendEmailVerification,
        requestPasswordReset: requestPasswordReset,
        completePasswordReset: completePasswordReset,
        updatePassword: updatePassword,
        signOut: signOut,
        fetchProfile: fetchProfile,
        syncProfile: syncProfile,
        deleteAccount: deleteAccount,
        formatAuthError: formatAuthError,
        sanitizeImageUrl: sanitizeImageUrl,
    };

    // Prevent unused lint warning for authSubscription lifecycle hook
    void authSubscription;
})();