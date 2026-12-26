/**
 * KOLEVO Authentication & Supabase Third-Party Auth Module
 * Pure Vanilla JavaScript (no frameworks, no build-time secrets).
 *
 * Authentication provider: Clerk (single source of truth for identity & sessions).
 * Database client: Supabase JS v2 configured with Clerk's native third-party auth
 * `accessToken` callback so every authenticated query carries a fresh Clerk JWT
 * compatible with Supabase Row Level Security (RLS). Supabase Auth is disabled.
 *
 * IMPORTANT SECURITY NOTES:
 * - Only PUBLIC browser keys belong in this file.
 * - NEVER put CLERK_SECRET_KEY, CLERK_WEBHOOK_SECRET, SUPABASE_SECRET_KEY,
 *   or any `sk_*` / `sb_secret_*` / `whsec_*` value in frontend code.
 */
(function() {
    "use strict";

    const PLACEHOLDER_PREFIX = "REPLACE_WITH_";

    const DEFAULT_CONFIG = {
        // Public Clerk publishable key (starts with "pk_test_" or "pk_live_")
        CLERK_PUBLISHABLE_KEY: "REPLACE_WITH_CLERK_PUBLISHABLE_KEY",
        // Optional: override derived Clerk Frontend API URL if using a custom proxy domain
        CLERK_FRONTEND_API_URL: "",
        // Public Supabase Project URL (e.g. "https://<project-ref>.supabase.co")
        SUPABASE_URL: "REPLACE_WITH_SUPABASE_PROJECT_URL",
        // Public Supabase Publishable (or anon) key — NEVER a service_role or secret key
        SUPABASE_PUBLISHABLE_KEY: "REPLACE_WITH_SUPABASE_PUBLISHABLE_KEY",
        // Local/production app routes (canonical production domain prevents Account Portal fallbacks)
        LOGIN_URL: "https://kolevo.vercel.app/login.html",
        REGISTER_URL: "https://kolevo.vercel.app/register.html",
        APP_URL: "https://kolevo.vercel.app/app.html",
    };

    // Optional override via global object set before loading this script
    const runtimeConfig = Object.assign({},
        DEFAULT_CONFIG,
        typeof window.KOLEVO_AUTH_CONFIG === "object" && window.KOLEVO_AUTH_CONFIG ?
        window.KOLEVO_AUTH_CONFIG : {}
    );

    const CLERK_SDK_VERSION = "6.50.6";
    const SUPABASE_SDK_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";

    let initPromise = null;
    let clerkInstance = null;
    let supabaseClient = null;
    let supabaseLoadPromise = null;
    let lastInitError = null;

    /* ------------------------------------------------------------------------
       Validation & Safe Helpers
       ------------------------------------------------------------------------ */
    function isPlaceholder(value) {
        const str = String(value || "").trim();
        return !str || str.startsWith(PLACEHOLDER_PREFIX) || str === "YOUR_CLERK_PUBLISHABLE_KEY" || str === "YOUR_SUPABASE_URL" || str === "YOUR_SUPABASE_PUBLISHABLE_KEY";
    }

    function looksLikeSecretKey(value) {
        const str = String(value || "").trim();
        return (
            /^sk_(test|live)_/i.test(str) ||
            /^sb_secret_/i.test(str) ||
            /^whsec_/i.test(str) ||
            /service_role/i.test(str)
        );
    }

    function assertNoSecretsInConfig() {
        const checks = [
            ["CLERK_PUBLISHABLE_KEY", runtimeConfig.CLERK_PUBLISHABLE_KEY],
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

    function isClerkConfigured() {
        const key = String(runtimeConfig.CLERK_PUBLISHABLE_KEY || "").trim();
        if (isPlaceholder(key) || looksLikeSecretKey(key)) return false;
        return /^pk_(test|live)_/.test(key);
    }

    function isSupabaseConfigured() {
        const url = String(runtimeConfig.SUPABASE_URL || "").trim();
        const key = String(runtimeConfig.SUPABASE_PUBLISHABLE_KEY || "").trim();
        if (isPlaceholder(url) || isPlaceholder(key) || looksLikeSecretKey(key)) return false;
        return isValidHttpUrl(url);
    }

    function getConfigStatus() {
        const missing = [];
        if (!isClerkConfigured()) missing.push("CLERK_PUBLISHABLE_KEY");
        if (!isSupabaseConfigured()) {
            if (isPlaceholder(runtimeConfig.SUPABASE_URL) || !isValidHttpUrl(runtimeConfig.SUPABASE_URL)) {
                missing.push("SUPABASE_URL");
            }
            if (isPlaceholder(runtimeConfig.SUPABASE_PUBLISHABLE_KEY)) {
                missing.push("SUPABASE_PUBLISHABLE_KEY");
            }
        }
        return {
            clerkConfigured: isClerkConfigured(),
            supabaseConfigured: isSupabaseConfigured(),
            clerkReady: Boolean(clerkInstance && clerkInstance.loaded),
            supabaseReady: Boolean(supabaseClient),
            missing: missing,
            error: lastInitError,
        };
    }

    function deriveClerkFrontendApi(publishableKey) {
        if (runtimeConfig.CLERK_FRONTEND_API_URL && isValidHttpUrl(runtimeConfig.CLERK_FRONTEND_API_URL)) {
            return String(runtimeConfig.CLERK_FRONTEND_API_URL).replace(/\/+$/, "");
        }
        const raw = String(publishableKey || "").trim();
        const match = raw.match(/^pk_(?:test|live)_(.+)$/);
        if (!match) return "";
        try {
            const b64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
            const padded = b64 + "===".slice((b64.length + 3) % 4);
            const decoded = atob(padded).replace(/\$$/, "").trim();
            if (!decoded || /[^a-zA-Z0-9.-]/.test(decoded)) return "";
            return "https://" + decoded;
        } catch (_err) {
            return "";
        }
    }

    function loadScriptOnce(src, attributes, existingSelector) {
        return new Promise(function(resolve, reject) {
            const existing = existingSelector ? document.querySelector(existingSelector) : null;
            if (existing) {
                if (existing.getAttribute("data-loaded") === "true") {
                    resolve();
                    return;
                }
                existing.addEventListener("load", function() { resolve(); }, { once: true });
                existing.addEventListener("error", function() { reject(new Error("Failed to load script: " + src)); }, { once: true });
                return;
            }

            const script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.crossOrigin = "anonymous";
            if (attributes && typeof attributes === "object") {
                Object.keys(attributes).forEach(function(attr) {
                    script.setAttribute(attr, String(attributes[attr]));
                });
            }
            script.addEventListener("load", function() {
                script.setAttribute("data-loaded", "true");
                resolve();
            }, { once: true });
            script.addEventListener("error", function() {
                reject(new Error("Could not load external SDK from " + src));
            }, { once: true });
            document.head.appendChild(script);
        });
    }

    function formatAuthError(err) {
        if (!err) return "Authentication failed. Please try again.";
        if (err.errors && Array.isArray(err.errors) && err.errors.length) {
            const first = err.errors[0];
            return String(first.longMessage || first.message || "Authentication failed. Please try again.");
        }
        if (err.message) return String(err.message);
        return "Authentication failed. Please try again.";
    }

    function splitFullName(fullName) {
        const cleaned = String(fullName || "").trim().replace(/\s+/g, " ");
        if (!cleaned) return { firstName: "", lastName: "" };
        const idx = cleaned.indexOf(" ");
        if (idx === -1) return { firstName: cleaned, lastName: "" };
        return {
            firstName: cleaned.slice(0, idx),
            lastName: cleaned.slice(idx + 1).trim(),
        };
    }

    function absoluteUrl(relativeOrAbsolute) {
        return new URL(relativeOrAbsolute, window.location.href).href;
    }

    function withQueryParam(rawUrl, key, value) {
        const parsed = new URL(rawUrl, window.location.href);
        parsed.searchParams.set(key, value);
        return parsed.href;
    }

    function getAllowedRedirectOrigins(urls) {
        const seen = {};
        const list = [];

        function add(raw) {
            try {
                const origin = new URL(raw, window.location.href).origin;
                if (origin && origin !== "null" && !seen[origin]) {
                    seen[origin] = true;
                    list.push(origin);
                }
            } catch (_err) { /* ignore invalid URL */ }
        }
        if (typeof window !== "undefined" && window.location && window.location.origin) {
            add(window.location.origin);
        }
        (urls || []).forEach(add);
        return list;
    }

    function clearLegacyLocalSessionMarkers() {
        try {
            localStorage.removeItem("kolevo_demo_session_v2");
            sessionStorage.removeItem("kolevo_demo_session_v2");
        } catch (_err) { /* ignore storage errors */ }
    }

    /* ------------------------------------------------------------------------
       Same-Origin Public Config Hydration (fetches ONLY publishable keys)
       ------------------------------------------------------------------------ */
    async function hydratePublicConfigFromServer() {
        if (isClerkConfigured() && isSupabaseConfigured()) return;
        try {
            const res = await fetch("./api/config", {
                method: "GET",
                headers: { Accept: "application/json" },
                cache: "no-store",
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!data || typeof data !== "object") return;

            if (!isClerkConfigured() && typeof data.clerkPublishableKey === "string") {
                const pk = data.clerkPublishableKey.trim();
                if (/^pk_(test|live)_/.test(pk) && !looksLikeSecretKey(pk)) {
                    runtimeConfig.CLERK_PUBLISHABLE_KEY = pk;
                }
            }
            if (isPlaceholder(runtimeConfig.SUPABASE_URL) && typeof data.supabaseUrl === "string") {
                const url = data.supabaseUrl.trim();
                if (isValidHttpUrl(url)) runtimeConfig.SUPABASE_URL = url;
            }
            if (isPlaceholder(runtimeConfig.SUPABASE_PUBLISHABLE_KEY) && typeof data.supabasePublishableKey === "string") {
                const spk = data.supabasePublishableKey.trim();
                if (spk && !looksLikeSecretKey(spk)) runtimeConfig.SUPABASE_PUBLISHABLE_KEY = spk;
            }
        } catch (_err) {
            // Static-only hosting has no /api/config; leave placeholders intact cleanly.
        }
    }

    /* ------------------------------------------------------------------------
       Clerk SDK Bootstrap
       ------------------------------------------------------------------------ */
    function init() {
        if (initPromise) return initPromise;

        initPromise = (async function() {
            lastInitError = null;
            assertNoSecretsInConfig();
            await hydratePublicConfigFromServer();
            assertNoSecretsInConfig();

            if (!isClerkConfigured()) {
                return getConfigStatus();
            }

            const publishableKey = String(runtimeConfig.CLERK_PUBLISHABLE_KEY).trim();
            const frontendApi = deriveClerkFrontendApi(publishableKey);
            if (!frontendApi) {
                throw new Error("Could not determine Clerk Frontend API URL from CLERK_PUBLISHABLE_KEY.");
            }

            const sdkUrl = frontendApi + "/npm/@clerk/clerk-js@" + CLERK_SDK_VERSION + "/dist/clerk.browser.js";
            await loadScriptOnce(
                sdkUrl, { "data-clerk-publishable-key": publishableKey },
                'script[data-clerk-publishable-key]'
            );

            if (!window.Clerk) {
                throw new Error("Clerk SDK loaded, but window.Clerk is unavailable.");
            }

            if (!window.Clerk.loaded) {
                const loginUrl = absoluteUrl(runtimeConfig.LOGIN_URL);
                const registerUrl = absoluteUrl(runtimeConfig.REGISTER_URL);
                const appUrl = absoluteUrl(runtimeConfig.APP_URL);
                await window.Clerk.load({
                    signInUrl: loginUrl,
                    signUpUrl: registerUrl,
                    signInFallbackRedirectUrl: appUrl,
                    signUpFallbackRedirectUrl: appUrl,
                    signInForceRedirectUrl: appUrl,
                    signUpForceRedirectUrl: appUrl,
                    allowedRedirectOrigins: getAllowedRedirectOrigins([loginUrl, registerUrl, appUrl]),
                });
            }

            clerkInstance = window.Clerk;
            return getConfigStatus();
        })().catch(function(err) {
            lastInitError = formatAuthError(err);
            return getConfigStatus();
        });

        return initPromise;
    }

    function getClerk() {
        return clerkInstance;
    }

    function isAuthenticated() {
        return Boolean(clerkInstance && clerkInstance.user && clerkInstance.session);
    }

    function getCurrentUser() {
        if (!isAuthenticated()) return null;
        const u = clerkInstance.user;
        const primaryEmail =
            (u.primaryEmailAddress && u.primaryEmailAddress.emailAddress) ||
            (Array.isArray(u.emailAddresses) && u.emailAddresses[0] && u.emailAddresses[0].emailAddress) ||
            "";
        const fullName =
            String(u.fullName || "").trim() || [u.firstName, u.lastName].filter(Boolean).join(" ").trim() ||
            u.username ||
            (primaryEmail ? primaryEmail.split("@")[0] : "Student");

        return {
            id: u.id,
            fullName: fullName,
            firstName: u.firstName || fullName.split(/\s+/)[0] || "Student",
            lastName: u.lastName || "",
            email: primaryEmail,
            username: u.username || "",
            imageUrl: sanitizeImageUrl(u.imageUrl),
            unsafeMetadata: u.unsafeMetadata && typeof u.unsafeMetadata === "object" ? u.unsafeMetadata : {},
        };
    }

    async function getSessionToken() {
        await init();
        if (!isAuthenticated()) return null;
        return clerkInstance.session.getToken();
    }

    /* ------------------------------------------------------------------------
       Supabase Client (Clerk Third-Party Auth — Supabase Auth Disabled)
       ------------------------------------------------------------------------ */
    async function loadSupabaseSdk() {
        if (window.supabase && typeof window.supabase.createClient === "function") {
            return window.supabase;
        }
        if (!supabaseLoadPromise) {
            supabaseLoadPromise = loadScriptOnce(
                SUPABASE_SDK_CDN, {},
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

    async function getSupabaseClient() {
        await init();
        assertNoSecretsInConfig();

        if (!isSupabaseConfigured()) {
            throw new Error(
                "Supabase is not configured yet. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in js/auth.js."
            );
        }

        if (supabaseClient) return supabaseClient;

        const sdk = await loadSupabaseSdk();
        // Native Clerk -> Supabase third-party auth integration:
        // Supabase receives the live Clerk JWT on every request for RLS evaluation.
        // Supabase Auth session storage and refresh remain explicitly disabled.
        supabaseClient = sdk.createClient(
            String(runtimeConfig.SUPABASE_URL).trim(),
            String(runtimeConfig.SUPABASE_PUBLISHABLE_KEY).trim(), {
                accessToken: async function() {
                    if (!clerkInstance || !clerkInstance.session) return null;
                    return clerkInstance.session.getToken();
                },
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                    detectSessionInUrl: false,
                },
            }
        );
        return supabaseClient;
    }

    /* ------------------------------------------------------------------------
       Clerk Authentication Operations
       ------------------------------------------------------------------------ */
    function requireClerkReady() {
        if (!isClerkConfigured()) {
            throw new Error(
                "Clerk is not configured yet. Replace CLERK_PUBLISHABLE_KEY in js/auth.js with your Clerk publishable key (pk_test_... or pk_live_...)."
            );
        }
        if (!clerkInstance) {
            throw new Error(lastInitError || "Clerk failed to initialize. Check your publishable key and allowed origins.");
        }
    }

    async function handleRedirectCallbackIfPresent() {
        await init();
        if (!clerkInstance) return { handled: false };
        const params = new URLSearchParams(window.location.search);
        if (params.get("sso") !== "callback") return { handled: false };

        const loginUrl = absoluteUrl(runtimeConfig.LOGIN_URL);
        const registerUrl = absoluteUrl(runtimeConfig.REGISTER_URL);
        const appUrl = absoluteUrl(runtimeConfig.APP_URL);

        // Explicitly supply KOLEVO routes for every v6 callback branch so Clerk never
        // falls back to the hosted Account Portal (accounts.dev).
        await clerkInstance.handleRedirectCallback({
            signInUrl: loginUrl,
            signUpUrl: registerUrl,
            signInFallbackRedirectUrl: appUrl,
            signUpFallbackRedirectUrl: appUrl,
            signInForceRedirectUrl: appUrl,
            signUpForceRedirectUrl: appUrl,
            redirectUrl: appUrl,
            continueSignUpUrl: registerUrl,
            verifyEmailAddressUrl: registerUrl,
            firstFactorUrl: loginUrl,
            secondFactorUrl: loginUrl,
            resetPasswordUrl: loginUrl,
        });
        return { handled: true, authenticated: isAuthenticated() };
    }

    async function requireAuth(options) {
        const opts = options || {};
        const loginUrl = opts.loginUrl || runtimeConfig.LOGIN_URL;
        const status = await init();
        if (!status.clerkConfigured) {
            return { configured: false, authenticated: false, status: status };
        }
        if (!status.clerkReady) {
            return { configured: true, authenticated: false, status: status, error: status.error };
        }
        if (!isAuthenticated()) {
            clearLegacyLocalSessionMarkers();
            if (opts.redirect !== false) {
                window.location.replace(loginUrl);
            }
            return { configured: true, authenticated: false, status: status };
        }
        return { configured: true, authenticated: true, user: getCurrentUser(), status: status };
    }

    async function signIn(params) {
        await init();
        requireClerkReady();

        const identifier = String((params && params.identifier) || "").trim();
        const password = String((params && params.password) || "");
        if (!identifier || !password) {
            throw new Error("Please enter both your email/username and password.");
        }

        const res = await clerkInstance.client.signIn.create({
            identifier: identifier,
            password: password,
        });

        if (res.status === "complete" && res.createdSessionId) {
            await clerkInstance.setActive({ session: res.createdSessionId });
            return { status: "complete", user: getCurrentUser() };
        }

        return { status: res.status || "incomplete", raw: res };
    }

    async function signInWithGoogle() {
        await init();
        requireClerkReady();

        const loginUrl = absoluteUrl(runtimeConfig.LOGIN_URL);
        const completeUrl = absoluteUrl(runtimeConfig.APP_URL);
        const callbackUrl = withQueryParam(loginUrl, "sso", "callback");

        await clerkInstance.client.signIn.authenticateWithRedirect({
            strategy: "oauth_google",
            redirectUrl: callbackUrl,
            redirectUrlComplete: completeUrl,
        });
    }

    async function signUp(params) {
        await init();
        requireClerkReady();

        const data = params || {};
        const names = splitFullName(data.fullName);
        const payload = {
            firstName: names.firstName,
            lastName: names.lastName,
            emailAddress: String(data.email || "").trim(),
            password: String(data.password || ""),
        };
        const username = String(data.username || "").trim();
        if (username) payload.username = username;
        if (data.unsafeMetadata && typeof data.unsafeMetadata === "object") {
            payload.unsafeMetadata = data.unsafeMetadata;
        }

        const res = await clerkInstance.client.signUp.create(payload);

        if (res.status === "complete" && res.createdSessionId) {
            return {
                status: "complete",
                createdSessionId: res.createdSessionId,
                requiresVerification: false,
            };
        }

        if (res.status === "missing_requirements") {
            const unverified = Array.isArray(res.unverifiedFields) ? res.unverifiedFields : [];
            if (unverified.indexOf("email_address") !== -1) {
                await clerkInstance.client.signUp.prepareEmailAddressVerification({
                    strategy: "email_code",
                });
                return {
                    status: "needs_email_verification",
                    requiresVerification: true,
                    email: payload.emailAddress,
                };
            }
            return {
                status: "missing_requirements",
                requiresVerification: false,
                missingFields: Array.isArray(res.missingFields) ? res.missingFields : [],
                unverifiedFields: unverified,
            };
        }

        return { status: res.status || "incomplete", requiresVerification: false };
    }

    async function verifyEmailCode(code) {
        await init();
        requireClerkReady();

        const trimmed = String(code || "").trim();
        if (!trimmed) throw new Error("Enter the verification code sent to your email.");

        const res = await clerkInstance.client.signUp.attemptEmailAddressVerification({
            code: trimmed,
        });

        if (res.status === "complete" && res.createdSessionId) {
            await clerkInstance.setActive({ session: res.createdSessionId });
            return { status: "complete", user: getCurrentUser() };
        }

        return { status: res.status || "incomplete", raw: res };
    }

    async function resendEmailCode() {
        await init();
        requireClerkReady();
        await clerkInstance.client.signUp.prepareEmailAddressVerification({
            strategy: "email_code",
        });
        return { sent: true };
    }

    async function requestPasswordReset(email) {
        await init();
        requireClerkReady();
        const trimmed = String(email || "").trim();
        if (!trimmed) throw new Error("Enter your account email address.");

        await clerkInstance.client.signIn.create({
            strategy: "reset_password_email_code",
            identifier: trimmed,
        });
        return { sent: true };
    }

    async function completePasswordReset(params) {
        await init();
        requireClerkReady();
        const code = String((params && params.code) || "").trim();
        const password = String((params && params.password) || "");
        if (!code) throw new Error("Enter the reset code from your email.");
        if (password.length < 8) throw new Error("New password must be at least 8 characters.");

        const res = await clerkInstance.client.signIn.attemptFirstFactor({
            strategy: "reset_password_email_code",
            code: code,
            password: password,
        });

        if (res.status === "complete" && res.createdSessionId) {
            await clerkInstance.setActive({ session: res.createdSessionId });
            return { status: "complete", user: getCurrentUser() };
        }
        return { status: res.status || "incomplete", raw: res };
    }

    async function signOut(options) {
        const redirectUrl = (options && options.redirectUrl) || runtimeConfig.LOGIN_URL;
        clearLegacyLocalSessionMarkers();

        if (clerkInstance && clerkInstance.session) {
            await clerkInstance.signOut({
                redirectUrl: absoluteUrl(redirectUrl),
            });
            return;
        }

        window.location.replace(redirectUrl);
    }

    /* ------------------------------------------------------------------------
       Authenticated Server API Helpers (Bearer Clerk JWT)
       ------------------------------------------------------------------------ */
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
        return data;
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
        return data;
    }

    window.KOLEVO_AUTH = {
        config: runtimeConfig,
        init: init,
        getClerk: getClerk,
        getConfigStatus: getConfigStatus,
        isClerkConfigured: isClerkConfigured,
        isSupabaseConfigured: isSupabaseConfigured,
        isAuthenticated: isAuthenticated,
        getCurrentUser: getCurrentUser,
        getSessionToken: getSessionToken,
        getSupabaseClient: getSupabaseClient,
        handleRedirectCallbackIfPresent: handleRedirectCallbackIfPresent,
        requireAuth: requireAuth,
        signIn: signIn,
        signInWithGoogle: signInWithGoogle,
        signUp: signUp,
        verifyEmailCode: verifyEmailCode,
        resendEmailCode: resendEmailCode,
        requestPasswordReset: requestPasswordReset,
        completePasswordReset: completePasswordReset,
        signOut: signOut,
        syncProfile: syncProfile,
        deleteAccount: deleteAccount,
        formatAuthError: formatAuthError,
        sanitizeImageUrl: sanitizeImageUrl,
    };
})();