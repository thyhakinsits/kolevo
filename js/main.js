/* ==========================================================================
   KOLEVO — Clean Frontend Interactions & Reusable UI Helpers
   Pure Vanilla JavaScript · Zero Frameworks · No External Auth or Backend
   ========================================================================== */

(function() {
    "use strict";

    const REDUCED_MOTION =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ------------------------------------------------------------------------
       Demonstration Data for Interactive Modular Workspace Preview
       (Purely illustrative frontend preview data — no backend connection.)
       ------------------------------------------------------------------------ */
    const WORKFLOW_PREVIEWS = {
        siwes: {
            title: "SIWES / Industrial Training",
            subtitle: "24-week placement logbook and report tracker",
            percent: 68,
            percentLabel: "Complete",
            color: "blue",
            stroke: "#2457F5",
            progressLabel: "Documented training weeks",
            progressValue: "16 of 24 weeks",
            metrics: [
                { value: "16 / 24", label: "Weeks logged" },
                { value: "2", label: "Pending drafts" },
                { value: "Ch. 3", label: "Report section" },
            ],
            items: [{
                    title: "Week 16 · Switchgear inspection and load logs",
                    meta: "Saved Fri",
                },
                {
                    title: "Supervisor feedback · Safety procedure note",
                    meta: "Reviewed",
                },
                {
                    title: "Draft chapter · Equipment used in placement",
                    meta: "In progress",
                },
            ],
        },
        swep: {
            title: "SWEP Practical Workspace",
            subtitle: "Workshop rotations, sketches, and lab entries",
            percent: 80,
            percentLabel: "Complete",
            color: "mint",
            stroke: "#0E9F6E",
            progressLabel: "Workshop rotations recorded",
            progressValue: "4 of 5 stations",
            metrics: [
                { value: "4 / 5", label: "Rotations done" },
                { value: "18", label: "Practical notes" },
                { value: "Ready", label: "Tool inventory" },
            ],
            items: [{
                    title: "Carpentry lab · Mortise and tenon joint practice",
                    meta: "Completed",
                },
                {
                    title: "Electrical bench · Series and parallel wiring test",
                    meta: "Completed",
                },
                {
                    title: "Metalwork unit · Filing tolerance checklist",
                    meta: "Due Thu",
                },
            ],
        },
        projects: {
            title: "Project Collaboration",
            subtitle: "Shared tasks, milestones, and final submission",
            percent: 54,
            percentLabel: "Complete",
            color: "coral",
            stroke: "#E5533D",
            progressLabel: "Team milestones completed",
            progressValue: "7 of 13 tasks",
            metrics: [
                { value: "5", label: "Team members" },
                { value: "7 / 13", label: "Tasks done" },
                { value: "12 days", label: "To deadline" },
            ],
            items: [{
                    title: "Literature review outline shared by Amina",
                    meta: "Updated today",
                },
                {
                    title: "Methodology draft assigned to Chidi and Tobi",
                    meta: "In progress",
                },
                {
                    title: "Survey dataset clean-up before chapter four",
                    meta: "Next up",
                },
            ],
        },
    };

    /* ------------------------------------------------------------------------
       1. Sticky Header Scroll State
       ------------------------------------------------------------------------ */
    function initHeaderScroll() {
        const header = document.querySelector(".site-header");
        if (!header) return;

        function updateHeader() {
            header.classList.toggle("is-scrolled", window.scrollY > 12);
        }

        updateHeader();
        window.addEventListener("scroll", updateHeader, { passive: true });
    }

    /* ------------------------------------------------------------------------
       2. Mobile Navigation Drawer
       ------------------------------------------------------------------------ */
    function initMobileMenu() {
        const toggle = document.getElementById("menu-toggle");
        const drawer = document.getElementById("mobile-nav");
        if (!toggle || !drawer) return;

        const openIcon = toggle.querySelector("[data-icon='open']");
        const closeIcon = toggle.querySelector("[data-icon='close']");
        const menuLabel = toggle.querySelector("[data-menu-label]");

        function setMenuOpen(isOpen) {
            toggle.setAttribute("aria-expanded", String(isOpen));
            toggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation menu" : "Open navigation menu"
            );
            drawer.hidden = !isOpen;
            if (openIcon) openIcon.hidden = isOpen;
            if (closeIcon) closeIcon.hidden = !isOpen;
            if (menuLabel) menuLabel.textContent = isOpen ? "Close" : "Menu";
        }

        toggle.addEventListener("click", function() {
            const currentlyOpen = toggle.getAttribute("aria-expanded") === "true";
            setMenuOpen(!currentlyOpen);
        });

        drawer.querySelectorAll("a").forEach(function(link) {
            link.addEventListener("click", function() {
                setMenuOpen(false);
            });
        });

        document.addEventListener("keydown", function(event) {
            if (event.key === "Escape" && !drawer.hidden) {
                setMenuOpen(false);
                toggle.focus();
            }
        });

        window.addEventListener("resize", function() {
            if (window.innerWidth >= 820 && !drawer.hidden) {
                setMenuOpen(false);
            }
        });
    }

    /* ------------------------------------------------------------------------
       3. Active Section Navigation Highlighting
       ------------------------------------------------------------------------ */
    function initActiveNavLinks() {
        const navLinks = Array.from(
            document.querySelectorAll(".site-nav .nav-link[href^='#']")
        );
        if (!navLinks.length || typeof IntersectionObserver === "undefined") return;

        const sections = navLinks
            .map(function(link) {
                const target = document.querySelector(link.getAttribute("href"));
                return target ? { link, target } : null;
            })
            .filter(Boolean);

        if (!sections.length) return;

        const observer = new IntersectionObserver(
            function(entries) {
                entries.forEach(function(entry) {
                    if (!entry.isIntersecting) return;
                    const match = sections.find(function(item) {
                        return item.target === entry.target;
                    });
                    if (!match) return;
                    navLinks.forEach(function(el) {
                        el.classList.remove("is-active");
                    });
                    match.link.classList.add("is-active");
                });
            }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
        );

        sections.forEach(function(item) {
            observer.observe(item.target);
        });
    }

    /* ------------------------------------------------------------------------
       4. Interactive Modular Workflow Preview
       ------------------------------------------------------------------------ */
    function initWorkflowPreview() {
        const container = document.getElementById("workflow-preview-body");
        const buttons = Array.from(
            document.querySelectorAll("[data-preview-trigger]")
        );
        if (!container || !buttons.length) return;

        function buildPreviewHtml(data) {
            const ratio = (data.percent / 100).toFixed(2);
            const metricsHtml = data.metrics
                .map(function(metric) {
                    return (
                        '<div>' +
                        '<span class="metric-value tabular">' + escapeHtml(metric.value) + "</span>" +
                        '<span class="metric-label">' + escapeHtml(metric.label) + "</span>" +
                        "</div>"
                    );
                })
                .join("");

            const itemsHtml = data.items
                .map(function(item) {
                    return (
                        '<div class="preview-list-item">' +
                        '<span class="preview-list-title">' + escapeHtml(item.title) + "</span>" +
                        '<span class="preview-list-meta">' + escapeHtml(item.meta) + "</span>" +
                        "</div>"
                    );
                })
                .join("");

            return (
                '<div class="preview-head">' +
                "<div>" +
                '<h3 class="preview-title">' + escapeHtml(data.title) + "</h3>" +
                '<p class="preview-subtitle">' + escapeHtml(data.subtitle) + "</p>" +
                "</div>" +
                '<div class="preview-ring-wrap">' +
                '<div class="preview-ring-label">' +
                '<span class="preview-ring-pct tabular">' + data.percent + "%</span>" +
                '<span class="preview-ring-caption">' + escapeHtml(data.percentLabel) + "</span>" +
                "</div>" +
                '<svg class="progress-ring" viewBox="0 0 48 48" aria-hidden="true">' +
                '<circle class="progress-ring__track" cx="24" cy="24" r="20"></circle>' +
                '<circle class="progress-ring__value" cx="24" cy="24" r="20" style="stroke:' +
                data.stroke +
                "; --ring-progress:" +
                ratio +
                '"></circle>' +
                "</svg>" +
                "</div>" +
                "</div>" +
                '<div class="preview-metrics">' +
                metricsHtml +
                "</div>" +
                '<div class="preview-progress-row">' +
                '<div class="preview-progress-top">' +
                "<span>" + escapeHtml(data.progressLabel) + "</span>" +
                '<span class="tabular">' + escapeHtml(data.progressValue) + "</span>" +
                "</div>" +
                '<div class="progress-track">' +
                '<div class="progress-fill progress-fill--' +
                data.color +
                '" style="--progress:' +
                ratio +
                '"></div>' +
                "</div>" +
                "</div>" +
                '<div class="preview-list">' +
                itemsHtml +
                "</div>"
            );
        }

        function selectWorkflow(key, animate) {
            const data = WORKFLOW_PREVIEWS[key];
            if (!data) return;

            buttons.forEach(function(btn) {
                const active = btn.getAttribute("data-preview-trigger") === key;
                btn.classList.toggle("is-active", active);
                btn.setAttribute("aria-pressed", String(active));
            });

            if (!animate || REDUCED_MOTION) {
                container.innerHTML = buildPreviewHtml(data);
                return;
            }

            container.classList.add("is-switching");
            window.setTimeout(function() {
                container.innerHTML = buildPreviewHtml(data);
                container.classList.remove("is-switching");
            }, 150);
        }

        buttons.forEach(function(btn) {
            btn.addEventListener("click", function() {
                const key = btn.getAttribute("data-preview-trigger");
                if (btn.classList.contains("is-active")) return;
                selectWorkflow(key, true);
            });
        });

        selectWorkflow("siwes", false);
    }

    /* ------------------------------------------------------------------------
       5. Accessible FAQ Accordion
       ------------------------------------------------------------------------ */
    function initFaqAccordion() {
        const triggers = Array.from(document.querySelectorAll(".faq-trigger"));
        if (!triggers.length) return;

        triggers.forEach(function(trigger) {
            trigger.addEventListener("click", function() {
                const expanded = trigger.getAttribute("aria-expanded") === "true";
                const panelId = trigger.getAttribute("aria-controls");
                const panel = panelId ? document.getElementById(panelId) : null;

                triggers.forEach(function(other) {
                    if (other === trigger) return;
                    other.setAttribute("aria-expanded", "false");
                    const otherPanelId = other.getAttribute("aria-controls");
                    const otherPanel = otherPanelId ?
                        document.getElementById(otherPanelId) :
                        null;
                    if (otherPanel) otherPanel.hidden = true;
                });

                trigger.setAttribute("aria-expanded", String(!expanded));
                if (panel) panel.hidden = expanded;
            });
        });
    }

    /* ------------------------------------------------------------------------
       6. Subtle Section Reveal Transitions (Graceful Degradation)
       ------------------------------------------------------------------------ */
    function initScrollReveals() {
        const targets = Array.from(document.querySelectorAll("[data-reveal]"));
        if (!targets.length || REDUCED_MOTION) return;

        if (typeof IntersectionObserver === "undefined") {
            return;
        }

        document.documentElement.classList.add("has-reveal");

        const observer = new IntersectionObserver(
            function(entries) {
                entries.forEach(function(entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                });
            }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
        );

        targets.forEach(function(el) {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.92) {
                el.classList.add("is-visible");
            } else {
                observer.observe(el);
            }
        });
    }

    /* ------------------------------------------------------------------------
       6b. Fast Count-Up Animation for Stat Strip Numbers
       ------------------------------------------------------------------------ */
    function initCountUp() {
        const counters = Array.from(document.querySelectorAll("[data-count-to]"));
        if (!counters.length) return;

        function animateCounter(el) {
            const target = Number(el.getAttribute("data-count-to"));
            if (!Number.isFinite(target) || target <= 0 || REDUCED_MOTION) {
                el.textContent = String(el.getAttribute("data-count-to"));
                return;
            }

            const duration = 480;
            const start = performance.now();
            el.textContent = "0";

            function tick(now) {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = String(Math.round(eased * target));
                if (progress < 1) {
                    window.requestAnimationFrame(tick);
                } else {
                    el.textContent = String(target);
                }
            }

            window.requestAnimationFrame(tick);
        }

        if (typeof IntersectionObserver === "undefined" || REDUCED_MOTION) {
            counters.forEach(animateCounter);
            return;
        }

        const observer = new IntersectionObserver(
            function(entries) {
                entries.forEach(function(entry) {
                    if (!entry.isIntersecting) return;
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                });
            }, { threshold: 0.45 }
        );

        counters.forEach(function(el) {
            observer.observe(el);
        });
    }

    /* ------------------------------------------------------------------------
       7. Reusable UI Utility Helpers (for upcoming auth, onboarding & dashboard)
       ------------------------------------------------------------------------ */
    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function ensureToastRegion() {
        let region = document.getElementById("toast-region");
        if (!region) {
            region = document.createElement("div");
            region.id = "toast-region";
            region.className = "toast-region";
            region.setAttribute("aria-live", "polite");
            region.setAttribute("aria-atomic", "true");
            document.body.appendChild(region);
        }
        return region;
    }

    function showToast(message, variant, durationMs) {
        const region = ensureToastRegion();
        const toast = document.createElement("div");
        toast.className =
            "toast" +
            (variant === "success" ?
                " toast--success" :
                variant === "error" ?
                " toast--error" :
                "");
        toast.textContent = String(message || "");
        region.appendChild(toast);

        const ttl = typeof durationMs === "number" ? durationMs : 3600;
        window.setTimeout(function() {
            toast.remove();
        }, ttl);
    }

    function setButtonLoading(button, isLoading) {
        if (!button) return;
        button.classList.toggle("is-loading", Boolean(isLoading));
        button.disabled = Boolean(isLoading);
        button.setAttribute("aria-busy", String(Boolean(isLoading)));
    }

    function openModal(options) {
        const opts = options || {};
        const backdrop = document.createElement("div");
        backdrop.className = "modal-backdrop";
        backdrop.setAttribute("role", "dialog");
        backdrop.setAttribute("aria-modal", "true");
        if (opts.title) backdrop.setAttribute("aria-label", opts.title);

        const panel = document.createElement("div");
        panel.className = "modal-panel" + (opts.wide ? " modal-panel--wide" : "");

        const header = document.createElement("div");
        header.className = "modal-header";

        const title = document.createElement("h3");
        title.className = "modal-title";
        title.textContent = opts.title || "Notice";

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "icon-btn";
        closeBtn.setAttribute("aria-label", "Close dialog");
        closeBtn.innerHTML =
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>';

        header.appendChild(title);
        header.appendChild(closeBtn);

        const body = document.createElement("div");
        if (typeof opts.content === "string") {
            body.textContent = opts.content;
        } else if (opts.content instanceof Node) {
            body.appendChild(opts.content);
        }

        panel.appendChild(header);
        panel.appendChild(body);
        backdrop.appendChild(panel);
        document.body.appendChild(backdrop);

        function close() {
            backdrop.remove();
            document.removeEventListener("keydown", onKeyDown);
            if (typeof opts.onClose === "function") opts.onClose();
        }

        function onKeyDown(event) {
            if (event.key === "Escape") close();
        }

        closeBtn.addEventListener("click", close);
        backdrop.addEventListener("click", function(event) {
            if (event.target === backdrop) close();
        });
        document.addEventListener("keydown", onKeyDown);
        closeBtn.focus();

        return { close: close, panel: panel };
    }

    window.KOLEVO_UI = {
        escapeHtml: escapeHtml,
        showToast: showToast,
        setButtonLoading: setButtonLoading,
        openModal: openModal,
        workflows: WORKFLOW_PREVIEWS,
    };


    /* ------------------------------------------------------------------------
       KOLEVO Progressive Web App — install prompt, offline notice & updates
       ------------------------------------------------------------------------ */
    let deferredInstallPrompt = null;
    let activeSwRegistration = null;
    let reloadingForSwUpdate = false;

    function isStandaloneMode() {
        return Boolean(
            (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
            window.navigator.standalone === true
        );
    }

    function isIosDevice() {
        return /iphone|ipad|ipod/i.test(navigator.userAgent || "");
    }

    function updateOfflineBanner() {
        const existing = document.getElementById("pwa-offline-banner");
        if (!navigator.onLine) {
            if (existing) return;
            const banner = document.createElement("div");
            banner.id = "pwa-offline-banner";
            banner.className = "pwa-offline-banner";
            banner.setAttribute("role", "status");
            banner.setAttribute("aria-live", "polite");
            banner.textContent = "You are offline. Saved workspace pages remain available, and changes will sync when you reconnect.";
            document.body.appendChild(banner);
        } else if (existing) {
            existing.remove();
            showToast("Back online. Your workspace is connected.", "success");
        }
    }

    function showPwaUpdateNotice(registration) {
        if (registration) activeSwRegistration = registration;
        if (window.__kolevoUpdateNoticeShown || document.getElementById("pwa-update-notice")) return;
        window.__kolevoUpdateNoticeShown = true;
        const notice = document.createElement("div");
        notice.id = "pwa-update-notice";
        notice.className = "pwa-update-notice";
        notice.setAttribute("role", "status");
        notice.setAttribute("aria-live", "polite");
        notice.innerHTML =
            '<div class="pwa-update-lines">' +
            '<strong class="pwa-update-title">A new update is available.</strong>' +
            '<span class="pwa-update-sub">Refresh the application</span>' +
            '</div>';
        document.body.appendChild(notice);
        // Keep the notice brief and avoid repeatedly covering an open form.
        window.setTimeout(function() {
            if (notice.isConnected) notice.remove();
        }, 3000);
    }

    async function promptPwaInstall() {
        if (isStandaloneMode()) {
            showToast("KOLEVO is already installed on this device.", "info");
            return { outcome: "already_installed" };
        }
        if (!deferredInstallPrompt) {
            const message = isIosDevice()
                ? "To install KOLEVO, tap Share in Safari and choose Add to Home Screen."
                : "To install KOLEVO, open your browser menu and choose Install app or Add to Home screen.";
            showToast(message, "info");
            return { outcome: "manual" };
        }
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice.catch(function() { return { outcome: "dismissed" }; });
        deferredInstallPrompt = null;
        window.dispatchEvent(new CustomEvent("kolevo:pwa-install-change", { detail: { canInstall: false } }));
        if (choice && choice.outcome === "accepted") {
            const btn = document.getElementById("pwa-install-btn");
            if (btn) btn.hidden = true;
        }
        return choice || { outcome: "dismissed" };
    }

    window.KOLEVO_PWA = {
        canInstall: function() { return Boolean(deferredInstallPrompt) && !isStandaloneMode(); },
        isStandalone: isStandaloneMode,
        isIOS: isIosDevice,
        promptInstall: promptPwaInstall,
        checkForUpdate: function() {
            if (activeSwRegistration && typeof activeSwRegistration.update === "function") {
                return activeSwRegistration.update().catch(function() {});
            }
            return Promise.resolve();
        },
    };

    function initPwa() {
        window.addEventListener("online", updateOfflineBanner);
        window.addEventListener("offline", updateOfflineBanner);
        if (!navigator.onLine) updateOfflineBanner();

        document.addEventListener("click", function(event) {
            const installButton = event.target.closest("#pwa-install-btn");
            if (!installButton) return;
            void promptPwaInstall();
        });

        window.addEventListener("beforeinstallprompt", function(event) {
            event.preventDefault();
            deferredInstallPrompt = event;
            const btn = document.getElementById("pwa-install-btn");
            if (btn && !isStandaloneMode()) btn.hidden = false;
            window.dispatchEvent(new CustomEvent("kolevo:pwa-install-change", { detail: { canInstall: true } }));
        });

        window.addEventListener("appinstalled", function() {
            deferredInstallPrompt = null;
            const btn = document.getElementById("pwa-install-btn");
            if (btn) btn.hidden = true;
            window.dispatchEvent(new CustomEvent("kolevo:pwa-install-change", { detail: { canInstall: false, installed: true } }));
            showToast("KOLEVO has been installed on this device.", "success");
        });

        const isSecure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
        if (!("serviceWorker" in navigator) || !isSecure) return;

        // Never force-reload on update so unsaved logbook entries, open modals, and forms are preserved.
        // The waiting service worker activates naturally when the user refreshes the application.

        if (window.__kolevoSwRegistered) return;
        window.__kolevoSwRegistered = true;

        function registerAndWatchServiceWorker() {
            navigator.serviceWorker.register("./service-worker.js", { scope: "./" }).then(function(registration) {
                activeSwRegistration = registration;
                // A waiting worker means a real update is ready, including after a previous visit.
                if (registration.waiting) showPwaUpdateNotice(registration);
                registration.addEventListener("updatefound", function() {
                    const installing = registration.installing;
                    if (!installing) return;
                    installing.addEventListener("statechange", function() {
                        // A first install has no existing controller; only announce a real update.
                        if (installing.state === "installed" && navigator.serviceWorker.controller) {
                            showPwaUpdateNotice(registration);
                        }
                    });
                });
                registration.update().then(function() {
                    if (registration.waiting) showPwaUpdateNotice(registration);
                }).catch(function() {});
                document.addEventListener("visibilitychange", function() {
                    if (document.visibilityState === "visible") {
                        if (registration.waiting) showPwaUpdateNotice(registration);
                        registration.update().then(function() {
                            if (registration.waiting) showPwaUpdateNotice(registration);
                        }).catch(function() {});
                    }
                });
                window.addEventListener("focus", function() {
                    registration.update().then(function() {
                        if (registration.waiting) showPwaUpdateNotice(registration);
                    }).catch(function() {});
                });
            }).catch(function(error) {
                window.__kolevoSwRegistered = false;
                console.warn("KOLEVO offline shell could not be registered:", error);
            });
        }
        if (document.readyState === "complete") registerAndWatchServiceWorker();
        else window.addEventListener("load", registerAndWatchServiceWorker, { once: true });
    }

    /* ------------------------------------------------------------------------
       8. Initialize Page Interactions
       ------------------------------------------------------------------------ */
    function initSite() {
        initHeaderScroll();
        initMobileMenu();
        initActiveNavLinks();
        initWorkflowPreview();
        initFaqAccordion();
        initScrollReveals();
        initCountUp();
        initPwa();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSite);
    } else {
        initSite();
    }
})();

