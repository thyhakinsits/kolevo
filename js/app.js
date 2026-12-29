/* ==========================================================================
   KOLEVO APPLICATION ENGINE — Phase 2 Refinement
   Pure Vanilla JavaScript · HTML5 MediaRecorder + IndexedDB Audio Storage
   Local Demonstration Persistence Only (No Backend / Auth Provider Yet)
   ========================================================================== */

(function() {
    "use strict"

    const STORAGE_KEY = "kolevo_demo_workspace_v2";
    const ACTIVE_SERVICE_KEY = "kolevo_active_service_v1";
    function getActiveServiceKey() {
        try {
            const value = String(localStorage.getItem(ACTIVE_SERVICE_KEY) || "").trim().toLowerCase();
            return ["siwes", "swep", "projects"].indexOf(value) !== -1 ? value : "siwes";
        } catch (_err) { return "siwes"; }
    }
    function setActiveServiceKey(service) {
        const value = String(service || "").trim().toLowerCase();
        if (["siwes", "swep", "projects"].indexOf(value) === -1) return;
        try { localStorage.setItem(ACTIVE_SERVICE_KEY, value); } catch (_err) { /* ignore */ }
    }
    const SESSION_KEY = "kolevo_demo_session_v2";
    const AUDIO_DB_NAME = "kolevo_audio_store_v1";
    const AUDIO_STORE_NAME = "recordings";

    const FULL_WEEKDAYS = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
    ];

    const DAY_SHORT_MAP = {
        Monday: "Mon",
        Tuesday: "Tue",
        Wednesday: "Wed",
        Thursday: "Thu",
        Friday: "Fri",
        Saturday: "Sat",
        Sunday: "Sun",
    };

    const SERVICE_META = {
        siwes: {
            id: "siwes",
            label: "SIWES / Industrial Training",
            short: "SIWES",
            accent: "blue",
        },
        swep: {
            id: "swep",
            label: "SWEP",
            short: "SWEP",
            accent: "mint",
        },
        projects: {
            id: "projects",
            label: "Project Collaboration",
            short: "Project Collaboration",
            accent: "coral",
        },
    };

    /* ------------------------------------------------------------------------
       Curated Offline Nigerian Institutions Directory
       References NUC (https://enuc.nuc.edu.ng/nus), NBTE, and NCCE categories.
       Not exhaustive — students can always enter any institution manually.
       ------------------------------------------------------------------------ */
    const NIGERIAN_INSTITUTIONS = [
        { name: "Abia State Polytechnic, Aba", type: "Polytechnic", state: "Abia" },
        { name: "Abia State University, Uturu", type: "University", state: "Abia" },
        { name: "Abubakar Tafawa Balewa University, Bauchi", type: "University", state: "Bauchi" },
        { name: "Achievers University, Owo", type: "University", state: "Ondo" },
        { name: "Adamawa State University, Mubi", type: "University", state: "Adamawa" },
        { name: "Adekunle Ajasin University, Akungba-Akoko", type: "University", state: "Ondo" },
        { name: "Adeleke University, Ede", type: "University", state: "Osun" },
        { name: "Adeyemi Federal University of Education, Ondo", type: "University", state: "Ondo" },
        { name: "Afe Babalola University, Ado-Ekiti", type: "University", state: "Ekiti" },
        { name: "Ahmadu Bello University, Zaria", type: "University", state: "Kaduna" },
        { name: "Air Force Institute of Technology, Kaduna", type: "University", state: "Kaduna" },
        { name: "Ajayi Crowther University, Oyo", type: "University", state: "Oyo" },
        { name: "Akanu Ibiam Federal Polytechnic, Unwana", type: "Polytechnic", state: "Ebonyi" },
        { name: "Akwa Ibom State University, Ikot Akpaden", type: "University", state: "Akwa Ibom" },
        { name: "Al-Hikmah University, Ilorin", type: "University", state: "Kwara" },
        { name: "Alvan Ikoku Federal University of Education, Owerri", type: "University", state: "Imo" },
        { name: "Ambrose Alli University, Ekpoma", type: "University", state: "Edo" },
        { name: "American University of Nigeria, Yola", type: "University", state: "Adamawa" },
        { name: "Auchi Polytechnic, Auchi", type: "Polytechnic", state: "Edo" },
        { name: "Babcock University, Ilishan-Remo", type: "University", state: "Ogun" },
        { name: "Bayero University, Kano", type: "University", state: "Kano" },
        { name: "Baze University, Abuja", type: "University", state: "FCT" },
        { name: "Bells University of Technology, Ota", type: "University", state: "Ogun" },
        { name: "Benson Idahosa University, Benin City", type: "University", state: "Edo" },
        { name: "Benue State University, Makurdi", type: "University", state: "Benue" },
        { name: "Bowen University, Iwo", type: "University", state: "Osun" },
        { name: "Caleb University, Imota", type: "University", state: "Lagos" },
        { name: "Chukwuemeka Odumegwu Ojukwu University, Uli", type: "University", state: "Anambra" },
        { name: "College of Education, Ikere-Ekiti", type: "College of Education", state: "Ekiti" },
        { name: "Covenant University, Ota", type: "University", state: "Ogun" },
        { name: "Crawford University, Igbesa", type: "University", state: "Ogun" },
        { name: "Delta State Polytechnic, Ogwashi-Uku", type: "Polytechnic", state: "Delta" },
        { name: "Delta State University, Abraka", type: "University", state: "Delta" },
        { name: "Dominion University, Ibadan", type: "University", state: "Oyo" },
        { name: "Ebonyi State University, Abakaliki", type: "University", state: "Ebonyi" },
        { name: "Ekiti State University, Ado-Ekiti", type: "University", state: "Ekiti" },
        { name: "Elizade University, Ilara-Mokin", type: "University", state: "Ondo" },
        { name: "Enugu State University of Science and Technology", type: "University", state: "Enugu" },
        { name: "Federal College of Education (Special), Oyo", type: "College of Education", state: "Oyo" },
        { name: "Federal College of Education (Technical), Akoka", type: "College of Education", state: "Lagos" },
        { name: "Federal College of Education (Technical), Bichi", type: "College of Education", state: "Kano" },
        { name: "Federal College of Education (Technical), Umunze", type: "College of Education", state: "Anambra" },
        { name: "Federal College of Education, Abeokuta", type: "College of Education", state: "Ogun" },
        { name: "Federal College of Education, Kano", type: "College of Education", state: "Kano" },
        { name: "Federal College of Education, Zaria", type: "College of Education", state: "Kaduna" },
        { name: "Federal College of Forestry, Ibadan", type: "Monotechnic / Technical Institute", state: "Oyo" },
        { name: "Federal Polytechnic, Ado-Ekiti", type: "Polytechnic", state: "Ekiti" },
        { name: "Federal Polytechnic, Bauchi", type: "Polytechnic", state: "Bauchi" },
        { name: "Federal Polytechnic, Bida", type: "Polytechnic", state: "Niger" },
        { name: "Federal Polytechnic, Ede", type: "Polytechnic", state: "Osun" },
        { name: "Federal Polytechnic, Ilaro", type: "Polytechnic", state: "Ogun" },
        { name: "Federal Polytechnic, Mubi", type: "Polytechnic", state: "Adamawa" },
        { name: "Federal Polytechnic, Nasarawa", type: "Polytechnic", state: "Nasarawa" },
        { name: "Federal Polytechnic, Nekede", type: "Polytechnic", state: "Imo" },
        { name: "Federal Polytechnic, Offa", type: "Polytechnic", state: "Kwara" },
        { name: "Federal Polytechnic, Oko", type: "Polytechnic", state: "Anambra" },
        { name: "Federal University of Agriculture, Abeokuta", type: "University", state: "Ogun" },
        { name: "Federal University of Petroleum Resources, Effurun", type: "University", state: "Delta" },
        { name: "Federal University of Technology, Akure", type: "University", state: "Ondo" },
        { name: "Federal University of Technology, Minna", type: "University", state: "Niger" },
        { name: "Federal University of Technology, Owerri", type: "University", state: "Imo" },
        { name: "Federal University, Dutse", type: "University", state: "Jigawa" },
        { name: "Federal University, Dutsin-Ma", type: "University", state: "Katsina" },
        { name: "Federal University, Kashere", type: "University", state: "Gombe" },
        { name: "Federal University, Lafia", type: "University", state: "Nasarawa" },
        { name: "Federal University, Lokoja", type: "University", state: "Kogi" },
        { name: "Federal University, Otuoke", type: "University", state: "Bayelsa" },
        { name: "Federal University, Oye-Ekiti", type: "University", state: "Ekiti" },
        { name: "Federal University, Wukari", type: "University", state: "Taraba" },
        { name: "Fountain University, Osogbo", type: "University", state: "Osun" },
        { name: "Gombe State University, Gombe", type: "University", state: "Gombe" },
        { name: "Igbinedion University, Okada", type: "University", state: "Edo" },
        { name: "Imo State University, Owerri", type: "University", state: "Imo" },
        { name: "Institute of Management and Technology, Enugu", type: "Polytechnic", state: "Enugu" },
        { name: "Joseph Ayo Babalola University, Ikeji-Arakeji", type: "University", state: "Osun" },
        { name: "Kaduna Polytechnic", type: "Polytechnic", state: "Kaduna" },
        { name: "Kaduna State University", type: "University", state: "Kaduna" },
        { name: "Kano University of Science and Technology, Wudil", type: "University", state: "Kano" },
        { name: "Kogi State University, Anyigba", type: "University", state: "Kogi" },
        { name: "Kwara State Polytechnic, Ilorin", type: "Polytechnic", state: "Kwara" },
        { name: "Kwara State University, Malete", type: "University", state: "Kwara" },
        { name: "Ladoke Akintola University of Technology", type: "University", state: "Oyo" },
        { name: "Lagos State Polytechnic, Ikorodu", type: "Polytechnic", state: "Lagos" },
        { name: "Lagos State University", type: "University", state: "Lagos" },
        { name: "Lagos State University of Education, Ijanikin", type: "University", state: "Lagos" },
        { name: "Lagos State University of Science and Technology, Ikorodu", type: "University", state: "Lagos" },
        { name: "Landmark University, Omu-Aran", type: "University", state: "Kwara" },
        { name: "Lead City University", type: "University", state: "Oyo" },
        { name: "Madonna University, Okija", type: "University", state: "Anambra" },
        { name: "Michael Okpara University of Agriculture, Umudike", type: "University", state: "Abia" },
        { name: "Modibbo Adama University, Yola", type: "University", state: "Adamawa" },
        { name: "Moshood Abiola Polytechnic, Abeokuta", type: "Polytechnic", state: "Ogun" },
        { name: "Nasarawa State University, Keffi", type: "University", state: "Nasarawa" },
        { name: "National Open University of Nigeria", type: "University", state: "FCT" },
        { name: "Nile University of Nigeria, Abuja", type: "University", state: "FCT" },
        { name: "Nnamdi Azikiwe University, Awka", type: "University", state: "Anambra" },
        { name: "Obafemi Awolowo University", type: "University", state: "Osun" },
        { name: "Olabisi Onabanjo University, Ago-Iwoye", type: "University", state: "Ogun" },
        { name: "Osun State College of Technology, Esa-Oke", type: "Polytechnic", state: "Osun" },
        { name: "Osun State Polytechnic, Iree", type: "Polytechnic", state: "Osun" },
        { name: "Osun State University, Osogbo", type: "University", state: "Osun" },
        { name: "Oyo State College of Education, Lanlate", type: "College of Education", state: "Oyo" },
        { name: "Pan-Atlantic University, Lagos", type: "University", state: "Lagos" },
        { name: "Petroleum Training Institute, Effurun", type: "Monotechnic / Technical Institute", state: "Delta" },
        { name: "Plateau State University, Bokkos", type: "University", state: "Plateau" },
        { name: "Redeemer's University, Ede", type: "University", state: "Osun" },
        { name: "Rivers State University, Port Harcourt", type: "University", state: "Rivers" },
        { name: "Rufus Giwa Polytechnic, Owo", type: "Polytechnic", state: "Ondo" },
        { name: "SQI College of ICT", type: "Monotechnic / Technical Institute", state: "Oyo" },
        { name: "Tai Solarin University of Education, Ijebu-Ode", type: "University", state: "Ogun" },
        { name: "The Polytechnic Ibadan", type: "Polytechnic", state: "Oyo" },
        { name: "University of Abuja", type: "University", state: "FCT" },
        { name: "University of Benin", type: "University", state: "Edo" },
        { name: "University of Calabar", type: "University", state: "Cross River" },
        { name: "University of Ibadan", type: "University", state: "Oyo" },
        { name: "University of Ilorin", type: "University", state: "Kwara" },
        { name: "University of Jos", type: "University", state: "Plateau" },
        { name: "University of Lagos", type: "University", state: "Lagos" },
        { name: "University of Maiduguri", type: "University", state: "Borno" },
        { name: "University of Nigeria, Nsukka", type: "University", state: "Enugu" },
        { name: "University of Port Harcourt", type: "University", state: "Rivers" },
        { name: "University of Uyo", type: "University", state: "Akwa Ibom" },
        { name: "Usmanu Danfodiyo University, Sokoto", type: "University", state: "Sokoto" },
        { name: "Veritas University, Abuja", type: "University", state: "FCT" },
        { name: "Yaba College of Technology", type: "Polytechnic", state: "Lagos" },
        { name: "Yobe State University, Damaturu", type: "University", state: "Yobe" },
    ].sort(function(a, b) {
        return a.name.localeCompare(b.name);
    });

    function mountInstitutionCombobox(inputEl, typeSelectEl, options) {
        if (!inputEl) return;
        const opts = options || {};
        const wrap = inputEl.closest("[data-inst-combobox]");
        if (!wrap) return;
        const dropdown = wrap.querySelector(".inst-dropdown");
        const clearBtn = wrap.querySelector("[data-inst-clear]");
        if (!dropdown) return;

        let activeIndex = -1;
        let currentMatches = [];

        function syncClearBtn() {
            if (clearBtn) clearBtn.hidden = !inputEl.value.trim();
        }

        function closeList() {
            dropdown.hidden = true;
            inputEl.setAttribute("aria-expanded", "false");
            activeIndex = -1;
        }

        function selectEntry(name, type) {
            inputEl.value = name;
            syncClearBtn();
            if (type && typeSelectEl) {
                typeSelectEl.value = type;
                typeSelectEl.dispatchEvent(new Event("change", { bubbles: true }));
            }
            if (typeof opts.onSelect === "function") opts.onSelect(name, type);
            closeList();
        }

        function renderList() {
            const q = inputEl.value.trim().toLowerCase();
            currentMatches = q ?
                NIGERIAN_INSTITUTIONS.filter(function(inst) {
                    return (
                        inst.name.toLowerCase().includes(q) ||
                        inst.type.toLowerCase().includes(q) ||
                        inst.state.toLowerCase().includes(q)
                    );
                }) :
                NIGERIAN_INSTITUTIONS.slice(0, 20);

            let html = "";
            if (currentMatches.length) {
                html += currentMatches.slice(0, 24).map(function(inst, idx) {
                    return (
                        '<button class="inst-option' + (idx === activeIndex ? " is-focused" : "") + '" type="button" role="option" data-inst-idx="' + idx + '" aria-selected="' + (idx === activeIndex) + '">' +
                        '<span class="inst-option-name">' + esc(inst.name) + "</span>" +
                        '<span class="inst-option-meta">' + esc(inst.type) + " · " + esc(inst.state) + " State</span>" +
                        "</button>"
                    );
                }).join("");
            } else {
                html += '<div class="inst-empty">No matching institution in our curated offline directory.</div>';
            }

            const rawTrim = inputEl.value.trim();
            const exactMatch = currentMatches.some(function(m) {
                return m.name.toLowerCase() === q;
            });
            if (rawTrim && !exactMatch) {
                html +=
                    '<button class="inst-option inst-custom-option" type="button" role="option" data-inst-custom="true">' +
                    '<span class="inst-option-name">Use &ldquo;' + esc(rawTrim) + '&rdquo;</span>' +
                    '<span class="inst-option-meta">Enter manually</span>' +
                    "</button>";
            }

            dropdown.innerHTML = html;
            dropdown.hidden = false;
            inputEl.setAttribute("aria-expanded", "true");

            dropdown.querySelectorAll("[data-inst-idx]").forEach(function(btn) {
                btn.addEventListener("mousedown", function(e) {
                    e.preventDefault();
                    const item = currentMatches[Number(btn.getAttribute("data-inst-idx"))];
                    if (item) selectEntry(item.name, item.type);
                });
            });

            const customBtn = dropdown.querySelector("[data-inst-custom]");
            if (customBtn) {
                customBtn.addEventListener("mousedown", function(e) {
                    e.preventDefault();
                    selectEntry(rawTrim, "");
                });
            }
        }

        inputEl.addEventListener("focus", function() {
            activeIndex = -1;
            renderList();
        });

        inputEl.addEventListener("input", function() {
            syncClearBtn();
            activeIndex = -1;
            renderList();
        });

        inputEl.addEventListener("keydown", function(e) {
            const renderedCount = Math.min(currentMatches.length, 24);
            if (e.key === "ArrowDown") {
                e.preventDefault();
                if (dropdown.hidden) renderList();
                if (renderedCount > 0) {
                    activeIndex = (activeIndex + 1) % renderedCount;
                    renderList();
                    const el = dropdown.querySelector("[data-inst-idx='" + activeIndex + "']");
                    if (el) el.scrollIntoView({ block: "nearest" });
                }
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (renderedCount > 0) {
                    activeIndex = activeIndex <= 0 ? renderedCount - 1 : activeIndex - 1;
                    renderList();
                    const el = dropdown.querySelector("[data-inst-idx='" + activeIndex + "']");
                    if (el) el.scrollIntoView({ block: "nearest" });
                }
            } else if (e.key === "Enter" && !dropdown.hidden && activeIndex >= 0 && currentMatches[activeIndex]) {
                e.preventDefault();
                const item = currentMatches[activeIndex];
                selectEntry(item.name, item.type);
            } else if (e.key === "Escape" && !dropdown.hidden) {
                e.preventDefault();
                closeList();
            }
        });

        inputEl.addEventListener("blur", function() {
            window.setTimeout(closeList, 140);
        });

        if (clearBtn) {
            clearBtn.addEventListener("click", function() {
                inputEl.value = "";
                syncClearBtn();
                inputEl.focus();
                renderList();
            });
        }

        syncClearBtn();
    }

    const ICONS = {
        home: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
        book: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
        calendar: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
        mic: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
        image: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
        file: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
        bell: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
        grid: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
        wrench: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
        check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
        users: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        folder: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
        note: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
        megaphone: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
        play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>',
        pause: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
        chat: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
        chevronRight: '<svg class="sidebar-service-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
        chevronDown: '<svg class="lb-acc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
        paperclip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
        send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
        sparkles: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>',
        settings: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    };

    /* ------------------------------------------------------------------------
       IndexedDB Audio Storage (Real Blobs, Honest Errors)
       ------------------------------------------------------------------------ */
    const AudioStore = {
        openDb: function() {
            return new Promise(function(resolve, reject) {
                if (!window.indexedDB) {
                    reject(new Error("This browser does not support IndexedDB audio storage."));
                    return;
                }
                const req = window.indexedDB.open(AUDIO_DB_NAME, 1);
                req.onupgradeneeded = function() {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
                        db.createObjectStore(AUDIO_STORE_NAME);
                    }
                };
                req.onsuccess = function() { resolve(req.result); };
                req.onerror = function() { reject(req.error || new Error("Could not open audio storage.")); };
            });
        },
        saveBlob: function(id, blob) {
            return AudioStore.openDb().then(function(db) {
                return new Promise(function(resolve, reject) {
                    const tx = db.transaction(AUDIO_STORE_NAME, "readwrite");
                    tx.objectStore(AUDIO_STORE_NAME).put(blob, id);
                    tx.oncomplete = function() {
                        db.close();
                        resolve(true);
                    };
                    tx.onerror = function() {
                        db.close();
                        reject(tx.error || new Error("Storage quota exceeded."));
                    };
                });
            });
        },
        getBlob: function(id) {
            return AudioStore.openDb().then(function(db) {
                return new Promise(function(resolve, reject) {
                    const tx = db.transaction(AUDIO_STORE_NAME, "readonly");
                    const req = tx.objectStore(AUDIO_STORE_NAME).get(id);
                    req.onsuccess = function() {
                        db.close();
                        resolve(req.result || null);
                    };
                    req.onerror = function() {
                        db.close();
                        reject(req.error || new Error("Could not read recording."));
                    };
                });
            });
        },
        deleteBlob: function(id) {
            return AudioStore.openDb().then(function(db) {
                return new Promise(function(resolve, reject) {
                    const tx = db.transaction(AUDIO_STORE_NAME, "readwrite");
                    tx.objectStore(AUDIO_STORE_NAME).delete(id);
                    tx.oncomplete = function() {
                        db.close();
                        resolve(true);
                    };
                    tx.onerror = function() {
                        db.close();
                        reject(tx.error || new Error("Could not remove audio."));
                    };
                });
            });
        },
    };

    /* ------------------------------------------------------------------------
       Core Helpers
       ------------------------------------------------------------------------ */
    function esc(val) {
        if (window.KOLEVO_UI && typeof window.KOLEVO_UI.escapeHtml === "function") {
            return window.KOLEVO_UI.escapeHtml(val);
        }
        return String(val == null ? "" : val)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function toast(message, variant) {
        if (window.KOLEVO_UI && typeof window.KOLEVO_UI.showToast === "function") {
            window.KOLEVO_UI.showToast(message, variant);
        }
    }

    function openModal(opts) {
        return window.KOLEVO_UI.openModal(opts);
    }

    function confirmAction(title, message, confirmLabel, onConfirm) {
        const wrap = document.createElement("div");
        wrap.innerHTML =
            '<p style="font-size: 0.92rem; color: var(--ink-body); line-height: 1.55; margin-bottom: 1.25rem;">' + esc(message) + "</p>" +
            '<div class="modal-footer">' +
            '<button class="btn btn-secondary btn-sm" type="button" id="cf-cancel">Cancel</button>' +
            '<button class="btn btn-coral btn-sm" type="button" id="cf-ok">' + esc(confirmLabel || "Confirm") + "</button>" +
            "</div>";
        const modal = openModal({ title: title, content: wrap });
        wrap.querySelector("#cf-cancel").addEventListener("click", function() { modal.close(); });
        wrap.querySelector("#cf-ok").addEventListener("click", function() {
            modal.close();
            onConfirm();
        });
    }

    function formatFileSize(bytes) {
        const n = Number(bytes) || 0;
        if (n < 1024) return n + " B";
        if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
        return (n / (1024 * 1024)).toFixed(1) + " MB";
    }

    function readFileWithProgress(file, opts) {
        const onProgress = (opts && opts.onProgress) || function() {};
        const onDone = (opts && opts.onDone) || function() {};
        const onError = (opts && opts.onError) || function() {};
        const reader = new FileReader();
        reader.onprogress = function(ev) {
            if (ev.lengthComputable && ev.total > 0) {
                onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
            }
        };
        reader.onload = function() {
            onProgress(100);
            onDone(String(reader.result || ""));
        };
        reader.onerror = function() {
            onError(new Error("Could not read file in this browser."));
        };
        onProgress(10);
        reader.readAsDataURL(file);
    }

    function showInlineUploadProgress(container, pct, text, stateCls) {
        if (!container) return;
        container.hidden = false;
        container.innerHTML =
            '<div class="upload-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.max(0, Math.min(100, pct)) + '">' +
            '<div class="upload-progress-bar" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></div></div>' +
            '<span class="upload-status-text' + (stateCls ? " " + stateCls : "") + '">' + esc(text) + "</span>";
    }

    function uid(prefix) {
        return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    }

    function todayIso() {
        return new Date().toISOString().slice(0, 10);
    }

    function formatDate(iso) {
        if (!iso) return "Not set";
        const d = new Date(iso + "T00:00:00");
        if (Number.isNaN(d.getTime())) return iso;
        return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    }

    function getWeekdayName(iso) {
        if (!iso) return "";
        const d = new Date(iso + "T00:00:00");
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleDateString("en-GB", { weekday: "long" });
    }

    function formatDuration(sec) {
        const total = Math.max(0, Math.floor(Number(sec) || 0));
        const m = String(Math.floor(total / 60)).padStart(2, "0");
        const s = String(total % 60).padStart(2, "0");
        return m + ":" + s;
    }

    function normalizeDays(days) {
        if (!Array.isArray(days)) return [];
        return days.map(function(d) {
            if (FULL_WEEKDAYS.includes(d)) return d;
            const found = FULL_WEEKDAYS.find(function(full) { return DAY_SHORT_MAP[full] === d; });
            return found || d;
        }).filter(function(d) { return FULL_WEEKDAYS.includes(d); });
    }

    function getInitials(name) {
        const parts = String(name || "ST").trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return "ST";
        return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
    }

    function readState() {
        try {
            const serviceKey = getActiveServiceKey();
            let raw = localStorage.getItem(STORAGE_KEY + "_" + serviceKey);
            if (!raw) {
                const legacyRaw = localStorage.getItem(STORAGE_KEY);
                if (legacyRaw) {
                    const legacyState = JSON.parse(legacyRaw);
                    const legacyService = getPrimaryServiceKey(legacyState && legacyState.services) || "siwes";
                    if (legacyService === serviceKey) raw = legacyRaw;
                }
            }
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            // Normalize legacy short day labels to full weekday names safely
            if (parsed && parsed.serviceSetup) {
                ["siwes", "swep"].forEach(function(k) {
                    if (parsed.serviceSetup[k] && parsed.serviceSetup[k].workingDays) {
                        parsed.serviceSetup[k].workingDays = normalizeDays(parsed.serviceSetup[k].workingDays);
                    }
                });
            }
            return parsed;
        } catch (_err) {
            return null;
        }
    }

    function writeState(state) {
        try {
            localStorage.setItem(STORAGE_KEY + "_" + getActiveServiceKey(), JSON.stringify(state));
            return true;
        } catch (_err) {
            toast("Could not save changes locally (browser storage full).", "error");
            return false;
        }
    }

    function setSessionActive(active, remember) {
        try {
            const store = remember === false ? sessionStorage : localStorage;
            if (active) {
                store.setItem(SESSION_KEY, "active");
                if (remember === false) localStorage.removeItem(SESSION_KEY);
            } else {
                localStorage.removeItem(SESSION_KEY);
                sessionStorage.removeItem(SESSION_KEY);
            }
        } catch (_err) { /* ignore */ }
    }

    function isSessionActive() {
        try {
            return localStorage.getItem(SESSION_KEY) === "active" || sessionStorage.getItem(SESSION_KEY) === "active";
        } catch (_err) {
            return false;
        }
    }

    /* ------------------------------------------------------------------------
       Shared Onboarding & Single-Service Helpers
       ------------------------------------------------------------------------ */
    function getPrimaryServiceKey(services) {
        if (!Array.isArray(services)) return "";
        for (let i = 0; i < services.length; i++) {
            const k = String(services[i] || "").trim().toLowerCase();
            if (SERVICE_META[k]) return k;
        }
        return "";
    }

    function isAcademicComplete(acad) {
        if (!acad || typeof acad !== "object") return false;
        return Boolean(
            String(acad.institution || "").trim() &&
             String(acad.department || "").trim() &&
            String(acad.level || "").trim() &&
            String(acad.matricId || acad.matric_id || "").trim()
        );
    }

    function isPlacementComplete(svcKey, serviceSetup) {
        if (!svcKey || !SERVICE_META[svcKey]) return false;
        if (svcKey === "projects") return true;
        const s = serviceSetup && typeof serviceSetup === "object" ? serviceSetup[svcKey] : null;
        if (!s || typeof s !== "object") return false;
        const days = normalizeDays(s.workingDays);
        return Boolean(
            String(s.orgName || "").trim() &&
            String(s.unit || "").trim() &&
            String(s.orgAddress || "").trim() &&
            String(s.startDate || "").trim() &&
            String(s.endDate || "").trim() &&
            days.length > 0 &&
            String(s.startTime || "").trim() &&
            String(s.endTime || "").trim()
        );
    }

    function isLegacyProfileComplete(profile) {
        if (!profile || typeof profile !== "object") return false;
        const acad = {
            institution: profile.institution,
            department: profile.department,
            level: profile.level,
            matricId: profile.matric_id,
        };
        const primary = String(profile.service_type || "").trim().toLowerCase();
        if (!primary || !isAcademicComplete(acad)) return false;
        return isPlacementComplete(primary, profile.service_setup);
    }

    /**
     * Returns 0 when onboarding is complete (user may enter dashboard).
     * Otherwise returns the wizard step (2..5) where the user should resume.
     */
    function getOnboardingResumeStep(profile) {
        if (!profile || typeof profile !== "object") return 2;
        const settings = profile.settings && typeof profile.settings === "object" ? profile.settings : {};
        if (settings.onboardingCompleted === true) return 0;
        if (settings.onboardingCompleted !== false && isLegacyProfileComplete(profile)) return 0;

        const primary = String(profile.service_type || '').trim().toLowerCase();
        const hasServiceSelected = Boolean(primary && (settings.serviceSelected === true || String(profile.institution || "").trim()));
        if (!hasServiceSelected) return 2;

        const acad = {
            institution: profile.institution,
            department: profile.department,
            level: profile.level,
            matricId: profile.matric_id,
        };
        if (!isAcademicComplete(acad)) return 3;
        if (!isPlacementComplete(primary, profile.service_setup)) return 4;
        return 5;
    }

    async function routeAuthenticatedUser(auth, remember, service) {
        setSessionActive(false, remember !== false);
        const selectedService = ["siwes", "swep", "projects"].indexOf(String(service || "").toLowerCase()) !== -1 ? String(service).toLowerCase() : getActiveServiceKey();
        setActiveServiceKey(selectedService);
        if (!auth || typeof auth.fetchProfile !== "function") {
            window.location.replace("./register.html?onboarding=1&service=" + encodeURIComponent(selectedService));
            return;
        }
        try {
            const profile = await auth.fetchProfile(selectedService);
            const resumeStep = getOnboardingResumeStep(profile);
            if (resumeStep === 0) {
                window.location.replace("./app.html");
            } else {
                window.location.replace("./register.html?onboarding=1&service=" + encodeURIComponent(selectedService));
            }
        } catch (_err) {
            window.location.replace("./register.html?onboarding=1&service=" + encodeURIComponent(selectedService));
        }
    }

    function createEmptyWorkspaceData() {
        return {
            siwes: {
                logbook: [],
                dailyRecords: [],
                voiceNotes: [],
                evidence: [],
                reportChapters: [
                    { id: "ch1", title: "Chapter 1 · Introduction & Background", content: "", updatedAt: "" },
                    { id: "ch2", title: "Chapter 2 · Organisation Profile", content: "", updatedAt: "" },
                    { id: "ch3", title: "Chapter 3 · Work Done & Skills Acquired", content: "", updatedAt: "" },
                    { id: "ch4", title: "Chapter 4 · Challenges & Recommendations", content: "", updatedAt: "" },
                ],
                reminders: [],
            },
            swep: {
                programmeRecords: [],
                activities: [],
                voiceNotes: [],
                evidence: [],
                reportChapters: [
                    { id: "sw1", title: "Section 1 · Programme Overview", content: "", updatedAt: "" },
                    { id: "sw2", title: "Section 2 · Workshop Rotations", content: "", updatedAt: "" },
                    { id: "sw3", title: "Section 3 · Observations & Summary", content: "", updatedAt: "" },
                ],
                reminders: [],
            },
            projects: {
                activeProjectId: null,
                items: [],
                tasks: [],
                discussions: [],
                documents: [],
                meetings: [],
                announcements: [],
                rooms: {},
                roomIntroSeen: false,
            },
        };
    }

    function createSampleWorkspaceData() {
        const dr1 = uid("dr");
        const dr2 = uid("dr");
        const vn1 = uid("vn");
        return {
            siwes: {
                logbook: [{
                        id: uid("lb"),
                        week: 1,
                        dateRange: "Mon 2 Mar – Thu 5 Mar 2026",
                        status: "Completed",
                        summary: "Completed site orientation, HSE safety induction, and toured maintenance and protection panels.",
                        tools: "PPE kit, single-line diagrams, checklist sheet",
                        skills: "Industrial safety compliance, panel identification",
                        challenges: "Unfamiliar switchgear labelling slowed initial tracing; resolved by reviewing the updated schematic index.",
                        dailyRecordIds: [dr1],
                        voiceNoteIds: [vn1],
                        attachments: [{ id: uid("att"), name: "site-induction-checklist.pdf", size: "148 KB", type: "document", previewUrl: "" }],
                    },
                    {
                        id: uid("lb"),
                        week: 2,
                        dateRange: "Mon 9 Mar – Thu 12 Mar 2026",
                        status: "Draft",
                        summary: "Assisted with transformer load logging and documented feeder trip indicators during routine checks.",
                        tools: "Clamp meter, digital multimeter, spreadsheet log",
                        skills: "Feeder load logging, structured inspection reporting",
                        challenges: "Peak afternoon readings fluctuated during maintenance changeover.",
                        dailyRecordIds: [dr2],
                        voiceNoteIds: [],
                        attachments: [],
                    },
                ],
                dailyRecords: [{
                        id: dr1,
                        date: "2026-03-04",
                        dayOfWeek: "Wednesday",
                        resumptionTime: "08:00",
                        closingTime: "16:30",
                        title: "HSE briefing & substation bay walkthrough",
                        description: "Attended mandatory hazard identification briefing and traced main incoming feeders across bays A and B with the assigned engineer.",
                        tools: "PPE kit, printed single-line diagram",
                        technologies: "11kV switchgear interlocks, lockout-tagout workflow",
                        skills: "Hazard assessment, schematic navigation",
                        challenges: "Two feeder labels had faded from sun exposure.",
                        lessons: "Always verify physical tags against current drawings before logging readings.",
                        notes: "Remember to attach signed induction sheet when available.",
                        attachments: [],
                        voiceNoteIds: [vn1],
                        status: "Completed",
                    },
                    {
                        id: dr2,
                        date: "2026-03-11",
                        dayOfWeek: "Wednesday",
                        resumptionTime: "08:00",
                        closingTime: "16:30",
                        title: "Feeder load readings & relay status log",
                        description: "Recorded hourly phase currents and inspected protection relay alarm history with the shift technician.",
                        tools: "Clamp meter, inspection log sheet",
                        technologies: "Digital overcurrent protection relays",
                        skills: "Three-phase current measurement, shift handover logging",
                        challenges: "Brief power changeover delayed the 14:00 reading by 15 minutes.",
                        lessons: "Document timestamp shifts clearly when equipment undergoes testing.",
                        notes: "Compare readings with last month's baseline in Chapter 3.",
                        attachments: [],
                        voiceNoteIds: [],
                        status: "Draft",
                    },
                ],
                voiceNotes: [{
                    id: vn1,
                    title: "Safety briefing reminder (sample entry)",
                    durationSec: 0,
                    date: "2026-03-04",
                    status: "Draft",
                    hasAudioBlob: false,
                    notes: "Include lockout-tagout procedure diagram in Chapter 3. Use Record Audio to capture a real local voice note.",
                }, ],
                evidence: [],
                reportChapters: [{
                        id: "ch1",
                        title: "Chapter 1 · Introduction & Background",
                        content: "This report documents the activities, technical exposure, and practical skills acquired during my SIWES industrial training placement.",
                        updatedAt: "2026-03-12",
                    },
                    { id: "ch2", title: "Chapter 2 · Organisation Profile", content: "", updatedAt: "" },
                    { id: "ch3", title: "Chapter 3 · Work Done & Skills Acquired", content: "", updatedAt: "" },
                    { id: "ch4", title: "Chapter 4 · Challenges & Recommendations", content: "", updatedAt: "" },
                ],
                reminders: [
                    { id: uid("rm"), title: "Record audio summary of Week 2 relay checks", due: "2026-03-22", done: false },
                ],
            },
            swep: {
                programmeRecords: [{
                    id: uid("sp"),
                    station: "Electrical & Electronics Bench",
                    week: "Week 1",
                    supervisor: "Mr. O. Ogunleye",
                    summary: "Series-parallel wiring exercises, multimeter continuity testing, and breadboard assembly.",
                    status: "Completed",
                }, ],
                activities: [{
                    id: uid("sa"),
                    date: "2026-03-10",
                    title: "5V regulated breadboard prototype",
                    type: "Daily",
                    notes: "Verified polarity and measured output stability under load.",
                    status: "Completed",
                }, ],
                voiceNotes: [],
                evidence: [],
                reportChapters: [
                    { id: "sw1", title: "Section 1 · Programme Overview", content: "", updatedAt: "" },
                    { id: "sw2", title: "Section 2 · Workshop Rotations", content: "", updatedAt: "" },
                    { id: "sw3", title: "Section 3 · Observations & Summary", content: "", updatedAt: "" },
                ],
                reminders: [
                    { id: uid("srm"), title: "Collect signed attendance sheet for Week 1", due: "2026-03-21", done: false },
                ],
            },
            projects: {
                activeProjectId: "prj_solar",
                items: [{
                        id: "prj_solar",
                        title: "Solar Microgrid Load Monitoring Study",
                        course: "EEE 402 · Group 4",
                        deadline: "2026-04-28",
                        summary: "Comparative analysis of campus lighting load profiles with a metering proposal.",
                        members: ["Amina Bello", "Chidi Okafor", "Tobi Adeyemi"],
                    },
                    {
                        id: "prj_inverter",
                        title: "Campus Backup Inverter Sizing Study",
                        course: "EEE 404 · Group 2",
                        deadline: "2026-05-14",
                        summary: "Battery bank and inverter capacity model for the instrumentation laboratory.",
                        members: ["Amina Bello", "Kemi Ogunlade"],
                    },
                ],
                tasks: [
                    { id: uid("tk"), projectId: "prj_solar", title: "Compile 10 peer-reviewed microgrid references", owner: "Amina Bello", due: "2026-03-25", status: "Done" },
                    { id: uid("tk"), projectId: "prj_solar", title: "Draft methodology block diagram", owner: "Chidi Okafor", due: "2026-03-29", status: "In progress" },
                    { id: uid("tk"), projectId: "prj_solar", title: "Conduct evening corridor load survey", owner: "Tobi Adeyemi", due: "2026-04-02", status: "To do" },
                    { id: uid("tk"), projectId: "prj_inverter", title: "Measure lab bench peak current draw", owner: "Kemi Ogunlade", due: "2026-04-09", status: "In progress" },
                ],
                discussions: [
                    { id: uid("dc"), projectId: "prj_solar", author: "Chidi Okafor", date: "Today, 10:15", message: "Shared the updated block diagram notes—please review ratings before Friday." },
                ],
                documents: [
                    { id: uid("doc"), projectId: "prj_solar", title: "Project Proposal Outline v1.docx", owner: "Amina Bello", updated: "2026-03-16", note: "Approved scope and problem statement" },
                ],
                meetings: [
                    { id: uid("mt"), projectId: "prj_solar", title: "Weekly Standup · Literature Review", date: "2026-03-17", notes: "Finalize Chapter 2 draft by March 27." },
                ],
                announcements: [
                    { id: uid("an"), projectId: "prj_solar", title: "Mid-semester progress review", date: "2026-03-18", body: "Upload section drafts 24 hours before our supervisor check-in." },
                ],
                rooms: {
                    prj_solar: {
                        lastReadAt: "2026-03-18T09:00:00.000Z",
                        messages: [{
                                id: "br_m1",
                                author: "Chidi Okafor",
                                text: "Should we separate street lighting and corridor loads in the evening meter readings?",
                                createdAt: "2026-03-18T08:42:00.000Z",
                                edited: false,
                                replyTo: null,
                                reactions: { "👍": ["Amina Bello"], "💡": ["Tobi Adeyemi"] },
                                attachments: [],
                            },
                            {
                                id: "br_m2",
                                author: "Tobi Adeyemi",
                                text: "Yes, separating them will make the peak-hour comparison chart much clearer for our supervisor review.",
                                createdAt: "2026-03-18T09:18:00.000Z",
                                edited: false,
                                replyTo: { id: "br_m1", author: "Chidi Okafor", excerpt: "Should we separate street lighting and corridor loads..." },
                                reactions: { "✅": ["Chidi Okafor"] },
                                attachments: [],
                            },
                        ],
                    },
                    prj_inverter: {
                        lastReadAt: "2026-03-18T10:00:00.000Z",
                        messages: [{
                            id: "br_m3",
                            author: "Kemi Ogunlade",
                            text: "Let us compare lithium vs AGM battery sizing assumptions before updating the spreadsheet.",
                            createdAt: "2026-03-18T09:50:00.000Z",
                            edited: false,
                            replyTo: null,
                            reactions: { "💡": [] },
                            attachments: [],
                        }, ],
                    },
                },
                roomIntroSeen: false,
            },
        };
    }

    function buildSampleState() {
        return {
            account: {
                fullName: "Amina Bello",
                email: "amina.bello@unilag.edu.ng",
                hasPassword: true,
                createdAt: todayIso(),
            },
            academic: {
                institution: "University of Lagos",
                department: "Electrical & Electronics Engineering",
                level: "400 Level",
                matricId: "ENG/2022/0148",
            },
            services: ["siwes"],
            serviceSetup: {
                siwes: {
                    orgName: "Ikeja Grid Engineering Services",
                    orgAddress: "Plot 14 Industrial Avenue, Ikeja, Lagos",
                    unit: "Operations & Maintenance",
                    supervisor: "Engr. F. Adeyemi",
                    startDate: "2026-03-02",
                    endDate: "2026-08-21",
                    workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday"],
                    startTime: "08:00",
                    endTime: "16:30",
                },
                swep: {
                    orgName: "Faculty of Engineering Workshops",
                    orgAddress: "Main Campus, Akoka, Lagos",
                    unit: "Electrical & Fitting Labs",
                    supervisor: "Mr. O. Ogunleye",
                    startDate: "2026-03-02",
                    endDate: "2026-04-24",
                    workingDays: ["Monday", "Tuesday", "Wednesday", "Friday"],
                    startTime: "09:00",
                    endTime: "15:00",
                },
            },
            settings: { reminderDigest: true },
            isSample: true,
            data: createSampleWorkspaceData(),
        };
    }

    function initPasswordToggles() {
        document.querySelectorAll("[data-toggle-password]").forEach(function(btn) {
            btn.addEventListener("click", function() {
                const input = document.getElementById(btn.getAttribute("data-toggle-password"));
                if (!input) return;
                const show = input.type === "password";
                input.type = show ? "text" : "password";
                btn.setAttribute("aria-pressed", String(show));
                btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
                const openEye = btn.querySelector("[data-eye='open']");
                const closedEye = btn.querySelector("[data-eye='closed']");
                if (openEye) openEye.hidden = show;
                if (closedEye) closedEye.hidden = !show;
            });
        });
    }

    /* ------------------------------------------------------------------------
       PAGE 1: LOGIN (login.html)
       ------------------------------------------------------------------------ */
    function initLoginPage() {
        initPasswordToggles();

        const auth = window.KOLEVO_AUTH;
        const form = document.getElementById("login-form");
        const alertBox = document.getElementById("login-alert");
        const configNotice = document.getElementById("login-config-notice");
        const googleSlot = document.getElementById("google-signin-slot");
        const googleBtn = document.getElementById("google-signin-btn");
        const idInput = document.getElementById("login-identifier");
        const pwInput = document.getElementById("login-password");
        const serviceInput = document.getElementById("login-service");
        if (serviceInput) {
            const loginParams = new URLSearchParams(window.location.search);
            const requestedService = String(loginParams.get("service") || getActiveServiceKey()).toLowerCase();
            if (["siwes", "swep", "projects"].indexOf(requestedService) !== -1) serviceInput.value = requestedService;
        }
        const rememberInput = document.getElementById("login-remember");
        const rememberOptions = document.querySelectorAll('input[name="remember"]');
        if (auth && typeof auth.getRememberMe === "function") {
            const savedChoice = auth.getRememberMe() ? "yes" : "no";
            rememberOptions.forEach(function(option) { option.checked = option.value === savedChoice; });
        }
        const isRememberSelected = function() {
            const selected = document.querySelector('input[name="remember"]:checked');
            return !selected || selected.value === "yes";
        };
        const applyRememberChoice = function() {
            if (auth && typeof auth.setRememberMe === "function") auth.setRememberMe(isRememberSelected());
        };
        rememberOptions.forEach(function(option) { option.addEventListener("change", applyRememberChoice); });
        applyRememberChoice();
        const submitBtn = document.getElementById("login-submit");
        const forgotBtn = document.getElementById("forgot-password-btn");
        const sampleBtn = document.getElementById("login-sample-btn");
        const demoHint = document.getElementById("login-demo-hint");
        const idErr = document.getElementById("login-identifier-error");
        const pwErr = document.getElementById("login-password-error");

        function clearErrors() {
            alertBox.hidden = true;
            idErr.hidden = true;
            pwErr.hidden = true;
            idInput.setAttribute("aria-invalid", "false");
            pwInput.setAttribute("aria-invalid", "false");
        }

        function showLoginError(message) {
            const text = String(message || "");
            alertBox.replaceChildren(document.createTextNode(text));
            const isDeletionPending = /awaiting account deletion/i.test(text);
            alertBox.style.backgroundColor = isDeletionPending ? "#eff6ff" : "";
            alertBox.style.borderColor = isDeletionPending ? "#bfdbfe" : "";
            alertBox.style.color = isDeletionPending ? "#1d4ed8" : "";
            if (/incorrect email or password/i.test(text)) {
                alertBox.appendChild(document.createTextNode(" "));
                const link = document.createElement("a");
                link.href = "./register.html";
                link.textContent = "Create a new account";
                link.style.fontWeight = "700";
                alertBox.appendChild(link);
            }
            alertBox.hidden = false;
        }
        try {
            const params = new URLSearchParams(window.location.search);
            if (params.get("account") === "deleted") {
                showLoginError("Your account has been successfully deleted. You can create a new KOLEVO account.");
                window.history.replaceState({}, document.title, window.location.pathname);
            } else if (params.get("account") === "deletion-pending") {
                showLoginError("Awaiting account deletion. Your request is being reviewed. You cannot sign in again until KOLEVO confirms that your account has been deleted.");
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } catch (_err) { /* ignore malformed URL state */ }

        function openRecoveryPasswordModal() {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Choose a new password for your KOLEVO account.</p>' +
                '<form class="modal-form" id="recovery-pw-form">' +
                '<div class="field"><label class="field-label" for="rec-newpw">New password</label><input class="input" id="rec-newpw" type="password" autocomplete="new-password" placeholder="Enter a new password" required /></div>' +
                '<div class="field"><label class="field-label" for="rec-confirmpw">Confirm new password</label><input class="input" id="rec-confirmpw" type="password" autocomplete="new-password" placeholder="Re-enter new password" required /><span class="field-error" id="rec-err" hidden></span></div>' +
                '<div class="modal-footer"><button class="btn btn-primary" id="rec-submit" type="submit">Update password</button></div></form>';
            const modal = openModal({ title: "Set new password", content: wrap });
            const errEl = wrap.querySelector("#rec-err");
            const submitEl = wrap.querySelector("#rec-submit");

            wrap.querySelector("#recovery-pw-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                errEl.hidden = true;
                const np = wrap.querySelector("#rec-newpw").value;
                const cf = wrap.querySelector("#rec-confirmpw").value;
                if (np !== cf) {
                    errEl.textContent = "New passwords do not match.";
                    errEl.hidden = false;
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(submitEl, true);
                try {
                    await auth.completePasswordReset({ password: np });
                    modal.close();
                    toast("Password updated. Redirecting to your workspace.", "success");
                    setSessionActive(false, true);
                    window.location.replace("./app.html");
                } catch (err) {
                    errEl.textContent = auth.formatAuthError(err);
                    errEl.hidden = false;
                } finally {
                    window.KOLEVO_UI.setButtonLoading(submitEl, false);
                }
            });
        }

        function showUnconfirmedEmailHelper(email) {
            if (!email) return;

            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<p style="font-size:0.92rem;color:var(--ink-body);margin:0 0 1rem;">Your email address <strong></strong> has not been verified. Enter the six-digit code sent to your inbox to continue.</p>' +
                '<form class="modal-form" id="login-email-verify-form" novalidate>' +
                '<div class="field"><label class="field-label" for="login-email-verify-code">Six-digit verification code</label><input class="input mono" id="login-email-verify-code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" placeholder="Enter 6-digit code" required /><span class="field-error" id="login-email-verify-error" hidden></span></div>' +
                '<div style="display:flex;flex-direction:column;gap:0.75rem;"><button class="btn btn-primary btn-lg" id="login-email-verify-submit" type="submit" style="width:100%;">Verify email &amp; sign in</button><button class="auth-link-btn" id="login-email-verify-resend" type="button">Resend verification code</button></div>' +
                '</form>';
            const emailLabel = wrap.querySelector("strong");
            emailLabel.textContent = email;
            const modal = openModal({ title: "Verify your email", content: wrap });
            const codeInput = wrap.querySelector("#login-email-verify-code");
            const errorEl = wrap.querySelector("#login-email-verify-error");
            const submitEl = wrap.querySelector("#login-email-verify-submit");
            const resendEl = wrap.querySelector("#login-email-verify-resend");

            wrap.querySelector("#login-email-verify-form").addEventListener("submit", async function(event) {
                event.preventDefault();
                errorEl.hidden = true;
                const code = String(codeInput.value || "").trim();
                if (!/^\d{6}$/.test(code)) {
                    errorEl.textContent = "Enter the six-digit code from your email.";
                    errorEl.hidden = false;
                    codeInput.focus();
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(submitEl, true);
                try {
                    const result = await auth.verifyEmailCode({ email: email, code: code });
                    if (result && result.status === "complete") {
                        modal.close();
                        toast("Email verified successfully. Opening your workspace.", "success");
                        await routeAuthenticatedUser(auth, isRememberSelected(), serviceInput && serviceInput.value);
                        return;
                    }
                    errorEl.textContent = "Your email was verified, but no sign-in session was returned. Please sign in again.";
                    errorEl.hidden = false;
                } catch (err) {
                    errorEl.textContent = auth.formatAuthError(err);
                    errorEl.hidden = false;
                } finally {
                    window.KOLEVO_UI.setButtonLoading(submitEl, false);
                }
            });

            resendEl.addEventListener("click", async function() {
                window.KOLEVO_UI.setButtonLoading(resendEl, true);
                errorEl.hidden = true;
                try {
                    await auth.resendEmailVerification(email);
                    toast("A new verification code has been sent to " + email + ".", "success");
                    codeInput.value = "";
                    codeInput.focus();
                } catch (err) {
                    errorEl.textContent = auth.formatAuthError(err);
                    errorEl.hidden = false;
                } finally {
                    window.KOLEVO_UI.setButtonLoading(resendEl, false);
                }
            });

            window.setTimeout(function() { codeInput.focus(); }, 50);
        }

        async function mountLoginGoogleButton() {
            if (!auth || !googleSlot || typeof auth.renderGoogleSignInButton !== "function") {
                return { rendered: false, reason: "stale_auth_script" };
            }
            const gisResult = await auth.renderGoogleSignInButton({
                container: googleSlot,
                context: "signin",
                text: "continue_with",
                onPending: function(busy) {
                    googleSlot.classList.toggle("is-busy", Boolean(busy));
                },
                onSuccess: async function() {
                    await routeAuthenticatedUser(auth, isRememberSelected(), serviceInput && serviceInput.value);
                },
                onError: function(err) {
                    showLoginError(auth.formatAuthError(err));
                },
                onCancel: function() {
                    showLoginError("Google sign-in was cancelled. Click the button again to continue.");
                },
            });
            if (gisResult && gisResult.rendered) {
                googleSlot.hidden = false;
                if (googleBtn) googleBtn.hidden = true;
            } else {
                googleSlot.hidden = true;
                if (googleBtn) googleBtn.hidden = false;
            }
            return gisResult;
        }

        // Handle Supabase Auth initialization, OAuth/email callbacks, recovery links, and redirects
        if (auth) {
            auth.init().then(async function(status) {
                if (!status.supabaseConfigured) {
                    if (configNotice) {
                        configNotice.textContent =
                            "Authentication setup pending: configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to enable real sign-in.";
                        configNotice.hidden = false;
                    }
                    return;
                }
                if (demoHint) demoHint.hidden = true;
                if (!status.supabaseReady) {
                    showLoginError(status.error || "Could not initialize Supabase Auth.");
                    return;
                }
                try {
                    const cb = await auth.handleRedirectCallbackIfPresent();
                    if (cb.recovery && auth.isAuthenticated()) {
                        openRecoveryPasswordModal();
                        return;
                    }
                    if (cb.handled && cb.authenticated) {
                        await routeAuthenticatedUser(auth, isRememberSelected(), serviceInput && serviceInput.value);
                        return;
                    }
                } catch (err) {
                    showLoginError(auth.formatAuthError(err));
                    return;
                }
                if (auth.isPasswordRecoveryPending() && auth.isAuthenticated()) {
                    openRecoveryPasswordModal();
                    return;
                }
                // Existing sessions must not bypass the login screen. Only explicit login
                // actions or a verified OAuth callback above may open the workspace.
                await mountLoginGoogleButton();
            });
        }

        if (googleBtn) {
            googleBtn.addEventListener("click", async function() {
                clearErrors();
                if (!auth ||
                    typeof auth.isGoogleConfigured !== "function" ||
                    typeof auth.renderGoogleSignInButton !== "function"
                ) {
                    showLoginError("Your browser loaded an outdated authentication script. Please hard-refresh the page and try again.");
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(googleBtn, true);
                try {
                    await auth.init();
                    const result = await mountLoginGoogleButton();
                    if (result && result.rendered) {
                        return;
                    }
                    if (result && result.reason === "missing_supabase") {
                        showLoginError("Google sign-in requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to be configured.");
                    } else if (result && result.reason === "supabase_error") {
                        showLoginError(result.error || "Could not initialize Supabase Auth.");
                    } else if (result && result.reason === "missing_google_client_id") {
                        showLoginError("Google sign-in is unavailable because /api/config did not return a valid googleClientId.");
                    } else if (result && result.error && !/Could not load script|Timed out loading script/i.test(result.error)) {
                        showLoginError(result.error);
                    } else {
                        showLoginError("Google Sign-In could not load. Check your connection or disable script blockers, then refresh the page.");
                    }
                } finally {
                    window.KOLEVO_UI.setButtonLoading(googleBtn, false);
                }
            });
        }

        form.addEventListener("submit", async function(event) {
            event.preventDefault();
            clearErrors();

            const email = idInput.value.trim();
            const password = pwInput.value;
            let bad = false;

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                idErr.textContent = "Please enter a valid email address.";
                idErr.hidden = false;
                idInput.setAttribute("aria-invalid", "true");
                bad = true;
            }
            if (!password) {
                pwErr.textContent = "Please enter your password.";
                pwErr.hidden = false;
                pwInput.setAttribute("aria-invalid", "true");
                bad = true;
            }
            if (bad) return;

            if (!auth || !auth.isSupabaseConfigured()) {
                showLoginError("Supabase Auth is not configured yet. Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to sign in.");
                return;
            }

            window.KOLEVO_UI.setButtonLoading(submitBtn, true);
            try {
                const result = await auth.signIn({ email: email, password: password });
                if (result.status === "complete") {
                    await routeAuthenticatedUser(auth, isRememberSelected(), serviceInput && serviceInput.value);
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(submitBtn, false);
                showLoginError("Sign-in could not be completed. Please try again.");
            } catch (err) {
                window.KOLEVO_UI.setButtonLoading(submitBtn, false);
                if (err && err.code === "email_not_confirmed") {
                    showUnconfirmedEmailHelper(err.email || email);
                    return;
                }
                showLoginError(auth.formatAuthError(err));
            }
        });

        forgotBtn.addEventListener("click", async function() {
            const wrap = document.createElement("div");
            if (auth && typeof auth.init === "function") {
                try { await auth.init(); } catch (_err) { /* configuration check below displays the actionable message */ }
            }
            if (!auth || !auth.isSupabaseConfigured()) {
                wrap.innerHTML =
                    '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Password reset sends a six-digit recovery code through KOLEVO email.</p>' +
                    '<div class="notice notice--info">Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to enable password resets.</div>';
                openModal({ title: "Forgot password", content: wrap });
                return;
            }

            wrap.innerHTML =
                '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Enter your account email. We will send a six-digit password reset code.</p>' +
                '<form class="modal-form" id="forgot-form">' +
                '<div class="field"><label class="field-label" for="fg-email">Email address</label><input class="input" id="fg-email" type="email" placeholder="you@university.edu" autocomplete="email" required /><span class="field-error" id="fg-err" hidden></span></div>' +
                '<div id="fg-sent-notice" class="notice notice--success" hidden></div>' +
                '<div id="fg-reset-fields" hidden>' +
                '<div class="field"><label class="field-label" for="fg-code">Six-digit recovery code</label><input class="input mono" id="fg-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="Enter 6-digit code" /></div>' +
                '<div class="field"><label class="field-label" for="fg-newpw">New password</label><input class="input" id="fg-newpw" type="password" autocomplete="new-password" placeholder="Enter a new password" /></div>' +
                '<div class="field"><label class="field-label" for="fg-confirmpw">Confirm new password</label><input class="input" id="fg-confirmpw" type="password" autocomplete="new-password" placeholder="Re-enter new password" /></div>' +
                '<button class="auth-link-btn" id="fg-resend" type="button">Resend recovery code</button>' +
                '</div>' +
                '<div class="modal-footer"><button class="btn btn-primary" id="fg-submit" type="submit">Send recovery code</button></div></form>';
            const modal = openModal({ title: "Reset your password", content: wrap });
            let step = "request";
            let resetEmail = "";
            const errEl = wrap.querySelector("#fg-err");
            const sentNotice = wrap.querySelector("#fg-sent-notice");
            const resetFields = wrap.querySelector("#fg-reset-fields");
            const submitEl = wrap.querySelector("#fg-submit");
            const resendEl = wrap.querySelector("#fg-resend");

            resendEl.addEventListener("click", async function() {
                errEl.hidden = true;
                window.KOLEVO_UI.setButtonLoading(resendEl, true);
                try {
                    await auth.requestPasswordReset(resetEmail);
                    sentNotice.textContent = "A new recovery code has been requested for " + resetEmail + ". Check your inbox.";
                    sentNotice.hidden = false;
                    toast("A new recovery code has been requested.", "success");
                } catch (err) {
                    errEl.textContent = auth.formatAuthError(err);
                    errEl.hidden = false;
                } finally {
                    window.KOLEVO_UI.setButtonLoading(resendEl, false);
                }
            });

            wrap.querySelector("#forgot-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                errEl.hidden = true;
                window.KOLEVO_UI.setButtonLoading(submitEl, true);
                try {
                    if (step === "request") {
                        const email = wrap.querySelector("#fg-email").value.trim();
                        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                            throw new Error("Enter a valid email address.");
                        }
                        await auth.requestPasswordReset(email);
                        resetEmail = email;
                        step = "confirm";
                        wrap.querySelector("#fg-email").readOnly = true;
                        sentNotice.textContent = "A six-digit recovery code has been sent to " + email + ". Enter the code and choose your new password.";
                        sentNotice.hidden = false;
                        resetFields.hidden = false;
                        submitEl.textContent = "Verify code and update password";
                        toast("Password reset code sent.", "success");
                    } else {
                        const code = wrap.querySelector("#fg-code").value.trim();
                        const newPw = wrap.querySelector("#fg-newpw").value;
                        const confirmPw = wrap.querySelector("#fg-confirmpw").value;
                        if (!/^\d{6}$/.test(code)) {
                            throw new Error("Enter the six-digit recovery code from your email.");
                        }
                        if (newPw !== confirmPw) {
                            throw new Error("New passwords do not match.");
                        }
                        const res = await auth.completePasswordReset({
                            email: resetEmail,
                            code: code,
                            password: newPw
                        });
                        modal.close();
                        if (res.status === "complete") {
                            toast("Password updated successfully. Continuing to KOLEVO.", "success");
                            await routeAuthenticatedUser(auth, isRememberSelected(), serviceInput && serviceInput.value);
                            return;
                        }
                        toast("Password updated. Please sign in with your new password.", "success");
                    }
                } catch (err) {
                    errEl.textContent = auth.formatAuthError(err);
                    errEl.hidden = false;
                } finally {
                    window.KOLEVO_UI.setButtonLoading(submitEl, false);
                }
            });
        });

        if (sampleBtn) {
            sampleBtn.addEventListener("click", function() {
                if (auth && auth.isSupabaseConfigured()) return;
                writeState(buildSampleState());
                setSessionActive(true, true);
                window.location.href = "./app.html";
            });
        }
    }

    /* ------------------------------------------------------------------------
       PAGE 2: ANIMATED MULTI-STEP REGISTRATION (register.html)
       ------------------------------------------------------------------------ */
    function initRegisterPage() {
        initPasswordToggles();

        const auth = window.KOLEVO_AUTH;
        const regConfigNotice = document.getElementById("register-config-notice");
        const regAlertBox = document.getElementById("register-alert");
        const googleSignupSlot = document.getElementById("google-signup-slot");
        const googleSignupBtn = document.getElementById("google-signup-btn");
        const verifyWrap = document.getElementById("verify-email-wrap");
        const verifyInput = document.getElementById("verify-email-code");
        const verifyErr = document.getElementById("verify-email-error");
        const verifyBtn = document.getElementById("verify-email-btn");
        const resendBtn = document.getElementById("resend-email-btn");
        const continueLoginBtn = document.getElementById("continue-to-login-btn");
        const createdHeading = document.getElementById("account-created-heading");
        const onboardingSignoutNote = document.getElementById("onboarding-signout-note");
        const onboardingUserEmail = document.getElementById("onboarding-user-email");
        const onboardingSignoutBtn = document.getElementById("onboarding-signout-btn");

        const params = new URLSearchParams(window.location.search);
        const preselect = String(params.get("service") || "").trim().toLowerCase();
        const initialService = ["siwes", "swep", "projects"].indexOf(preselect) !== -1 ? preselect : "siwes";

        let registeredEmail = "";
        let authenticatedMode = false;
        let activeUser = null;
        let existingSettings = {};
        let existingServiceSetup = {};

        const draft = {
            step: 1,
            maxReached: 1,
            account: { fullName: "", email: "", password: "", confirmPassword: "" },
            selectedService: initialService,
            serviceSelected: Boolean(initialService),
            academic: { institution: "", department: "", level: "", matricId: "" },
            // Empty workingDays initially so we NEVER assume Monday–Friday!
            serviceSetup: {
                siwes: {
                    orgName: "",
                    orgAddress: "",
                    unit: "",
                    supervisor: "",
                    startDate: "",
                    endDate: "",
                    workingDays: [],
                    startTime: "08:00",
                    endTime: "16:30",
                },
                swep: {
                    orgName: "",
                    orgAddress: "",
                    unit: "",
                    supervisor: "",
                    startDate: "",
                    endDate: "",
                    workingDays: [],
                    startTime: "09:00",
                    endTime: "15:00",
                },
            },
        };

        const stepLabel = document.getElementById("wizard-step-label");
        const heading = document.getElementById("wizard-heading");
        const subheading = document.getElementById("wizard-subheading");
        const stepper = document.getElementById("wizard-stepper");
        const alertBox = document.getElementById("register-alert");
        const backBtn = document.getElementById("wizard-back-btn");
        const nextBtn = document.getElementById("wizard-next-btn");
        const finishBtn = document.getElementById("wizard-finish-btn");
        const actionsBar = document.getElementById("wizard-actions");
        const footerNote = document.getElementById("register-footer-note");
        const setupContainer = document.getElementById("service-setup-container");
        const summaryContainer = document.getElementById("registration-summary");
        const stepButtons = Array.from(document.querySelectorAll("[data-step-nav]"));
        const stepSections = Array.from(document.querySelectorAll("[data-wizard-step]"));
        const serviceRadios = Array.from(document.querySelectorAll('input[name="selectedService"]'));
        const serviceCards = Array.from(document.querySelectorAll(".service-option[data-service]"));
        const pwInput = document.getElementById("reg-password");
        const strengthMeter = document.getElementById("password-strength");

        const STEP_COPY = {
            1: { label: "Step 1 of 5 · Authentication", title: "Create your account", sub: "Continue with Google or register with your email and password." },
            2: { label: "Step 2 of 5 · Service selection", title: "Choose your service", sub: "Select the single KOLEVO workflow for this account." },
            3: { label: "Step 3 of 5 · Academic information", title: "Your academic profile", sub: "Search for your institution or type it manually." },
            4: { label: "Step 4 of 5 · Placement information", title: "Placement & working schedule", sub: "Add your workplace details and actual working days." },
            5: { label: "Step 5 of 5 · Confirm setup", title: "Review and confirm", sub: "Check your details before opening your dashboard." },
            6: { label: "Email verification", title: "Verify your email", sub: "Confirm your email address to continue your setup." },
        };

        function clearErrors() {
            if (alertBox) alertBox.hidden = true;
            document.querySelectorAll("[data-error-for]").forEach(function(el) {
                el.hidden = true;
                el.textContent = "";
            });
            document.querySelectorAll("#register-form [aria-invalid='true']").forEach(function(el) { el.setAttribute("aria-invalid", "false"); });
            const sErr = document.getElementById("services-error");
            if (sErr) sErr.hidden = true;
        }

        function setError(id, msg) {
            const inp = document.getElementById(id);
            const err = document.querySelector("[data-error-for='" + id + "']");
            if (inp) inp.setAttribute("aria-invalid", "true");
            if (err) {
                err.textContent = msg;
                err.hidden = false;
            }
        }

        function showOnboardingError(msg) {
            if (regAlertBox) {
                regAlertBox.textContent = msg;
                regAlertBox.hidden = false;
            }
        }

        function syncServiceSelectionUI() {
            serviceRadios.forEach(function(radio) {
                radio.checked = radio.value === draft.selectedService;
            });
            serviceCards.forEach(function(card) {
                const key = card.getAttribute("data-service");
                card.classList.toggle("is-selected", key === draft.selectedService);
            });
        }

        serviceRadios.forEach(function(radio) {
            radio.addEventListener("change", function() {
                if (!radio.checked) return;
                draft.selectedService = radio.value;
                draft.serviceSelected = true;
                syncServiceSelectionUI();
                const sErr = document.getElementById("services-error");
                if (sErr) sErr.hidden = true;
            });
        });
        syncServiceSelectionUI();

        if (pwInput && strengthMeter) {
            pwInput.addEventListener("input", function() {
                const pw = pwInput.value;
                let score = 0;
                if (pw.length >= 8) score++;
                if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
                if (/\d/.test(pw)) score++;
                if (/[^A-Za-z0-9]/.test(pw)) score++;
                strengthMeter.setAttribute("data-score", String(score));
            });
        }

        mountInstitutionCombobox(document.getElementById("reg-institution"), null);

        function hydrateDraftFromProfile(user, profile) {
            activeUser = user || activeUser;
            const p = profile && typeof profile === "object" ? profile : {};
            const serviceData = p.service_data && typeof p.service_data === "object" ? p.service_data : {};
            const st = (p.settings && typeof p.settings === "object" ? p.settings : serviceData.settings) || {};
            existingSettings = Object.assign({}, existingSettings, st);
            existingServiceSetup = (p.service_setup && typeof p.service_setup === "object" ? p.service_setup : serviceData.service_setup) || {};

            draft.account.fullName = p.full_name || (activeUser && activeUser.fullName) || draft.account.fullName || "";
            draft.account.email = p.email || (activeUser && activeUser.email) || draft.account.email || "";

            const primary = String(p.service_type || "").trim().toLowerCase();
            const profileHasExplicitService = Boolean(primary && (st.serviceSelected === true || String(p.institution || "").trim()));
            if (profileHasExplicitService) {
                draft.selectedService = primary;
                draft.serviceSelected = true;
            } else if (initialService && !draft.selectedService) {
                draft.selectedService = initialService;
            }

            draft.academic.institution = p.institution || draft.academic.institution || "";
            draft.academic.department = p.department || draft.academic.department || "";
            draft.academic.level = p.level || draft.academic.level || "";
            draft.academic.matricId = p.matric_id || draft.academic.matricId || "";

            ["siwes", "swep"].forEach(function(k) {
                const s = existingServiceSetup[k];
                if (s && typeof s === "object") {
                    draft.serviceSetup[k] = Object.assign({}, draft.serviceSetup[k], s, {
                        workingDays: normalizeDays(s.workingDays),
                    });
                }
            });

            const instInput = document.getElementById("reg-institution");
            const deptInput = document.getElementById("reg-department");
            const levelInput = document.getElementById("reg-level");
            const matricInput = document.getElementById("reg-matric");
            if (instInput) instInput.value = draft.academic.institution;
            if (deptInput) deptInput.value = draft.academic.department;
            if (levelInput) levelInput.value = draft.academic.level;
            if (matricInput) matricInput.value = draft.academic.matricId;

            syncServiceSelectionUI();
        }

        function buildOnboardingProfilePayload(extraSettings) {
            const mergedSettings = Object.assign({
                    reminderDigest: true,
                    reminderLeadDays: "2",
                },
                existingSettings,
                extraSettings || {}
            );
            const payload = {
                service: draft.selectedService || getActiveServiceKey(),
                full_name: draft.account.fullName || (activeUser && activeUser.fullName) || "",
                settings: mergedSettings,
            };
            if (draft.academic.institution) payload.institution = draft.academic.institution;
            if (draft.academic.department) payload.department = draft.academic.department;
            if (draft.academic.level) payload.level = draft.academic.level;
            if (draft.academic.matricId) payload.matric_id = draft.academic.matricId;

            const setupOut = Object.assign({}, existingServiceSetup);
            if (draft.selectedService === "siwes" || draft.selectedService === "swep") {
                const k = draft.selectedService;
                const cur = draft.serviceSetup[k] || {};
                setupOut[k] = Object.assign({}, existingServiceSetup[k] || {}, {
                    orgName: cur.orgName || "",
                    orgAddress: cur.orgAddress || "",
                    unit: cur.unit || "",
                    supervisor: cur.supervisor || "",
                    startDate: cur.startDate || "",
                    endDate: cur.endDate || "",
                    startTime: cur.startTime || "",
                    endTime: cur.endTime || "",
                    workingDays: normalizeDays(cur.workingDays),
                });
            }
            payload.service_setup = setupOut;
            return payload;
        }

        function persistLocalOnboardingState(completed) {
            const prev = readState();
            const baseData = prev && prev.account && activeUser && prev.account.userId === activeUser.id && prev.data ?
                prev.data :
                createEmptyWorkspaceData();
            const nextState = {
                account: {
                    userId: (activeUser && activeUser.id) || "",
                    fullName: draft.account.fullName || (activeUser && activeUser.fullName) || "",
                    email: draft.account.email || (activeUser && activeUser.email) || "",
                    avatarDataUrl: (prev && prev.account && activeUser && prev.account.userId === activeUser.id && prev.account.avatarDataUrl) || "",
                    createdAt: (activeUser && activeUser.createdAt ? String(activeUser.createdAt).slice(0, 10) : todayIso()),
                },
                academic: Object.assign({}, (prev && prev.academic) || {}, draft.academic),
                services: draft.selectedService ? [draft.selectedService] : ["siwes"],
                serviceSetup: Object.assign({}, existingServiceSetup, {
                    siwes: Object.assign({}, existingServiceSetup.siwes || {}, draft.serviceSetup.siwes, { workingDays: normalizeDays(draft.serviceSetup.siwes.workingDays) }),
                    swep: Object.assign({}, existingServiceSetup.swep || {}, draft.serviceSetup.swep, { workingDays: normalizeDays(draft.serviceSetup.swep.workingDays) }),
                }),
                settings: Object.assign({ reminderDigest: true, reminderLeadDays: "2" },
                    existingSettings, {
                        onboardingCompleted: Boolean(completed),
                        serviceSelected: Boolean(draft.selectedService),
                    }
                ),
                isSample: false,
                data: baseData,
            };
            writeState(nextState);
            return nextState;
        }

        async function enterAuthenticatedOnboarding(user) {
            activeUser = user || (auth ? auth.getUser() : null);
            let profile = null;
            if (auth && typeof auth.fetchProfile === "function") {
                try {
                    setActiveServiceKey(draft.selectedService || initialService);
                    profile = await auth.fetchProfile(draft.selectedService || initialService);
                } catch (_err) {
                    profile = null;
                }
            }

            const resumeStep = getOnboardingResumeStep(profile);
            if (resumeStep === 0) {
                setSessionActive(false, true);
                window.location.replace("./app.html");
                return;
            }

            authenticatedMode = true;
            hydrateDraftFromProfile(activeUser, profile);
            draft.maxReached = Math.max(draft.maxReached, resumeStep);

            if (onboardingSignoutNote && onboardingUserEmail) {
                onboardingUserEmail.textContent = draft.account.email || (activeUser && activeUser.email) || "";
                onboardingSignoutNote.hidden = false;
            }
            if (footerNote) footerNote.hidden = true;
            if (googleSignupSlot) googleSignupSlot.hidden = true;
            if (googleSignupBtn) googleSignupBtn.hidden = true;

            goToStep(resumeStep);
        }

        function buildWorkplaceForm(key) {
            const d = draft.serviceSetup[key];
            const title = key === "siwes" ? "SIWES / Industrial Training Placement" : "SWEP Placement & Schedule";
            const daysHtml = FULL_WEEKDAYS.map(function(day) {
                const active = d.workingDays.includes(day);
                return (
                    '<button class="day-btn' + (active ? " is-active" : "") + '" type="button" data-day-toggle="' + key + ":" + day + '" aria-pressed="' + active + '">' +
                    day +
                    "</button>"
                );
            }).join("");

            return (
                '<div class="setup-block">' +
                '<div class="setup-block-head">' +
                '<span class="setup-block-title">' + esc(title) + "</span>" +
                '<span class="field-hint">' + (d.workingDays.length ? d.workingDays.length + " day(s) selected" : "Select your actual working days") + "</span>" +
                "</div>" +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="' + key + '-org">Organisation name</label><input class="input" id="' + key + '-org" type="text" value="' + esc(d.orgName) + '" placeholder="e.g. Lagos Power Services" required /><span class="field-error" data-error-for="' + key + '-org" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-unit">Assigned department / unit</label><input class="input" id="' + key + '-unit" type="text" value="' + esc(d.unit) + '" placeholder="e.g. Maintenance & Operations" required /><span class="field-error" data-error-for="' + key + '-unit" hidden></span></div>' +
                "</div>" +
                '<div class="field"><label class="field-label" for="' + key + '-addr">Organisation address</label><input class="input" id="' + key + '-addr" type="text" value="' + esc(d.orgAddress) + '" placeholder="Street, city, state" required /><span class="field-error" data-error-for="' + key + '-addr" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-sup">Workplace supervisor name <span class="field-hint">(optional)</span></label><input class="input" id="' + key + '-sup" type="text" value="' + esc(d.supervisor) + '" placeholder="Name if assigned" /></div>' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="' + key + '-start">Placement start date</label><input class="input" id="' + key + '-start" type="date" max="2027-12-31" value="' + esc(d.startDate) + '" required /><span class="field-error" data-error-for="' + key + '-start" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-end">Expected completion date</label><input class="input" id="' + key + '-end" type="date" max="2027-12-31" value="' + esc(d.endDate) + '" required /><span class="field-error" data-error-for="' + key + '-end" hidden></span></div>' +
                "</div>" +
                '<div class="field">' +
                '<span class="field-label">Working days (select all days you actually attend)</span>' +
                '<div class="days-picker" role="group" aria-label="Working days for ' + esc(SERVICE_META[key].short) + '">' + daysHtml + "</div>" +
                '<span class="field-error" data-error-for="' + key + '-days" hidden></span>' +
                "</div>" +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="' + key + '-stime">Daily resumption time</label><input class="input" id="' + key + '-stime" type="time" value="' + esc(d.startTime) + '" required /><span class="field-error" data-error-for="' + key + '-stime" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-etime">Daily closing time</label><input class="input" id="' + key + '-etime" type="time" value="' + esc(d.endTime) + '" required /><span class="field-error" data-error-for="' + key + '-etime" hidden></span></div>' +
                "</div></div>"
            );
        }

        function renderSetupStep() {
            if (draft.selectedService === "siwes" || draft.selectedService === "swep") {
                setupContainer.innerHTML = buildWorkplaceForm(draft.selectedService);
            } else {
                setupContainer.innerHTML =
                    '<div class="setup-block">' +
                    '<div class="setup-block-head"><span class="setup-block-title">Project Collaboration</span><span class="field-hint">Ready to go</span></div>' +
                    '<p style="font-size: 0.92rem; color: var(--ink-body);">No workplace placement details are required for Project Collaboration. Continue to review and finish your setup.</p></div>';
            }

            setupContainer.querySelectorAll("[data-day-toggle]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const parts = btn.getAttribute("data-day-toggle").split(":");
                    const svc = parts[0];
                    const day = parts[1];
                    const arr = draft.serviceSetup[svc].workingDays;
                    const idx = arr.indexOf(day);
                    if (idx >= 0) arr.splice(idx, 1);
                    else arr.push(day);
                    arr.sort(function(a, b) { return FULL_WEEKDAYS.indexOf(a) - FULL_WEEKDAYS.indexOf(b); });
                    const active = arr.includes(day);
                    btn.classList.toggle("is-active", active);
                    btn.setAttribute("aria-pressed", String(active));
                    const err = document.querySelector("[data-error-for='" + svc + "-days']");
                    if (err && arr.length) err.hidden = true;
                    const hint = btn.closest(".setup-block").querySelector(".setup-block-head .field-hint");
                    if (hint) hint.textContent = arr.length ? arr.length + " day(s) selected" : "Select your actual working days";
                });
            });
        }

        function captureSetup() {
            const key = draft.selectedService;
            if (key !== "siwes" && key !== "swep") return;
            const org = document.getElementById(key + "-org");
            if (!org) return;
            draft.serviceSetup[key].orgName = org.value.trim();
            draft.serviceSetup[key].unit = document.getElementById(key + "-unit").value.trim();
            draft.serviceSetup[key].orgAddress = document.getElementById(key + "-addr").value.trim();
            draft.serviceSetup[key].supervisor = document.getElementById(key + "-sup").value.trim();
            draft.serviceSetup[key].startDate = document.getElementById(key + "-start").value;
            draft.serviceSetup[key].endDate = document.getElementById(key + "-end").value;
            draft.serviceSetup[key].startTime = document.getElementById(key + "-stime").value;
            draft.serviceSetup[key].endTime = document.getElementById(key + "-etime").value;
        }

        function renderSummary() {
            const svcMeta = SERVICE_META[draft.selectedService] || { label: "Not selected", short: "Service" };
            let html =
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Account</span></div>' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Full name</span><span class="summary-value">' + esc(draft.account.fullName) + "</span></div>" +
                '<div><span class="summary-label">Email</span><span class="summary-value">' + esc(draft.account.email) + "</span></div>" +
                "</div></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Selected service</span><button class="auth-link-btn" type="button" data-edit-step="2">Edit</button></div>' +
                '<p class="summary-value">' + esc(svcMeta.label) + "</p></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Academic profile</span><button class="auth-link-btn" type="button" data-edit-step="3">Edit</button></div>' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Institution</span><span class="summary-value">' + esc(draft.academic.institution) + "</span></div>" +
                '<div><span class="summary-label">Academic department</span><span class="summary-value">' + esc(draft.academic.department) + "</span></div>" +
                '<div><span class="summary-label">Level</span><span class="summary-value">' + esc(draft.academic.level) + "</span></div>" +
                '<div><span class="summary-label">Student ID</span><span class="summary-value mono">' + esc(draft.academic.matricId) + "</span></div>" +
                "</div></div>";

            if (draft.selectedService === "siwes" || draft.selectedService === "swep") {
                const s = draft.serviceSetup[draft.selectedService];
                html +=
                    '<div class="summary-section">' +
                    '<div class="summary-section-head"><span class="summary-section-title">' + esc(svcMeta.short) + ' placement &amp; schedule</span><button class="auth-link-btn" type="button" data-edit-step="4">Edit</button></div>' +
                    '<div class="summary-rows">' +
                    '<div><span class="summary-label">Organisation</span><span class="summary-value">' + esc(s.orgName) + "</span></div>" +
                    '<div><span class="summary-label">Department / unit</span><span class="summary-value">' + esc(s.unit) + "</span></div>" +
                    '<div><span class="summary-label">Address</span><span class="summary-value">' + esc(s.orgAddress) + "</span></div>" +
                    (s.supervisor ? '<div><span class="summary-label">Supervisor</span><span class="summary-value">' + esc(s.supervisor) + "</span></div>" : "") +
                    '<div><span class="summary-label">Dates</span><span class="summary-value">' + esc(formatDate(s.startDate)) + " – " + esc(formatDate(s.endDate)) + "</span></div>" +
                    '<div><span class="summary-label">Working days</span><span class="summary-value">' + esc(s.workingDays.join(", ")) + "</span></div>" +
                    '<div><span class="summary-label">Daily hours</span><span class="summary-value">' + esc(s.startTime) + " – " + esc(s.endTime) + "</span></div>" +
                    "</div></div>";
            }

            summaryContainer.innerHTML = html;
            summaryContainer.querySelectorAll("[data-edit-step]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    goToStep(Number(btn.getAttribute("data-edit-step")));
                });
            });
        }

        function goToStep(target) {
            clearErrors();
            const direction = target >= draft.step ? "next" : "prev";
            draft.step = target;
            if (target > draft.maxReached && target <= 5) draft.maxReached = target;

            if (target === 4) renderSetupStep();
            if (target === 5) renderSummary();

            const copy = STEP_COPY[target];
            if (copy) {
                stepLabel.textContent = copy.label;
                heading.textContent = copy.title;
                subheading.textContent = copy.sub;
            }

            stepSections.forEach(function(sec) {
                const idx = Number(sec.getAttribute("data-wizard-step"));
                sec.classList.remove("slide-in-next", "slide-in-prev");
                if (idx === target) {
                    sec.hidden = false;
                    void sec.offsetWidth;
                    sec.classList.add(direction === "next" ? "slide-in-next" : "slide-in-prev");
                } else {
                    sec.hidden = true;
                }
            });

            stepButtons.forEach(function(btn) {
                const idx = Number(btn.getAttribute("data-step-nav"));
                btn.classList.toggle("is-active", idx === target);
                btn.classList.toggle("is-complete", idx < target || (authenticatedMode && idx === 1));
                const blockedAuthBack = authenticatedMode && idx === 1;
                btn.disabled = blockedAuthBack || idx > draft.maxReached || target === 6;
                if (idx === target) btn.setAttribute("aria-current", "step");
                else btn.removeAttribute("aria-current");
            });

            if (target === 6) {
                stepper.hidden = true;
                actionsBar.hidden = true;
                if (footerNote) footerNote.hidden = true;
            } else {
                stepper.hidden = false;
                actionsBar.hidden = false;
                if (footerNote) footerNote.hidden = authenticatedMode;
                if (onboardingSignoutNote) onboardingSignoutNote.hidden = !authenticatedMode;
                const minStep = authenticatedMode ? 2 : 1;
                backBtn.hidden = target <= minStep;
                nextBtn.hidden = target === 5;
                finishBtn.hidden = target !== 5;
                if (target === 1) nextBtn.textContent = "Create account & continue";
                else if (target === 4) nextBtn.textContent = "Review setup";
                else nextBtn.textContent = "Continue";
            }
        }

        function validate(step) {
            clearErrors();
            let ok = true;
            if (step === 1) {
                draft.account.fullName = document.getElementById("reg-fullname").value.trim();
                draft.account.email = document.getElementById("reg-email").value.trim();
                draft.account.password = document.getElementById("reg-password").value;
                draft.account.confirmPassword = document.getElementById("reg-confirm").value;

                if (draft.account.fullName.length < 2) {
                    setError("reg-fullname", "Please enter your full name.");
                    ok = false;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.account.email)) {
                    setError("reg-email", "Enter a valid email address.");
                    ok = false;
                }
                if (draft.account.confirmPassword !== draft.account.password) {
                    setError("reg-confirm", "Passwords do not match.");
                    ok = false;
                }
            }
            if (step === 2) {
                if (!draft.selectedService || !SERVICE_META[draft.selectedService]) {
                    const sErr = document.getElementById("services-error");
                    if (sErr) {
                        sErr.textContent = "Please select one service to continue.";
                        sErr.hidden = false;
                    }
                    ok = false;
                }
            }
            if (step === 3) {
                draft.academic.institution = document.getElementById("reg-institution").value.trim();
                draft.academic.department = document.getElementById("reg-department").value.trim();
                draft.academic.level = document.getElementById("reg-level").value;
                draft.academic.matricId = document.getElementById("reg-matric").value.trim();

                if (!draft.academic.institution) {
                    setError("reg-institution", "Please select or type your institution.");
                    ok = false;
                }
                if (!draft.academic.department) {
                    setError("reg-department", "Enter your academic department.");
                    ok = false;
                }
                if (!draft.academic.level) {
                    setError("reg-level", "Select your academic level.");
                    ok = false;
                }
                if (!draft.academic.matricId) {
                    setError("reg-matric", "Enter your matriculation or student ID.");
                    ok = false;
                }
            }
            if (step === 4) {
                captureSetup();
                const k = draft.selectedService;
                if (k === "siwes" || k === "swep") {
                    const s = draft.serviceSetup[k];
                    if (!s.orgName) {
                        setError(k + "-org", "Organisation name is required.");
                        ok = false;
                    }
                    if (!s.unit) {
                        setError(k + "-unit", "Assigned department or unit is required.");
                        ok = false;
                    }
                    if (!s.orgAddress) {
                        setError(k + "-addr", "Organisation address is required.");
                        ok = false;
                    }
                    if (!s.startDate) {
                        setError(k + "-start", "Select a start date.");
                        ok = false;
                    }
                    if (!s.endDate) {
                        setError(k + "-end", "Select an expected completion date.");
                        ok = false;
                    } else if ((s.startDate && s.startDate > "2027-12-31") || s.endDate > "2027-12-31") {
                        setError(k + "-end", "Placement dates are limited to 31 December 2027 for now.");
                        ok = false;
                    } else if (s.startDate && s.endDate < s.startDate) {
                        setError(k + "-end", "Completion date must be after start date.");
                        ok = false;
                    }
                    if (!s.workingDays.length) {
                        setError(k + "-days", "Select at least one working day.");
                        ok = false;
                    }
                    if (!s.startTime) {
                        setError(k + "-stime", "Select a resumption time.");
                        ok = false;
                    }
                    if (!s.endTime) {
                        setError(k + "-etime", "Select a closing time.");
                        ok = false;
                    }
                }
            }
            if (!ok) {
                showOnboardingError("Please complete the highlighted fields before continuing.");
            }
            return ok;
        }

        async function mountRegisterGoogleButton() {
            if (!auth || !googleSignupSlot || typeof auth.renderGoogleSignInButton !== "function") {
                return { rendered: false, reason: "stale_auth_script" };
            }
            const gisResult = await auth.renderGoogleSignInButton({
                container: googleSignupSlot,
                context: "signup",
                text: "continue_with",
                getProfileDraft: function() {
                    return {
                        full_name: (draft && draft.account && draft.account.fullName) || "",
                        selectedService: draft.selectedService || "",
                    };
                },
                onPending: function(busy) {
                    googleSignupSlot.classList.toggle("is-busy", Boolean(busy));
                },
                onSuccess: async function(user) {
                    setSessionActive(false, true);
                    await enterAuthenticatedOnboarding(user);
                },
                onError: function(err) {
                    showOnboardingError(auth.formatAuthError(err));
                },
                onCancel: function() {
                    showOnboardingError("Google sign-in was cancelled. Click the button again to continue.");
                },
            });
            if (gisResult && gisResult.rendered) {
                googleSignupSlot.hidden = false;
                if (googleSignupBtn) googleSignupBtn.hidden = true;
            } else {
                googleSignupSlot.hidden = true;
                if (googleSignupBtn) googleSignupBtn.hidden = false;
            }
            return gisResult;
        }

        if (onboardingSignoutBtn) {
            onboardingSignoutBtn.addEventListener("click", async function() {
                setSessionActive(false, true);
                if (auth) {
                    try {
                        await auth.signOut({ redirectUrl: "./login.html" });
                        return;
                    } catch (err) {
                        showOnboardingError(auth.formatAuthError(err));
                        return;
                    }
                }
                window.location.replace("./login.html");
            });
        }

        if (auth) {
            auth.init().then(async function(status) {
                if (!status.supabaseConfigured) {
                    if (regConfigNotice) {
                        regConfigNotice.textContent =
                            "Authentication setup pending: configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before creating real accounts.";
                        regConfigNotice.hidden = false;
                    }
                    return;
                }
                if (!status.supabaseReady) {
                    showOnboardingError(status.error || "Could not initialize Supabase Auth.");
                    return;
                }
                try {
                    const cb = await auth.handleRedirectCallbackIfPresent();
                    if (cb.handled && cb.authenticated) {
                        setSessionActive(false, true);
                        await enterAuthenticatedOnboarding(auth.getUser());
                        return;
                    }
                } catch (err) {
                    showOnboardingError(auth.formatAuthError(err));
                    return;
                }
                if (auth.isAuthenticated()) {
                    setSessionActive(false, true);
                    await enterAuthenticatedOnboarding(auth.getUser());
                    return;
                }
                await mountRegisterGoogleButton();
            });
        }

        if (googleSignupBtn) {
            googleSignupBtn.addEventListener("click", async function() {
                if (regAlertBox) regAlertBox.hidden = true;
                if (!auth ||
                    typeof auth.isGoogleConfigured !== "function" ||
                    typeof auth.renderGoogleSignInButton !== "function"
                ) {
                    showOnboardingError("Your browser loaded an outdated authentication script. Please hard-refresh the page and try again.");
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(googleSignupBtn, true);
                try {
                    await auth.init();
                    const result = await mountRegisterGoogleButton();
                    if (result && result.rendered) return;
                    if (result && result.reason === "missing_supabase") {
                        showOnboardingError("Google sign-in requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to be configured.");
                    } else if (result && result.reason === "supabase_error") {
                        showOnboardingError(result.error || "Could not initialize Supabase Auth.");
                    } else if (result && result.reason === "missing_google_client_id") {
                        showOnboardingError("Google sign-in is unavailable because /api/config did not return a valid googleClientId.");
                    } else if (result && result.error && !/Could not load script|Timed out loading script/i.test(result.error)) {
                        showOnboardingError(result.error);
                    } else {
                        showOnboardingError("Google Sign-In could not load. Check your connection or disable script blockers, then refresh the page.");
                    }
                } finally {
                    window.KOLEVO_UI.setButtonLoading(googleSignupBtn, false);
                }
            });
        }

        if (verifyBtn && verifyInput) {
            verifyBtn.addEventListener("click", async function() {
                if (verifyErr) verifyErr.hidden = true;
                const emailForVerify = registeredEmail || (draft && draft.account && draft.account.email) || "";
                window.KOLEVO_UI.setButtonLoading(verifyBtn, true);
                try {
                    const result = await auth.verifyEmailCode({
                        email: emailForVerify,
                        code: verifyInput.value,
                    });
                    if (result.status === "complete") {
                        setSessionActive(false, true);
                        toast("Email verified. Let's complete your setup.", "success");
                        await enterAuthenticatedOnboarding(auth.getUser());
                        return;
                    }
                    toast("Email verified. Please sign in to continue your setup.", "success");
                    window.location.replace("./login.html");
                } catch (err) {
                    if (verifyErr) {
                        verifyErr.textContent = auth.formatAuthError(err);
                        verifyErr.hidden = false;
                    }
                } finally {
                    window.KOLEVO_UI.setButtonLoading(verifyBtn, false);
                }
            });
        }

        if (resendBtn) {
            resendBtn.addEventListener("click", async function() {
                if (verifyErr) verifyErr.hidden = true;
                const emailForResend = registeredEmail || (draft && draft.account && draft.account.email) || "";
                try {
                    await auth.resendEmailVerification(emailForResend);
                    toast("A new verification email has been sent to " + emailForResend + ".", "success");
                } catch (err) {
                    if (verifyErr) {
                        verifyErr.textContent = auth.formatAuthError(err);
                        verifyErr.hidden = false;
                    }
                }
            });
        }

        stepButtons.forEach(function(btn) {
            btn.addEventListener("click", function() {
                if (draft.step === 4) captureSetup();
                const target = Number(btn.getAttribute("data-step-nav"));
                const minStep = authenticatedMode ? 2 : 1;
                if (target >= minStep && target <= draft.maxReached && draft.step !== 6) goToStep(target);
            });
        });

        backBtn.addEventListener("click", function() {
            if (draft.step === 4) captureSetup();
            const minStep = authenticatedMode ? 2 : 1;
            if (draft.step > minStep) goToStep(draft.step - 1);
        });

        nextBtn.addEventListener("click", async function() {
            if (!validate(draft.step)) return;

            // Step 1: Create account with Supabase Auth (email/password)
            if (draft.step === 1) {
                if (!auth || !auth.isSupabaseConfigured()) {
                    showOnboardingError("Supabase Auth is not configured yet. Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to create real accounts.");
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(nextBtn, true);
                try {
                    const res = await auth.signUp({
                        fullName: draft.account.fullName,
                        email: draft.account.email,
                        password: draft.account.password,
                        metadata: {
                            full_name: draft.account.fullName,
                        },
                    });
                    registeredEmail = draft.account.email;
                    const msg = document.getElementById("account-created-msg");
                    if (res.requiresVerification) {
                        setSessionActive(false, true);
                        if (createdHeading) createdHeading.textContent = "Verify your email";
                        if (msg) {
                            msg.textContent =
                                "We sent a six-digit verification code to " +
                                draft.account.email +
                                ". Enter the code below to verify your email and continue your setup.";
                        }
                        if (verifyWrap) verifyWrap.hidden = false;
                        if (continueLoginBtn) continueLoginBtn.hidden = false;
                        goToStep(6);
                        return;
                    }
                    if (res.status === "complete") {
                        setSessionActive(false, true);
                        activeUser = auth.getUser();
                        authenticatedMode = true;
                        if (onboardingSignoutNote && onboardingUserEmail) {
                            onboardingUserEmail.textContent = draft.account.email;
                            onboardingSignoutNote.hidden = false;
                        }
                        if (googleSignupSlot) googleSignupSlot.hidden = true;
                        if (googleSignupBtn) googleSignupBtn.hidden = true;
                        draft.maxReached = Math.max(draft.maxReached, 2);
                        toast(res.existingIdentity ? "Existing email verified. Choose a service for this account." : "Account created. Next, choose your service.", "success");
                        goToStep(2);
                        return;
                    }
                    showOnboardingError("Registration needs additional verification (" + res.status + "). Check your Supabase Auth settings.");
                } catch (err) {
                    if (err && err.code === "email_not_confirmed") {
                        registeredEmail = err.email || draft.account.email;
                        const msg = document.getElementById("account-created-msg");
                        if (createdHeading) createdHeading.textContent = "Verify your email";
                        if (msg) msg.textContent = "This email already has a KOLEVO login but has not been verified. Enter the six-digit code sent to your inbox to continue.";
                        if (verifyWrap) verifyWrap.hidden = false;
                        if (continueLoginBtn) continueLoginBtn.hidden = true;
                        goToStep(6);
                    } else {
                        showOnboardingError(auth.formatAuthError(err));
                    }
                } finally {
                    window.KOLEVO_UI.setButtonLoading(nextBtn, false);
                }
                return;
            }

            // Steps 2, 3, 4: Save progress to this service account before advancing.
            if (authenticatedMode && auth && auth.isAuthenticated()) {
                const nextStep = draft.step + 1;
                window.KOLEVO_UI.setButtonLoading(nextBtn, true);
                try {
                    const stepSettings = {
                        onboardingCompleted: false,
                        serviceSelected: draft.step >= 2 && Boolean(draft.selectedService),
                        onboardingStep: nextStep,
                    };
                    const synced = await auth.syncProfile(buildOnboardingProfilePayload(stepSettings));
                    existingSettings = Object.assign({}, existingSettings, stepSettings, synced && synced.settings ? synced.settings : {});
                    if (synced && synced.service_setup && typeof synced.service_setup === "object") {
                        existingServiceSetup = synced.service_setup;
                    }
                    persistLocalOnboardingState(false);
                    goToStep(nextStep);
                } catch (err) {
                    showOnboardingError(auth.formatAuthError(err));
                } finally {
                    window.KOLEVO_UI.setButtonLoading(nextBtn, false);
                }
                return;
            }

            goToStep(draft.step + 1);
        });

        finishBtn.addEventListener("click", async function() {
            clearErrors();
            if (!draft.selectedService || !SERVICE_META[draft.selectedService]) {
                goToStep(2);
                const sErr = document.getElementById("services-error");
                if (sErr) {
                    sErr.textContent = "Please select one service before completing setup.";
                    sErr.hidden = false;
                }
                return;
            }
            if (!auth || !auth.isAuthenticated()) {
                showOnboardingError("Please sign in again to save your setup.");
                return;
            }

            window.KOLEVO_UI.setButtonLoading(finishBtn, true);
            try {
                setActiveServiceKey(draft.selectedService);
                const doneSettings = {
                    onboardingCompleted: true,
                    serviceSelected: true,
                    onboardingStep: 5,
                };
                const synced = await auth.syncProfile(buildOnboardingProfilePayload(doneSettings));
                existingSettings = Object.assign({}, existingSettings, doneSettings, synced && synced.settings ? synced.settings : {});
                if (synced && synced.service_setup && typeof synced.service_setup === "object") {
                    existingServiceSetup = synced.service_setup;
                }
                persistLocalOnboardingState(true);
                setSessionActive(false, true);
                toast("Setup complete. Opening your workspace.", "success");
                window.location.replace("./app.html");
            } catch (err) {
                showOnboardingError(auth.formatAuthError(err));
                window.KOLEVO_UI.setButtonLoading(finishBtn, false);
            }
        });

        goToStep(1);
    }

    /* ------------------------------------------------------------------------
       PAGE 3: ADAPTIVE DASHBOARD (app.html)
       ------------------------------------------------------------------------ */
    async function initDashboardPage() {
        const auth = window.KOLEVO_AUTH;
        const gate = document.getElementById("app-gate");
        const authCheckingState = document.getElementById("auth-checking-state");
        const authGateContent = document.getElementById("auth-gate-content");
        const appGateMsg = document.getElementById("app-gate-msg");
        const shell = document.getElementById("app-shell");
        const gateSampleBtn = document.getElementById("gate-sample-btn");
        const sidebar = document.getElementById("app-sidebar");
        const sidebarBackdrop = document.getElementById("sidebar-backdrop");
        const sidebarOpenBtn = document.getElementById("sidebar-open-btn");
        const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
        const sidebarNav = document.getElementById("sidebar-nav");
        const sidebarInst = document.getElementById("sidebar-institution");
        const topbarCrumb = document.getElementById("topbar-crumb");
        const topbarAction = document.getElementById("topbar-quick-action");
        const accountTrigger = document.getElementById("account-trigger");
        const accountDropdown = document.getElementById("account-dropdown");
        const signOutBtn = document.getElementById("sign-out-btn");
        const main = document.getElementById("app-main");

        let state = readState();
        let authUser = null;

        function buildProfileSyncPayload(curState) {
            const primary = getPrimaryServiceKey(curState.services) || "siwes";
            return {
                service: primary,
                full_name: curState.account && curState.account.fullName ? curState.account.fullName : "",
                    institution: curState.academic && curState.academic.institution ? curState.academic.institution : "",
                department: curState.academic && curState.academic.department ? curState.academic.department : "",
                level: curState.academic && curState.academic.level ? curState.academic.level : "",
                matric_id: curState.academic && curState.academic.matricId ? curState.academic.matricId : "",
                services: [primary],
                service_setup: curState.serviceSetup && curState.serviceSetup[primary] ? { [primary]: curState.serviceSetup[primary] } : {},
                settings: curState.settings && typeof curState.settings === "object" ? curState.settings : {},
            };
        }

        function getSafeExternalAvatarUrl(raw) {
            if (!raw || typeof raw !== "string") return "";
            if (auth && typeof auth.sanitizeImageUrl === "function") {
                return auth.sanitizeImageUrl(raw) || "";
            }
            const trimmed = raw.trim();
            return /^https:\/\//i.test(trimmed) ? trimmed : "";
        }

        function getEffectiveAvatarUrl() {
            const acct = (state && state.account) || {};
            if (acct.avatarDataUrl && /^data:image\//i.test(acct.avatarDataUrl)) {
                return acct.avatarDataUrl;
            }
            const savedUrl = getSafeExternalAvatarUrl(acct.avatarUrl);
            if (savedUrl) return savedUrl;
            if (authUser && authUser.imageUrl) {
                const authUrl = getSafeExternalAvatarUrl(authUser.imageUrl);
                if (authUrl) return authUrl;
            }
            return "";
        }

        function setSaveStatus(el, mode, message) {
            if (!el) return;
            if (el._saveTimer) {
                window.clearTimeout(el._saveTimer);
                el._saveTimer = null;
            }
            if (!mode) {
                el.hidden = true;
                el.textContent = "";
                el.className = "save-status";
                return;
            }
            el.hidden = false;
            el.className = "save-status save-status--" + mode;
            if (mode === "saving") {
                el.innerHTML = '<span class="save-status-dot" aria-hidden="true"></span><span>' + esc(message || "Saving changes...") + '</span>';
            } else if (mode === "saved") {
                el.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg><span>' + esc(message || "Saved successfully") + '</span>';
                el._saveTimer = window.setTimeout(function() {
                    el.hidden = true;
                }, 4200);
            } else {
                el.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg><span>' + esc(message || "Couldn't save. Try again.") + '</span>';
            }
        }

        function parseStrictIsoDate(iso) {
            if (!iso || typeof iso !== "string") return null;
            const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!m) return null;
            const y = Number(m[1]);
            const mo = Number(m[2]);
            const d = Number(m[3]);
            if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
            const utc = Date.UTC(y, mo - 1, d);
            const check = new Date(utc);
            if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
            return { y: y, m: mo, d: d, utc: utc, iso: m[1] + "-" + m[2] + "-" + m[3] };
        }

        function formatAcademicDate(iso) {
            const p = parseStrictIsoDate(iso);
            if (!p) return "";
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            return String(p.d).padStart(2, "0") + " " + months[p.m - 1] + " " + p.y;
        }

        function computeTrainingDuration(startIso, endIso) {
            const s = parseStrictIsoDate(startIso);
            const e = parseStrictIsoDate(endIso);
            if (!s || !e || e.utc < s.utc) {
                return {
                    valid: false,
                    days: 0,
                    weeks: 0,
                    months: 0,
                    label: "",
                    rangeLabel: s ? ("From " + formatAcademicDate(s.iso)) : (e ? ("Until " + formatAcademicDate(e.iso)) : ""),
                };
            }
            const days = Math.round((e.utc - s.utc) / 86400000) + 1;
            const weeks = Math.max(1, Math.round(days / 7));
            const fullMonths = Math.floor(days / 30.4375);
            const remWeeks = Math.max(0, Math.round((days - fullMonths * 30.4375) / 7));
            let label = "";
            if (fullMonths >= 1 && remWeeks >= 1) {
                label = fullMonths + (fullMonths === 1 ? " month" : " months") + " and " + remWeeks + (remWeeks === 1 ? " week" : " weeks") + " (" + weeks + " weeks total)";
            } else if (fullMonths >= 1) {
                label = fullMonths + (fullMonths === 1 ? " month" : " months") + " (" + weeks + " weeks)";
            } else {
                label = weeks + (weeks === 1 ? " week" : " weeks");
            }
            return {
                valid: true,
                days: days,
                weeks: weeks,
                months: fullMonths,
                label: label,
                rangeLabel: formatAcademicDate(s.iso) + " to " + formatAcademicDate(e.iso),
            };
        }

        function renderDashboardSkeletonHtml() {
            return (
                '<div class="cmd-skeleton-wrap" aria-busy="true" aria-label="Loading dashboard">' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;padding-bottom:1.25rem;border-bottom:1px solid var(--border-hairline);">' +
                '<div style="display:grid;gap:0.55rem;flex:1;"><span class="skel skel-line" style="width:140px;"></span><span class="skel skel-title"></span><span class="skel skel-line" style="width:220px;"></span></div>' +
                '<div style="display:flex;gap:0.5rem;"><span class="skel" style="width:118px;height:34px;"></span><span class="skel" style="width:108px;height:34px;"></span></div></div>' +
                '<div class="cmd-stat-strip">' +
                '<div class="cmd-stat"><span class="skel skel-line" style="width:65%;"></span><span class="skel" style="height:28px;width:45%;"></span><span class="skel skel-line" style="width:55%;"></span></div>' +
                '<div class="cmd-stat"><span class="skel skel-line" style="width:60%;"></span><span class="skel" style="height:28px;width:35%;"></span><span class="skel skel-line" style="width:50%;"></span></div>' +
                '<div class="cmd-stat"><span class="skel skel-line" style="width:65%;"></span><span class="skel" style="height:28px;width:38%;"></span><span class="skel skel-line" style="width:62%;"></span></div>' +
                '<div class="cmd-stat"><span class="skel skel-line" style="width:52%;"></span><span class="skel" style="height:28px;width:30%;"></span><span class="skel skel-line" style="width:58%;"></span></div></div>' +
                '<div class="cmd-grid"><div class="cmd-col"><span class="skel skel-card" style="height:240px;"></span><span class="skel skel-card"></span></div>' +
                '<div class="cmd-col"><span class="skel skel-card" style="height:200px;"></span><span class="skel skel-card"></span></div></div></div>'
            );
        }

        const CLOUD_SYNC_DEBOUNCE_MS = 650;
        let cloudSyncTimer = null;
        let cloudSyncInFlight = false;
        let cloudSyncPending = false;
        const weekDiagramSuggestionsCache = {}; // weekId -> { fingerprint, loading, error, suggestions: [] }
        let cloudPersistenceState = { workspace: "local", files: "local", diagrams: "local", lastError: "" };

        function stripInlineBinaryForCloud(dataObj) {
            try {
                const clone = JSON.parse(JSON.stringify(dataObj || {}));
                ["siwes", "swep", "projects"].forEach(function(svc) {
                    const bucket = clone[svc];
                    if (!bucket || typeof bucket !== "object") return;
                    if (Array.isArray(bucket.evidence)) {
                        bucket.evidence = bucket.evidence.map(function(ev) {
                            const copy = Object.assign({}, ev);
                            // Keep remote file reference; avoid pushing huge inline base64 blobs into JSON column
                            if (copy.fileId && copy.previewUrl && /^data:/i.test(copy.previewUrl)) {
                                copy.previewUrl = "";
                            } else if (copy.previewUrl && /^data:/i.test(copy.previewUrl) && copy.previewUrl.length > 250000) {
                                copy.previewUrl = "";
                            }
                            return copy;
                        });
                    }
                    if (Array.isArray(bucket.voiceNotes)) {
                        bucket.voiceNotes = bucket.voiceNotes.map(function(vn) {
                            const copy = Object.assign({}, vn);
                            delete copy.signedUrl; // signed URLs expire; re-fetched on load
                            return copy;
                        });
                    }
                    if (Array.isArray(bucket.savedDiagrams)) {
                        bucket.savedDiagrams = bucket.savedDiagrams.map(function(d) {
                            const copy = Object.assign({}, d);
                            delete copy.signedUrl;
                            return copy;
                        });
                    }
                });
                return clone;
            } catch (_err) {
                return dataObj || {};
            }
        }

        function applyConfirmedServerProfile(serverProfile, strictOverwrite) {
            if (!serverProfile || typeof serverProfile !== "object") return;
            const serverAvatarRaw = typeof serverProfile.avatar_url === "string" ? serverProfile.avatar_url.trim() : "";
            const serverAvatarUrl = getSafeExternalAvatarUrl(serverAvatarRaw);
            const initialAvatarUrl = authUser ? getSafeExternalAvatarUrl(authUser.imageUrl) : "";
            const hasCustomRemoteAvatar = Boolean(serverProfile.has_custom_avatar && serverAvatarUrl);

            state.account = Object.assign({}, state.account, {
                userId: serverProfile.user_id || (authUser && authUser.id) || state.account.userId,
                fullName: strictOverwrite ?
                    (serverProfile.full_name != null ? String(serverProfile.full_name) : "") :
                    (serverProfile.full_name || state.account.fullName || (authUser && authUser.fullName) || ""),
                email: serverProfile.email || (authUser && authUser.email) || state.account.email || "",
                avatarUrl: hasCustomRemoteAvatar ? serverAvatarUrl : (serverAvatarUrl || initialAvatarUrl || (strictOverwrite ? "" : state.account.avatarUrl || "")),
                avatarDataUrl: hasCustomRemoteAvatar ? "" : state.account.avatarDataUrl || "",
                hasCustomAvatar: hasCustomRemoteAvatar,
                avatarStorageUri: hasCustomRemoteAvatar ? serverAvatarRaw : "",
                createdAt: serverProfile.created_at ?
                    String(serverProfile.created_at).slice(0, 10) : state.account.createdAt || todayIso(),
            });
            state.academic = Object.assign({}, state.academic, {
                institution: serverProfile.institution != null ? String(serverProfile.institution) : (strictOverwrite ? "" : (state.academic.institution || "")),
                department: serverProfile.department != null ? String(serverProfile.department) : (strictOverwrite ? "" : (state.academic.department || "")),
                level: serverProfile.level != null ? String(serverProfile.level) : (strictOverwrite ? "" : (state.academic.level || "")),
                matricId: serverProfile.matric_id != null ? String(serverProfile.matric_id) : (strictOverwrite ? "" : (state.academic.matricId || "")),
            });
            const primarySvc = String(serverProfile.service_type || getPrimaryServiceKey(state.services) || "siwes").trim().toLowerCase();
            state.services = [primarySvc];
            if (serverProfile.service_setup && typeof serverProfile.service_setup === "object") {
                if (Object.keys(serverProfile.service_setup).length > 0 || strictOverwrite) {
                    state.serviceSetup = serverProfile.service_setup;
                }
            }
            if (serverProfile.settings && typeof serverProfile.settings === "object") {
                state.settings = Object.assign({}, state.settings, serverProfile.settings);
            }
        }

        async function syncProfileToServer(silent) {
            if (!auth || !authUser || !state || state.isSample) {
                return { ok: true, localOnly: true, profile: null };
            }
            try {
                const profile = await auth.syncProfile(buildProfileSyncPayload(state));
                if (profile && typeof profile === "object") {
                    applyConfirmedServerProfile(profile, true);
                }
                return {
                    ok: true,
                    localOnly: false,
                    profile: profile || null,
                    syncMeta: (profile && profile.__syncMeta) || null,
                };
            } catch (err) {
                const message = auth.formatAuthError(err) || "Couldn't save changes to your account. Try again.";
                if (!silent) toast(message, "error");
                return { ok: false, localOnly: false, error: message };
            }
        }

        async function pushWorkspaceToCloudNow() {
            if (!auth || !authUser || !state || state.isSample) return { saved: false, localOnly: true };
            if (cloudSyncInFlight) {
                cloudSyncPending = true;
                return { saved: false, queued: true };
            }
            cloudSyncInFlight = true;
            try {
                const token = await getAuthBearerToken();
                if (!token) return { saved: false, localOnly: true };
                const res = await fetch("./api/workspace/sync", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token,
                    },
                    body: JSON.stringify({ service: getPrimaryServiceKey(state.services) || getActiveServiceKey(), data: stripInlineBinaryForCloud(state.data) }),
                });
                const payload = await res.json().catch(function() { return {}; });
                if (res.ok && payload.saved) {
                    cloudPersistenceState.workspace = "supabase";
                    cloudPersistenceState.lastError = "";
                    return { saved: true, persistence: "supabase" };
                }
                if (payload.persistence === "local") {
                    cloudPersistenceState.workspace = "local";
                    return { saved: false, persistence: "local" };
                }
                cloudPersistenceState.lastError = payload.error || "Could not sync workspace.";
                return { saved: false, error: cloudPersistenceState.lastError };
            } catch (err) {
                cloudPersistenceState.lastError = (err && err.message) || "Network error while syncing workspace.";
                return { saved: false, error: cloudPersistenceState.lastError };
            } finally {
                cloudSyncInFlight = false;
                if (cloudSyncPending) {
                    cloudSyncPending = false;
                    scheduleCloudWorkspaceSync(250);
                }
            }
        }

        function scheduleCloudWorkspaceSync(delayMs) {
            if (!auth || !authUser || !state || state.isSample) return;
            if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
            cloudSyncTimer = window.setTimeout(function() {
                cloudSyncTimer = null;
                pushWorkspaceToCloudNow();
            }, delayMs == null ? CLOUD_SYNC_DEBOUNCE_MS : delayMs);
        }

        function mergeByKey(cloudArr, localArr, keyFn) {
            const c = Array.isArray(cloudArr) ? cloudArr : [];
            const l = Array.isArray(localArr) ? localArr : [];
            const map = new Map();
            let addedLocal = false;
            c.forEach(function(item) {
                if (item && typeof item === "object") map.set(keyFn(item), item);
            });
            l.forEach(function(item) {
                if (!item || typeof item !== "object") return;
                const k = keyFn(item);
                if (!map.has(k)) {
                    map.set(k, item);
                    addedLocal = true;
                }
            });
            return { merged: Array.from(map.values()), addedLocal: addedLocal };
        }

        async function hydrateCloudFilesAndDiagrams() {
            if (!auth || !authUser || !state || state.isSample) return;
            const token = await getAuthBearerToken();
            if (!token) return;
            // 1. Hydrate workspace_files metadata + fresh signed URLs
            try {
                const res = await fetch("./api/files?service=" + encodeURIComponent(getPrimaryServiceKey(state.services) || getActiveServiceKey()), {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const data = await res.json().catch(function() { return {}; });
                if (res.ok && data.persistence === "supabase" && Array.isArray(data.files)) {
                    cloudPersistenceState.files = "supabase";
                    const activeService = getPrimaryServiceKey(state.services) || getActiveServiceKey();
                    const serviceData = state.data[activeService] || (state.data[activeService] = createEmptyWorkspaceData()[activeService]);
                    const evList = serviceData.evidence || (serviceData.evidence = []);
                    const vnList = serviceData.voiceNotes || (serviceData.voiceNotes = []);
                    data.files.forEach(function(f) {
                        if (f.category === "evidence" && f.service === activeService) {
                            const existing = evList.find(function(x) { return x.fileId === f.id; });
                            if (existing) {
                                existing.signedUrl = f.signedUrl || existing.signedUrl || "";
                                existing.mimeType = f.mime_type || existing.mimeType;
                                existing.storagePath = f.storage_path || existing.storagePath;
                                if (f.week_number != null && existing.linkedWeek == null) existing.linkedWeek = f.week_number;
                            } else {
                                const isImg = /^image\//i.test(f.mime_type || "");
                                evList.unshift({
                                    id: "ev_cf_" + f.id.slice(0, 8),
                                    fileId: f.id,
                                    bucketName: f.bucket_name,
                                    storagePath: f.storage_path,
                                    mimeType: f.mime_type,
                                    title: f.caption || f.original_filename || "Evidence",
                                    fileName: f.original_filename || "file",
                                    fileSize: formatFileSize(Number(f.file_size) || 0),
                                    fileType: isImg ? "image" : "document",
                                    linkedWeek: f.week_number || null,
                                    note: f.caption || "Stored in Supabase Storage",
                                    date: f.created_at ? String(f.created_at).slice(0, 10) : todayIso(),
                                    previewUrl: isImg ? (f.signedUrl || "") : "",
                                    signedUrl: f.signedUrl || "",
                                    cloudBacked: true,
                                });
                            }
                        } else if (f.category === "voice_note" && f.service === activeService) {
                            const existingVn = vnList.find(function(x) { return x.fileId === f.id; });
                            if (existingVn) {
                                existingVn.signedUrl = f.signedUrl || "";
                                existingVn.mimeType = f.mime_type || existingVn.mimeType;
                                existingVn.hasAudioBlob = true;
                                existingVn.cloudBacked = true;
                                if (f.week_number != null && existingVn.weekNumber == null) existingVn.weekNumber = f.week_number;
                                if (f.duration_sec && !existingVn.durationSec) existingVn.durationSec = f.duration_sec;
                            } else {
                                const newVnId = "vn_cf_" + f.id.slice(0, 8);
                                vnList.unshift({
                                    id: newVnId,
                                    fileId: f.id,
                                    bucketName: f.bucket_name,
                                    storagePath: f.storage_path,
                                    mimeType: f.mime_type,
                                    title: f.caption || f.original_filename || "Voice note",
                                    fileName: f.original_filename || "recording.webm",
                                    fileSize: formatFileSize(Number(f.file_size) || 0),
                                    durationSec: Number(f.duration_sec) || 0,
                                    date: f.created_at ? String(f.created_at).slice(0, 10) : todayIso(),
                                    weekNumber: f.week_number || null,
                                    status: "Saved",
                                    hasAudioBlob: true,
                                    cloudBacked: true,
                                    signedUrl: f.signedUrl || "",
                                    notes: "",
                                });
                                if (f.week_number != null) {
                                    const wk = (serviceData.logbook || []).find(function(w) { return Number(w.week) === Number(f.week_number); });
                                    if (wk) {
                                        wk.voiceNoteIds = Array.isArray(wk.voiceNoteIds) ? wk.voiceNoteIds : [];
                                        if (wk.voiceNoteIds.indexOf(newVnId) === -1) wk.voiceNoteIds.push(newVnId);
                                    }
                                }
                            }
                        }
                    });
                    serviceData.evidence = evList;
                    serviceData.voiceNotes = vnList;
                }
            } catch (_e) { /* non-fatal */ }

            // 2. Hydrate saved_diagrams
            try {
                const dRes = await fetch("./api/diagrams?service=" + encodeURIComponent(getPrimaryServiceKey(state.services) || getActiveServiceKey()), {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const dData = await dRes.json().catch(function() { return {}; });
                if (dRes.ok && dData.persistence === "supabase" && Array.isArray(dData.diagrams)) {
                    cloudPersistenceState.diagrams = "supabase";
                    const activeService = getPrimaryServiceKey(state.services) || getActiveServiceKey();
                    state.data[activeService].savedDiagrams = dData.diagrams.filter(function(d) { return d.service === activeService; });
                }
            } catch (_e) { /* non-fatal */ }
        }

        async function loadAndReconcileCloudWorkspace() {
            if (!auth || !authUser || !state || state.isSample) return;
            const token = await getAuthBearerToken();
            if (!token) return;
            try {
                const res = await fetch("./api/workspace?service=" + encodeURIComponent(getPrimaryServiceKey(state.services) || getActiveServiceKey()), {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const payload = await res.json().catch(function() { return {}; });
                if (res.ok && payload.persistence === "supabase") {
                    cloudPersistenceState.workspace = "supabase";
                    if (payload.workspace && typeof payload.workspace === "object") {
                        const cw = payload.workspace;
                        const lw = state.data || createEmptyWorkspaceData();
                        let needsPush = false;
                        if (cw.siwes && typeof cw.siwes === "object") {
                            const lbMerge = mergeByKey(cw.siwes.logbook, lw.siwes && lw.siwes.logbook, function(x) { return x.id || ("w_" + x.week); });
                            const drMerge = mergeByKey(cw.siwes.dailyRecords, lw.siwes && lw.siwes.dailyRecords, function(x) { return x.id || (x.date + "_" + x.title); });
                            const evMerge = mergeByKey(cw.siwes.evidence, lw.siwes && lw.siwes.evidence, function(x) { return x.fileId || x.id; });
                            const vnMerge = mergeByKey(cw.siwes.voiceNotes, lw.siwes && lw.siwes.voiceNotes, function(x) { return x.fileId || x.id; });
                            const remMerge = mergeByKey(cw.siwes.reminders, lw.siwes && lw.siwes.reminders, function(x) { return x.id || (x.title + "_" + x.due); });
                            if (lbMerge.addedLocal || drMerge.addedLocal || evMerge.addedLocal || vnMerge.addedLocal || remMerge.addedLocal) {
                                needsPush = true;
                            }
                            state.data.siwes = Object.assign({}, createEmptyWorkspaceData().siwes, lw.siwes, cw.siwes, {
                                logbook: lbMerge.merged,
                                dailyRecords: drMerge.merged,
                                evidence: evMerge.merged,
                                voiceNotes: vnMerge.merged,
                                reminders: remMerge.merged,
                            });
                        }
                        if (cw.swep && typeof cw.swep === "object") {
                            state.data.swep = Object.assign({}, createEmptyWorkspaceData().swep, lw.swep, cw.swep);
                        }
                        if (cw.projects && typeof cw.projects === "object") {
                            state.data.projects = Object.assign({}, createEmptyWorkspaceData().projects, lw.projects, cw.projects);
                        }
                        if (needsPush) {
                            await pushWorkspaceToCloudNow();
                        }
                    } else {
                        // Migrate existing localStorage workspace safely to Supabase on first sync
                        const hasLocalData = Boolean(
                            (state.data.siwes && (state.data.siwes.logbook.length || state.data.siwes.dailyRecords.length || state.data.siwes.evidence.length || state.data.siwes.voiceNotes.length || state.data.siwes.reminders.length)) ||
                            (state.data.swep && (state.data.swep.programmeRecords.length || state.data.swep.activities.length)) ||
                            (state.data.projects && state.data.projects.list && state.data.projects.list.length)
                        );
                        if (hasLocalData) {
                            await pushWorkspaceToCloudNow();
                        }
                    }
                }
            } catch (_e) { /* keep local copy intact if offline */ }
            await hydrateCloudFilesAndDiagrams();
            writeState(state);
        }

        async function uploadFileToCloudStorage(fileOrBlob, meta, onProgress) {
            if (!auth || !authUser || !state || state.isSample) {
                return { ok: false, localOnly: true, error: "Sign in to upload files to cloud storage." };
            }
            const token = await getAuthBearerToken();
            if (!token) return { ok: false, error: "Session expired. Please sign in again." };

            const rawMime = (fileOrBlob && fileOrBlob.type ? fileOrBlob.type : (meta && meta.mimeType) || "application/octet-stream")
                .toLowerCase().split(";")[0].trim();
            const fileName = (meta && meta.originalFilename) || (fileOrBlob && fileOrBlob.name) || "upload.bin";
            const fileSize = (fileOrBlob && fileOrBlob.size) || 0;

            // Step 1: Request signed upload URL
            const prepRes = await fetch("./api/storage/upload-url", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                    category: (meta && meta.category) || "evidence",
                    service: (meta && meta.service) || "siwes",
                    weekNumber: meta && meta.weekNumber != null ? Number(meta.weekNumber) : null,
                    mimeType: rawMime,
                    fileSize: fileSize,
                }),
            });
            const prepData = await prepRes.json().catch(function() { return {}; });
            if (!prepRes.ok || !prepData.signedUrl) {
                return { ok: false, error: prepData.error || "Could not start cloud upload." };
            }

            // Step 2: PUT binary directly to Supabase Storage signed URL with real progress
            await new Promise(function(resolve, reject) {
                const xhr = new XMLHttpRequest();
                xhr.open("PUT", prepData.signedUrl, true);
                xhr.setRequestHeader("Content-Type", prepData.mimeType || rawMime);
                if (xhr.upload && typeof onProgress === "function") {
                    xhr.upload.addEventListener("progress", function(ev) {
                        if (ev.lengthComputable && ev.total > 0) {
                            onProgress(Math.min(95, Math.round((ev.loaded / ev.total) * 95)));
                        }
                    });
                }
                xhr.onload = function() {
                    if (xhr.status >= 200 && xhr.status < 300) resolve();
                    else reject(new Error("Storage upload failed (" + xhr.status + ")."));
                };
                xhr.onerror = function() { reject(new Error("Network error during upload.")); };
                xhr.send(fileOrBlob);
            });

            if (typeof onProgress === "function") onProgress(98);

            // Step 3: Confirm upload & persist metadata in workspace_files
            const confirmRes = await fetch("./api/files/confirm", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                    category: (meta && meta.category) || "evidence",
                    storagePath: prepData.storagePath,
                    originalFilename: fileName,
                    mimeType: prepData.mimeType || rawMime,
                    fileSize: fileSize,
                    service: (meta && meta.service) || "siwes",
                    weekNumber: meta && meta.weekNumber != null ? Number(meta.weekNumber) : null,
                    activityRef: (meta && meta.activityRef) || null,
                    caption: (meta && meta.caption) || null,
                    durationSec: meta && meta.durationSec != null ? Math.round(Number(meta.durationSec)) : null,
                }),
            });
            const confirmData = await confirmRes.json().catch(function() { return {}; });
            if (!confirmRes.ok || !confirmData.file) {
                return { ok: false, error: confirmData.error || "Could not record file metadata." };
            }
            if (typeof onProgress === "function") onProgress(100);
            return { ok: true, file: confirmData.file };
        }

        async function deleteCloudFile(fileId) {
            if (!fileId || !auth || !authUser) return { ok: true, localOnly: true };
            const token = await getAuthBearerToken();
            if (!token) return { ok: false, error: "Sign in required." };
            const res = await fetch("./api/files/" + encodeURIComponent(fileId), {
                method: "DELETE",
                headers: { Authorization: "Bearer " + token },
            });
            const data = await res.json().catch(function() { return {}; });
            if (!res.ok) return { ok: false, error: data.error || "Could not delete file." };
            return { ok: true };
        }

        async function fetchFreshSignedUrl(fileId) {
            if (!fileId || !auth || !authUser) return "";
            const token = await getAuthBearerToken();
            if (!token) return "";
            const res = await fetch("./api/files/" + encodeURIComponent(fileId) + "/url", {
                headers: { Authorization: "Bearer " + token },
                cache: "no-store",
            });
            if (!res.ok) return "";
            const data = await res.json().catch(function() { return {}; });
            return data.signedUrl || "";
        }

        async function saveDiagramToCloud(payload) {
            if (!auth || !authUser || state.isSample) return { ok: false, localOnly: true };
            const token = await getAuthBearerToken();
            if (!token) return { ok: false, error: "Sign in required." };
            const res = await fetch("./api/diagrams", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token,
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json().catch(function() { return {}; });
            if (!res.ok || !data.diagram) return { ok: false, error: data.error || "Could not save diagram." };
            return { ok: true, diagram: data.diagram };
        }

        async function deleteCloudDiagram(diagramId) {
            if (!diagramId || !auth || !authUser) return { ok: true, localOnly: true };
            const token = await getAuthBearerToken();
            if (!token) return { ok: false, error: "Sign in required." };
            const res = await fetch("./api/diagrams/" + encodeURIComponent(diagramId), {
                method: "DELETE",
                headers: { Authorization: "Bearer " + token },
            });
            const data = await res.json().catch(function() { return {}; });
            if (!res.ok) return { ok: false, error: data.error || "Could not delete diagram." };
            return { ok: true };
        }

        function computeWeekActivityFingerprint(weekRec) {
            if (!weekRec) return "";
            const dayParts = Object.keys(weekRec.dayEntries || {}).sort().map(function(k) {
                return k + ":" + ((weekRec.dayEntries[k] && weekRec.dayEntries[k].text) || "");
            }).join("|");
            return [
                weekRec.week || "",
                String(weekRec.summary || "").trim(),
                String(weekRec.tools || "").trim(),
                String(weekRec.challenges || "").trim(),
                dayParts,
                (state.academic && state.academic.department) || "",
                (state.serviceSetup && state.serviceSetup.siwes && state.serviceSetup.siwes.unit) || "",
            ].join("::");
        }

        function extractDiagramSuggestions(rawText) {
            const m = String(rawText || "").match(/```diagram-suggestions\s*([\s\S]*?)```/i) ||
                String(rawText || "").match(/```json\s*([\s\S]*?)```/i);
            const candidate = m ? m[1].trim() : String(rawText || "").trim();
            const start = candidate.indexOf("{");
            const end = candidate.lastIndexOf("}");
            if (start === -1 || end === -1 || end <= start) return [];
            try {
                const parsed = JSON.parse(candidate.slice(start, end + 1));
                const arr = Array.isArray(parsed.suggestions) ? parsed.suggestions : (Array.isArray(parsed) ? parsed : []);
                return arr.filter(function(s) {
                    return s && typeof s === "object" && (s.title || s.category);
                }).slice(0, 4).map(function(s) {
                    const sp = s.spec && typeof s.spec === "object" ? s.spec : {};
                    const nodes = Array.isArray(sp.nodes) && sp.nodes.length >= 2 ?
                        sp.nodes.slice(0, 6).map(function(n, idx) {
                            return {
                                id: String(n.id || ("n" + (idx + 1))),
                                label: String(n.label || ("Step " + (idx + 1))).slice(0, 28),
                                role: ["input", "process", "decision", "store", "output"].indexOf(n.role) !== -1 ? n.role : "process",
                            };
                        }) : [
                            { id: "n1", label: "Input / Trigger", role: "input" },
                            { id: "n2", label: "Core Activity", role: "process" },
                            { id: "n3", label: "Verification", role: "decision" },
                            { id: "n4", label: "Output / Record", role: "output" },
                        ];
                    const nodeIds = new Set(nodes.map(function(n) { return n.id; }));
                    const edges = Array.isArray(sp.edges) && sp.edges.length ?
                        sp.edges.filter(function(e) { return e && nodeIds.has(String(e.from)) && nodeIds.has(String(e.to)); }) :
                        nodes.slice(0, -1).map(function(n, idx) { return { from: n.id, to: nodes[idx + 1].id, label: "" }; });
                    return {
                        category: String(s.category || "Technical Diagram").slice(0, 60),
                        title: String(s.title || sp.title || "Technical Diagram").slice(0, 80),
                        relevantActivity: String(s.relevantActivity || "").slice(0, 240),
                        whyRelevant: String(s.whyRelevant || "").slice(0, 240),
                        spec: {
                            title: String(sp.title || s.title || "Technical Diagram").slice(0, 64),
                            caption: String(sp.caption || s.whyRelevant || "").slice(0, 140),
                            template: ["flowchart", "block", "network", "workshop"].indexOf(sp.template) !== -1 ? sp.template : "flowchart",
                            nodes: nodes,
                            edges: edges,
                        },
                    };
                });
            } catch (_e) {
                return [];
            }
        }

        if (auth) {
            const authResult = await auth.requireAuth({ loginUrl: "./login.html", redirect: true });
            if (authResult.configured) {
                if (!authResult.authenticated) {
                    if (authResult.error) {
                        if (authCheckingState) authCheckingState.hidden = true;
                        if (authGateContent) authGateContent.hidden = false;
                        if (appGateMsg) appGateMsg.textContent = authResult.error;
                        if (gateSampleBtn) gateSampleBtn.hidden = true;
                    }
                    return;
                }
                authUser = authResult.user;
                const localMatchesUser = Boolean(
                    state &&
                    !state.isSample &&
                    state.account &&
                    (
                        state.account.userId === authUser.id ||
                        (!state.account.userId &&
                            state.account.email &&
                            authUser.email &&
                            state.account.email.toLowerCase() === authUser.email.toLowerCase())
                    )
                );
                const initialAvatarUrl = getSafeExternalAvatarUrl(authUser.imageUrl);
                if (!localMatchesUser) {
                    const meta = authUser.metadata || {};
                    state = {
                        account: {
                            userId: authUser.id,
                            fullName: authUser.fullName,
                            email: authUser.email,
                            avatarDataUrl: "",
                            avatarUrl: initialAvatarUrl,
                            createdAt: authUser.createdAt ? String(authUser.createdAt).slice(0, 10) : todayIso(),
                        },
                        academic: meta.academic && typeof meta.academic === "object" ?
                            meta.academic : { institution: "", department: "", level: "", matricId: "" },
                        services: ["siwes"],
                        serviceSetup: meta.serviceSetup && typeof meta.serviceSetup === "object" ?
                            meta.serviceSetup : { siwes: { workingDays: [] }, swep: { workingDays: [] } },
                        settings: {
                            reminderDigest: true,
                            reminderLeadDays: "2",
                        },
                        isSample: false,
                        data: createEmptyWorkspaceData(),
                    };
                } else {
                    state.account = Object.assign({}, state.account, {
                        userId: authUser.id,
                        fullName: state.account.fullName || authUser.fullName,
                        email: authUser.email || state.account.email || "",
                        avatarUrl: getSafeExternalAvatarUrl(state.account.avatarUrl) || initialAvatarUrl,
                    });
                }

                // Reveal workspace shell with shimmer skeleton while loading authoritative Supabase profile
                if (authCheckingState) authCheckingState.hidden = true;
                gate.hidden = true;
                shell.hidden = false;
                if (main) main.innerHTML = renderDashboardSkeletonHtml();

                // Load authoritative profile from Supabase (preserves existing records & enforces mandatory onboarding)
                let serverProfile = null;
                try {
                    serverProfile = await auth.fetchProfile();
                } catch (_profileErr) {
                    serverProfile = null;
                }

                const resumeStep = getOnboardingResumeStep(serverProfile);
                if (resumeStep !== 0) {
                    window.location.replace("./register.html?onboarding=1");
                    return;
                }

                if (serverProfile && typeof serverProfile === "object") {
                    applyConfirmedServerProfile(serverProfile, true);
                }
                await loadAndReconcileCloudWorkspace();
                writeState(state);
            }
        }

        let currentView = "dashboard";
        let activeChapter = { siwes: "ch1", swep: "sw1" };
        let searchFilter = "";
        let editingDailyId = null;
        let showDailyForm = false;
        let editingLogbookId = null;
        let showLogbookForm = false;
        let draftAttachments = [];
        let draftVoiceIds = [];
        let activeObjectUrls = [];
        let activeAudioEl = null;
        let activeAudioBtn = null;
        let activeRecorder = null;
        const expandedNavGroups = new Set(state && Array.isArray(state.services) ? state.services.slice(0, 1) : ["siwes"]);
        const expandedLogbookWeeks = new Set();
        let brainstormReplyTo = null;
        let brainstormEditingId = null;
        let brainstormSearch = "";
        let brainstormAttachments = [];
        let brainstormMembersOpen = false;
        let brainstormRoomLoading = false;
        let siwesLogbookTab = "weekly";
        let evidenceFilter = "all";
        const aiState = {
            mode: "assistant",
            conversationId: null,
            conversations: [],
            conversationsLoaded: false,
            persistence: "local",
            configured: null,
            messages: [],
            streaming: false,
            abortController: null,
            error: "",
            lastPrompt: "",
            reportChapterId: "ch1",
            dashboardInsight: "",
            dashboardInsightStreaming: false,
            dashboardInsightError: "",
            dashboardInsightAbort: null,
            drawerEl: null,
            drawerAbort: null,
            drawerMessages: [],
        };
        const AI_LOCAL_HISTORY_KEY = "kolevo_ai_history_" + String((authUser && authUser.id) || (state.account && state.account.email) || "local").toLowerCase();

        function cleanupMedia() {
            if (activeRecorder && activeRecorder.stopSilent) {
                activeRecorder.stopSilent();
                activeRecorder = null;
            }
            if (activeAudioEl) {
                try { activeAudioEl.pause(); } catch (_err) { /* ignore */ }
                activeAudioEl = null;
                activeAudioBtn = null;
            }
            activeObjectUrls.forEach(function(u) { try { URL.revokeObjectURL(u); } catch (_err) { /* ignore */ } });
            activeObjectUrls = [];
        }

        if (gateSampleBtn) {
            gateSampleBtn.addEventListener("click", function() {
                if (auth && auth.isSupabaseConfigured()) return;
                state = buildSampleState();
                writeState(state);
                setSessionActive(true, true);
                gate.hidden = true;
                shell.hidden = false;
                syncIdentity();
                renderSidebar();
                navigate("dashboard");
                toast("Sample workspace ready to explore.", "success");
            });
        }

        if (!authUser && (!state || !state.account || !isSessionActive())) {
            if (authCheckingState) authCheckingState.hidden = true;
            if (authGateContent) authGateContent.hidden = false;
            gate.hidden = false;
            shell.hidden = true;
            return;
        }

        if (authCheckingState) authCheckingState.hidden = true;
        gate.hidden = true;
        shell.hidden = false;

        function syncIdentity() {
            const name = state.account.fullName || "Student";
            const avatarEl = document.getElementById("account-avatar");
            const photoUrl = getEffectiveAvatarUrl();
            if (photoUrl) {
                avatarEl.textContent = "";
                const img = document.createElement("img");
                img.src = photoUrl;
                img.alt = name + " avatar";
                img.referrerPolicy = "no-referrer";
                img.addEventListener("error", function() {
                    avatarEl.textContent = getInitials(name);
                }, { once: true });
                avatarEl.appendChild(img);
            } else {
                avatarEl.textContent = getInitials(name);
            }
            document.getElementById("account-name").textContent = name.split(/\s+/)[0];
            document.getElementById("dropdown-name").textContent = name;
            document.getElementById("dropdown-email").textContent = state.account.email || "";
            sidebarInst.textContent =
                (state.academic.institution || "Institution not set") +
                (state.academic.level ? " · " + state.academic.level : "");
        }

        function setSidebarOpen(open) {
            sidebar.classList.toggle("is-open", open);
            sidebarBackdrop.hidden = !open;
            sidebarOpenBtn.setAttribute("aria-expanded", String(open));
        }

        sidebarOpenBtn.addEventListener("click", function() { setSidebarOpen(true); });
        sidebarCloseBtn.addEventListener("click", function() { setSidebarOpen(false); });
        sidebarBackdrop.addEventListener("click", function() { setSidebarOpen(false); });

        accountTrigger.addEventListener("click", function(e) {
            e.stopPropagation();
            const willOpen = accountDropdown.hidden;
            accountDropdown.hidden = !willOpen;
            accountTrigger.setAttribute("aria-expanded", String(willOpen));
        });

        document.addEventListener("click", function(e) {
            if (!accountDropdown.hidden && !accountDropdown.contains(e.target) && !accountTrigger.contains(e.target)) {
                accountDropdown.hidden = true;
                accountTrigger.setAttribute("aria-expanded", "false");
            }
        });

        document.addEventListener("keydown", function(e) {
            if (e.key === "Escape" && !accountDropdown.hidden) {
                accountDropdown.hidden = true;
                accountTrigger.setAttribute("aria-expanded", "false");
                accountTrigger.focus();
            }
            if (e.key === "Escape" && aiState.drawerEl) {
                closeAiDrawer();
                return;
            }
            if (e.key === "Escape" && sidebar.classList.contains("is-open")) {
                setSidebarOpen(false);
                sidebarOpenBtn.focus();
            }
        });

        document.querySelectorAll("[data-account-nav]").forEach(function(btn) {
            btn.addEventListener("click", function() {
                accountDropdown.hidden = true;
                accountTrigger.setAttribute("aria-expanded", "false");
                navigate(btn.getAttribute("data-account-nav"));
            });
        });

        signOutBtn.addEventListener("click", async function() {
            cleanupMedia();
            setSessionActive(false, true);
            if (auth) {
                try {
                    await auth.signOut({ redirectUrl: "./login.html" });
                    return;
                } catch (err) {
                    toast(auth.formatAuthError(err), "error");
                    return;
                }
            }
            window.location.replace("./login.html");
        });

        function ensureProjectsRoomStore() {
            state.data.projects = state.data.projects || {};
            if (!state.data.projects.rooms || typeof state.data.projects.rooms !== "object") {
                state.data.projects.rooms = {};
            }
            if (typeof state.data.projects.roomIntroSeen !== "boolean") {
                state.data.projects.roomIntroSeen = false;
            }
        }

        function getProjectRoom(projectId) {
            ensureProjectsRoomStore();
            if (!state.data.projects.rooms[projectId]) {
                state.data.projects.rooms[projectId] = { messages: [], lastReadAt: new Date(0).toISOString() };
            }
            const room = state.data.projects.rooms[projectId];
            if (!Array.isArray(room.messages)) room.messages = [];
            return room;
        }

        function getRoomUnreadCount(projectId) {
            if (!projectId) return 0;
            const room = getProjectRoom(projectId);
            const last = room.lastReadAt ? Date.parse(room.lastReadAt) : 0;
            const me = (state.account.fullName || "").trim().toLowerCase();
            return room.messages.filter(function(m) {
                if ((m.author || "").trim().toLowerCase() === me) return false;
                const ts = Date.parse(m.createdAt || "") || 0;
                return ts > last;
            }).length;
        }

        function getTotalUnreadRooms() {
            ensureProjectsRoomStore();
            return (state.data.projects.items || []).reduce(function(sum, p) {
                return sum + getRoomUnreadCount(p.id);
            }, 0);
        }

        function buildNavGroups() {
            const primary = getPrimaryServiceKey(state.services) || "siwes";
            const activeGroups = [];

            if (primary === "siwes") {
                activeGroups.push({
                    id: "workspace",
                    label: "Workspace",
                    accent: "siwes",
                    items: [
                        { view: "dashboard", label: "Dashboard", icon: ICONS.home, accent: "siwes" },
                        { view: "siwes-logbook", label: "Logbook", icon: ICONS.book, accent: "siwes" },
                        { view: "siwes-evidence", label: "Evidence Library", icon: ICONS.image, accent: "siwes" },
                    ],
                });
                activeGroups.push({
                    id: "intelligence",
                    label: "Intelligence",
                    accent: "ai",
                    items: [
                        { view: "siwes-ai", label: "KOLEVO AI", icon: ICONS.sparkles, accent: "ai" },
                    ],
                });
                activeGroups.push({
                    id: "account",
                    label: "Account",
                    accent: "",
                    items: [
                        { view: "settings", label: "Settings", icon: ICONS.settings, accent: "" },
                    ],
                });
            } else if (primary === "swep") {
                activeGroups.push({
                    id: "workspace",
                    label: "SWEP Workspace",
                    accent: "swep",
                    items: [
                        { view: "swep-overview", label: "Dashboard", icon: ICONS.home, accent: "swep" },
                        { view: "swep-records", label: "Programme Record", icon: ICONS.wrench, accent: "swep" },
                        { view: "swep-evidence", label: "Evidence", icon: ICONS.image, accent: "swep" },
                        { view: "swep-reports", label: "SWEP Report PDF", icon: ICONS.file, accent: "swep" },
                    ],
                });
                activeGroups.push({
                    id: "intelligence",
                    label: "Intelligence",
                    accent: "ai",
                    items: [
                        { view: "swep-ai", label: "KOLEVO AI", icon: ICONS.sparkles, accent: "ai" },
                    ],
                });
                activeGroups.push({
                    id: "account",
                    label: "Account",
                    accent: "",
                    items: [
                        { view: "settings", label: "Settings", icon: ICONS.settings, accent: "" },
                    ],
                });
            } else if (primary === "projects") {
                const unreadTotal = getTotalUnreadRooms();
                activeGroups.push({
                    id: "projects",
                    label: "Project Collaboration",
                    accent: "projects",
                    items: [
                        { view: "projects-overview", label: "Overview", icon: ICONS.grid, accent: "projects" },
                        { view: "projects-list", label: "My Projects", icon: ICONS.folder, accent: "projects" },
                        { view: "projects-tasks", label: "Tasks", icon: ICONS.check, accent: "projects" },
                        { view: "projects-brainstorm", label: "Brainstorming Room", icon: ICONS.chat, accent: "projects", badge: unreadTotal },
                        { view: "projects-collab", label: "Collaboration", icon: ICONS.users, accent: "projects" },
                        { view: "projects-docs", label: "Documents", icon: ICONS.file, accent: "projects" },
                        { view: "projects-meetings", label: "Meetings & Notes", icon: ICONS.note, accent: "projects" },
                        { view: "projects-announcements", label: "Announcements", icon: ICONS.megaphone, accent: "projects" },
                    ],
                });
            }

            return activeGroups;
        }

        function renderSidebar() {
            const primary = getPrimaryServiceKey(state.services) || "siwes";
            const activeGroups = buildNavGroups();
            let html = "";

            if (primary !== "siwes" && primary !== "swep") {
                const dashActive = currentView === "dashboard";
                html +=
                    '<div class="sidebar-group">' +
                    '<p class="sidebar-section-heading">General</p>' +
                    '<button class="sidebar-link' + (dashActive ? " is-active" : "") + '" type="button" data-view="dashboard" data-accent=""' + (dashActive ? ' aria-current="page"' : "") + ">" +
                    ICONS.home + "<span>Dashboard</span></button></div>";
            }

            activeGroups.forEach(function(g) {
                html +=
                    '<div class="sidebar-group">' +
                    '<p class="sidebar-section-heading">' + esc(g.label) + "</p>";
                g.items.forEach(function(it) {
                    const active = it.view === currentView ||
                        (it.view === "settings" && (currentView === "academic" || currentView === "placement" || currentView === "profile"));
                    html +=
                        '<button class="sidebar-link' + (active ? " is-active" : "") + '" type="button" data-view="' + it.view + '" data-accent="' + it.accent + '"' + (active ? ' aria-current="page"' : "") + ">" +
                        it.icon + "<span>" + esc(it.label) + "</span>" +
                        (it.badge ? '<span class="sidebar-link-badge" aria-label="' + it.badge + ' unread">' + it.badge + "</span>" : "") +
                        "</button>";
                });
                html += "</div>";
            });

            sidebarNav.innerHTML = html;
            sidebarNav.querySelectorAll("[data-view]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    setSidebarOpen(false);
                    navigate(btn.getAttribute("data-view"));
                });
            });
        }

        function setCrumb(section, page) {
            topbarCrumb.innerHTML = section ? esc(section) + " / <strong>" + esc(page) + "</strong>" : "<strong>" + esc(page) + "</strong>";
        }

        function setQuickAction(label, onClick) {
            if (!label || !onClick) {
                topbarAction.hidden = true;
                topbarAction.onclick = null;
                return;
            }
            topbarAction.textContent = label;
            topbarAction.hidden = false;
            topbarAction.onclick = onClick;
        }

        function isViewAllowed(view) {
            if (view.indexOf("siwes-") === 0) return state.services.includes("siwes");
            if (view.indexOf("swep-") === 0) return state.services.includes("swep");
            if (view.indexOf("projects-") === 0) return state.services.includes("projects");
            return true;
        }

        function navigate(view) {
            cleanupMedia();
            let target = view;
            // Gracefully map legacy SIWES routes into the simplified architecture
            if (target === "siwes-daily") {
                siwesLogbookTab = "daily";
                target = "siwes-logbook";
            } else if (target === "siwes-voice") {
                siwesLogbookTab = "voice";
                target = "siwes-logbook";
            } else if (target === "siwes-reports") {
                aiState.mode = "report";
                target = "siwes-ai";
            } else if (target === "siwes-overview" || target === "siwes-reminders") {
                target = "dashboard";
            }
            currentView = isViewAllowed(target) ? target : "dashboard";
            searchFilter = "";
            if (currentView !== "siwes-logbook") {
                showDailyForm = false;
                editingDailyId = null;
                showLogbookForm = false;
                editingLogbookId = null;
            }
            if (currentView !== "projects-brainstorm") {
                brainstormReplyTo = null;
                brainstormEditingId = null;
            }
            renderSidebar();
            renderView();
            main.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        function saveAndRefresh() {
            writeState(state);
            scheduleCloudWorkspaceSync();
            renderView();
        }

        function renderEmpty(title, desc, btnLabel, btnId) {
            return (
                '<div class="empty-state">' +
                '<p class="empty-state__title">' + esc(title) + "</p>" +
                '<p class="empty-state__desc">' + esc(desc) + "</p>" +
                (btnLabel ? '<button class="btn btn-primary btn-sm" type="button" id="' + btnId + '">' + esc(btnLabel) + "</button>" : "") +
                "</div>"
            );
        }

        function renderWeekdayChips(selectedDays, colorClass) {
            const normalized = normalizeDays(selectedDays || []);
            return (
                '<div class="schedule-days-row">' +
                FULL_WEEKDAYS.map(function(day) {
                    const active = normalized.includes(day);
                    return (
                        '<span class="day-chip' + (active ? " is-scheduled " + (colorClass || "") : "") + '" title="' + day + (active ? " (scheduled working day)" : " (non-working day)") + '">' +
                        DAY_SHORT_MAP[day] +
                        "</span>"
                    );
                }).join("") +
                "</div>"
            );
        }

        /* ----------------------------------------------------------------------
           Real Browser Voice Recorder Component (MediaRecorder + Cloud Storage)
           ---------------------------------------------------------------------- */
        function mountVoiceRecorder(container, serviceKey, options) {
            const opts = options || {};
            const supported = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
            const weekNumber = opts.weekNumber != null ? Number(opts.weekNumber) : null;
            const replaceVoiceId = opts.replaceVoiceId || null;
            const showUpload = opts.allowUpload !== false;

            container.innerHTML =
                '<div class="recorder-bar">' +
                '<div class="recorder-info">' +
                '<span class="recorder-title">' + esc(opts.title || "Record audio voice note") + '</span>' +
                '<span class="recorder-status" data-rec-status>' +
                (supported ?
                    (authUser ? "Ready · Uploads privately to your KOLEVO cloud storage." : "Ready · Stored locally in this browser.") :
                    (authUser ? "Microphone recording unavailable. Upload an audio file instead." : "Microphone recording is unavailable in this browser.")) +
                "</span>" +
                "</div>" +
                '<div class="recorder-controls">' +
                '<span class="recorder-timer" data-rec-timer>00:00</span>' +
                '<button class="btn btn-primary btn-sm" type="button" data-rec-start' + (supported ? "" : " disabled") + ">Record</button>" +
                '<button class="btn btn-secondary btn-sm" type="button" data-rec-pause hidden>Pause</button>' +
                '<button class="btn btn-coral btn-sm" type="button" data-rec-stop hidden>Stop &amp; Save</button>' +
                (showUpload ?
                    '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">Upload audio<input type="file" accept="audio/*,.webm,.m4a,.mp3,.wav,.ogg,.aac" data-rec-upload hidden /></label>' :
                    "") +
                "</div></div>";

            const statusEl = container.querySelector("[data-rec-status]");
            const timerEl = container.querySelector("[data-rec-timer]");
            const startBtn = container.querySelector("[data-rec-start]");
            const pauseBtn = container.querySelector("[data-rec-pause]");
            const stopBtn = container.querySelector("[data-rec-stop]");
            const uploadInp = container.querySelector("[data-rec-upload]");

            let mediaRecorder = null;
            let stream = null;
            let chunks = [];
            let timerId = null;
            let elapsed = 0;

            function clearRecTimer() {
                if (timerId) {
                    clearInterval(timerId);
                    timerId = null;
                }
            }

            function stopStream() {
                if (stream) {
                    stream.getTracks().forEach(function(t) { t.stop(); });
                    stream = null;
                }
            }

            function resetUi(msg) {
                clearRecTimer();
                stopStream();
                mediaRecorder = null;
                chunks = [];
                elapsed = 0;
                if (timerEl) timerEl.textContent = "00:00";
                if (startBtn) startBtn.hidden = false;
                if (pauseBtn) {
                    pauseBtn.hidden = true;
                    pauseBtn.textContent = "Pause";
                }
                if (stopBtn) stopBtn.hidden = true;
                if (msg && statusEl) statusEl.textContent = msg;
                activeRecorder = null;
            }

            async function persistAudioBlob(blob, durationSec, originalFilename) {
                if (!blob || !blob.size) {
                    statusEl.textContent = "Recording contained no audio data and was not saved.";
                    return;
                }
                const defaultTitle = (opts.defaultPrefix || (weekNumber ? "Week " + weekNumber + " voice note" : "Voice note")) + " · " + formatDate(todayIso());
                const existingReplace = replaceVoiceId ?
                    state.data[serviceKey].voiceNotes.find(function(x) { return x.id === replaceVoiceId; }) :
                    null;
                const entryId = existingReplace ? existingReplace.id : uid("vn");
                const oldFileId = existingReplace ? existingReplace.fileId : null;

                let cloudFile = null;
                if (authUser && !state.isSample) {
                    statusEl.textContent = "Uploading audio to secure cloud storage...";
                    const upRes = await uploadFileToCloudStorage(
                        blob, {
                            category: "voice_note",
                            service: serviceKey,
                            weekNumber: weekNumber,
                            originalFilename: originalFilename || ("voice-note-" + (weekNumber || "general") + ".webm"),
                            mimeType: blob.type || "audio/webm",
                            caption: existingReplace ? existingReplace.title : defaultTitle,
                            durationSec: durationSec,
                        },
                        function(pct) {
                            statusEl.textContent = "Uploading audio (" + pct + "%)...";
                        }
                    );
                    if (upRes.ok && upRes.file) {
                        cloudFile = upRes.file;
                    } else {
                        statusEl.textContent = "Cloud upload failed: " + (upRes.error || "saving local fallback copy.");
                        toast(upRes.error || "Could not upload audio to cloud storage. Keeping local copy in browser.", "error");
                    }
                }

                // Keep local IndexedDB copy for instant offline playback as cache/fallback
                try {
                    await AudioStore.saveBlob(entryId, blob);
                } catch (_err) {
                    if (!cloudFile) {
                        statusEl.textContent = "Could not store recording locally or in cloud storage.";
                        toast("Recording could not be saved.", "error");
                        return;
                    }
                }

                const entry = {
                    id: entryId,
                    fileId: cloudFile ? cloudFile.id : null,
                    bucketName: cloudFile ? cloudFile.bucket_name : null,
                    storagePath: cloudFile ? cloudFile.storage_path : null,
                    mimeType: (cloudFile && cloudFile.mime_type) || blob.type || "audio/webm",
                    fileName: (cloudFile && cloudFile.original_filename) || originalFilename || "recording.webm",
                    fileSize: formatFileSize(blob.size),
                    signedUrl: cloudFile ? (cloudFile.signedUrl || "") : "",
                    cloudBacked: Boolean(cloudFile),
                    weekNumber: weekNumber,
                    title: existingReplace ? existingReplace.title : defaultTitle,
                    durationSec: Math.max(1, Math.round(durationSec || 1)),
                    date: todayIso(),
                    status: cloudFile ? "Saved" : "Draft",
                    hasAudioBlob: true,
                    notes: existingReplace ? (existingReplace.notes || "") : "",
                };

                if (existingReplace) {
                    Object.assign(existingReplace, entry);
                    if (oldFileId && cloudFile && oldFileId !== cloudFile.id) {
                        deleteCloudFile(oldFileId).catch(function() { /* non-fatal */ });
                    }
                } else {
                    state.data[serviceKey].voiceNotes.unshift(entry);
                }
                writeState(state);
                scheduleCloudWorkspaceSync();
                statusEl.textContent = (cloudFile ? "Saved to cloud (" : "Saved locally (") + formatDuration(entry.durationSec) + ").";
                toast(existingReplace ? "Voice note replaced." : (cloudFile ? "Voice note saved to Supabase Storage." : "Voice note saved locally."), "success");
                if (typeof opts.onSaved === "function") opts.onSaved(entry);
            }

            if (uploadInp) {
                uploadInp.addEventListener("change", function(e) {
                    const file = e.target.files && e.target.files[0];
                    e.target.value = "";
                    if (!file) return;
                    if (file.type && file.type.indexOf("audio/") !== 0 && !/\.(mp3|wav|m4a|webm|ogg|aac)$/i.test(file.name)) {
                        statusEl.textContent = "Choose a supported audio file (MP3, WAV, M4A, WebM, OGG, or AAC).";
                        toast("Unsupported audio file format.", "error");
                        return;
                    }
                    if (file.size > 15 * 1024 * 1024) {
                        statusEl.textContent = "Audio file exceeds the 15 MB limit.";
                        toast("Audio file must be 15 MB or smaller.", "error");
                        return;
                    }
                    // Measure actual audio duration using temporary Audio element
                    statusEl.textContent = "Preparing " + file.name + "...";
                    const tmpUrl = URL.createObjectURL(file);
                    const probe = new Audio(tmpUrl);
                    let handled = false;
                    const finish = function(dur) {
                        if (handled) return;
                        handled = true;
                        try { URL.revokeObjectURL(tmpUrl); } catch (_e) { /* ignore */ }
                        persistAudioBlob(file, Number.isFinite(dur) && dur > 0 ? dur : 1, file.name);
                    };
                    probe.addEventListener("loadedmetadata", function() { finish(probe.duration); }, { once: true });
                    probe.addEventListener("error", function() { finish(1); }, { once: true });
                    window.setTimeout(function() { finish(1); }, 3000);
                });
            }

            startBtn.addEventListener("click", function() {
                if (!supported) {
                    statusEl.textContent = "Audio recording is not supported in this browser. Use Upload audio instead.";
                    return;
                }
                statusEl.textContent = "Requesting microphone permission...";
                navigator.mediaDevices.getUserMedia({ audio: true })
                    .then(function(micStream) {
                        stream = micStream;
                        chunks = [];
                        elapsed = 0;
                        try {
                            mediaRecorder = new window.MediaRecorder(micStream);
                        } catch (_err) {
                            resetUi("Unable to initialize audio recorder in this browser.");
                            return;
                        }

                        mediaRecorder.ondataavailable = function(event) {
                            if (event.data && event.data.size > 0) chunks.push(event.data);
                        };

                        mediaRecorder.onstop = function() {
                            const durationSec = Math.max(1, elapsed);
                            const recMime = mediaRecorder && mediaRecorder.mimeType ? mediaRecorder.mimeType : "audio/webm";
                            const blob = new Blob(chunks, { type: recMime });
                            resetUi("Saving recording...");
                            const ext = /mp4|m4a/i.test(recMime) ? "m4a" : (/ogg/i.test(recMime) ? "ogg" : "webm");
                            persistAudioBlob(blob, durationSec, "week-" + (weekNumber || "note") + "-" + Date.now() + "." + ext);
                        };

                        mediaRecorder.start();
                        startBtn.hidden = true;
                        pauseBtn.hidden = false;
                        stopBtn.hidden = false;
                        statusEl.textContent = "Recording in progress...";
                        timerId = window.setInterval(function() {
                            if (mediaRecorder && mediaRecorder.state === "recording") {
                                elapsed += 1;
                                timerEl.textContent = formatDuration(elapsed);
                            }
                        }, 1000);

                        activeRecorder = {
                            stopSilent: function() {
                                if (mediaRecorder && mediaRecorder.state !== "inactive") {
                                    mediaRecorder.onstop = null;
                                    try { mediaRecorder.stop(); } catch (_e) { /* ignore */ }
                                }
                                resetUi();
                            },
                        };
                    })
                    .catch(function(err) {
                        const msg = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") ?
                            "Microphone permission was denied. Allow microphone access in browser settings or use Upload audio." :
                            "Microphone is unavailable right now. Check your device or use Upload audio instead.";
                        resetUi(msg);
                    });
            });

            pauseBtn.addEventListener("click", function() {
                if (!mediaRecorder) return;
                if (mediaRecorder.state === "recording") {
                    mediaRecorder.pause();
                    pauseBtn.textContent = "Resume";
                    statusEl.textContent = "Recording paused.";
                } else if (mediaRecorder.state === "paused") {
                    mediaRecorder.resume();
                    pauseBtn.textContent = "Pause";
                    statusEl.textContent = "Recording resumed...";
                }
            });

            stopBtn.addEventListener("click", function() {
                if (mediaRecorder && mediaRecorder.state !== "inactive") {
                    mediaRecorder.stop();
                }
            });
        }

        /* ----------------------------------------------------------------------
           Custom Polished Audio Player List (Play/Pause, Seek, Rename, Delete)
           ---------------------------------------------------------------------- */
        function renderAudioCardMarkup(vn, opts) {
            const canDetach = opts && opts.onDetach;
            const canReplace = opts && opts.allowReplace !== false;
            const storageBadge = vn.cloudBacked ? "Cloud" : "Local";
            return (
                '<div class="audio-card" data-audio-card="' + vn.id + '">' +
                '<button class="audio-play-btn" type="button" data-play-vn="' + vn.id + '" aria-label="Play ' + esc(vn.title) + '"' + (vn.hasAudioBlob || vn.signedUrl || vn.fileId ? "" : " disabled") + ">" +
                ICONS.play +
                "</button>" +
                '<div class="audio-body">' +
                '<div class="audio-head">' +
                '<span class="audio-title">' + esc(vn.title) + "</span>" +
                '<span class="meta-line"><span>' + esc(storageBadge) + '</span><span class="meta-sep">·</span><span>' + esc(formatDate(vn.date)) + "</span></span>" +
                "</div>" +
                (vn.hasAudioBlob || vn.signedUrl || vn.fileId ?
                    '<div class="audio-scrubber-row">' +
                    '<input class="audio-seek" type="range" min="0" max="' + Math.max(1, vn.durationSec || 1) + '" value="0" step="0.1" data-seek-vn="' + vn.id + '" aria-label="Seek audio position" />' +
                    '<span class="audio-time" data-time-vn="' + vn.id + '">00:00 / ' + formatDuration(vn.durationSec) + "</span>" +
                    "</div>" :
                    '<p class="field-hint">' + esc(vn.notes || "No audio file attached yet.") + "</p>") +
                '<div class="audio-actions">' +
                '<button class="inline-action" type="button" data-rename-vn="' + vn.id + '">Rename</button>' +
                (canReplace ? '<button class="inline-action" type="button" data-replace-vn="' + vn.id + '">Replace</button>' : "") +
                (canDetach ? '<button class="inline-action" type="button" data-detach-vn="' + vn.id + '">Detach</button>' : "") +
                '<button class="inline-action inline-action--danger" type="button" data-delete-vn="' + vn.id + '">Delete</button>' +
                "</div></div></div>"
            );
        }

        function bindAudioCards(container, serviceKey, opts) {
            const options = opts || {};

            container.querySelectorAll("[data-play-vn]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-play-vn");
                    const vn = state.data[serviceKey].voiceNotes.find(function(x) { return x.id === id; });
                    if (!vn || !vn.hasAudioBlob) return;

                    const seekEl = container.querySelector("[data-seek-vn='" + id + "']");
                    const timeEl = container.querySelector("[data-time-vn='" + id + "']");

                    if (activeAudioEl && activeAudioEl.dataset && activeAudioEl.dataset.vnId === id) {
                        if (activeAudioEl.paused) {
                            activeAudioEl.play().catch(function() { toast("Could not resume audio playback.", "error"); });
                            btn.innerHTML = ICONS.pause;
                            btn.setAttribute("aria-label", "Pause " + vn.title);
                        } else {
                            activeAudioEl.pause();
                            btn.innerHTML = ICONS.play;
                            btn.setAttribute("aria-label", "Play " + vn.title);
                        }
                        return;
                    }

                    if (activeAudioEl) {
                        try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                        if (activeAudioBtn) activeAudioBtn.innerHTML = ICONS.play;
                    }

                    async function resolvePlayableUrl() {
                        // Prefer fresh signed Supabase Storage URL for cross-device playback; fallback to IndexedDB cache
                        if (vn.signedUrl) return vn.signedUrl;
                        if (vn.fileId && authUser) {
                            const fresh = await fetchFreshSignedUrl(vn.fileId);
                            if (fresh) {
                                vn.signedUrl = fresh;
                                return fresh;
                            }
                        }
                        const blob = await AudioStore.getBlob(id);
                        if (!blob) return "";
                        const url = URL.createObjectURL(blob);
                        activeObjectUrls.push(url);
                        return url;
                    }

                    resolvePlayableUrl().then(function(url) {
                        if (!url) {
                            toast("Audio file is unavailable. Re-upload or check your connection.", "error");
                            return;
                        }
                        const audio = new Audio(url);
                        audio.dataset.vnId = id;
                        activeAudioEl = audio;
                        activeAudioBtn = btn;

                        audio.addEventListener("loadedmetadata", function() {
                            const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (vn.durationSec || 1);
                            if (seekEl) seekEl.max = String(dur);
                            if (timeEl) timeEl.textContent = "00:00 / " + formatDuration(dur);
                        });

                        audio.addEventListener("timeupdate", function() {
                            const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (vn.durationSec || 1);
                            if (seekEl) seekEl.value = String(audio.currentTime);
                            if (timeEl) timeEl.textContent = formatDuration(audio.currentTime) + " / " + formatDuration(dur);
                        });

                        audio.addEventListener("ended", function() {
                            btn.innerHTML = ICONS.play;
                            if (seekEl) seekEl.value = "0";
                            if (timeEl) timeEl.textContent = "00:00 / " + formatDuration(vn.durationSec);
                        });

                        audio.play()
                            .then(function() {
                                btn.innerHTML = ICONS.pause;
                                btn.setAttribute("aria-label", "Pause " + vn.title);
                            })
                            .catch(function() {
                                toast("Browser blocked playback. Click Play again.", "error");
                            });
                    }).catch(function() {
                        toast("Could not load recording.", "error");
                    });
                });
            });

            container.querySelectorAll("[data-seek-vn]").forEach(function(range) {
                range.addEventListener("input", function() {
                    const id = range.getAttribute("data-seek-vn");
                    if (activeAudioEl && activeAudioEl.dataset && activeAudioEl.dataset.vnId === id) {
                        activeAudioEl.currentTime = Number(range.value) || 0;
                    }
                });
            });

            container.querySelectorAll("[data-rename-vn]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-rename-vn");
                    const vn = state.data[serviceKey].voiceNotes.find(function(x) { return x.id === id; });
                    if (!vn) return;
                    const wrap = document.createElement("div");
                    wrap.innerHTML =
                        '<form class="modal-form" id="rn-form">' +
                        '<div class="field"><label class="field-label" for="rn-input">Recording title</label><input class="input" id="rn-input" type="text" value="' + esc(vn.title) + '" required /></div>' +
                        '<div class="modal-footer"><button class="btn btn-primary btn-sm" type="submit">Save name</button></div></form>';
                    const modal = openModal({ title: "Rename voice note", content: wrap });
                    wrap.querySelector("#rn-form").addEventListener("submit", async function(e) {
                        e.preventDefault();
                        vn.title = wrap.querySelector("#rn-input").value.trim() || vn.title;
                        if (vn.fileId && authUser) {
                            const token = await getAuthBearerToken();
                            if (token) {
                                await fetch("./api/files/" + encodeURIComponent(vn.fileId), {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
                                    body: JSON.stringify({ caption: vn.title }),
                                }).catch(function() { /* non-fatal */ });
                            }
                        }
                        modal.close();
                        writeState(state);
                        scheduleCloudWorkspaceSync();
                        if (typeof options.onChanged === "function") options.onChanged();
                        else renderView();
                        toast("Recording renamed.", "success");
                    });
                });
            });

            container.querySelectorAll("[data-replace-vn]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-replace-vn");
                    const vn = state.data[serviceKey].voiceNotes.find(function(x) { return x.id === id; });
                    if (!vn) return;
                    const wrap = document.createElement("div");
                    const modal = openModal({ title: "Replace voice note", content: wrap });
                    mountVoiceRecorder(wrap, serviceKey, {
                        title: "Replace: " + vn.title,
                        weekNumber: vn.weekNumber != null ? vn.weekNumber : options.weekNumber,
                        replaceVoiceId: vn.id,
                        defaultPrefix: vn.title,
                        onSaved: function() {
                            modal.close();
                            if (typeof options.onChanged === "function") options.onChanged();
                            else renderView();
                        },
                    });
                });
            });

            if (typeof options.onDetach === "function") {
                container.querySelectorAll("[data-detach-vn]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        options.onDetach(btn.getAttribute("data-detach-vn"));
                    });
                });
            }

            container.querySelectorAll("[data-delete-vn]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-delete-vn");
                    const vn = state.data[serviceKey].voiceNotes.find(function(x) { return x.id === id; });
                    if (!vn) return;
                    confirmAction("Delete voice note?", 'This will permanently delete "' + vn.title + '" from storage and detach it from linked entries.', "Delete", async function() {
                        if (activeAudioEl && activeAudioEl.dataset && activeAudioEl.dataset.vnId === id) {
                            try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                            activeAudioEl = null;
                        }
                        if (vn.fileId && authUser) {
                            const delRes = await deleteCloudFile(vn.fileId);
                            if (!delRes.ok) {
                                toast(delRes.error || "Could not delete audio file from cloud storage.", "error");
                                return;
                            }
                        }
                        AudioStore.deleteBlob(id).catch(function() { /* ignore missing blob */ });
                        state.data[serviceKey].voiceNotes = state.data[serviceKey].voiceNotes.filter(function(x) { return x.id !== id; });
                        if (serviceKey === "siwes") {
                            state.data.siwes.dailyRecords.forEach(function(dr) {
                                dr.voiceNoteIds = (dr.voiceNoteIds || []).filter(function(vid) { return vid !== id; });
                            });
                            state.data.siwes.logbook.forEach(function(lb) {
                                lb.voiceNoteIds = (lb.voiceNoteIds || []).filter(function(vid) { return vid !== id; });
                            });
                        }
                        draftVoiceIds = draftVoiceIds.filter(function(vid) { return vid !== id; });
                        writeState(state);
                        scheduleCloudWorkspaceSync();
                        if (typeof options.onChanged === "function") options.onChanged();
                        else renderView();
                        toast("Voice note deleted.");
                    });
                });
            });
        }

        /* ----------------------------------------------------------------------
           KOLEVO AI Utilities — Safe Markdown, Custom SVG Diagrams, SSE Streaming
           ---------------------------------------------------------------------- */
        const AI_MODES = [
            { id: "assistant", label: "KOLEVO AI", hint: "One assistant for your SIWES logbook, evidence, reports, research, learning and everyday academic questions." },
        ];

        const AI_STARTER_PROMPTS = {
            assistant: [
                "Help me improve a SIWES daily logbook entry using only the activity I provide.",
                "Explain a technical concept related to my industrial training in simple terms.",
                "Help me organise my SIWES report using my saved logbook records.",
                "Research a topic using reliable, current sources and provide citations.",
            ],
        };

        function isSafeHttpLink(url) {
            const s = String(url || "").trim();
            return /^https?:\/\/[^\s<>"']+$/i.test(s);
        }

        function renderSafeMarkdown(rawText) {
            const raw = String(rawText || "");
            // Hide raw ```diagram-json blocks from the prose stream once parsed (rendered visually instead)
            const cleaned = raw.replace(/```diagram-json[\s\S]*?(```|$)/g, function(_m, close) {
                return close === "```" ? "\n[Diagram preview generated below]\n" : "\n[Generating diagram schematic...]\n";
            });

            const codeBlocks = [];
            const withPlaceholders = cleaned.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function(_m, _lang, code) {
                const idx = codeBlocks.length;
                codeBlocks.push("<pre><code>" + esc(code.replace(/\n$/, "")) + "</code></pre>");
                return "\n@@CODEBLOCK_" + idx + "@@\n";
            });

            function formatInline(str) {
                let out = esc(str);
                // Inline code
                out = out.replace(/`([^`\n]+)`/g, function(_m, c) { return "<code>" + c + "</code>"; });
                // Bold
                out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
                out = out.replace(/\*\*/g, "");
                // Markdown links [label](url) — strictly http/https only
                out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, function(_m, label, url) {
                    return isSafeHttpLink(url) ?
                        '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" :
                        label;
                });
                return out;
            }

            const lines = withPlaceholders.split(/\r?\n/);
            const html = [];
            let inList = false;

            function closeList() {
                if (inList) {
                    html.push("</ul>");
                    inList = false;
                }
            }

            lines.forEach(function(line) {
                const trimmed = line.trim();
                const cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
                if (cbMatch) {
                    closeList();
                    html.push(codeBlocks[Number(cbMatch[1])] || "");
                    return;
                }
                if (!trimmed) {
                    closeList();
                    return;
                }
                if (/^###\s+/.test(trimmed)) {
                    closeList();
                    html.push("<h4>" + formatInline(trimmed.replace(/^###\s+/, "")) + "</h4>");
                    return;
                }
                if (/^#{1,2}\s+/.test(trimmed)) {
                    closeList();
                    html.push("<h3>" + formatInline(trimmed.replace(/^#{1,2}\s+/, "")) + "</h3>");
                    return;
                }
                if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
                    if (!inList) {
                        html.push("<ul>");
                        inList = true;
                    }
                    const itemText = trimmed.replace(/^([-*]|\d+\.)\s+/, "");
                    html.push("<li>" + formatInline(itemText) + "</li>");
                    return;
                }
                closeList();
                html.push("<p>" + formatInline(trimmed) + "</p>");
            });
            closeList();
            return html.join("");
        }

        function extractDiagramSpec(rawText) {
            const m = String(rawText || "").match(/```diagram-json\s*([\s\S]*?)```/);
            if (!m) return null;
            try {
                const parsed = JSON.parse(m[1].trim());
                if (!parsed || typeof parsed !== "object") return null;
                const tpl = ["flowchart", "block", "network", "workshop"].indexOf(parsed.template) !== -1 ?
                    parsed.template :
                    "flowchart";
                const nodes = Array.isArray(parsed.nodes) ?
                    parsed.nodes.slice(0, 7).map(function(n, idx) {
                        const id = String((n && n.id) || ("n" + (idx + 1))).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20) || ("n" + (idx + 1));
                        const label = String((n && n.label) || ("Step " + (idx + 1))).trim().slice(0, 28);
                        const role = ["input", "process", "decision", "store", "output"].indexOf(n && n.role) !== -1 ?
                            n.role :
                            "process";
                        return { id: id, label: label, role: role };
                    }) : [];
                if (nodes.length < 2) return null;
                const nodeIds = new Set(nodes.map(function(n) { return n.id; }));
                const edges = Array.isArray(parsed.edges) ?
                    parsed.edges.filter(function(ed) {
                        return ed && nodeIds.has(String(ed.from || "")) && nodeIds.has(String(ed.to || ""));
                    }).slice(0, 10).map(function(ed) {
                        return {
                            from: String(ed.from),
                            to: String(ed.to),
                            label: String(ed.label || "").trim().slice(0, 18),
                        };
                    }) : [];
                return {
                    title: String(parsed.title || "Technical Schematic").trim().slice(0, 64),
                    caption: String(parsed.caption || "").trim().slice(0, 160),
                    template: tpl,
                    nodes: nodes,
                    edges: edges,
                };
            } catch (_err) {
                return null;
            }
        }

        function buildCustomDiagramSvg(spec) {
            const nodes = (spec && Array.isArray(spec.nodes)) ? spec.nodes.slice(0, 7) : [];
            if (!nodes.length) return "";
            const title = esc(String((spec && spec.title) || "Technical Diagram").slice(0, 64));
            const count = nodes.length;
            const gap = 28;
            const boxW = count <= 4 ? 124 : (count <= 5 ? 104 : 88);
            const boxH = 54;
            const totalW = count * boxW + (count - 1) * gap;
            const width = Math.max(660, totalW + 64);
            const startX = Math.round((width - totalW) / 2);
            const rowY = 82;

            const shapes = nodes.map(function(node, i) {
                const x = startX + i * (boxW + gap);
                const cx = x + boxW / 2;
                const cy = rowY + boxH / 2;
                const safeLbl = esc(String(node.label || ("Step " + (i + 1))).slice(0, 26));
                const fontSize = count >= 6 ? 9 : 10.5;
                let shape = "";
                if (node.role === "decision") {
                    shape = '<polygon points="' + cx + "," + (rowY - 6) + " " + (x + boxW + 4) + "," + cy + " " + cx + "," + (rowY + boxH + 6) + " " + (x - 4) + "," + cy + '" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>';
                } else if (node.role === "store") {
                    shape = '<rect x="' + x + '" y="' + rowY + '" width="' + boxW + '" height="' + boxH + '" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                        '<line x1="' + x + '" y1="' + (rowY + 12) + '" x2="' + (x + boxW) + '" y2="' + (rowY + 12) + '" stroke="#111111" stroke-width="1"/>';
                } else if (node.role === "input" || node.role === "output") {
                    shape = '<rect x="' + x + '" y="' + rowY + '" width="' + boxW + '" height="' + boxH + '" rx="14" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>';
                } else {
                    shape = '<rect x="' + x + '" y="' + rowY + '" width="' + boxW + '" height="' + boxH + '" rx="3" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>';
                }
                const arrow = i < count - 1 ?
                    '<line x1="' + (x + boxW + 2) + '" y1="' + cy + '" x2="' + (x + boxW + gap - 3) + '" y2="' + cy + '" stroke="#111111" stroke-width="1.4" marker-end="url(#kArrow)"/>' :
                    "";
                return shape +
                    '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="' + fontSize + '" font-weight="600" fill="#111111">' + safeLbl + "</text>" +
                    arrow;
            }).join("");

            const captionText = spec && spec.caption ?
                '<text x="' + (width / 2) + '" y="190" text-anchor="middle" font-size="10" fill="#333333">' + esc(String(spec.caption).slice(0, 96)) + "</text>" :
                "";

            return (
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' 224" width="' + width + '" height="224" font-family="Helvetica, Arial, sans-serif">' +
                '<defs><marker id="kArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#111111"/></marker></defs>' +
                '<rect x="0" y="0" width="' + width + '" height="224" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                '<text x="' + (width / 2) + '" y="28" text-anchor="middle" font-size="13" font-weight="700" fill="#111111">' + title + "</text>" +
                '<line x1="26" y1="40" x2="' + (width - 26) + '" y2="40" stroke="#111111" stroke-width="0.75" stroke-dasharray="4 3"/>' +
                shapes +
                captionText +
                '<text x="' + (width / 2) + '" y="210" text-anchor="middle" font-size="9" fill="#555555">ITF Logbook Sketch Style (Black &amp; White) · Editable in KOLEVO</text>' +
                "</svg>"
            );
        }

        function downloadSvgString(svgStr, fileName) {
            const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = fileName || "kolevo-diagram.svg";
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
        }

        function buildAiWorkspaceContext() {
            const serviceKey = getPrimaryServiceKey(state.services) || "siwes";
            const workspace = (state.data && state.data[serviceKey]) || {};
            const acad = state.academic || {};
            const setup = (state.serviceSetup && state.serviceSetup[serviceKey]) || {};
            const isSwep = serviceKey === "swep";
            const logbook = (workspace.logbook || []).slice().sort(function(a,b){ return (Number(a.week)||0)-(Number(b.week)||0); });
            const daily = (workspace.dailyRecords || []).slice(0,30);
            const activities = (workspace.activities || []).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); }).slice(0,40);
            const records = (workspace.programmeRecords || []).slice(0,30);
            const evidence = (workspace.evidence || []).slice(0,30);
            const reminders = (workspace.reminders || []).slice(0,20);
            return {
                activeService: serviceKey,
                serviceLabel: isSwep ? "SWEP" : serviceKey === "projects" ? "Project Collaboration" : "SIWES",
                studentName: state.account ? state.account.fullName : "",
                academic: {
                    institution: acad.institution || "",
                    department: acad.department || "",
                    engineeringDiscipline: isSwep ? (acad.department || "Engineering") : "",
                    faculty: acad.faculty || "",
                    level: acad.level || "",
                    matricId: acad.matricId || "",
                },
                placement: {
                    orgName: setup.orgName || "",
                    orgAddress: setup.orgAddress || "",
                    unit: setup.unit || "",
                    supervisor: setup.supervisor || "",
                    startDate: setup.startDate || "",
                    endDate: setup.endDate || "",
                    workingDays: normalizeDays(setup.workingDays),
                    startTime: setup.startTime || "",
                    endTime: setup.endTime || "",
                },
                stats: {
                    weeklyLogs: logbook.length,
                    completedWeeks: logbook.filter(function(w){return w.status === "Completed";}).length,
                    dailyRecords: daily.length,
                    programmeRecords: records.length,
                    practicalActivities: activities.length,
                    completedPracticalActivities: activities.filter(function(a){return a.status === "Completed";}).length,
                    evidenceItems: evidence.length,
                    voiceNotes: (workspace.voiceNotes || []).length,
                    openReminders: reminders.filter(function(r){return !r.done;}).length,
                },
                weeklyLogbook: logbook.map(function(w){
                    return { week:w.week, dateRange:w.dateRange||"", status:w.status||"Draft", summary:String(w.summary||"").slice(0,600), tools:String(w.tools||"").slice(0,240), challenges:String(w.challenges||"").slice(0,300), dayEntries:Object.keys(w.dayEntries||{}).map(function(day){const entry=w.dayEntries[day]||{};return {day:day,date:entry.date||"",text:String(entry.text||"").slice(0,900)};}), attachmentsCount:(w.attachments||[]).length, hasDiagram:Boolean(w.diagram), diagramTitle:w.diagram&&w.diagram.title?String(w.diagram.title).slice(0,120):""};
                }),
                recentDailyRecords: daily.map(function(d){return {date:d.date||"",day:d.dayOfWeek||"",status:d.status||"Draft",title:String(d.title||"").slice(0,120),description:String(d.description||"").slice(0,600),tools:String(d.tools||"").slice(0,160),technologies:String(d.technologies||"").slice(0,160),skills:String(d.skills||"").slice(0,240),challenges:String(d.challenges||"").slice(0,240),lessons:String(d.lessons||"").slice(0,240)};}),
                programmeRecords: records.map(function(r){return {week:r.week||"",station:r.station||"",supervisor:r.supervisor||"",equipment:String(r.equipment||"").slice(0,300),workPerformed:String(r.summary||"").slice(0,700),observations:String(r.observations||"").slice(0,400),results:String(r.results||"").slice(0,400),status:r.status||"Draft"};}),
                practicalActivities: activities.map(function(a){return {date:a.date||"",title:a.title||"",type:a.type||"",attendance:a.attendance||"Present",objective:String(a.objective||"").slice(0,400),equipment:String(a.equipment||"").slice(0,400),procedure:String(a.procedure||"").slice(0,700),observations:String(a.observations||"").slice(0,400),results:String(a.results||"").slice(0,400),notes:String(a.notes||"").slice(0,400),status:a.status||"Draft"};}),
                evidence: evidence.map(function(e){return {title:e.title||e.fileName||"Attachment",fileName:e.fileName||"",date:e.date||"",linkedWeek:e.linkedWeek||null,note:String(e.note||"").slice(0,240)};}),
                openReminders: reminders.filter(function(r){return !r.done;}).map(function(r){return {title:r.title,due:r.due};}),
            };
        }

        function readLocalAiConversations() { return []; }
        function writeLocalAiConversations(_list) { /* Session-only: never write chat content to storage. */ }

        async function getAuthBearerToken() {
            if (auth && typeof auth.getSessionToken === "function") {
                try { return await auth.getSessionToken(); } catch (_err) { return ""; }
            }
            return "";
        }

        async function streamKolevoAi(opts) {
            const token = await getAuthBearerToken();
            if (!token) {
                if (opts.onError) {
                    opts.onError("Sign in with your KOLEVO account to use live KOLEVO AI.");
                }
                return;
            }

            const res = await fetch("./api/ai/stream", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token,
                    Accept: "text/event-stream",
                },
                body: JSON.stringify({
                    service: getPrimaryServiceKey(state.services) || getActiveServiceKey(),
                    mode: opts.mode || "academic",
                    prompt: opts.prompt || "",
                    history: opts.history || [],
                    workspaceContext: opts.workspaceContext || buildAiWorkspaceContext(),
                }),
                signal: opts.signal,
            });

            if (!res.ok) {
                const errPayload = await res.json().catch(function() { return {}; });
                const msg = errPayload.error || ("AI request failed (" + res.status + ").");
                if (opts.onError) opts.onError(msg);
                return;
            }

            if (!res.body || !res.body.getReader) {
                if (opts.onError) opts.onError("Your browser does not support live response streaming.");
                return;
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            let sawDone = false;
            let sawError = false;

            function handleFrame(frame) {
                if (!frame.trim()) return;
                let eventName = "message";
                const dataLines = [];
                frame.split(/\r?\n/).forEach(function(ln) {
                    if (ln.indexOf("event:") === 0) eventName = ln.slice(6).trim();
                    else if (ln.indexOf("data:") === 0) dataLines.push(ln.slice(5).trim());
                });
                if (!dataLines.length) return;
                let payload = null;
                try { payload = JSON.parse(dataLines.join("\n")); } catch (_e) { return; }

                if (eventName === "meta" && opts.onMeta) opts.onMeta(payload);
                else if (eventName === "delta" && payload.text && opts.onDelta) opts.onDelta(payload.text);
                else if (eventName === "sources" && Array.isArray(payload.sources) && opts.onSources) opts.onSources(payload.sources);
                else if (eventName === "error") {
                    sawError = true;
                    if (opts.onError) opts.onError(payload.error || "KOLEVO AI stream error.");
                } else if (eventName === "done") {
                    sawDone = true;
                    if (!sawError && opts.onDone) opts.onDone(payload);
                }
            }

            try {
                while (true) {
                    const chunk = await reader.read();
                    if (chunk.done) break;
                    buffer += decoder.decode(chunk.value, { stream: true });
                    let idx;
                    while ((idx = buffer.indexOf("\n\n")) !== -1) {
                        const rawFrame = buffer.slice(0, idx);
                        buffer = buffer.slice(idx + 2);
                        handleFrame(rawFrame);
                    }
                }
                if (buffer.trim()) handleFrame(buffer);
                if (!sawDone && !sawError && opts.onDone) opts.onDone({});
            } catch (err) {
                if (err && err.name === "AbortError") {
                    if (opts.onAbort) opts.onAbort();
                    return;
                }
                if (opts.onError) opts.onError("Connection interrupted while streaming response. Click Retry to try again.");
            }
        }

        function openAiDrawer(opts) {
            const cfg = opts || {};
            closeAiDrawer();
            const mode = cfg.mode || "logbook";
            const title = cfg.title || "Ask KOLEVO AI";
            const prefill = cfg.prefill || "";
            const contextLabel = cfg.contextLabel || "SIWES workspace context attached";

            const backdrop = document.createElement("div");
            backdrop.className = "ai-drawer-backdrop";
            backdrop.setAttribute("role", "dialog");
            backdrop.setAttribute("aria-modal", "true");
            backdrop.setAttribute("aria-label", title);
            backdrop.innerHTML =
                '<div class="ai-drawer-panel">' +
                '<div class="ai-drawer-head">' +
                '<div><p class="cmd-eyebrow" style="color: var(--violet-700); margin-bottom: 0.15rem;">Contextual Assistant</p><h2 style="font-size: 1rem; margin: 0; color: var(--ink-indigo);">' + esc(title) + '</h2></div>' +
                '<div style="display: flex; gap: 0.35rem; align-items: center;">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="aid-open-studio">Full studio</button>' +
                '<button class="icon-btn" type="button" id="aid-close" aria-label="Close AI drawer">&times;</button>' +
                '</div></div>' +
                '<div class="ai-drawer-body" id="aid-messages">' +
                '<p class="field-hint">' + esc(contextLabel) + '. Suggestions always require your confirmation before modifying saved records.</p>' +
                '</div>' +
                '<div id="aid-error" class="ai-error-banner" hidden></div>' +
                '<form class="ai-drawer-foot" id="aid-form">' +
                '<textarea class="textarea" id="aid-input" rows="3" placeholder="Ask KOLEVO AI about this item...">' + esc(prefill) + '</textarea>' +
                '<div style="display: flex; justify-content: space-between; gap: 0.5rem; align-items: center;">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="aid-stop" hidden>Stop</button>' +
                '<span class="field-hint" id="aid-status" style="flex: 1;"></span>' +
                '<button class="btn btn-ai btn-sm" type="submit" id="aid-send">Send</button>' +
                '</div></form></div>';

            document.body.appendChild(backdrop);
            aiState.drawerEl = backdrop;
            aiState.drawerMessages = [];

            const msgWrap = backdrop.querySelector("#aid-messages");
            const errEl = backdrop.querySelector("#aid-error");
            const formEl = backdrop.querySelector("#aid-form");
            const inputEl = backdrop.querySelector("#aid-input");
            const sendBtn = backdrop.querySelector("#aid-send");
            const stopBtn = backdrop.querySelector("#aid-stop");
            const statusEl = backdrop.querySelector("#aid-status");

            function renderDrawerMessages() {
                const intro = '<p class="field-hint">' + esc(contextLabel) + '. Suggestions always require your confirmation before modifying saved records.</p>';
                const body = aiState.drawerMessages.map(function(m, idx) {
                    if (m.role === "user") {
                        return '<div class="ai-msg ai-msg--user">' + esc(m.text) + "</div>";
                    }
                    const sourcesHtml = m.sources && m.sources.length ?
                        '<div class="ai-sources"><p class="ai-sources-title">Verified sources</p><ul class="ai-sources-list">' +
                        m.sources.map(function(s) {
                            return isSafeHttpLink(s.url) ? '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title || s.url) + "</a></li>" : "";
                        }).join("") + "</ul></div>" :
                        "";
                    const applyBtn = typeof cfg.onApply === "function" && m.text.trim() ?
                        '<div class="ai-msg-actions"><button class="btn btn-secondary btn-sm" type="button" data-aid-apply="' + idx + '">Use this draft</button></div>' :
                        "";
                    return '<div class="ai-msg ai-msg--assistant"><span class="ai-msg-role">KOLEVO AI</span><div class="ai-msg-body">' + (m.text ? renderSafeMarkdown(m.text) : '<span class="ai-typing" role="status" aria-label="KOLEVO AI is thinking"><i></i><i></i><i></i></span>') + "</div>" + sourcesHtml + applyBtn + "</div>";
                }).join("");
                msgWrap.innerHTML = intro + body;
                msgWrap.scrollTop = msgWrap.scrollHeight;
                msgWrap.querySelectorAll("[data-aid-apply]").forEach(function(b) {
                    b.addEventListener("click", function() {
                        const msg = aiState.drawerMessages[Number(b.getAttribute("data-aid-apply"))];
                        if (!msg || !msg.text) return;
                        confirmAction("Apply AI draft?", "Review the text carefully after applying. Nothing is invented or permanently saved until you save your form.", "Apply draft", function() {
                            cfg.onApply(msg.text);
                            closeAiDrawer();
                        });
                    });
                });
            }

            backdrop.querySelector("#aid-close").addEventListener("click", closeAiDrawer);
            backdrop.addEventListener("click", function(e) { if (e.target === backdrop) closeAiDrawer(); });
            backdrop.querySelector("#aid-open-studio").addEventListener("click", function() {
                aiState.mode = mode;
                closeAiDrawer();
                navigate("siwes-ai");
            });
            stopBtn.addEventListener("click", function() {
                if (aiState.drawerAbort) { try { aiState.drawerAbort.abort(); } catch (_e) { /* ignore */ } }
            });

            formEl.addEventListener("submit", async function(e) {
                e.preventDefault();
                const text = inputEl.value.trim();
                if (!text) return;
                errEl.hidden = true;
                inputEl.value = "";
                aiState.drawerMessages.push({ role: "user", text: text });
                const reply = { role: "assistant", text: "", sources: [] };
                aiState.drawerMessages.push(reply);
                renderDrawerMessages();

                const ctrl = new AbortController();
                aiState.drawerAbort = ctrl;
                sendBtn.disabled = true;
                stopBtn.hidden = false;
                statusEl.textContent = "Streaming...";

                await streamKolevoAi({
                    mode: mode,
                    prompt: text,
                    history: aiState.drawerMessages.slice(0, -2),
                    signal: ctrl.signal,
                    onDelta: function(chunk) {
                        reply.text += chunk;
                        renderDrawerMessages();
                    },
                    onSources: function(sources) {
                        reply.sources = sources;
                        renderDrawerMessages();
                    },
                    onError: function(msg) {
                        errEl.textContent = msg;
                        errEl.hidden = false;
                        if (!reply.text) aiState.drawerMessages.pop();
                        renderDrawerMessages();
                    },
                    onAbort: function() {
                        statusEl.textContent = "Cancelled.";
                    },
                    onDone: function() {
                        statusEl.textContent = "";
                    },
                });
                aiState.drawerAbort = null;
                sendBtn.disabled = false;
                stopBtn.hidden = true;
            });
            inputEl.focus();
        }

        function closeAiDrawer() {
            if (aiState.drawerAbort) {
                try { aiState.drawerAbort.abort(); } catch (_e) { /* ignore */ }
                aiState.drawerAbort = null;
            }
            if (aiState.drawerEl && aiState.drawerEl.parentNode) {
                aiState.drawerEl.parentNode.removeChild(aiState.drawerEl);
            }
            aiState.drawerEl = null;
        }

        /* ----------------------------------------------------------------------
           1. Command-Centre DASHBOARD (SIWES Architecture + Fallback for SWEP/Projects)
           ---------------------------------------------------------------------- */
        function renderDashboard() {
            const primary = getPrimaryServiceKey(state.services) || "siwes";
            if (primary !== "siwes") {
                setCrumb(null, "Dashboard");
                setQuickAction(null, null);
                const firstNameOther = (state.account.fullName || "Student").trim().split(/\s+/)[0];
                let cardHtml = "";
                if (primary === "swep") {
                    cardHtml =
                        '<div class="cmd-card"><div class="cmd-card-head"><h2 class="cmd-card-title">SWEP Workspace</h2><button class="btn btn-primary btn-sm" type="button" data-go="swep-overview">Open SWEP Overview</button></div>' +
                        '<div class="cmd-card-body"><p class="cmd-list-meta">' + state.data.swep.programmeRecords.length + " workshop record(s) · " + state.data.swep.activities.length + " activity entry(ies).</p></div></div>";
                } else {
                    const openTasks = state.data.projects.tasks.filter(function(t) { return t.status !== "Done"; }).length;
                    cardHtml =
                        '<div class="cmd-card"><div class="cmd-card-head"><h2 class="cmd-card-title">Project Collaboration</h2><button class="btn btn-primary btn-sm" type="button" data-go="projects-overview">Open Project Overview</button></div>' +
                        '<div class="cmd-card-body"><p class="cmd-list-meta">' + state.data.projects.items.length + " project(s) · " + openTasks + " open task(s).</p></div></div>";
                }
                main.innerHTML =
                    '<div class="view-stage">' +
                    '<div class="cmd-header"><div><span class="cmd-eyebrow">Student Workspace</span><h1 class="cmd-title">Welcome back, ' + esc(firstNameOther) + '.</h1><p class="cmd-meta">' + esc(state.academic.institution || "Institution not set") + (state.academic.department ? " · " + esc(state.academic.department) : "") + '</p></div></div>' +
                    cardHtml + "</div>";
                main.querySelectorAll("[data-go]").forEach(function(b) {
                    b.addEventListener("click", function() { navigate(b.getAttribute("data-go")); });
                });
                return;
            }

            setCrumb("Workspace", "Dashboard");
            setQuickAction("Log today's entry", function() {
                siwesLogbookTab = "daily";
                editingDailyId = null;
                draftAttachments = [];
                draftVoiceIds = [];
                showDailyForm = false;
                navigate("siwes-logbook");
            });

            const firstName = (state.account.fullName || "Student").trim().split(/\s+/)[0];
            const setup = state.serviceSetup.siwes || {};
            const acad = state.academic || {};
            const siwes = state.data.siwes;
            const logbook = (siwes.logbook || []).slice().sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });
            const dailies = siwes.dailyRecords || [];
            const evidence = siwes.evidence || [];
            const voices = siwes.voiceNotes || [];
            const reminders = siwes.reminders || [];
            const openReminders = reminders.filter(function(r) { return !r.done; }).sort(function(a, b) { return String(a.due).localeCompare(String(b.due)); });
            const cfgDays = normalizeDays(setup.workingDays);

            // Compute expected placement duration & completion strictly from real configured dates + saved records
            let totalWeeks = 24;
            if (setup.startDate && setup.endDate) {
                const ms = Date.parse(setup.endDate) - Date.parse(setup.startDate);
                if (ms > 0) totalWeeks = Math.max(1, Math.min(52, Math.round(ms / (7 * 86400000))));
            } else if (typeof inferPlacementDurationWeeks === "function") {
                totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(setup.startDate, setup.endDate)) || 24);
            }

            const weekByNum = {};
            logbook.forEach(function(w) { weekByNum[Number(w.week)] = w; });
            const completedWeeks = logbook.filter(function(w) { return w.status === "Completed"; }).length;
            const draftWeeks = logbook.filter(function(w) { return w.status !== "Completed"; }).length;
            const progressPct = totalWeeks ? Math.min(100, Math.round((completedWeeks / totalWeeks) * 100)) : 0;

            // Weeks with attached/linked evidence coverage
            const weeksWithEvidence = new Set();
            logbook.forEach(function(w) {
                if ((w.attachments && w.attachments.length) || w.diagram) weeksWithEvidence.add(Number(w.week));
            });
            evidence.forEach(function(ev) {
                if (ev.linkedWeek) weeksWithEvidence.add(Number(ev.linkedWeek));
            });
            const recordedWithoutEvidence = logbook.filter(function(w) { return !weeksWithEvidence.has(Number(w.week)); });

            // Elapsed calendar placement percentage (if dates exist)
            let elapsedLabel = "Configure placement dates to track calendar progress";
            if (setup.startDate && setup.endDate) {
                const startMs = Date.parse(setup.startDate);
                const endMs = Date.parse(setup.endDate);
                const nowMs = Date.now();
                if (nowMs < startMs) {
                    elapsedLabel = "Starts " + formatDate(setup.startDate);
                } else if (nowMs > endMs) {
                    elapsedLabel = "Placement period concluded " + formatDate(setup.endDate);
                } else {
                    const calPct = Math.round(((nowMs - startMs) / (endMs - startMs)) * 100);
                    elapsedLabel = calPct + "% of scheduled period elapsed · Ends " + formatDate(setup.endDate);
                }
            }

            // Real recent activity timeline across all saved record types
            const timeline = [];
            logbook.forEach(function(w) {
                timeline.push({
                    date: w.weekStart || w.updatedAt || "",
                    title: "Week " + w.week + (w.dateRange ? " · " + w.dateRange : ""),
                    meta: "Weekly logbook · " + (w.status || "Draft"),
                    go: "siwes-logbook",
                    tab: "weekly",
                });
            });
            dailies.forEach(function(d) {
                timeline.push({
                    date: d.date || "",
                    title: d.title || "Daily activity record",
                    meta: "Daily record · " + (d.status || "Draft"),
                    go: "siwes-logbook",
                    tab: "daily",
                });
            });
            evidence.forEach(function(ev) {
                timeline.push({
                    date: ev.date || "",
                    title: ev.title || ev.fileName || "Supporting evidence",
                    meta: "Evidence Library" + (ev.linkedWeek ? " · Week " + ev.linkedWeek : " · Unlinked"),
                    go: "siwes-evidence",
                    tab: "",
                });
            });
            voices.forEach(function(v) {
                timeline.push({
                    date: v.date || v.createdAt || "",
                    title: v.title || "Voice note recording",
                    meta: "Voice note" + (v.duration ? " · " + v.duration : ""),
                    go: "siwes-logbook",
                    tab: "voice",
                });
            });
            timeline.sort(function(a, b) { return String(b.date || "").localeCompare(String(a.date || "")); });

            // Week cells matrix
            const matrixCells = [];
            for (let wn = 1; wn <= totalWeeks; wn++) {
                const rec = weekByNum[wn];
                const cls = rec ? (rec.status === "Completed" ? " is-done" : " is-draft") : "";
                const label = rec ? ("Week " + wn + ": " + (rec.status || "Draft")) : ("Week " + wn + ": not recorded");
                matrixCells.push('<button type="button" class="cmd-week-cell' + cls + '" data-open-week="' + wn + '" title="' + esc(label) + '">W' + wn + "</button>");
            }

            const showDashReminders = !state.settings || state.settings.reminderDigest !== false;
            const missingSetup = !setup.orgName || !setup.startDate || !cfgDays.length;

            main.innerHTML =
                '<div class="view-stage">' +
                // 1. Header + quick actions
                '<div class="cmd-header cmd-hero">' +
                '<div><span class="cmd-eyebrow">SIWES Command Centre</span>' +
                '<h1 class="cmd-title">Welcome back, ' + esc(firstName) + '.</h1>' +
                '<p class="cmd-meta">Your SIWES workspace at a glance.</p></div>' +
                '<div class="cmd-ring" style="--p:' + progressPct + '" role="img" aria-label="Training progress ' + progressPct + '%"><span>' + progressPct + '%</span></div>' +
                '<div class="cmd-quick-bar">' +
                '<button class="btn btn-primary btn-sm" type="button" data-dash-nav="daily">Log Daily Entry</button>' +
                '<button class="btn btn-secondary btn-sm" type="button" data-dash-nav="weekly">Logbook</button>' +
                '<button class="btn btn-ai-subtle btn-sm" type="button" data-dash-nav="ai">' + ICONS.sparkles + ' Ask KOLEVO AI</button>' +
                "</div></div>" +
                (missingSetup ?
                    '<div class="cmd-alert-strip"><span>Finish setting your host organisation, placement dates, and working days so week tracking stays accurate.</span><button class="btn btn-secondary btn-sm" type="button" data-go="placement">Edit placement</button></div>' :
                    "") +
                // 2. Real statistics strip
                '<div class="cmd-stat-strip" role="region" aria-label="SIWES metrics">' +
                '<div class="cmd-stat"><span class="cmd-stat-label">Completed weeks</span><span class="cmd-stat-value">' + completedWeeks + '<span style="font-size: 1rem; color: var(--ink-muted); font-weight: 600;"> / ' + totalWeeks + '</span></span><span class="cmd-stat-sub">' + draftWeeks + ' draft week(s)</span></div>' +
                '<div class="cmd-stat"><span class="cmd-stat-label">Daily records</span><span class="cmd-stat-value">' + dailies.length + '</span><span class="cmd-stat-sub">' + voices.length + ' voice note(s)</span></div>' +
                "</div>" +
                // Asymmetric 2-column command grid
                '<div class="cmd-grid">' +
                // Left Primary Column
                '<div class="cmd-col">' +
                // 3. Training Progress & Week Matrix
                '<section class="cmd-card"><div class="cmd-card-head"><h2 class="cmd-card-title">Training progress &amp; logbook completion</h2><span class="field-hint">' + esc(elapsedLabel) + '</span></div>' +
                '<div class="cmd-card-body">' +
                '<div class="cmd-progress-row"><span style="font-size: 0.88rem; color: var(--ink-body);">' + completedWeeks + " of " + totalWeeks + ' expected weeks marked completed</span><span class="cmd-progress-pct">' + progressPct + '%</span></div>' +
                '<div class="cmd-track"><div class="cmd-track-fill" style="width: ' + progressPct + '%;"></div></div>' +
                '<div class="cmd-week-matrix">' + matrixCells.join("") + '</div>' +
                '<div class="cmd-week-legend">' +
                '<span><i class="cmd-legend-swatch is-done"></i>Completed</span>' +
                '<span><i class="cmd-legend-swatch is-draft"></i>Draft</span>' +
                '<span><i class="cmd-legend-swatch"></i>Not recorded</span>' +
                "</div></div></section>" +
                // 4. Recent Activity Timeline
                '<section class="cmd-card"><div class="cmd-card-head"><h2 class="cmd-card-title">Recent activity</h2><button class="inline-action" type="button" data-dash-nav="weekly">View logbook</button></div>' +
                (timeline.length ?
                    '<div class="cmd-list">' + timeline.slice(0, 7).map(function(item) {
                        return '<div class="cmd-list-row"><div class="cmd-list-main"><p class="cmd-list-title">' + esc(item.title) + '</p><p class="cmd-list-meta">' + esc(item.meta) + (item.date ? " · " + esc(formatDate(item.date)) : "") + '</p></div><button class="inline-action" type="button" data-tl-go="' + item.go + '" data-tl-tab="' + item.tab + '">Open</button></div>';
                    }).join("") + "</div>" :
                    '<div class="cmd-card-body"><p class="field-hint">No activities recorded yet. Log your first daily entry or weekly record to build your timeline.</p></div>') +
                "</section>" +
                "</div>" +
                // Right Secondary Column
                '<div class="cmd-col">' +
                // 6. Live Context-Aware KOLEVO AI Insights
                '<section class="cmd-card cmd-card--ai"><div class="cmd-card-head"><h2 class="cmd-card-title">' + ICONS.sparkles + ' KOLEVO AI Insights</h2>' +
                '<button class="btn btn-ai-subtle btn-sm" type="button" id="dash-ai-run"' + (aiState.dashboardInsightStreaming ? " disabled" : "") + '>' +
                (aiState.dashboardInsight ? "Refresh" : "Generate summary") + '</button></div>' +
                '<div class="cmd-card-body">' +
                '<div id="dash-ai-error" class="ai-error-banner" style="margin: 0 0 0.75rem;"' + (aiState.dashboardInsightError ? "" : " hidden") + '>' + esc(aiState.dashboardInsightError || "") + '</div>' +
                '<div id="dash-ai-body" class="ai-msg-body" style="font-size: 0.85rem; color: var(--ink-body);">' +
                (aiState.dashboardInsight ?
                    renderSafeMarkdown(aiState.dashboardInsight) :
                    '<p class="field-hint" style="margin: 0;">Generate a live weekly progress summary strictly from your saved placement, logbook, and evidence records. Nothing is fabricated.</p>') +
                '</div>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.85rem;">' +
                (aiState.dashboardInsightStreaming ? '<button class="btn btn-secondary btn-sm" type="button" id="dash-ai-stop">Stop</button>' : "") +
                '<button class="inline-action" type="button" data-dash-nav="ai" style="color: var(--violet-700);">Open KOLEVO AI workspace</button>' +
                "</div></div></section>" +
                // 7. Placement Context Card
                '<section class="cmd-card"><div class="cmd-card-head"><h2 class="cmd-card-title">Placement details</h2><button class="inline-action" type="button" data-go="placement">Edit</button></div>' +
                '<div class="cmd-card-body"><div class="cmd-kv-grid">' +
                '<div><span class="cmd-kv-label">Organisation</span><span class="cmd-kv-value">' + esc(setup.orgName || "Not set") + '</span></div>' +
                '<div><span class="cmd-kv-label">Department / Unit</span><span class="cmd-kv-value">' + esc(setup.unit || "Not set") + '</span></div>' +
                '<div><span class="cmd-kv-label">Supervisor</span><span class="cmd-kv-value">' + esc(setup.supervisor || "Not set") + '</span></div>' +
                '<div><span class="cmd-kv-label">Schedule</span><span class="cmd-kv-value">' + esc(cfgDays.length ? cfgDays.map(function(d) { return DAY_SHORT_MAP[d]; }).join(", ") : "Not set") + '</span></div>' +
                '<div><span class="cmd-kv-label">Start date</span><span class="cmd-kv-value">' + esc(setup.startDate ? formatDate(setup.startDate) : "Not set") + '</span></div>' +
                '<div><span class="cmd-kv-label">End date</span><span class="cmd-kv-value">' + esc(setup.endDate ? formatDate(setup.endDate) : "Not set") + '</span></div>' +
                "</div></div></section>" +
                "</div></div></div>";

            // Navigation handlers
            main.querySelectorAll("[data-go]").forEach(function(b) {
                b.addEventListener("click", function() { navigate(b.getAttribute("data-go")); });
            });
            main.querySelectorAll("[data-dash-nav]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const dest = b.getAttribute("data-dash-nav");
                    if (dest === "daily") {
                        siwesLogbookTab = "daily";
                        showDailyForm = false;
                        navigate("siwes-logbook");
                    } else if (dest === "weekly") {
                        siwesLogbookTab = "weekly";
                        showLogbookForm = false;
                        navigate("siwes-logbook");
                    } else if (dest === "evidence") { navigate("siwes-evidence"); } else if (dest === "ai") { navigate("siwes-ai"); }
                });
            });
            main.querySelectorAll("[data-tl-go]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const tab = b.getAttribute("data-tl-tab");
                    if (tab) siwesLogbookTab = tab;
                    navigate(b.getAttribute("data-tl-go"));
                });
            });
            main.querySelectorAll("[data-open-week]").forEach(function(cell) {
                cell.addEventListener("click", function() {
                    const wn = Number(cell.getAttribute("data-open-week"));
                    const match = logbook.find(function(w) { return Number(w.week) === wn; });
                    siwesLogbookTab = "weekly";
                    if (match) {
                        editingLogbookId = match.id;
                        draftAttachments = match.attachments ? match.attachments.slice() : [];
                        draftVoiceIds = match.voiceNoteIds ? match.voiceNoteIds.slice() : [];
                        expandedLogbookWeeks.add(match.id);
                        showLogbookForm = false;
                    } else {
                        showLogbookForm = true;
                        editingLogbookId = null;
                    }
                    navigate("siwes-logbook");
                });
            });

            // Inline task handlers
            const rmForm = document.getElementById("dash-rm-form");
            if (rmForm) {
                rmForm.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const titleVal = document.getElementById("dash-rm-title").value.trim();
                    const dueVal = document.getElementById("dash-rm-due").value || todayIso();
                    if (!titleVal) return;
                    state.data.siwes.reminders.unshift({ id: uid("rm"), title: titleVal, due: dueVal, done: false });
                    saveAndRefresh();
                    toast("Task added.", "success");
                });
            }
            main.querySelectorAll("[data-dash-rm-toggle]").forEach(function(chk) {
                chk.addEventListener("change", function() {
                    const it = state.data.siwes.reminders.find(function(x) { return x.id === chk.getAttribute("data-dash-rm-toggle"); });
                    if (it) {
                        it.done = chk.checked;
                        saveAndRefresh();
                    }
                });
            });
            main.querySelectorAll("[data-dash-rm-del]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-dash-rm-del");
                    state.data.siwes.reminders = state.data.siwes.reminders.filter(function(x) { return x.id !== id; });
                    saveAndRefresh();
                    toast("Task removed.");
                });
            });

            // Real-time Gemini Dashboard Insights trigger
            const aiRunBtn = document.getElementById("dash-ai-run");
            if (aiRunBtn) {
                aiRunBtn.addEventListener("click", async function() {
                    if (aiState.dashboardInsightStreaming) return;
                    aiState.dashboardInsight = "";
                    aiState.dashboardInsightError = "";
                    aiState.dashboardInsightStreaming = true;
                    const ctrl = new AbortController();
                    aiState.dashboardInsightAbort = ctrl;
                    renderDashboard();

                    await streamKolevoAi({
                        mode: "dashboard_insight",
                        prompt: "Summarize my real SIWES progress, documentation gaps, missing evidence, and top next actions for this week based strictly on my saved workspace records.",
                        signal: ctrl.signal,
                        onDelta: function(chunk) {
                            aiState.dashboardInsight += chunk;
                            const bodyEl = document.getElementById("dash-ai-body");
                            if (bodyEl) bodyEl.innerHTML = renderSafeMarkdown(aiState.dashboardInsight);
                        },
                        onError: function(msg) {
                            aiState.dashboardInsightError = msg;
                        },
                        onAbort: function() {
                            // keep partial output
                        },
                        onDone: function() {
                            // done
                        },
                    });

                    aiState.dashboardInsightStreaming = false;
                    aiState.dashboardInsightAbort = null;
                    if (currentView === "dashboard") renderDashboard();
                });
            }
            const aiStopBtn = document.getElementById("dash-ai-stop");
            if (aiStopBtn) {
                aiStopBtn.addEventListener("click", function() {
                    if (aiState.dashboardInsightAbort) { try { aiState.dashboardInsightAbort.abort(); } catch (_e) { /* ignore */ } }
                });
            }
        }

        /* ----------------------------------------------------------------------
           KOLEVO AI — Central Intelligence Workspace
           ---------------------------------------------------------------------- */
        async function loadAiConversations() {
            aiState.conversations = [];
            try {
                const saved = localStorage.getItem(AI_LOCAL_HISTORY_KEY);
                const parsed = saved ? JSON.parse(saved) : [];
                aiState.conversations = Array.isArray(parsed) ? parsed.filter(function(item) {
                    return item && typeof item.id === "string" && Array.isArray(item.messages);
                }).slice(0, 30) : [];
            } catch (_err) {
                aiState.conversations = [];
            }
            try {
                const token = await getAuthBearerToken();
                if (token) {
                    const statusRes = await fetch("./api/ai/status", {
                        headers: { Authorization: "Bearer " + token },
                        cache: "no-store",
                    });
                    if (statusRes.ok) {
                        const st = await statusRes.json().catch(function() { return {}; });
                        aiState.configured = Boolean(st.configured);
                    }
                }
            } catch (_err) {
                aiState.configured = null;
            } finally {
                aiState.conversationsLoaded = true;
            }
        }

        function saveLocalAiSnapshot(title) {
            if (!Array.isArray(aiState.messages) || !aiState.messages.length) return;
            if (!aiState.conversationId) aiState.conversationId = uid("chat");
            const existingIndex = aiState.conversations.findIndex(function(item) { return item.id === aiState.conversationId; });
            const firstUser = aiState.messages.find(function(item) { return item.role === "user"; });
            const snapshot = {
                id: aiState.conversationId,
                title: String(title || (firstUser && firstUser.text) || "New conversation").trim().slice(0, 64),
                messages: aiState.messages.map(function(item) {
                    return { role: item.role, text: item.text || "", sources: Array.isArray(item.sources) ? item.sources.slice() : [], grounded: Boolean(item.grounded) };
                }),
                updatedAt: Date.now(),
            };
            if (existingIndex >= 0) aiState.conversations[existingIndex] = snapshot;
            else aiState.conversations.unshift(snapshot);
            aiState.conversations = aiState.conversations.slice(0, 30);
            try { localStorage.setItem(AI_LOCAL_HISTORY_KEY, JSON.stringify(aiState.conversations)); } catch (_err) { /* storage may be full or disabled */ }
        }

        function renderKolevoAI() {
            aiState.mode = "assistant";
            setCrumb("Intelligence", "KOLEVO AI");
            setQuickAction("New conversation", function() {
                saveLocalAiSnapshot();
                if (aiState.abortController) { try { aiState.abortController.abort(); } catch (_e) { /* ignore */ } }
                aiState.conversationId = null;
                aiState.messages = [];
                aiState.error = "";
                aiState.streaming = false;
                renderKolevoAI();
            });

            if (!aiState.conversationsLoaded) {
                loadAiConversations().then(function() {
                    if (currentView === "siwes-ai" || currentView === "swep-ai") renderKolevoAI();
                });
            }

            const modeMeta = AI_MODES.find(function(m) { return m.id === aiState.mode; }) || AI_MODES[0];
            const starters = AI_STARTER_PROMPTS[aiState.mode] || [];
            const chapters = (state.data.siwes && state.data.siwes.reportChapters) || [];
            const weeks = ((state.data.siwes && state.data.siwes.logbook) || []).slice().sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });

            const historyHtml = aiState.conversations.length ?
                '<div class="ai-history-list">' + aiState.conversations.map(function(item) {
                    const preview = (item.messages.find(function(m) { return m.role === "user"; }) || {}).text || "";
                    return '<div class="ai-history-row"><button class="ai-history-item' + (item.id === aiState.conversationId ? ' is-active' : '') + '" type="button" data-ai-load="' + esc(item.id) + '"><span class="ai-history-title">' + esc(item.title || "Conversation") + '</span><span class="ai-history-preview">' + esc(preview.slice(0, 72)) + '</span></button><button class="ai-history-del" type="button" data-ai-delete="' + esc(item.id) + '" aria-label="Delete conversation">×</button></div>';
                }).join("") + '</div>' :
                '<div class="ai-history-empty"><strong>No conversations yet</strong><p>Your saved conversations will appear here.</p></div>';

            const messagesHtml = aiState.messages.length ?
                aiState.messages.map(function(m, idx) {
                    if (m.role === "user") {
                        return '<div class="ai-msg ai-msg--user">' + esc(m.text) + "</div>";
                    }
                    const spec = null;
                    const diagramHtml = spec ?
                        '<div class="ai-diagram-box">' +
                        '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.6rem;">' +
                        '<strong style="font-size: 0.84rem; color: var(--ink-indigo);">Editable Diagram Preview · ' + esc(spec.title) + '</strong>' +
                        '<span class="field-hint">Black &amp; white ITF style</span></div>' +
                        '<div class="ai-diagram-preview" id="ai-diag-svg-' + idx + '">' + buildCustomDiagramSvg(spec) + '</div>' +
                        '<div class="form-grid-2" style="margin-bottom: 0.55rem;">' +
                        '<div class="field"><label class="field-label">Diagram title</label><input class="input" type="text" data-diag-title="' + idx + '" value="' + esc(spec.title) + '" /></div>' +
                        '<div class="field"><label class="field-label">Caption</label><input class="input" type="text" data-diag-cap="' + idx + '" value="' + esc(spec.caption) + '" /></div>' +
                        '</div>' +
                        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.45rem; margin-bottom: 0.65rem;">' +
                        spec.nodes.map(function(n, ni) {
                            return '<input class="input" type="text" data-diag-node="' + idx + ':' + ni + '" value="' + esc(n.label) + '" aria-label="Node ' + (ni + 1) + ' label" />';
                        }).join("") + "</div>" +
                        '<div style="display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center;">' +
                        '<button class="btn btn-secondary btn-sm" type="button" data-diag-dl="' + idx + '">Download SVG</button>' +
                        (weeks.length ?
                            '<select class="select" data-diag-week="' + idx + '" style="max-width: 170px;">' +
                            weeks.map(function(w) { return '<option value="' + esc(w.id) + '">Week ' + esc(w.week) + "</option>"; }).join("") +
                            '</select><button class="btn btn-primary btn-sm" type="button" data-diag-attach="' + idx + '">Attach to week</button>' :
                            '<span class="field-hint">Create a weekly logbook entry to attach this diagram.</span>') +
                        "</div></div>" :
                        "";

                    const sourcesHtml = m.sources && m.sources.length ?
                        '<div class="ai-sources"><p class="ai-sources-title">Researched web sources</p><ul class="ai-sources-list">' +
                        m.sources.map(function(s) {
                            return isSafeHttpLink(s.url) ?
                                '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title || s.url) + "</a></li>" :
                                "";
                        }).join("") + "</ul></div>" :
                        "";

                    return (
                        '<div class="ai-msg ai-msg--assistant">' +
                        '<span class="ai-msg-role">KOLEVO AI' + (m.grounded ? " · Web grounded" : "") + '</span>' +
                        '<div class="ai-msg-body">' + renderSafeMarkdown(m.text || "Thinking...") + "</div>" +
                        diagramHtml +
                        sourcesHtml +
                        "</div>"
                    );
                }).join("") :
                '<div class="ai-welcome">' +
                '<div class="ai-welcome-orb" aria-hidden="true"><span></span></div>' +
                '<p class="ai-welcome-kicker">YOUR KOLEVO ASSISTANT</p>' +
                '<h2>How can I help you today?</h2>' +
                '<p class="ai-welcome-copy">Ask questions, explore ideas, work through technical problems and get support with your academic workspace.</p>' +
                '<div class="ai-inline-prompts">' +
                starters.map(function(st) {
                    return '<button class="ai-prompt-chip" type="button" data-ai-starter="' + esc(st) + '">' + esc(st) + "</button>";
                }).join("") +
                "</div></div>";

            const configNotice = aiState.configured === false ?
                '<div class="ai-error-banner" style="margin-top: 0.75rem;"><span>GEMINI_API_KEY is not configured on the server yet. Add it to your server environment variables to enable live responses.</span></div>' :
                "";



            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="ai-studio">' +
                '<aside class="ai-history" aria-label="Conversation history">' +
                '<div class="ai-history-head"><strong>History</strong><button class="ai-history-new" id="ai-new-chat" type="button">＋ New chat</button></div>' +
                historyHtml +
                '</aside>' +
                '<section class="ai-main-pane">' +
                configNotice +
                '<div class="ai-messages" id="ai-messages">' + messagesHtml + "</div>" +
                (aiState.error ?
                    '<div class="ai-error-banner"><span>' + esc(aiState.error) + '</span>' +
                    (aiState.lastPrompt ? '<button class="btn btn-secondary btn-sm" type="button" id="ai-retry-btn">Retry</button>' : "") + "</div>" :
                    "") +
                '<form class="ai-composer" id="ai-composer-form">' +
                '<div class="ai-composer-row">' +
                '<textarea class="textarea" id="ai-prompt-input" rows="1" placeholder="Message KOLEVO AI…" aria-label="Message KOLEVO AI"' + (aiState.streaming ? " disabled" : "") + '></textarea>' +
                (aiState.streaming ?
                    '<button class="ai-send-control is-stop" type="button" id="ai-stop-btn" aria-label="Stop response">Stop</button>' :
                    '<button class="ai-send-control" type="submit" id="ai-send-btn" aria-label="Send message"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg></button>') +
                "</div>" +
                '<div class="ai-composer-controls">' +
                (aiState.streaming ? '<span class="field-hint ai-stream-status">KOLEVO AI is responding…</span>' : '<span class="field-hint">KOLEVO AI can make mistakes. Review important information.</span>') +
                "</div></form></section></div></div>";

            const msgEl = document.getElementById("ai-messages");
            if (msgEl) msgEl.scrollTop = msgEl.scrollHeight;

            const newChatBtn = document.getElementById("ai-new-chat");
            if (newChatBtn) {
                newChatBtn.addEventListener("click", function() {
                    saveLocalAiSnapshot();
                    if (aiState.abortController) { try { aiState.abortController.abort(); } catch (_e) { /* ignore */ } }
                    aiState.conversationId = null;
                    aiState.messages = [];
                    aiState.error = "";
                    aiState.streaming = false;
                    renderKolevoAI();
                });
            }



            main.querySelectorAll("[data-ai-load]").forEach(function(item) {
                item.addEventListener("click", function() {
                    if (aiState.streaming) return;
                    const snapshot = aiState.conversations.find(function(chat) { return chat.id === item.getAttribute("data-ai-load"); });
                    if (!snapshot) return;
                    saveLocalAiSnapshot();
                    aiState.conversationId = snapshot.id;
                    aiState.mode = "assistant";
                    aiState.messages = snapshot.messages.map(function(message) {
                        return { role: message.role, text: message.text || "", sources: Array.isArray(message.sources) ? message.sources.slice() : [], grounded: Boolean(message.grounded) };
                    });
                    aiState.error = "";
                    aiState.streaming = false;
                    renderKolevoAI();
                });
            });
            main.querySelectorAll("[data-ai-delete]").forEach(function(item) {
                item.addEventListener("click", function() {
                    const id = item.getAttribute("data-ai-delete");
                    aiState.conversations = aiState.conversations.filter(function(chat) { return chat.id !== id; });
                    try { localStorage.setItem(AI_LOCAL_HISTORY_KEY, JSON.stringify(aiState.conversations)); } catch (_err) {}
                    if (aiState.conversationId === id) {
                        aiState.conversationId = null;
                        aiState.messages = [];
                    }
                    renderKolevoAI();
                });
            });

            // Editable Diagram Studio bindings
            const diagramDrafts = {};
            aiState.messages.forEach(function(m, idx) {
                if (m.role !== "assistant") return;
                const spec = extractDiagramSpec(m.text);
                if (!spec) return;
                diagramDrafts[idx] = spec;
                const refreshPreview = function() {
                    const box = document.getElementById("ai-diag-svg-" + idx);
                    if (box) box.innerHTML = buildCustomDiagramSvg(diagramDrafts[idx]);
                };
                const tInp = main.querySelector('[data-diag-title="' + idx + '"]');
                if (tInp) tInp.addEventListener("input", function() {
                    diagramDrafts[idx].title = tInp.value;
                    refreshPreview();
                });
                const cInp = main.querySelector('[data-diag-cap="' + idx + '"]');
                if (cInp) cInp.addEventListener("input", function() {
                    diagramDrafts[idx].caption = cInp.value;
                    refreshPreview();
                });
                main.querySelectorAll('[data-diag-node^="' + idx + ':"]').forEach(function(niInp) {
                    niInp.addEventListener("input", function() {
                        const ni = Number(niInp.getAttribute("data-diag-node").split(":")[1]);
                        if (diagramDrafts[idx].nodes[ni]) {
                            diagramDrafts[idx].nodes[ni].label = niInp.value;
                            refreshPreview();
                        }
                    });
                });
            });

            main.querySelectorAll("[data-diag-dl]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const idx = Number(btn.getAttribute("data-diag-dl"));
                    const spec = diagramDrafts[idx];
                    if (!spec) return;
                    downloadSvgString(buildCustomDiagramSvg(spec), "kolevo-ai-diagram.svg");
                });
            });

            main.querySelectorAll("[data-diag-attach]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const idx = Number(btn.getAttribute("data-diag-attach"));
                    const spec = diagramDrafts[idx];
                    const sel = main.querySelector('[data-diag-week="' + idx + '"]');
                    const weekId = sel ? sel.value : "";
                    const weekRec = state.data.siwes.logbook.find(function(w) { return w.id === weekId; });
                    if (!spec || !weekRec) return;
                    confirmAction(
                        "Attach diagram to Week " + weekRec.week + "?",
                        "This saves the edited black-and-white technical schematic onto your Week " + weekRec.week + " logbook record.",
                        "Attach diagram",
                        function() {
                            weekRec.diagram = {
                                enabled: true,
                                includeInPdf: true,
                                type: spec.template || "flowchart",
                                title: spec.title,
                                caption: spec.caption,
                                labels: spec.nodes.slice(0, 5).map(function(n) { return n.label; }),
                                customSpec: spec,
                            };
                            writeState(state);
                            toast("Diagram attached to Week " + weekRec.week + ".", "success");
                        }
                    );
                });
            });

            main.querySelectorAll("[data-ai-save-chapter]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const msg = aiState.messages[Number(btn.getAttribute("data-ai-save-chapter"))];
                    const ch = chapters.find(function(c) { return c.id === aiState.reportChapterId; });
                    if (!msg || !ch) return;
                    confirmAction(
                        "Save draft to " + ch.title + "?",
                        "This will append the generated text to your chapter draft so you can review and edit before exporting PDF.",
                        "Save to chapter",
                        function() {
                            const existing = (ch.content || "").trim();
                            ch.content = existing ? existing + "\n\n" + msg.text.trim() : msg.text.trim();
                            ch.updatedAt = todayIso();
                            writeState(state);
                            toast("Saved to " + ch.title + ".", "success");
                        }
                    );
                });
            });

            async function sendAiPrompt(promptText) {
                const clean = String(promptText || "").trim();
                if (!clean || aiState.streaming) return;
                aiState.error = "";
                aiState.lastPrompt = clean;
                aiState.messages.push({ role: "user", text: clean });
                const reply = { role: "assistant", text: "", sources: [], grounded: false };
                aiState.messages.push(reply);
                aiState.streaming = true;
                const ctrl = new AbortController();
                aiState.abortController = ctrl;
                renderKolevoAI();

                await streamKolevoAi({
                    mode: aiState.mode,
                    prompt: clean,
                    history: aiState.messages.slice(0, -2),
                    signal: ctrl.signal,
                    onMeta: function(meta) {
                        if (meta && meta.grounded) reply.grounded = true;
                    },
                    onDelta: function(chunk) {
                        reply.text += chunk;
                        const boxes = main.querySelectorAll(".ai-msg--assistant .ai-msg-body");
                        const lastBox = boxes[boxes.length - 1];
                        const sc = document.getElementById("ai-messages");
                        const stick = sc && sc.scrollHeight - sc.scrollTop - sc.clientHeight < 120;
                        if (lastBox) lastBox.innerHTML = renderSafeMarkdown(reply.text);
                        const scroller = document.getElementById("ai-messages");
                        if (scroller && stick) scroller.scrollTop = scroller.scrollHeight;
                    },
                    onSources: function(sources) {
                        reply.sources = sources;
                    },
                    onError: function(errMsg) {
                        aiState.error = errMsg;
                        if (!reply.text.trim()) aiState.messages.pop();
                    },
                    onAbort: function() {
                        if (!reply.text.trim()) aiState.messages.pop();
                    },
                    onDone: function() {
                        if (reply.text.trim()) saveLocalAiSnapshot(clean);
                    },
                });

                aiState.streaming = false;
                aiState.abortController = null;
                if (currentView === "siwes-ai" || currentView === "swep-ai") renderKolevoAI();
            }

            main.querySelectorAll("[data-ai-starter]").forEach(function(chip) {
                chip.addEventListener("click", function() { sendAiPrompt(chip.getAttribute("data-ai-starter")); });
            });

            const retryBtn = document.getElementById("ai-retry-btn");
            if (retryBtn) {
                retryBtn.addEventListener("click", function() {
                    const retryText = aiState.lastPrompt;
                    if (retryText) sendAiPrompt(retryText);
                });
            }

            const stopBtn = document.getElementById("ai-stop-btn");
            if (stopBtn) {
                stopBtn.addEventListener("click", function() {
                    if (aiState.abortController) { try { aiState.abortController.abort(); } catch (_e) { /* ignore */ } }
                });
            }

            const form = document.getElementById("ai-composer-form");
            const inp = document.getElementById("ai-prompt-input");
            if (inp) inp.addEventListener("input", function() {
                inp.style.height = "auto";
                inp.style.height = Math.min(inp.scrollHeight, 160) + "px";
            });
            if (form && inp) {
                form.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const val = inp.value.trim();
                    if (!val) return;
                    inp.value = "";
                    sendAiPrompt(val);
                });
                inp.addEventListener("keydown", function(e) {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        form.dispatchEvent(new Event("submit"));
                    }
                });
            }
        }

        function renderSwepRecords() {
            setCrumb("SWEP", "Programme Record");
            setQuickAction("Add programme record", openSwepRecordModal);
            const programmeRecords = state.data.swep.programmeRecords || [];
            const practicalActivities = state.data.swep.activities || [];
            const voiceNotes = state.data.swep.voiceNotes || [];
            const groups = {};
            programmeRecords.forEach(function(record) {
                const key = String(record.week || "Unassigned week").trim() || "Unassigned week";
                if (!groups[key]) groups[key] = {records: [], activities: []};
                groups[key].records.push(record);
            });
            practicalActivities.forEach(function(activity) {
                const key = String(activity.week || "Unassigned week").trim() || "Unassigned week";
                if (!groups[key]) groups[key] = {records: [], activities: []};
                groups[key].activities.push(activity);
            });
            const weeks = Object.keys(groups).sort(function(a,b) { return a.localeCompare(b, undefined, {numeric:true}); });
            const weekHtml = weeks.map(function(week, index) {
                const group = groups[week];
                const count = group.records.length + group.activities.length;
                const notes = voiceNotes.filter(function(note) { return String(note.weekNumber || "") === String((week.match(/\d+/) || [])[0] || ""); });
                return '<details class="swep-week-card"' + (index === 0 ? ' open' : '') + '><summary><span class="swep-week-title">' + esc(week) + '</span><span class="swep-week-meta">' + count + ' record' + (count === 1 ? '' : 's') + ' · ' + notes.length + ' voice note' + (notes.length === 1 ? '' : 's') + '</span></summary>' +
                    '<div class="swep-week-content">' +
                    group.records.map(function(record) {
                        return '<article class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(record.station || "Programme station") + '</p><p class="field-hint">Programme record · ' + esc(record.status || "Draft") + (record.supervisor ? ' · ' + esc(record.supervisor) : '') + '</p>' + (record.summary ? '<p class="entry-description">' + esc(record.summary) + '</p>' : '') + '</div><button class="inline-action" type="button" data-swep-edit-record="' + esc(record.id) + '">Edit</button><button class="inline-action" type="button" data-swep-del-record="' + esc(record.id) + '">Delete</button></article>';
                    }).join("") +
                    group.activities.map(function(activity) {
                        const detail = [activity.type, activity.status].filter(Boolean).join(" · ");
                        const notesText = [activity.objective, activity.procedure, activity.observations, activity.results, activity.notes].filter(Boolean).join(" — ");
                        return '<article class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(activity.title || "Practical activity") + '</p><p class="field-hint">Practical activity · ' + esc(formatDate(activity.date)) + (detail ? ' · ' + esc(detail) : '') + '</p>' + (notesText ? '<p class="entry-description">' + esc(notesText) + '</p>' : '') + '</div><button class="inline-action" type="button" data-swep-edit-activity="' + esc(activity.id) + '">Edit</button><button class="inline-action" type="button" data-swep-del-activity="' + esc(activity.id) + '">Delete</button></article>';
                    }).join("") +
                    '<details class="swep-voice-details"><summary>Voice notes and recording</summary><div class="swep-voice-notes">' +
                    (notes.length ? notes.map(function(note) { return '<div class="field-hint">' + esc(note.title || "Voice note") + ' · ' + esc(note.status || "Saved") + '</div>'; }).join("") : '<p class="field-hint">No voice notes saved for this week.</p>') +
                    '<div class="swep-recorder-slot" data-swep-recorder="' + esc(week) + '"></div></div></details></div></details>';
            }).join("");
            const emptyHtml = !weeks.length ? renderEmpty("No programme weeks yet", "Create a weekly programme record or practical activity to start documenting your engineering work.", "Add programme record", "swep-record-empty") : "";
            main.innerHTML = '<div class="view-stage swep-workspace"><div class="module-header module-header--mint"><div><span class="module-eyebrow">ENGINEERING WORKSPACE</span><h1 class="view-title">Programme Record</h1><p class="view-subtitle">' + esc((state.academic && state.academic.department) || "Engineering programme") + ' · Keep workshop rotations, practical activities, measurements and voice notes together by week.</p></div><div class="module-actions"><button class="btn btn-secondary" id="swep-add-practical" type="button">Add practical activity</button><button class="btn btn-primary" id="swep-add-record" type="button">Add programme record</button></div></div>' +
                '<div class="swep-week-list">' + (weekHtml || emptyHtml) + '</div></div>';
            const addRecord = document.getElementById("swep-add-record"); if (addRecord) addRecord.addEventListener("click", openSwepRecordModal);
            const addPractical = document.getElementById("swep-add-practical"); if (addPractical) addPractical.addEventListener("click", function() { openSwepActivityModal(); });
            const empty = document.getElementById("swep-record-empty"); if (empty) empty.addEventListener("click", openSwepRecordModal);
            main.querySelectorAll("[data-swep-edit-record]").forEach(function(button) { button.addEventListener("click", function() { openSwepRecordModal(button.getAttribute("data-swep-edit-record")); }); });
            main.querySelectorAll("[data-swep-edit-activity]").forEach(function(button) { button.addEventListener("click", function() { openSwepActivityModal(button.getAttribute("data-swep-edit-activity")); }); });
            main.querySelectorAll("[data-swep-del-record]").forEach(function(button) { button.addEventListener("click", function() { const id = button.getAttribute("data-swep-del-record"); confirmAction("Delete programme record?", "This record will be removed from your SWEP workspace.", "Delete", function() { state.data.swep.programmeRecords = state.data.swep.programmeRecords.filter(function(x) { return x.id !== id; }); saveAndRefresh(); toast("Programme record deleted.", "success"); }); }); });
            main.querySelectorAll("[data-swep-del-activity]").forEach(function(button) { button.addEventListener("click", function() { const id = button.getAttribute("data-swep-del-activity"); confirmAction("Delete practical activity?", "This activity will be removed from your SWEP workspace.", "Delete", function() { state.data.swep.activities = state.data.swep.activities.filter(function(x) { return x.id !== id; }); saveAndRefresh(); toast("Practical activity deleted.", "success"); }); }); });
            main.querySelectorAll(".swep-voice-details").forEach(function(voiceDetails) {
                voiceDetails.addEventListener("toggle", function() {
                    if (!voiceDetails.open) return;
                    const slot = voiceDetails.querySelector("[data-swep-recorder]");
                    if (!slot || slot.dataset.mounted) return;
                    const match = String(slot.getAttribute("data-swep-recorder")).match(/\d+/);
                    mountVoiceRecorder(slot, "swep", {weekNumber: match ? Number(match[0]) : null, title: "Record this week's engineering voice note", defaultPrefix: "SWEP " + slot.getAttribute("data-swep-recorder") + " voice note"});
                    slot.dataset.mounted = "true";
                });
            });
        }

        function openSwepRecordModal(recordId) {
            const rows = state.data.swep.programmeRecords || [];
            const existing = recordId ? rows.find(function(x){ return x.id===recordId; }) : null;
            const wrap = document.createElement("div");
            const val = function(key){ return esc(existing && existing[key] || ""); };
            wrap.innerHTML = '<form id="swep-record-form" class="auth-form">' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="spr-station">Workshop / laboratory / field</label><input class="input" id="spr-station" required maxlength="160" value="' + val("station") + '" placeholder="Name of practical area"></div><div class="field"><label class="field-label" for="spr-week">Week / rotation</label><input class="input" id="spr-week" value="' + val("week") + '" placeholder="Week 1"></div></div>' +
                '<div class="field"><label class="field-label" for="spr-supervisor">Instructor / supervisor</label><input class="input" id="spr-supervisor" value="' + val("supervisor") + '"></div>' +
                '<div class="field"><label class="field-label" for="spr-equipment">Equipment, tools or materials</label><textarea class="textarea" id="spr-equipment" rows="2">' + val("equipment") + '</textarea></div>' +
                '<div class="field"><label class="field-label" for="spr-summary">Work covered / technical procedure</label><textarea class="textarea" id="spr-summary" rows="3" placeholder="Record the actual work completed">' + val("summary") + '</textarea></div>' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="spr-observations">Observations</label><textarea class="textarea" id="spr-observations" rows="2">' + val("observations") + '</textarea></div><div class="field"><label class="field-label" for="spr-results">Measurements / results</label><textarea class="textarea" id="spr-results" rows="2">' + val("results") + '</textarea></div></div>' +
                '<div class="field"><label class="field-label" for="spr-status">Status</label><select class="select" id="spr-status"><option' + ((existing && existing.status)==="Completed"?" selected":"") + '>Completed</option><option' + ((existing && existing.status)==="In progress"?" selected":"") + '>In progress</option><option' + ((existing && existing.status)==="Draft"?" selected":"") + '>Draft</option></select></div>' +
                '<div class="modal-footer"><button class="btn btn-secondary" type="button" id="spr-cancel">Cancel</button><button class="btn btn-primary" type="submit">Save record</button></div></form>';
            const modal = openModal({title: existing ? "Edit programme record" : "Add programme record", content: wrap});
            wrap.querySelector("#spr-cancel").addEventListener("click", function(){ modal.close(); });
            wrap.querySelector("#swep-record-form").addEventListener("submit", function(e){
                e.preventDefault();
                const station = wrap.querySelector("#spr-station").value.trim(); if (!station) return;
                const value = { id: existing ? existing.id : uid("sp"), station: station, week: wrap.querySelector("#spr-week").value.trim(), supervisor: wrap.querySelector("#spr-supervisor").value.trim(), equipment: wrap.querySelector("#spr-equipment").value.trim(), summary: wrap.querySelector("#spr-summary").value.trim(), observations: wrap.querySelector("#spr-observations").value.trim(), results: wrap.querySelector("#spr-results").value.trim(), status: wrap.querySelector("#spr-status").value, updatedAt: new Date().toISOString() };
                if (existing) Object.assign(existing, value); else state.data.swep.programmeRecords.unshift(value);
                writeState(state); scheduleCloudWorkspaceSync(); modal.close(); renderSwepRecords(); toast("Programme record saved.", "success");
            });
        }

        function renderSwepReportPdf() {
            setCrumb("SWEP", "SWEP Report PDF");
            setQuickAction(null, null);
            const setup = (state.serviceSetup && state.serviceSetup.swep) || {};
            const academic = state.academic || {};
            const activities = state.data.swep.activities || [];
            const records = state.data.swep.programmeRecords || [];
            const evidence = state.data.swep.evidence || [];
            main.innerHTML = '<div class="view-stage"><div class="module-header module-header--mint"><div><h1 class="view-title">SWEP Report PDF</h1><p class="view-subtitle">' + esc(academic.department || "Engineering programme") + '</p></div><button class="btn btn-primary" id="swep-export-report" type="button">Download SWEP Report PDF</button></div>' +
                '<div class="kpi-grid"><div class="kpi-card"><span class="kpi-label">Programme records</span><span class="kpi-value tabular">' + records.length + '</span></div><div class="kpi-card"><span class="kpi-label">Practical activities</span><span class="kpi-value tabular">' + activities.length + '</span></div><div class="kpi-card"><span class="kpi-label">Evidence files</span><span class="kpi-value tabular">' + evidence.length + '</span></div></div>' +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Report contents</h2></div><div class="panel-body"><div class="entry-list"><div class="entry-row"><div class="entry-main"><p class="entry-title">Student and programme details</p><p class="field-hint">Name, institution, department, level and programme venue.</p></div></div><div class="entry-row"><div class="entry-main"><p class="entry-title">Programme records</p><p class="field-hint">Saved workshop, laboratory, field and rotation records.</p></div></div><div class="entry-row"><div class="entry-main"><p class="entry-title">Practical activities</p><p class="field-hint">Objectives, equipment, procedures, observations and recorded results.</p></div></div><div class="entry-row"><div class="entry-main"><p class="entry-title">Evidence register</p><p class="field-hint">Saved evidence titles and file details. Original files remain in the Evidence Library.</p></div></div></div></div></div></div>';
            document.getElementById("swep-export-report").addEventListener("click", function(){ exportServicePdf("swep", this); });
        }

        function renderSwepActivities() {
            setCrumb("SWEP", "Practical Activities");
            setQuickAction("Add practical activity", openSwepActivityModal);
            const rows = (state.data.swep.activities || []).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
            const discipline = (state.academic && state.academic.department) || "Engineering";
            main.innerHTML = '<div class="view-stage"><div class="module-header module-header--mint"><div><h1 class="view-title">Practical Activities</h1><p class="view-subtitle">' + esc(discipline) + '</p></div><button class="btn btn-primary" id="swep-add-activity" type="button">Add activity</button></div>' +
                (rows.length ? '<div class="panel"><div class="entry-list">' + rows.map(function(r){
                    const detail = [r.type, r.status].filter(Boolean).join(" · ");
                    const notes = [r.objective, r.procedure, r.observations, r.results, r.notes].filter(Boolean).join(" — ");
                    return '<article class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(r.title || "Practical activity") + '</p><p class="field-hint">' + esc(formatDate(r.date)) + (detail ? ' · ' + esc(detail) : '') + '</p>' + (notes ? '<p class="entry-description">' + esc(notes) + '</p>' : '') + '</div><button class="inline-action" type="button" data-swep-edit-activity="' + esc(r.id) + '">Edit</button><button class="inline-action" type="button" data-swep-del-activity="' + esc(r.id) + '">Delete</button></article>';
                }).join("") + '</div></div>' : renderEmpty("No practical activities yet", "Add completed practical sessions, fieldwork or project work.", "Add activity", "swep-activity-empty")) + '</div>';
            const add = document.getElementById("swep-add-activity"); if (add) add.addEventListener("click", openSwepActivityModal);
            const empty = document.getElementById("swep-activity-empty"); if (empty) empty.addEventListener("click", openSwepActivityModal);
            main.querySelectorAll("[data-swep-edit-activity]").forEach(function(b){ b.addEventListener("click", function(){ openSwepActivityModal(b.getAttribute("data-swep-edit-activity")); }); });
            main.querySelectorAll("[data-swep-del-activity]").forEach(function(b){ b.addEventListener("click", function(){ const id=b.getAttribute("data-swep-del-activity"); confirmAction("Delete activity?", "This activity will be removed from your SWEP record.", "Delete", function(){ state.data.swep.activities=state.data.swep.activities.filter(function(x){return x.id!==id;}); saveAndRefresh(); toast("Activity deleted.","success"); }); }); });
        }

        function openSwepActivityModal(activityId) {
            const rows = state.data.swep.activities || [];
            const existing = activityId ? rows.find(function(x){ return x.id===activityId; }) : null;
            const wrap = document.createElement("div");
            const val = function(key){ return esc(existing && existing[key] || ""); };
            wrap.innerHTML = '<form id="swep-activity-form" class="auth-form">' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="swa-date">Date</label><input class="input" id="swa-date" type="date" required value="' + esc(existing && existing.date || todayIso()) + '"></div><div class="field"><label class="field-label" for="swa-week">Programme week</label><input class="input" id="swa-week" value="' + val("week") + '" placeholder="Week 1"></div></div>' +
                '<div class="field"><label class="field-label" for="swa-type">Activity type</label><select class="select" id="swa-type"><option>Practical session</option><option>Workshop</option><option>Laboratory</option><option>Fieldwork</option><option>Project work</option><option>Industrial visit</option><option>Research</option><option>Other</option></select></div>' +
                '<div class="field"><label class="field-label" for="swa-attendance">Attendance</label><select class="select" id="swa-attendance"><option' + (!existing || !existing.attendance || existing.attendance === "Present" ? " selected" : "") + '>Present</option><option' + (existing && existing.attendance === "Absent" ? " selected" : "") + '>Absent</option><option' + (existing && existing.attendance === "Excused" ? " selected" : "") + '>Excused</option></select></div>' +
                '<div class="field"><label class="field-label" for="swa-title">Activity / project title</label><input class="input" id="swa-title" required maxlength="180" value="' + val("title") + '" placeholder="Name the practical task or project"></div>' +
                '<div class="field"><label class="field-label" for="swa-objective">Objective</label><textarea class="textarea" id="swa-objective" rows="2" placeholder="Purpose of the work">' + val("objective") + '</textarea></div>' +
                '<div class="field"><label class="field-label" for="swa-equipment">Equipment, tools or materials</label><textarea class="textarea" id="swa-equipment" rows="2" placeholder="List only what was used">' + val("equipment") + '</textarea></div>' +
                '<div class="field"><label class="field-label" for="swa-procedure">Procedure / work performed</label><textarea class="textarea" id="swa-procedure" rows="3" placeholder="Record the steps carried out">' + val("procedure") + '</textarea></div>' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="swa-observations">Observations</label><textarea class="textarea" id="swa-observations" rows="3">' + val("observations") + '</textarea></div><div class="field"><label class="field-label" for="swa-results">Measurements / results</label><textarea class="textarea" id="swa-results" rows="3">' + val("results") + '</textarea></div></div>' +
                '<div class="field"><label class="field-label" for="swa-notes">Skills / challenges / notes</label><textarea class="textarea" id="swa-notes" rows="2">' + val("notes") + '</textarea></div>' +
                '<div class="field"><label class="field-label" for="swa-status">Status</label><select class="select" id="swa-status"><option' + ((existing && existing.status)==="Completed"?" selected":"") + '>Completed</option><option' + ((existing && existing.status)==="In progress"?" selected":"") + '>In progress</option><option' + ((existing && existing.status)==="Draft"?" selected":"") + '>Draft</option></select></div>' +
                '<div class="modal-footer"><button class="btn btn-secondary" type="button" id="swa-cancel">Cancel</button><button class="btn btn-primary" type="submit">Save activity</button></div></form>';
            const typeSelect = wrap.querySelector("#swa-type");
            if (existing && existing.type) typeSelect.value = existing.type;
            const modal = openModal({title: existing ? "Edit practical activity" : "Add practical activity", content: wrap});
            wrap.querySelector("#swa-cancel").addEventListener("click", function(){ modal.close(); });
            wrap.querySelector("#swep-activity-form").addEventListener("submit", function(e){
                e.preventDefault();
                const title = wrap.querySelector("#swa-title").value.trim(); if (!title) return;
                const value = { id: existing ? existing.id : uid("sa"), date: wrap.querySelector("#swa-date").value, week: wrap.querySelector("#swa-week").value.trim(), title: title, type: typeSelect.value, attendance: wrap.querySelector("#swa-attendance").value, objective: wrap.querySelector("#swa-objective").value.trim(), equipment: wrap.querySelector("#swa-equipment").value.trim(), procedure: wrap.querySelector("#swa-procedure").value.trim(), observations: wrap.querySelector("#swa-observations").value.trim(), results: wrap.querySelector("#swa-results").value.trim(), notes: wrap.querySelector("#swa-notes").value.trim(), status: wrap.querySelector("#swa-status").value, updatedAt: new Date().toISOString() };
                if (existing) Object.assign(existing, value); else state.data.swep.activities.unshift(value);
                writeState(state); scheduleCloudWorkspaceSync(); modal.close(); renderSwepActivities(); toast("Activity saved.", "success");
            });
        }

        function exportServicePdf(key, button) {
            const JsPDF = window.jspdf && window.jspdf.jsPDF;
            if (!JsPDF) {
                toast("PDF export is unavailable. Check your internet connection, refresh, and try again.", "error");
                return;
            }

            const original = button ? button.innerHTML : "";
            if (button) {
                button.disabled = true;
                button.textContent = "Preparing PDF…";
            }

            try {
                const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
                const acad = state.academic || {};
                const setup = (state.serviceSetup && state.serviceSetup[key]) || {};
                const isSiwes = key === "siwes";
                const title = isSiwes ? "SIWES INDUSTRIAL TRAINING LOGBOOK" : "SWEP PROGRAMME REPORT";

                doc.setFont("helvetica", "bold");
                doc.setFontSize(16);
                doc.setTextColor(23, 32, 51);
                doc.text(title, 14, 18);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);
                doc.setTextColor(89, 101, 121);
                doc.text("Generated from saved KOLEVO workspace records", 14, 24);

                const info = [
                    ["Student name", state.account && state.account.fullName || ""],
                    ["Institution", acad.institution || ""],
                    ["Department / discipline", acad.department || ""],
                    ["Level", acad.level || ""],
                    ["Matric number", acad.matricId || ""],
                    ["Organisation / programme venue", setup.orgName || ""],
                    ["Department / unit", setup.unit || ""],
                    ["Supervisor", setup.supervisor || ""],
                    ["Start date", setup.startDate ? formatDate(setup.startDate) : ""],
                    ["End date", setup.endDate ? formatDate(setup.endDate) : ""],
                    ["Working days", normalizeDays(setup.workingDays).join(", ")],
                ];
                if (!isSiwes) info.splice(6, 0, ["Engineering discipline", acad.department || "Engineering"]);

                doc.autoTable({
                    startY: 30,
                    head: [["STUDENT & PLACEMENT DETAILS", ""]],
                    body: info,
                    theme: "grid",
                    styles: { font: "helvetica", fontSize: 8, cellPadding: 2.2, textColor: [35, 45, 62] },
                    headStyles: { fillColor: [36, 87, 245], textColor: 255 },
                    columnStyles: { 0: { fontStyle: "bold", cellWidth: 58 }, 1: { cellWidth: 120 } },
                    margin: { left: 14, right: 14 },
                });

                let y = doc.lastAutoTable.finalY + 8;

                if (isSiwes) {
                    const weeks = (state.data.siwes.logbook || [])
                        .slice()
                        .sort((a, b) => (Number(a.week) || 0) - (Number(b.week) || 0));
                    const workingDays = normalizeDays(setup.workingDays);
                    const dayOffsets = {
                        Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3,
                        Friday: 4, Saturday: 5, Sunday: 6,
                    };
                    let exportedRows = 0;

                    weeks.forEach(function (weekRecord) {
                        const entries = weekRecord.dayEntries && typeof weekRecord.dayEntries === "object"
                            ? weekRecord.dayEntries
                            : {};
                        const weekNumber = Number(weekRecord.week) || 0;
                        const savedWeekStart = weekRecord.weekStart || "";
                        const fallbackWeekStart = setup.startDate && weekNumber
                            ? getMondayIso(addDaysIso(setup.startDate, (weekNumber - 1) * 7))
                            : "";
                        const monday = savedWeekStart || fallbackWeekStart;
                        const daysToExport = workingDays.length
                            ? workingDays
                            : Object.keys(entries);

                        const rows = [];
                        daysToExport.forEach(function (day) {
                            const entry = entries[day];
                            const activity = typeof entry === "string"
                                ? entry
                                : entry && typeof entry === "object" ? String(entry.text || "") : "";
                            if (!activity.trim()) return;

                            let isoDate = entry && typeof entry === "object" && entry.date
                                ? String(entry.date)
                                : "";
                            if (!isoDate && monday && Object.prototype.hasOwnProperty.call(dayOffsets, day)) {
                                isoDate = addDaysIso(getMondayIso(monday), dayOffsets[day]);
                            }

                            // Keep the PDF within the placement dates when those dates are configured.
                            if (isoDate && setup.startDate && isoDate < setup.startDate) return;
                            if (isoDate && setup.endDate && isoDate > setup.endDate) return;

                            rows.push([
                                isoDate ? formatDate(isoDate) : "Date not recorded",
                                day,
                                activity.trim(),
                            ]);
                        });

                        if (!rows.length) return;
                        exportedRows += rows.length;

                        if (y > 240) {
                            doc.addPage();
                            y = 18;
                        }

                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(10);
                        doc.setTextColor(23, 32, 51);
                        doc.text("WEEK " + (weekNumber || ""), 14, y);

                        doc.autoTable({
                            startY: y + 3,
                            head: [["Date", "Working day", "Recorded activity"]],
                            body: rows,
                            theme: "grid",
                            styles: {
                                font: "helvetica",
                                fontSize: 8,
                                cellPadding: 2.3,
                                overflow: "linebreak",
                                valign: "top",
                                textColor: [35, 45, 62],
                            },
                            headStyles: { fillColor: [36, 87, 245], textColor: 255 },
                            columnStyles: {
                                0: { cellWidth: 31 },
                                1: { cellWidth: 31, fontStyle: "bold" },
                                2: { cellWidth: 116 },
                            },
                            margin: { left: 14, right: 14 },
                            didDrawPage: function () {
                                // AutoTable repeats the column headings when a week continues onto another page.
                            },
                        });
                        y = doc.lastAutoTable.finalY + 7;
                    });

                    if (!exportedRows) {
                        if (y > 265) {
                            doc.addPage();
                            y = 18;
                        }
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(9);
                        doc.setTextColor(89, 101, 121);
                        doc.text("No saved weekly daily activities are available for this placement period.", 14, y);
                    }
                } else {
                    const records = (state.data.swep.programmeRecords || []).map(function (record) {
                        return [
                            record.week || "",
                            record.station || "",
                            record.supervisor || "",
                            [record.equipment, record.summary, record.observations, record.results].filter(Boolean).join("\n"),
                            record.status || "",
                        ];
                    });
                    const activities = (state.data.swep.activities || [])
                        .slice()
                        .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
                        .map(function (activity) {
                            return [
                                activity.date ? formatDate(activity.date) : "",
                                activity.title || "",
                                activity.type || "",
                                activity.attendance || "Present",
                                [activity.objective, activity.equipment, activity.procedure, activity.observations, activity.results, activity.notes].filter(Boolean).join("\n"),
                                activity.status || "",
                            ];
                        });

                    if (records.length) {
                        doc.autoTable({
                            startY: y,
                            head: [["Week", "Station / rotation", "Instructor", "Technical record", "Status"]],
                            body: records,
                            theme: "grid",
                            styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak", valign: "top" },
                            headStyles: { fillColor: [36, 87, 245], textColor: 255 },
                            margin: { left: 14, right: 14 },
                        });
                        y = doc.lastAutoTable.finalY + 8;
                    }

                    if (activities.length) {
                        if (y > 245) {
                            doc.addPage();
                            y = 18;
                        }
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(11);
                        doc.text("PRACTICAL ACTIVITIES", 14, y);
                        doc.autoTable({
                            startY: y + 3,
                            head: [["Date", "Activity", "Type", "Attendance", "Technical record", "Status"]],
                            body: activities,
                            theme: "grid",
                            styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak", valign: "top" },
                            headStyles: { fillColor: [36, 87, 245], textColor: 255 },
                            margin: { left: 14, right: 14 },
                        });
                        y = doc.lastAutoTable.finalY + 6;
                    }

                    const evidenceItems = (state.data.swep.evidence || []).map(function(item) {
                        return [item.date ? formatDate(item.date) : "", item.title || item.fileName || "Evidence", item.fileName || "", item.note || ""];
                    });
                    if (evidenceItems.length) {
                        if (y > 245) { doc.addPage(); y = 18; }
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(11);
                        doc.text("PROJECT & TECHNICAL EVIDENCE REGISTER", 14, y);
                        doc.autoTable({
                            startY: y + 3,
                            head: [["Date", "Evidence", "File", "Description"]],
                            body: evidenceItems,
                            theme: "grid",
                            styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak", valign: "top" },
                            headStyles: { fillColor: [36, 87, 245], textColor: 255 },
                            margin: { left: 14, right: 14 },
                        });
                        y = doc.lastAutoTable.finalY + 6;
                    }

                    if (!records.length && !activities.length && !evidenceItems.length) {
                        doc.setFontSize(9);
                        doc.text("No saved SWEP programme records or activities are available for export.", 14, y);
                    }
                }

                const pageCount = doc.getNumberOfPages();
                for (let page = 1; page <= pageCount; page += 1) {
                    doc.setPage(page);
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(8);
                    doc.setTextColor(110, 118, 130);
                    doc.text("KOLEVO  |  " + page + " / " + pageCount, 196, 289, { align: "right" });
                }

                const safeName = (state.account && state.account.fullName || "Student")
                    .trim()
                    .replace(/[^a-z0-9]+/gi, "-")
                    .replace(/^-|-$/g, "");
                doc.save((isSiwes ? "SIWES-" : "SWEP-") + (safeName || "Student") + "-Report.pdf");
                toast("PDF generated from saved records.", "success");
            } catch (error) {
                console.error("PDF export failed", error);
                toast("Could not generate the PDF. Please try again.", "error");
            } finally {
                if (button) {
                    button.disabled = false;
                    button.innerHTML = original || "Download PDF";
                }
            }
        }

        /* ----------------------------------------------------------------------
           2. Dedicated Service Overviews (SWEP)
           ---------------------------------------------------------------------- */
        function renderServiceOverview(key) {
            const label = SERVICE_META[key].short;
            const isSiwes = key === "siwes";
            setCrumb(label, label + " Overview");
            setQuickAction(isSiwes ? "Quick Daily Record" : "Add workshop record", function() {
                if (isSiwes) {
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    showDailyForm = false;
                    navigate("siwes-daily");
                } else {
                    openSwepRecordModal();
                }
            });

            const primaryCount = isSiwes ? state.data.siwes.logbook.length : state.data.swep.programmeRecords.length + state.data.swep.activities.length;
            const donePrimary = isSiwes ?
                state.data.siwes.logbook.filter(function(x) { return x.status === "Completed"; }).length :
                state.data.swep.programmeRecords.filter(function(x) { return x.status === "Completed"; }).length + state.data.swep.activities.filter(function(x) { return x.status === "Completed"; }).length;
            const draftPrimary = primaryCount - donePrimary;
            const secondaryCount = isSiwes ? state.data.siwes.dailyRecords.length : state.data.swep.activities.length;
            const evidenceCount = state.data[key].evidence.length;
            const voiceCount = (state.data[key].voiceNotes || []).length;
            const openReminders = state.data[key].reminders.filter(function(r) { return !r.done; }).length;
            const pct = primaryCount ? Math.round((donePrimary / primaryCount) * 100) : 0;
            const swepSetup = (state.serviceSetup && state.serviceSetup.swep) || {};
            const swepDuration = computeTrainingDuration(swepSetup.startDate, swepSetup.endDate);
            const swepDurationPct = swepDuration.valid ? Math.min(100, Math.max(0, Math.round(((Date.now() - new Date(swepSetup.startDate + "T00:00:00").getTime()) / Math.max(1, swepDuration.days * 86400000)) * 100))) : 0;
            const swepCompletedSessions = (state.data.swep.activities || []).filter(function(x){ return x.status === "Completed"; }).length;
            const swepAttendance = (state.data.swep.activities || []).filter(function(x){ return (x.attendance || "Present") === "Present"; }).length;
            const swepProjectActivities = (state.data.swep.activities || []).filter(function(x){ return x.type === "Project work"; }).length;
            const swepOutstanding = (state.data.swep.activities || []).filter(function(x){ return x.status !== "Completed"; }).length + (state.data.swep.programmeRecords || []).filter(function(x){ return x.status !== "Completed"; }).length;

            const recentRecords = isSiwes ?
                state.data.siwes.dailyRecords.slice().sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4) :
                state.data.swep.activities.slice().sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4);

            const recentWeeks = isSiwes ?
                state.data.siwes.logbook.slice().sort(function(a, b) { return (Number(b.week) || 0) - (Number(a.week) || 0); }).slice(0, 3) :
                state.data.swep.programmeRecords.slice(0, 3);

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--' + (isSiwes ? 'blue' : 'mint') + '"><div>' +
                '<span class="module-eyebrow">' + esc(SERVICE_META[key].label) + '</span>' +
                '<h1 class="view-title">' + (isSiwes ? 'SIWES Overview' : 'SWEP Dashboard') + '</h1>' +
                '<p class="view-subtitle">' + (isSiwes ? "Track logbook progress, daily activity records, evidence, and upcoming SIWES actions." : esc((state.academic && state.academic.department) || "Engineering") + " · Track practical sessions, projects and evidence.") + "</p>" +
                '</div><div class="module-actions">' +
                '<button class="btn btn-pdf btn-sm" type="button" id="ov-download-pdf">' + (isSiwes ? "Download SIWES Logbook PDF" : "Download SWEP Report PDF") + '</button>' +
                "</div></div>" +
                (isSiwes ? `<div class="kpi-grid"><div class="kpi-card kpi-card--blue"><span class="kpi-label">Logged weeks</span><span class="kpi-value tabular">${primaryCount}</span><span class="kpi-meta">${donePrimary} completed (${pct}%)</span></div><div class="kpi-card"><span class="kpi-label">Daily records</span><span class="kpi-value tabular">${secondaryCount}</span><span class="kpi-meta">Saved entries</span></div><div class="kpi-card"><span class="kpi-label">Evidence items</span><span class="kpi-value tabular">${evidenceCount}</span><span class="kpi-meta">Files &amp; photos</span></div><div class="kpi-card"><span class="kpi-label">Open reminders</span><span class="kpi-value tabular">${openReminders}</span><span class="kpi-meta">Upcoming tasks</span></div></div>` : `<div class="kpi-grid"><div class="kpi-card kpi-card--blue"><span class="kpi-label">Programme duration</span><span class="kpi-value tabular">${swepDuration.valid ? swepDuration.weeks + " wk" : "—"}</span><span class="kpi-meta">${swepDuration.valid ? esc(swepDuration.rangeLabel) : "Add programme dates in Settings"}</span></div><div class="kpi-card"><span class="kpi-label">Practical sessions</span><span class="kpi-value tabular">${secondaryCount}</span><span class="kpi-meta">${swepCompletedSessions} completed</span></div><div class="kpi-card"><span class="kpi-label">Attendance</span><span class="kpi-value tabular">${swepAttendance}</span><span class="kpi-meta">Sessions marked present</span></div><div class="kpi-card"><span class="kpi-label">Programme &amp; practical records</span><span class="kpi-value tabular">${primaryCount}</span><span class="kpi-meta">${swepProjectActivities} project-based sessions</span></div><div class="kpi-card"><span class="kpi-label">Outstanding records</span><span class="kpi-value tabular">${swepOutstanding}</span><span class="kpi-meta">Still in progress or draft</span></div></div>`) +
                '<div class="overview-focus-grid" style="margin-bottom: 1.25rem;">' +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + (isSiwes ? "Logbook activity &amp; progress" : "Programme progress") + '</h2><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open logbook" : "View records") + "</button></div>" +
                '<div class="panel-body" style="display: grid; gap: 1rem;">' +
                '<div><div class="preview-progress-top"><span>' + (isSiwes ? "Weekly completion" : "Programme timeline") + '</span><span class="tabular">' + (isSiwes ? pct : (swepDuration.valid ? swepDurationPct : 0)) + '%</span></div><div class="progress-track"><div class="progress-fill ' + (isSiwes ? 'progress-fill--blue' : 'progress-fill--mint') + '" style="--progress:' + ((isSiwes ? pct : (swepDuration.valid ? swepDurationPct : 0)) / 100).toFixed(2) + '"></div></div></div>' +
                '<div class="overview-status-list">' +
                '<div class="overview-status-item"><div><strong>' + donePrimary + " completed · " + draftPrimary + ' in draft</strong><br/><span>' + (isSiwes ? "Weekly logbook status" : "Workshop station status") + '</span></div><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">Open</button></div>' +
                (isSiwes ? '<div class="overview-status-item"><div><strong>' + voiceCount + ' voice recording' + (voiceCount === 1 ? "" : "s") + '</strong><br/><span>Saved with your entries</span></div><button class="inline-action" type="button" data-go="siwes-daily">Manage</button></div>' : '<div class="overview-status-item"><div><strong>' + swepCompletedSessions + ' practical sessions completed</strong><br/><span>' + swepOutstanding + ' records need completion</span></div><button class="inline-action" type="button" data-go="swep-activities">Manage</button></div>') +
                "</div>" +
                (recentWeeks.length ?
                    '<div class="entry-list" style="border: 1px solid var(--border-hairline); border-radius: var(--radius-sm);">' + recentWeeks.map(function(w) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + (isSiwes ? ("Week " + w.week + " · " + esc(w.dateRange)) : esc(w.station || w.week || "Station record")) + '</p><p class="field-hint">' + esc(w.status || "Draft") + '</p></div></div>';
                    }).join("") + "</div>" :
                    '<p class="field-hint">' + (isSiwes ? "No weekly logbook entries yet. Start your first week from Logbook." : "No workshop station records yet. Add one above to track your rotation.") + "</p>") +
                "</div></div>" +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + esc(label) + ' actions</h2></div>' +
                '<div class="panel-body" style="display: grid; gap: 0.65rem;">' +
                '<button class="btn btn-primary" type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-activities") + '">' + (isSiwes ? "Add Quick Daily Record" : "Add Practical Activity") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open Logbook" : "Open Programme Records") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-evidence">Manage Evidence</button>' +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-reports">' + (isSiwes ? "Open Report Builder" : "SWEP Report PDF") + '</button>' +
                (isSiwes ? '<button class="btn btn-secondary" type="button" data-go="siwes-reminders">View Reminders</button>' : '') +
                "</div></div></div>" +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Recent ' + esc(label) + ' records</h2><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-activities") + '">View all</button></div>' +
                (recentRecords.length ?
                    '<div class="entry-list">' + recentRecords.map(function(r) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(r.title) + '</p><p class="field-hint">' + esc(formatDate(r.date)) + " · " + esc(r.status || "Saved") + '</p></div></div>';
                    }).join("") + "</div>" :
                    '<div class="panel-body"><p class="field-hint">No ' + esc(label) + ' entries recorded yet. Use ' + (isSiwes ? "Quick Daily Record" : "Activities") + ' above to add your first entry.</p></div>') +
                "</div></div>";

            document.getElementById("ov-download-pdf").addEventListener("click", function() { exportServicePdf(key, this); });
            main.querySelectorAll("[data-go]").forEach(function(b) { b.addEventListener("click", function() { navigate(b.getAttribute("data-go")); }); });
        }

        /* ----------------------------------------------------------------------
           SIWES AI Experience Helpers (Frontend-Only · Two-Week Free Access Model)
           Strictly scoped to SIWES / Industrial Training. No credit balances,
           no wallets, no tiers, no real external API calls, no fake AI claims.
           ---------------------------------------------------------------------- */
        const SIWES_TRIAL_DAYS = 14;
        const SIWES_EXCEPTION_TYPES = [
            { value: "", label: "No exception (normal workday)" },
            { value: "Public holiday", label: "Public holiday" },
            { value: "Sick leave", label: "Sick leave" },
            { value: "Industrial action", label: "Industrial action" },
            { value: "Site downtime", label: "Site downtime" },
            { value: "Power / operational interruption", label: "Power / operational interruption" },
        ];

        const NG_FIXED_HOLIDAYS = {
            "01-01": "New Year's Day",
            "05-01": "Workers' Day",
            "06-12": "Democracy Day",
            "10-01": "Independence Day",
            "12-25": "Christmas Day",
            "12-26": "Boxing Day",
        };

        // Common movable Nigerian public holidays (marked estimated — always subject to Federal Govt. declaration)
        const NG_MOVABLE_HOLIDAYS = {
            "2025-03-31": "Eid al-Fitr (estimated)",
            "2025-04-01": "Eid al-Fitr Holiday (estimated)",
            "2025-04-18": "Good Friday",
            "2025-04-21": "Easter Monday",
            "2025-06-06": "Eid al-Adha (estimated)",
            "2025-09-05": "Eid al-Mawlid (estimated)",
            "2026-03-20": "Eid al-Fitr (estimated)",
            "2026-03-21": "Eid al-Fitr Holiday (estimated)",
            "2026-04-03": "Good Friday",
            "2026-04-06": "Easter Monday",
            "2026-05-27": "Eid al-Adha (estimated)",
            "2026-08-26": "Eid al-Mawlid (estimated)",
            "2027-03-10": "Eid al-Fitr (estimated)",
            "2027-03-26": "Good Friday",
            "2027-03-29": "Easter Monday",
            "2027-05-16": "Eid al-Adha (estimated)",
        };

        function getNigerianHoliday(isoDate) {
            if (!isoDate || typeof isoDate !== "string") return null;
            const clean = isoDate.trim().slice(0, 10);
            if (NG_MOVABLE_HOLIDAYS[clean]) {
                return { name: NG_MOVABLE_HOLIDAYS[clean], estimated: NG_MOVABLE_HOLIDAYS[clean].indexOf("estimated") !== -1 };
            }
            const mmdd = clean.slice(5, 10);
            if (NG_FIXED_HOLIDAYS[mmdd]) {
                return { name: NG_FIXED_HOLIDAYS[mmdd], estimated: false };
            }
            return null;
        }

        function ensureSiwesMeta() {
            state.data.siwes = state.data.siwes || {};
            if (!state.data.siwes.aiMeta || typeof state.data.siwes.aiMeta !== "object") {
                state.data.siwes.aiMeta = {
                    trialStartedAt: todayIso(),
                    previewExpired: false,
                };
            }
            if (!state.data.siwes.aiMeta.trialStartedAt) {
                state.data.siwes.aiMeta.trialStartedAt = todayIso();
            }
            if (typeof state.data.siwes.handwritingFit !== "boolean") {
                state.data.siwes.handwritingFit = false;
            }
            if (!state.data.siwes.dayExceptions || typeof state.data.siwes.dayExceptions !== "object") {
                state.data.siwes.dayExceptions = {};
            }
            if (!state.data.siwes.curriculumPlan || typeof state.data.siwes.curriculumPlan !== "object") {
                state.data.siwes.curriculumPlan = { durationWeeks: 0, weeks: [] };
            }
            return state.data.siwes;
        }

        function getSiwesDayException(isoDate) {
            const siwes = ensureSiwesMeta();
            const rec = siwes.dayExceptions[isoDate];
            if (!rec || !rec.type) return null;
            return rec;
        }

        function setSiwesDayException(isoDate, type, note) {
            if (!isoDate) return;
            const siwes = ensureSiwesMeta();
            if (!type) {
                delete siwes.dayExceptions[isoDate];
            } else {
                siwes.dayExceptions[isoDate] = {
                    type: String(type),
                    note: String(note || "").trim(),
                    updatedAt: todayIso(),
                };
            }
            writeState(state);
        }

        function getSiwesAiStatus() {
            // KOLEVO is free for now: all tools remain unlocked with no trial or payment gates.
            return {
                active: true,
                trialStartedAt: todayIso(),
                elapsedDays: 0,
                daysRemaining: 0,
                previewExpired: false,
            };
        }

        function renderSiwesAiAccessBanner() {
            return "";
        }

        function bindSiwesAiAccessBanner() {
            // No-op: trial/payment UI removed while KOLEVO is free.
        }

        function renderSiwesPackageAccessCard() {
            return "";
        }

        function bindSiwesTrialRestoreButtons() {
            // No-op: trial/payment UI removed while KOLEVO is free.
        }

        function countWords(text) {
            const s = String(text || "").trim();
            return s ? s.split(/\s+/).filter(Boolean).length : 0;
        }

        function getHandwritingFitMeta(wordCount) {
            if (wordCount === 0) return { cls: "", label: "0 words · Target 40–55 words for physical ITF logbook fit", over: false };
            if (wordCount < 40) return { cls: "is-short", label: wordCount + " words · Short (target 40–55 words)", over: false };
            if (wordCount <= 55) return { cls: "is-fit", label: wordCount + " words · Good handwriting fit (40–55)", over: false };
            return { cls: "is-over", label: wordCount + " words · Over target by +" + (wordCount - 55) + " (nothing deleted)", over: true };
        }

        function renderHolidayBadgeHtml(isoDate) {
            const hol = getNigerianHoliday(isoDate);
            const exc = getSiwesDayException(isoDate);
            const parts = [];
            if (hol) {
                parts.push('<span class="siwes-ai-pill siwes-ai-pill--warn">NG Holiday: ' + esc(hol.name) + (hol.estimated ? " · verify" : "") + '</span>');
            }
            if (exc) {
                parts.push('<span class="siwes-ai-pill siwes-ai-pill--draft">Exception: ' + esc(exc.type) + '</span>');
            }
            return parts.join(" ");
        }

        function inferPlacementDurationWeeks(setup) {
            if (setup && setup.startDate && setup.endDate) {
                const a = String(setup.startDate).split("-").map(Number);
                const b = String(setup.endDate).split("-").map(Number);
                if (a.length === 3 && b.length === 3 && !a.some(isNaN) && !b.some(isNaN)) {
                    const days = Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000) + 1;
                    const weeks = Math.round(days / 7);
                    if (weeks <= 13) return 12;
                    if (weeks <= 20) return 16;
                    return 24;
                }
            }
            return 24;
        }

        function buildCurriculumTemplate(durationWeeks, setup) {
            const total = [12, 16, 24].indexOf(Number(durationWeeks)) !== -1 ? Number(durationWeeks) : 24;
            const unitLabel = setup && setup.unit ? setup.unit : "assigned workplace unit";
            const phases = total === 12 ? [
                "Orientation, safety induction & workplace familiarization",
                "Observation of standard workflows & tools in " + unitLabel,
                "Guided hands-on tasks & core equipment practice",
                "Routine inspection, testing & documentation procedures",
                "Supervised technical tasks & troubleshooting basics",
                "Intermediate practical work & quality checks",
                "Workflow optimization & cross-team coordination",
                "Independent routine assignments under review",
                "Mini-project or technical case study documentation",
                "Review of evidence, diagrams & technical findings",
                "Final practical tasks & workplace supervisor feedback",
                "Logbook audit, report drafting & clearance preparation",
            ] : [
                "Orientation, HSE safety briefing & organisation tour",
                "Workplace rules, documentation standards & " + unitLabel + " introduction",
                "Observation of core operations & technical tools",
                "Basic guided procedures & equipment handling",
                "Standard operational checks & data recording",
                "Foundational troubleshooting & preventive routines",
                "Mid-phase supervised practical assignments",
                "Cross-unit workflow coordination & reporting",
                "Technical documentation, sketches & diagramming",
                "Process testing, verification & fault analysis",
                "Quality assurance practices & safety reviews",
                "Applied technical tasks & independent execution",
                "System monitoring & maintenance logs",
                "Evidence consolidation & technical reflections",
                "Supervisor progress review & corrective follow-up",
                "Report chapter outline & final placement tasks",
            ];
            const weeks = [];
            const cfgDays = normalizeDays(setup && setup.workingDays);
            for (let w = 1; w <= total; w++) {
                const weekStart = setup && setup.startDate ? getMondayIso(addDaysIso(setup.startDate, (w - 1) * 7)) : "";
                const slots = weekStart && cfgDays.length ? computeWeekWorkingSlots(weekStart, cfgDays) : [];
                const focusIdx = Math.min(phases.length - 1, Math.floor(((w - 1) / total) * phases.length));
                const endDateIso = setup && setup.endDate ? setup.endDate : "";
                const holidayNames = slots.map(function(sl) {
                    const h = getNigerianHoliday(sl.date);
                    return h ? (sl.day + ": " + h.name) : "";
                }).filter(Boolean);
                weeks.push({
                    week: w,
                    weekStart: weekStart,
                    dateRange: slots.length ? formatWeekRangeLabel(slots) : (weekStart ? "Starts " + formatDate(weekStart) : "Dates pending Placement setup"),
                    beyondEnd: Boolean(endDateIso && weekStart && weekStart > endDateIso),
                    focus: phases[focusIdx],
                    holidayNotes: holidayNames,
                });
            }
            return weeks;
        }

        function formatNotesIntoPastTenseDraft(inputs) {
            const raw = String(inputs.notes || "").trim();
            const lines = raw
                .split(/\r?\n|;/)
                .map(function(ln) { return ln.replace(/^[\s•\-*]+/, "").trim(); })
                .filter(Boolean);
            const out = [];
            if (lines.length) {
                const actSentences = lines.map(function(ln) {
                    const trimmed = ln.replace(/[.]+$/, "");
                    if (/^(i |assisted|completed|observed|inspected|tested|prepared|documented|configured|recorded|attended|reviewed|participated|worked|carried|installed|maintained|analysed|analyzed|drafted)/i.test(trimmed)) {
                        return trimmed.charAt(0).toUpperCase() + trimmed.slice(1) + ".";
                    }
                    return "Carried out / worked on: " + trimmed.charAt(0).toLowerCase() + trimmed.slice(1) + ".";
                });
                out.push("Activities Performed:\n" + actSentences.join(" "));
            }
            if (inputs.tools) out.push("Tools & Technologies:\nUtilised " + String(inputs.tools).trim().replace(/[.]+$/, "") + ".");
            if (inputs.skills) out.push("Skills & Knowledge Applied:\n" + String(inputs.skills).trim().replace(/[.]+$/, "") + ".");
            if (inputs.challenges) out.push("Challenges & Lessons Learned:\n" + String(inputs.challenges).trim().replace(/[.]+$/, "") + ".");
            return out.join("\n\n");
        }

        const SIWES_DIAGRAM_TEMPLATES = {
            flowchart: {
                name: "Process / Maintenance Flowchart",
                defaultTitle: "Maintenance & Inspection Workflow",
                defaultLabels: ["Start / Briefing", "Inspect & Diagnose", "Execute Task", "Verify & Test", "Log & Sign-Off"],
            },
            block: {
                name: "System Block Diagram",
                defaultTitle: "System Input-Output Block Diagram",
                defaultLabels: ["Input / Source", "Processing Unit", "Control Logic", "Output Stage", "Feedback Loop"],
            },
            network: {
                name: "Network / Data Flow Diagram",
                defaultTitle: "Workstation Data Flow Schematic",
                defaultLabels: ["Client Device", "Switch / Router", "Application Server", "Database Store", "Log / Audit"],
            },
            workshop: {
                name: "3-Stage Operational Schematic",
                defaultTitle: "Workshop Practical Sequence",
                defaultLabels: ["Stage 1: Preparation", "Stage 2: Operation", "Stage 3: QA Check", "PPE & Safety", "Supervisor Review"],
            },
        };

        function buildBwDiagramSvg(diagram) {
            const tpl = diagram && diagram.type && SIWES_DIAGRAM_TEMPLATES[diagram.type] ? diagram.type : "flowchart";
            const rawLabels = Array.isArray(diagram && diagram.labels) && diagram.labels.length ?
                diagram.labels :
                SIWES_DIAGRAM_TEMPLATES[tpl].defaultLabels;

            function lbl(i) {
                return esc(String(rawLabels[i] || "").trim().slice(0, 26) || ("Step " + (i + 1)));
            }
            const title = esc(String((diagram && diagram.title) || SIWES_DIAGRAM_TEMPLATES[tpl].defaultTitle).slice(0, 64));
            const head =
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 240" width="640" height="240" font-family="Helvetica, Arial, sans-serif">' +
                '<rect x="0" y="0" width="640" height="240" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                '<text x="320" y="26" text-anchor="middle" font-size="13" font-weight="700" fill="#111111">' + title + '</text>' +
                '<line x1="28" y1="36" x2="612" y2="36" stroke="#111111" stroke-width="0.75" stroke-dasharray="4 3"/>';
            const arrowMarker =
                '<defs><marker id="itfArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#111111"/></marker></defs>';

            if (tpl === "block") {
                return head + arrowMarker +
                    '<rect x="26" y="78" width="118" height="58" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="85" y="111" text-anchor="middle" font-size="11" font-weight="600" fill="#111111">' + lbl(0) + '</text>' +
                    '<line x1="144" y1="107" x2="180" y2="107" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                    '<rect x="184" y="78" width="128" height="58" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="248" y="111" text-anchor="middle" font-size="11" font-weight="600" fill="#111111">' + lbl(1) + '</text>' +
                    '<line x1="312" y1="107" x2="348" y2="107" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                    '<rect x="352" y="78" width="118" height="58" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="411" y="111" text-anchor="middle" font-size="11" font-weight="600" fill="#111111">' + lbl(2) + '</text>' +
                    '<line x1="470" y1="107" x2="504" y2="107" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                    '<rect x="508" y="78" width="106" height="58" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="561" y="111" text-anchor="middle" font-size="11" font-weight="600" fill="#111111">' + lbl(3) + '</text>' +
                    '<polyline points="561,136 561,186 248,186 248,140" fill="none" stroke="#111111" stroke-width="1.3" stroke-dasharray="6 4" marker-end="url(#itfArrow)"/>' +
                    '<rect x="332" y="172" width="144" height="28" fill="#ffffff" stroke="#111111" stroke-width="1.1"/>' +
                    '<text x="404" y="190" text-anchor="middle" font-size="10.5" fill="#111111">' + lbl(4) + '</text>' +
                    '<text x="320" y="224" text-anchor="middle" font-size="9" fill="#333333">ITF Logbook Sketch Style (Black &amp; White)</text></svg>';
            }

            if (tpl === "network") {
                return head + arrowMarker +
                    '<rect x="30" y="88" width="110" height="52" rx="6" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                    '<text x="85" y="118" text-anchor="middle" font-size="10.5" font-weight="600" fill="#111111">' + lbl(0) + '</text>' +
                    '<line x1="140" y1="114" x2="178" y2="114" stroke="#111111" stroke-width="1.4" marker-end="url(#itfArrow)"/>' +
                    '<polygon points="236,78 296,114 236,150 176,114" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                    '<text x="236" y="118" text-anchor="middle" font-size="9.5" font-weight="600" fill="#111111">' + lbl(1) + '</text>' +
                    '<line x1="296" y1="114" x2="334" y2="114" stroke="#111111" stroke-width="1.4" marker-end="url(#itfArrow)"/>' +
                    '<rect x="338" y="82" width="122" height="64" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                    '<line x1="338" y1="98" x2="460" y2="98" stroke="#111111" stroke-width="1"/>' +
                    '<text x="399" y="124" text-anchor="middle" font-size="10.5" font-weight="600" fill="#111111">' + lbl(2) + '</text>' +
                    '<line x1="460" y1="114" x2="496" y2="114" stroke="#111111" stroke-width="1.4" marker-end="url(#itfArrow)"/>' +
                    '<ellipse cx="556" cy="94" rx="52" ry="12" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                    '<path d="M504 94 v42 a52 12 0 0 0 104 0 v-42" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                    '<text x="556" y="126" text-anchor="middle" font-size="10.5" font-weight="600" fill="#111111">' + lbl(3) + '</text>' +
                    '<line x1="399" y1="146" x2="399" y2="176" stroke="#111111" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#itfArrow)"/>' +
                    '<rect x="336" y="178" width="126" height="26" fill="#ffffff" stroke="#111111" stroke-width="1.2"/>' +
                    '<text x="399" y="195" text-anchor="middle" font-size="10" fill="#111111">' + lbl(4) + '</text>' +
                    '<text x="320" y="226" text-anchor="middle" font-size="9" fill="#333333">ITF Logbook Sketch Style (Black &amp; White)</text></svg>';
            }

            if (tpl === "workshop") {
                return head + arrowMarker +
                    '<rect x="40" y="64" width="160" height="68" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="120" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="#111111">' + lbl(0) + '</text>' +
                    '<line x1="200" y1="98" x2="236" y2="98" stroke="#111111" stroke-width="1.6" marker-end="url(#itfArrow)"/>' +
                    '<rect x="240" y="64" width="160" height="68" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="320" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="#111111">' + lbl(1) + '</text>' +
                    '<line x1="400" y1="98" x2="436" y2="98" stroke="#111111" stroke-width="1.6" marker-end="url(#itfArrow)"/>' +
                    '<rect x="440" y="64" width="160" height="68" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                    '<text x="520" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="#111111">' + lbl(2) + '</text>' +
                    '<rect x="86" y="160" width="200" height="36" fill="#ffffff" stroke="#111111" stroke-width="1.2" stroke-dasharray="5 3"/>' +
                    '<text x="186" y="182" text-anchor="middle" font-size="10.5" fill="#111111">' + lbl(3) + '</text>' +
                    '<rect x="354" y="160" width="200" height="36" fill="#ffffff" stroke="#111111" stroke-width="1.2" stroke-dasharray="5 3"/>' +
                    '<text x="454" y="182" text-anchor="middle" font-size="10.5" fill="#111111">' + lbl(4) + '</text>' +
                    '<line x1="186" y1="160" x2="120" y2="134" stroke="#111111" stroke-width="1" stroke-dasharray="3 3"/>' +
                    '<line x1="454" y1="160" x2="520" y2="134" stroke="#111111" stroke-width="1" stroke-dasharray="3 3"/>' +
                    '<text x="320" y="224" text-anchor="middle" font-size="9" fill="#333333">ITF Logbook Sketch Style (Black &amp; White)</text></svg>';
            }

            // Default: Process / Maintenance Flowchart
            return head + arrowMarker +
                '<rect x="20" y="88" width="104" height="44" rx="22" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                '<text x="72" y="114" text-anchor="middle" font-size="10" font-weight="600" fill="#111111">' + lbl(0) + '</text>' +
                '<line x1="124" y1="110" x2="146" y2="110" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                '<rect x="150" y="86" width="106" height="48" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                '<text x="203" y="114" text-anchor="middle" font-size="10" font-weight="600" fill="#111111">' + lbl(1) + '</text>' +
                '<line x1="256" y1="110" x2="278" y2="110" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                '<rect x="282" y="86" width="106" height="48" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                '<text x="335" y="114" text-anchor="middle" font-size="10" font-weight="600" fill="#111111">' + lbl(2) + '</text>' +
                '<line x1="388" y1="110" x2="410" y2="110" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                '<polygon points="462,74 510,110 462,146 414,110" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>' +
                '<text x="462" y="114" text-anchor="middle" font-size="9.5" font-weight="600" fill="#111111">' + lbl(3) + '</text>' +
                '<line x1="510" y1="110" x2="532" y2="110" stroke="#111111" stroke-width="1.5" marker-end="url(#itfArrow)"/>' +
                '<rect x="536" y="88" width="88" height="44" rx="22" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>' +
                '<text x="580" y="114" text-anchor="middle" font-size="9.5" font-weight="600" fill="#111111">' + lbl(4) + '</text>' +
                '<polyline points="462,146 462,182 335,182 335,138" fill="none" stroke="#111111" stroke-width="1.2" stroke-dasharray="5 3" marker-end="url(#itfArrow)"/>' +
                '<text x="398" y="176" text-anchor="middle" font-size="9" fill="#111111">Re-check if needed</text>' +
                '<text x="320" y="224" text-anchor="middle" font-size="9" fill="#333333">ITF Logbook Sketch Style (Black &amp; White)</text></svg>';
        }

        function svgStringToPngDataUrl(svgStr, width, height) {
            return new Promise(function(resolve) {
                try {
                    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const img = new Image();
                    img.onload = function() {
                        try {
                            const canvas = document.createElement("canvas");
                            canvas.width = width || 640;
                            canvas.height = height || 240;
                            const ctx = canvas.getContext("2d");
                            ctx.fillStyle = "#ffffff";
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            const png = canvas.toDataURL("image/png");
                            URL.revokeObjectURL(url);
                            resolve(png);
                        } catch (_e) {
                            URL.revokeObjectURL(url);
                            resolve("");
                        }
                    };
                    img.onerror = function() {
                        URL.revokeObjectURL(url);
                        resolve("");
                    };
                    img.src = url;
                } catch (_e) {
                    resolve("");
                }
            });
        }

        function renderSiwesVoiceToLogDrawer(prefix, targetTextareaId, rerenderFn) {
            const st = getSiwesAiStatus();
            const voices = state.data.siwes.voiceNotes || [];
            return (
                '<details class="siwes-ai-details" style="margin-top: 0.75rem; margin-bottom: 0;">' +
                '<summary class="siwes-ai-summary">' +
                '<span class="siwes-ai-summary-left"><span>Voice-to-Log Helper</span><span class="siwes-ai-pill siwes-ai-pill--draft">Included</span></span>' +
                '<span class="siwes-ai-summary-right">Toggle</span>' +
                '</summary>' +
                '<div class="siwes-ai-panel-body">' +
                (st.active ?
                    '<p class="siwes-ai-note">Your existing voice recording, playback, and attachment tools stay right above. Live speech-to-text requires the backend AI service—for now, select a saved recording and enter or paste your transcript to format a draft into the entry box for review.</p>' +
                    '<div class="field"><label class="field-label" for="' + esc(prefix) + '-vtl-select">Select saved recording</label>' +
                    '<select class="select" id="' + esc(prefix) + '-vtl-select">' +
                    '<option value="">' + (voices.length ? "Choose a voice note..." : "No recordings saved yet") + '</option>' +
                    voices.map(function(v) { return '<option value="' + esc(v.id) + '">' + esc(v.title) + " (" + esc(formatDuration(v.durationSec)) + ")</option>"; }).join("") +
                    '</select></div>' +
                    '<div class="field"><label class="field-label" for="' + esc(prefix) + '-vtl-text">Spoken notes / transcript to format</label>' +
                    '<textarea class="textarea" id="' + esc(prefix) + '-vtl-text" style="min-height: 76px;" placeholder="Type or paste what you recorded (live auto-transcription connects via backend later)..."></textarea></div>' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;">' +
                    '<button class="btn btn-secondary btn-sm" type="button" id="' + esc(prefix) + '-vtl-format">Format draft from transcript</button>' +
                    '<span class="siwes-ai-loading" id="' + esc(prefix) + '-vtl-status" hidden>Preparing draft...</span>' +
                    '</div>' +
                    '<div class="siwes-ai-output" id="' + esc(prefix) + '-vtl-out" hidden>' +
                    '<div class="siwes-ai-output-head"><span class="siwes-ai-pill siwes-ai-pill--draft">Draft · Requires student review</span></div>' +
                    '<textarea class="textarea" id="' + esc(prefix) + '-vtl-preview" style="min-height: 92px;"></textarea>' +
                    '<div style="display: flex; justify-content: flex-end; gap: 0.5rem;"><button class="btn btn-primary btn-sm" type="button" id="' + esc(prefix) + '-vtl-apply">Insert into entry</button></div>' +
                    '</div>' :
                    renderSiwesPackageAccessCard("Voice-to-Log transcription and formatting")) +
                '</div></details>'
            );
        }

        function bindSiwesVoiceToLogDrawer(prefix, targetTextareaId, rerenderFn) {
            bindSiwesTrialRestoreButtons(main, rerenderFn);
            const fmtBtn = document.getElementById(prefix + "-vtl-format");
            if (!fmtBtn) return;
            fmtBtn.addEventListener("click", function() {
                const txtEl = document.getElementById(prefix + "-vtl-text");
                const statusEl = document.getElementById(prefix + "-vtl-status");
                const outEl = document.getElementById(prefix + "-vtl-out");
                const previewEl = document.getElementById(prefix + "-vtl-preview");
                const raw = txtEl ? txtEl.value.trim() : "";
                if (!raw) {
                    toast("Enter or paste your spoken notes first before formatting a draft.", "error");
                    if (txtEl) txtEl.focus();
                    return;
                }
                if (statusEl) {
                    statusEl.hidden = false;
                    statusEl.textContent = "Formatting transcript template...";
                }
                window.setTimeout(function() {
                    if (statusEl) statusEl.hidden = true;
                    if (previewEl) previewEl.value = formatNotesIntoPastTenseDraft({ notes: raw });
                    if (outEl) outEl.hidden = false;
                    toast("Voice-to-log draft prepared for review (frontend template).", "success");
                }, 160);
            });
            const applyBtn = document.getElementById(prefix + "-vtl-apply");
            if (applyBtn) {
                applyBtn.addEventListener("click", function() {
                    const previewEl = document.getElementById(prefix + "-vtl-preview");
                    const targetEl = document.getElementById(targetTextareaId);
                    const val = previewEl ? previewEl.value.trim() : "";
                    if (!targetEl || !val) return;
                    targetEl.value = targetEl.value.trim() ? (targetEl.value.trim() + "\n\n" + val) : val;
                    targetEl.dispatchEvent(new Event("input", { bubbles: true }));
                    toast("Draft inserted into your entry. Review before saving.", "success");
                });
            }
        }

        function wireHandwritingCounter(textareaEl, counterEl) {
            if (!textareaEl || !counterEl) return;

            function update() {
                const siwes = ensureSiwesMeta();
                if (!siwes.handwritingFit) {
                    counterEl.hidden = true;
                    textareaEl.classList.remove("siwes-hw-over");
                    return;
                }
                const wc = countWords(textareaEl.value);
                const meta = getHandwritingFitMeta(wc);
                counterEl.hidden = false;
                counterEl.className = "siwes-wc-row " + meta.cls;
                counterEl.textContent = meta.label;
                textareaEl.classList.toggle("siwes-hw-over", meta.over);
            }
            update();
            textareaEl.addEventListener("input", update);
        }

        /* ----------------------------------------------------------------------
           3. QUICK DAILY RECORD (Default) + Full 13-Field Detailed Daily Record
           ---------------------------------------------------------------------- */
        function renderSiwesDaily() {
            renderSiwesDailyImpl();
            if (currentView === "siwes-logbook") injectLogbookTabsIntoMain();
        }

        function renderSiwesDailyImpl() {
            setCrumb('Workspace', 'Quick Daily Record');
            setQuickAction(null, null);
            const editing = editingDailyId ? (state.data.siwes.dailyRecords || []).find(function(item) { return item.id === editingDailyId; }) : null;
            const noteText = editing ? String(editing.description || editing.details || editing.title || '') : '';
            const recordDate = editing && editing.date ? editing.date : todayIso();
            const rows = (state.data.siwes.dailyRecords || []).slice().sort(function(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
            draftVoiceIds = editing && Array.isArray(editing.voiceNoteIds) ? editing.voiceNoteIds.slice() : [];

            main.innerHTML =
                '<div class="view-stage lb-page lb-daily-page">' +
                '<div class="lb-page-head"><div><span class="cmd-eyebrow">SIWES WORKSPACE</span><h1 class="cmd-title">Quick Daily Record</h1></div><span class="lb-date-chip">' + esc(formatDate(recordDate)) + '</span></div>' +
                '<section class="lb-quick-card"><form id="quick-daily-form"><label class="field-label" for="qr-note">Daily activity</label><textarea class="textarea lb-quick-textarea" id="qr-note" rows="5" placeholder="Write what you worked on or observed today..." required>' + esc(noteText) + '</textarea><div class="lb-quick-voice"><div><strong>Voice note</strong><p>Record a short audio summary or upload an existing recording.</p></div><div id="qr-voice-recorder"></div><div class="audio-list" id="qr-voice-list">' + draftVoiceIds.map(function(id) { const voice = (state.data.siwes.voiceNotes || []).find(function(item) { return item.id === id; }); return voice ? renderAudioCardMarkup(voice, {}) : ''; }).join('') + '</div></div><div class="lb-form-actions">' + (editing ? '<button class="btn btn-secondary" type="button" id="qr-cancel-edit">Cancel</button>' : '') + '<button class="btn btn-primary" type="submit" id="qr-save-final">' + (editing ? 'Update record' : 'Save daily record') + '</button></div></form></section>' +
                '<div class="lb-saved-head"><div><h2>Saved daily records</h2><p>' + rows.length + ' saved entr' + (rows.length === 1 ? 'y' : 'ies') + '</p></div></div>' +
                (rows.length ? '<div class="lb-daily-list">' + rows.map(function(item) {
                    const voices = (state.data.siwes.voiceNotes || []).filter(function(voice) { return (item.voiceNoteIds || []).indexOf(voice.id) !== -1; });
                    return '<article class="lb-daily-card"><div class="lb-daily-card-head"><span>' + esc(formatDate(item.date || todayIso())) + '</span><div><button class="inline-action" type="button" data-edit-dr="' + esc(item.id) + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-del-dr="' + esc(item.id) + '">Delete</button></div></div><p>' + esc(item.description || item.details || item.title || '') + '</p>' + (voices.length ? '<div class="audio-list" data-dr-audio="' + esc(item.id) + '">' + voices.map(function(voice) { return renderAudioCardMarkup(voice, {}); }).join('') + '</div>' : '') + '</article>';
                }).join('') + '</div>' : renderEmpty('No daily records yet', 'Your saved daily activities will appear here.', '', '')) +
                '</div>';

            const voiceList = document.getElementById('qr-voice-list');
            function refreshVoiceList() {
                if (!voiceList) return;
                const voices = (state.data.siwes.voiceNotes || []).filter(function(voice) { return draftVoiceIds.indexOf(voice.id) !== -1; });
                voiceList.innerHTML = voices.map(function(voice) { return renderAudioCardMarkup(voice, { onDetach: true }); }).join('');
                bindAudioCards(voiceList, 'siwes', { onDetach: function(id) { draftVoiceIds = draftVoiceIds.filter(function(x) { return x !== id; }); refreshVoiceList(); } });
            }
            mountVoiceRecorder(document.getElementById('qr-voice-recorder'), 'siwes', {
                title: 'Daily voice note',
                defaultPrefix: 'Daily record',
                onSaved: function(voice) { if (voice && voice.id && draftVoiceIds.indexOf(voice.id) === -1) draftVoiceIds.push(voice.id); refreshVoiceList(); },
            });
            refreshVoiceList();
            const cancel = document.getElementById('qr-cancel-edit');
            if (cancel) cancel.addEventListener('click', function() { editingDailyId = null; draftVoiceIds = []; renderSiwesDaily(); });
            document.getElementById('quick-daily-form').addEventListener('submit', function(event) {
                event.preventDefault();
                const value = document.getElementById('qr-note').value.trim();
                if (!value) { toast('Write your daily activity before saving.', 'error'); return; }
                const payload = {
                    id: editing ? editing.id : uid('dr'),
                    entryType: 'quick',
                    date: recordDate,
                    dayOfWeek: getWeekdayName(recordDate),
                    title: value.split(/[\n.!?]/)[0].trim().slice(0, 72) || 'Daily activity',
                    description: value,
                    status: 'Completed',
                    voiceNoteIds: draftVoiceIds.slice(),
                    attachments: editing && Array.isArray(editing.attachments) ? editing.attachments.slice() : [],
                };
                if (editing) Object.assign(editing, payload); else state.data.siwes.dailyRecords.unshift(payload);
                editingDailyId = null;
                draftVoiceIds = [];
                saveAndRefresh();
                toast('Daily record saved.', 'success');
            });
            main.querySelectorAll('[data-dr-audio]').forEach(function(el) { bindAudioCards(el, 'siwes', {}); });
            main.querySelectorAll('[data-edit-dr]').forEach(function(button) { button.addEventListener('click', function() { editingDailyId = button.getAttribute('data-edit-dr'); renderSiwesDaily(); }); });
            main.querySelectorAll('[data-del-dr]').forEach(function(button) { button.addEventListener('click', function() { const id = button.getAttribute('data-del-dr'); confirmAction('Delete daily record?', 'This removes the saved daily entry. Any separately saved voice notes remain in your voice library.', 'Delete record', function() { state.data.siwes.dailyRecords = state.data.siwes.dailyRecords.filter(function(item) { return item.id !== id; }); saveAndRefresh(); toast('Daily record deleted.', 'success'); }); }); });
        }       /* ----------------------------------------------------------------------
           4. Weekly Working-Day LOGBOOK Editor (Dynamic Configured Days)
           ---------------------------------------------------------------------- */
        function addDaysIso(iso, offset) {
            if (!iso) return "";
            const parts = String(iso).split("-").map(Number);
            if (parts.length !== 3 || parts.some(isNaN)) return "";
            const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + offset));
            return dt.toISOString().slice(0, 10);
        }

        function getMondayIso(iso) {
            if (!iso) return todayIso();
            const parts = String(iso).split("-").map(Number);
            if (parts.length !== 3 || parts.some(isNaN)) return todayIso();
            const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
            const day = dt.getUTCDay(); // 0=Sun..6=Sat
            const diff = day === 0 ? -6 : 1 - day;
            dt.setUTCDate(dt.getUTCDate() + diff);
            return dt.toISOString().slice(0, 10);
        }

        function computeWeekWorkingSlots(weekStartIso, configuredDays) {
            const monday = getMondayIso(weekStartIso);
            const dayIndexMap = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };
            return configuredDays.map(function(dayName) {
                const offset = dayIndexMap[dayName];
                return {
                    day: dayName,
                    date: addDaysIso(monday, offset === undefined ? 0 : offset),
                };
            });
        }

        function formatWeekRangeLabel(slots) {
            if (!slots.length) return "";
            const first = slots[0];
            const last = slots[slots.length - 1];
            if (first.date === last.date) return DAY_SHORT_MAP[first.day] + " " + formatDate(first.date);
            return DAY_SHORT_MAP[first.day] + " " + formatDate(first.date) + " – " + DAY_SHORT_MAP[last.day] + " " + formatDate(last.date);
        }

        function buildSummaryFromDayEntries(entriesObj, slots) {
            const lines = [];
            slots.forEach(function(sl) {
                const e = entriesObj && entriesObj[sl.day];
                if (e && e.text && e.text.trim()) {
                    lines.push(sl.day + ": " + e.text.trim());
                }
            });
            return lines.join("\n");
        }

        function buildSiwesLogbookTabsHtml() {
            const siwes = state.data.siwes || {};
            const tabs = [
                { id: 'weekly', label: 'Logbook', count: (siwes.logbook || []).length },
                { id: 'daily', label: 'Quick Daily Record', count: (siwes.dailyRecords || []).length },
                { id: 'voice', label: 'Weekly Summary', count: (siwes.voiceNotes || []).length },
            ];
            return '<div class="lb-tabs" role="tablist" aria-label="Logbook sections">' + tabs.map(function(tab) {
                return '<button type="button" role="tab" aria-selected="' + String(siwesLogbookTab === tab.id) + '" class="lb-tab' + (siwesLogbookTab === tab.id ? ' is-active' : '') + '" data-lb-tab="' + tab.id + '">' + esc(tab.label) + '<span>' + tab.count + '</span></button>';
            }).join('') + '</div>';
        }

        function bindSiwesLogbookTabs() {
            main.querySelectorAll('[data-lb-tab]').forEach(function(button) {
                button.addEventListener('click', function() {
                    const next = button.getAttribute('data-lb-tab');
                    if (next === siwesLogbookTab) return;
                    siwesLogbookTab = next;
                    showLogbookForm = false;
                    editingLogbookId = null;
                    editingDailyId = null;
                    draftVoiceIds = [];
                    renderSiwesLogbook();
                });
            });
        }

        function injectLogbookTabsIntoMain() {
            const stage = main.querySelector(".view-stage");
            if (!stage || stage.querySelector("[data-lb-tab]")) return;
            const wrap = document.createElement("div");
            wrap.innerHTML = buildSiwesLogbookTabsHtml();
            stage.insertBefore(wrap.firstElementChild, stage.firstElementChild);
            bindSiwesLogbookTabs();
        }

        function renderSiwesVoiceTab() {
            setCrumb('Workspace', 'Weekly Summary');
            setQuickAction(null, null);
            const notes = state.data.siwes.voiceNotes || [];
            main.innerHTML = '<div class="view-stage lb-page">' + buildSiwesLogbookTabsHtml() + '<div class="lb-page-head"><div><span class="cmd-eyebrow">SIWES WORKSPACE</span><h1 class="cmd-title">Weekly Summary</h1><p class="cmd-meta">Record and manage voice summaries of your SIWES weeks.</p></div></div><section class="lb-quick-card"><div id="lb-voice-recorder-slot"></div></section><div class="lb-saved-head"><div><h2>Saved voice summaries</h2><p>' + notes.length + ' recording(s)</p></div></div><div class="audio-list" id="lb-voice-list-slot">' + (notes.length ? notes.map(function(note) { return renderAudioCardMarkup(note, {}); }).join('') : '<p class="field-hint">No voice summaries recorded yet.</p>') + '</div></div>';
            bindSiwesLogbookTabs();
            const recorder = document.getElementById('lb-voice-recorder-slot');
            if (recorder) mountVoiceRecorder(recorder, 'siwes', { title: 'Weekly summary voice note', defaultPrefix: 'Weekly summary', onSaved: renderSiwesVoiceTab });
            const list = document.getElementById('lb-voice-list-slot');
            if (list && notes.length) bindAudioCards(list, 'siwes', { onChanged: renderSiwesVoiceTab });
        }

        function formatEmailNotifyHint(syncMeta) {
            if (!syncMeta || !syncMeta.emailNotification) return "";
            const en = syncMeta.emailNotification;
            if (en.sent) return " Confirmation email sent.";
            if (en.status === "skipped_duplicate") return "";
            if (en.status === "skipped_no_changes") return "";
            return "";
        }

        function getWeekVoiceNotes(weekRec) {
            if (!weekRec) return [];
            const wn = Number(weekRec.week);
            const linkedIds = Array.isArray(weekRec.voiceNoteIds) ? weekRec.voiceNoteIds : [];
            return (state.data.siwes.voiceNotes || []).filter(function(v) {
                return linkedIds.indexOf(v.id) !== -1 || (v.weekNumber != null && Number(v.weekNumber) === wn);
            });
        }

        function getWeekSavedCloudDiagrams(weekRec) {
            if (!weekRec) return [];
            const wn = Number(weekRec.week);
            const all = Array.isArray(state.data.siwes.savedDiagrams) ? state.data.siwes.savedDiagrams : [];
            return all.filter(function(d) {
                return (d.week_ref && d.week_ref === weekRec.id) || (d.week_number != null && Number(d.week_number) === wn);
            });
        }

        function getWeekActivityTextSummary(weekRec) {
            const parts = [];
            if (weekRec.summary && String(weekRec.summary).trim()) {
                parts.push("Weekly summary: " + String(weekRec.summary).trim());
            }
            const dayKeys = Object.keys(weekRec.dayEntries || {});
            dayKeys.forEach(function(d) {
                const entry = weekRec.dayEntries[d];
                if (entry && entry.text && String(entry.text).trim()) {
                    parts.push(d + ": " + String(entry.text).trim());
                }
            });
            if (weekRec.tools && String(weekRec.tools).trim()) {
                parts.push("Tools/equipment: " + String(weekRec.tools).trim());
            }
            if (weekRec.challenges && String(weekRec.challenges).trim()) {
                parts.push("Challenges: " + String(weekRec.challenges).trim());
            }
            // Include matching standalone dailyRecords for this week
            const setup = state.serviceSetup.siwes || {};
            const wStart = weekRec.weekStart || (setup.startDate ? getMondayIso(addDaysIso(setup.startDate, ((Number(weekRec.week) || 1) - 1) * 7)) : "");
            if (wStart && parseStrictIsoDate(wStart)) {
                const wEnd = addDaysIso(wStart, 6);
                (state.data.siwes.dailyRecords || []).forEach(function(dr) {
                    if (dr.date >= wStart && dr.date <= wEnd) {
                        const line = [dr.dayOfWeek || dr.date, dr.title, dr.description].filter(Boolean).join(" — ");
                        if (line) parts.push("Daily record: " + line);
                    }
                });
            }
            return parts.join("\n");
        }

        function mountWeeklyVoiceSection(container, weekRec, onChanged) {
            if (!container || !weekRec) return;
            const notes = getWeekVoiceNotes(weekRec);
            container.innerHTML =
                '<div class="weekly-voice-section">' +
                '<div class="weekly-section-head">' +
                '<div><span class="summary-label" style="margin:0;">Weekly Voice Notes</span>' +
                '<p class="field-hint" style="margin:0.15rem 0 0;">Record or upload audio notes tied directly to Week ' + esc(weekRec.week) + '. Raw audio is kept private and excluded from PDF exports.</p></div>' +
                '<span class="diag-badge diag-badge--neutral">' + notes.length + ' ' + (notes.length === 1 ? "note" : "notes") + '</span>' +
                '</div>' +
                '<div data-wk-rec-slot></div>' +
                (notes.length ?
                    '<div class="audio-list" style="margin-top:0.65rem;" data-wk-audio-list>' +
                    notes.map(function(v) { return renderAudioCardMarkup(v, false); }).join("") +
                    '</div>' :
                    '<p class="field-hint" style="margin:0.5rem 0 0;">No voice notes recorded for Week ' + esc(weekRec.week) + ' yet.</p>') +
                '</div>';

            const recSlot = container.querySelector("[data-wk-rec-slot]");
            if (recSlot) {
                mountVoiceRecorder(recSlot, "siwes", {
                    title: "Week " + weekRec.week + " voice note",
                    weekNumber: Number(weekRec.week) || 1,
                    defaultPrefix: "Week " + weekRec.week + " note",
                    allowUpload: true,
                    onSaved: function(vn) {
                        if (vn && vn.id) {
                            weekRec.voiceNoteIds = Array.isArray(weekRec.voiceNoteIds) ? weekRec.voiceNoteIds : [];
                            if (weekRec.voiceNoteIds.indexOf(vn.id) === -1) weekRec.voiceNoteIds.push(vn.id);
                            writeState(state);
                            scheduleCloudWorkspaceSync();
                        }
                        if (typeof onChanged === "function") onChanged();
                    },
                });
            }
            const listSlot = container.querySelector("[data-wk-audio-list]");
            if (listSlot && notes.length) {
                bindAudioCards(listSlot, "siwes", {
                    weekNumber: Number(weekRec.week) || 1,
                    onChanged: function() {
                        if (typeof onChanged === "function") onChanged();
                    },
                });
            }
        }

        function mountWeeklyDiagramSuggestionsSection(container, weekRec, onChanged) {
            if (!container || !weekRec) return;
            const wkId = weekRec.id;
            const fingerprint = computeWeekActivityFingerprint(weekRec);
            const activityText = getWeekActivityTextSummary(weekRec);
            const hasActivities = activityText.trim().length > 0;
            const savedDiagrams = getWeekSavedCloudDiagrams(weekRec);
            const hasLegacyDiag = Boolean(weekRec.diagram && weekRec.diagram.enabled);

            const cache = weekDiagramSuggestionsCache[wkId] || { fingerprint: "", loading: false, error: "", suggestions: [] };
            const isStale = Boolean(cache.suggestions.length && cache.fingerprint && cache.fingerprint !== fingerprint);

            function renderSection() {
                const acad = state.academic || {};
                const setup = state.serviceSetup.siwes || {};
                const curCache = weekDiagramSuggestionsCache[wkId] || { fingerprint: "", loading: false, error: "", suggestions: [] };
                const staleNow = Boolean(curCache.suggestions.length && curCache.fingerprint && curCache.fingerprint !== computeWeekActivityFingerprint(weekRec));
                const cloudSaved = getWeekSavedCloudDiagrams(weekRec);

                container.innerHTML =
                    '<div class="weekly-diag-section">' +
                    '<div class="weekly-section-head">' +
                    '<div><span class="summary-label" style="margin:0;">Technical Diagram Suggestions (Week ' + esc(weekRec.week) + ')</span>' +
                    '<p class="field-hint" style="margin:0.15rem 0 0;">Grounded in your actual saved Week ' + esc(weekRec.week) + ' activities' + (acad.department ? ", " + esc(acad.department) : "") + (setup.orgName ? ", " + esc(setup.orgName) : "") + '.</p></div>' +
                    '<button type="button" class="btn btn-ai-subtle btn-sm" data-wk-diag-gen' + (curCache.loading || !hasActivities ? " disabled" : "") + '>' +
                    (curCache.loading ? "Analysing Week " + esc(weekRec.week) + "..." : (curCache.suggestions.length ? "Refresh suggestions" : "Suggest diagrams with AI")) +
                    '</button></div>' +
                    (!hasActivities ?
                        '<div class="notice notice--info" style="margin-top:0.55rem;">Record at least one daily activity or weekly summary for Week ' + esc(weekRec.week) + ' before generating diagram suggestions.</div>' :
                        "") +
                    (staleNow ?
                        '<div class="notice notice--warn" style="margin-top:0.55rem;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;"><span>Week ' + esc(weekRec.week) + ' activities changed since these suggestions were generated.</span><button type="button" class="btn btn-secondary btn-sm" data-wk-diag-gen>Regenerate</button></div>' :
                        "") +
                    (curCache.error ?
                        '<div class="notice notice--error" style="margin-top:0.55rem;">' + esc(curCache.error) + '</div>' :
                        "") +
                    (curCache.loading ?
                        '<div class="ai-stream-status" style="margin-top:0.65rem;"><span class="save-status-dot"></span><span>Generating contextual technical diagrams for Week ' + esc(weekRec.week) + '...</span></div>' :
                        "") +
                    (curCache.suggestions.length ?
                        '<div class="diag-suggestions-grid">' +
                        curCache.suggestions.map(function(sug, idx) {
                            const svg = buildCustomDiagramSvg(sug.spec);
                            return (
                                '<div class="diag-suggestion-card" data-sug-idx="' + idx + '">' +
                                '<div class="diag-card-top">' +
                                '<span class="diag-badge diag-badge--unsaved">Suggestion · not saved</span>' +
                                '<span class="field-hint" style="margin:0;">' + esc(sug.category) + '</span>' +
                                '</div>' +
                                '<div class="siwes-diagram-canvas diag-preview-compact">' + svg + '</div>' +
                                '<div class="field"><label class="field-label">Title</label><input class="input" type="text" data-sug-title="' + idx + '" value="' + esc(sug.title) + '" /></div>' +
                                '<div class="field"><label class="field-label">Caption</label><input class="input" type="text" data-sug-cap="' + idx + '" value="' + esc(sug.spec.caption || "") + '" /></div>' +
                                (sug.relevantActivity ? '<p class="field-hint" style="margin:0;"><strong>Activity:</strong> ' + esc(sug.relevantActivity) + '</p>' : "") +
                                (sug.whyRelevant ? '<p class="field-hint" style="margin:0;"><strong>Why relevant:</strong> ' + esc(sug.whyRelevant) + '</p>' : "") +
                                '<div class="diag-card-actions">' +
                                '<button type="button" class="btn btn-primary btn-sm" data-sug-save="' + idx + '">Save to Week ' + esc(weekRec.week) + '</button>' +
                                '<button type="button" class="btn btn-secondary btn-sm" data-sug-dl="' + idx + '">Download SVG</button>' +
                                '<button type="button" class="btn btn-secondary btn-sm" data-sug-dismiss="' + idx + '">Dismiss</button>' +
                                '</div></div>'
                            );
                        }).join("") +
                        '</div>' :
                        "") +
                    (cloudSaved.length ?
                        '<div style="margin-top:0.85rem;"><span class="summary-label" style="margin-bottom:0.45rem;">Saved diagrams for Week ' + esc(weekRec.week) + '</span>' +
                        '<div class="diag-suggestions-grid">' +
                        cloudSaved.map(function(d) {
                            const svg = d.spec && Array.isArray(d.spec.nodes) && d.spec.nodes.length ?
                                buildCustomDiagramSvg(d.spec) :
                                "";
                            return (
                                '<div class="diag-saved-card">' +
                                '<div class="diag-card-top">' +
                                '<span class="diag-badge diag-badge--saved">Saved</span>' +
                                '<label class="siwes-switch" style="margin:0;font-size:0.78rem;"><input type="checkbox" data-sd-pdf="' + esc(d.id) + '"' + (d.include_in_pdf !== false ? " checked" : "") + ' /><span>Include in PDF</span></label>' +
                                '</div>' +
                                (svg ? '<div class="siwes-diagram-canvas diag-preview-compact">' + svg + '</div>' : "") +
                                '<p class="entry-title" style="margin:0;">' + esc(d.title || "Saved diagram") + '</p>' +
                                (d.caption ? '<p class="field-hint" style="margin:0;">' + esc(d.caption) + '</p>' : "") +
                                '<div class="diag-card-actions">' +
                                (svg ? '<button type="button" class="btn btn-secondary btn-sm" data-sd-dl="' + esc(d.id) + '">Download SVG</button>' : "") +
                                '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--coral-700);" data-sd-del="' + esc(d.id) + '">Remove</button>' +
                                '</div></div>'
                            );
                        }).join("") +
                        '</div></div>' :
                        (!hasLegacyDiag && !curCache.suggestions.length ?
                            '<p class="field-hint" style="margin:0.5rem 0 0;">No saved diagrams for Week ' + esc(weekRec.week) + ' yet.</p>' :
                            "")) +
                    '</div>';

                container.querySelectorAll("[data-wk-diag-gen]").forEach(function(btn) {
                    btn.addEventListener("click", async function() {
                        if (!hasActivities) return;
                        const fp = computeWeekActivityFingerprint(weekRec);
                        weekDiagramSuggestionsCache[wkId] = { fingerprint: fp, loading: true, error: "", suggestions: [] };
                        renderSection();
                        let raw = "";
                        const prompt = [
                            "Suggest 2 to 3 clean black-and-white ITF-style technical diagrams directly grounded in the following Week " + weekRec.week + " SIWES logbook record.",
                            "Student department: " + (acad.department || "Not specified"),
                            "Host organisation: " + (setup.orgName || "Not specified"),
                            "Assigned unit: " + (setup.unit || "Not specified"),
                            "",
                            "Recorded Week " + weekRec.week + " activities:",
                            activityText.slice(0, 3500),
                            "",
                            "Return ONLY a fenced ```diagram-suggestions JSON block matching the schema with accurate labels directly reflecting the recorded work.",
                        ].join("\n");
                        await streamKolevoAi({
                            mode: "diagram_suggest",
                            prompt: prompt,
                            onDelta: function(chunk) { raw += chunk; },
                            onError: function(msg) {
                                weekDiagramSuggestionsCache[wkId] = {
                                    fingerprint: fp,
                                    loading: false,
                                    error: msg || "Could not generate diagram suggestions.",
                                    suggestions: [],
                                };
                                renderSection();
                            },
                            onDone: function() {
                                const parsed = extractDiagramSuggestions(raw);
                                if (!parsed.length) {
                                    weekDiagramSuggestionsCache[wkId] = {
                                        fingerprint: fp,
                                        loading: false,
                                        error: "The AI response did not include a structured diagram suggestion. Try adding more detail to this week's activities and retry.",
                                        suggestions: [],
                                    };
                                } else {
                                    weekDiagramSuggestionsCache[wkId] = {
                                        fingerprint: fp,
                                        loading: false,
                                        error: "",
                                        suggestions: parsed,
                                    };
                                }
                                renderSection();
                            },
                        });
                    });
                });

                container.querySelectorAll("[data-sug-title]").forEach(function(inp) {
                    inp.addEventListener("input", function() {
                        const i = Number(inp.getAttribute("data-sug-title"));
                        const c = weekDiagramSuggestionsCache[wkId];
                        if (c && c.suggestions[i]) {
                            c.suggestions[i].title = inp.value;
                            c.suggestions[i].spec.title = inp.value;
                        }
                    });
                });
                container.querySelectorAll("[data-sug-cap]").forEach(function(inp) {
                    inp.addEventListener("input", function() {
                        const i = Number(inp.getAttribute("data-sug-cap"));
                        const c = weekDiagramSuggestionsCache[wkId];
                        if (c && c.suggestions[i]) {
                            c.suggestions[i].spec.caption = inp.value;
                        }
                    });
                });
                container.querySelectorAll("[data-sug-dl]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        const i = Number(btn.getAttribute("data-sug-dl"));
                        const c = weekDiagramSuggestionsCache[wkId];
                        if (!c || !c.suggestions[i]) return;
                        const svg = buildCustomDiagramSvg(c.suggestions[i].spec);
                        downloadSvgString(svg, "siwes-week-" + weekRec.week + "-suggestion-" + (i + 1) + ".svg");
                    });
                });
                container.querySelectorAll("[data-sug-dismiss]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        const i = Number(btn.getAttribute("data-sug-dismiss"));
                        const c = weekDiagramSuggestionsCache[wkId];
                        if (!c || !c.suggestions[i]) return;
                        c.suggestions.splice(i, 1);
                        renderSection();
                    });
                });
                container.querySelectorAll("[data-sug-save]").forEach(function(btn) {
                    btn.addEventListener("click", async function() {
                        const i = Number(btn.getAttribute("data-sug-save"));
                        const c = weekDiagramSuggestionsCache[wkId];
                        if (!c || !c.suggestions[i]) return;
                        const sug = c.suggestions[i];
                        const svg = buildCustomDiagramSvg(sug.spec);
                        window.KOLEVO_UI.setButtonLoading(btn, true);
                        try {
                            if (authUser && !state.isSample) {
                                const saveRes = await saveDiagramToCloud({
                                    service: "siwes",
                                    weekNumber: Number(weekRec.week) || 1,
                                    weekRef: weekRec.id,
                                    diagramType: sug.spec.template || "flowchart",
                                    title: String(sug.title || "Technical Diagram").trim(),
                                    caption: String(sug.spec.caption || "").trim(),
                                    relevantActivity: sug.relevantActivity || "",
                                    rationale: sug.whyRelevant || "",
                                    departmentContext: (state.academic && state.academic.department) || "",
                                    spec: sug.spec,
                                    svgContent: svg,
                                    includeInPdf: true,
                                });
                                if (!saveRes.ok) {
                                    toast(saveRes.error || "Could not save diagram to cloud storage.", "error");
                                    return;
                                }
                                ensureSiwesMeta();
                                state.data.siwes.savedDiagrams = Array.isArray(state.data.siwes.savedDiagrams) ? state.data.siwes.savedDiagrams : [];
                                state.data.siwes.savedDiagrams.unshift(saveRes.diagram);
                            } else {
                                // Local-only preview mode fallback
                                ensureSiwesMeta();
                                state.data.siwes.savedDiagrams = Array.isArray(state.data.siwes.savedDiagrams) ? state.data.siwes.savedDiagrams : [];
                                state.data.siwes.savedDiagrams.unshift({
                                    id: uid("diag"),
                                    service: "siwes",
                                    week_number: Number(weekRec.week) || 1,
                                    week_ref: weekRec.id,
                                    diagram_type: sug.spec.template || "flowchart",
                                    title: String(sug.title || "Technical Diagram").trim(),
                                    caption: String(sug.spec.caption || "").trim(),
                                    spec: sug.spec,
                                    include_in_pdf: true,
                                    localOnly: true,
                                });
                            }
                            c.suggestions.splice(i, 1);
                            writeState(state);
                            scheduleCloudWorkspaceSync();
                            toast("Diagram saved to Week " + weekRec.week + ".", "success");
                            if (typeof onChanged === "function") onChanged();
                            else renderSection();
                        } finally {
                            window.KOLEVO_UI.setButtonLoading(btn, false);
                        }
                    });
                });

                container.querySelectorAll("[data-sd-dl]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        const id = btn.getAttribute("data-sd-dl");
                        const d = (state.data.siwes.savedDiagrams || []).find(function(x) { return x.id === id; });
                        if (!d || !d.spec) return;
                        downloadSvgString(buildCustomDiagramSvg(d.spec), "siwes-week-" + weekRec.week + "-" + (d.title || "diagram").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg");
                    });
                });
                container.querySelectorAll("[data-sd-pdf]").forEach(function(cb) {
                    cb.addEventListener("change", async function() {
                        const id = cb.getAttribute("data-sd-pdf");
                        const d = (state.data.siwes.savedDiagrams || []).find(function(x) { return x.id === id; });
                        if (!d) return;
                        d.include_in_pdf = cb.checked;
                        if (authUser && !d.localOnly) {
                            const token = await getAuthBearerToken();
                            if (token) {
                                await fetch("./api/diagrams/" + encodeURIComponent(id), {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
                                    body: JSON.stringify({ includeInPdf: cb.checked }),
                                }).catch(function() { /* non-fatal */ });
                            }
                        }
                        writeState(state);
                        toast(cb.checked ? "Diagram included in PDF exports." : "Diagram excluded from PDF exports.", "success");
                    });
                });
                container.querySelectorAll("[data-sd-del]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        const id = btn.getAttribute("data-sd-del");
                        const d = (state.data.siwes.savedDiagrams || []).find(function(x) { return x.id === id; });
                        if (!d) return;
                        confirmAction("Remove saved diagram?", 'Delete "' + (d.title || "this diagram") + '" from Week ' + weekRec.week + '?', "Remove", async function() {
                            if (authUser && !d.localOnly) {
                                const delRes = await deleteCloudDiagram(id);
                                if (!delRes.ok) {
                                    toast(delRes.error || "Could not delete diagram from storage.", "error");
                                    return;
                                }
                            }
                            state.data.siwes.savedDiagrams = (state.data.siwes.savedDiagrams || []).filter(function(x) { return x.id !== id; });
                            writeState(state);
                            toast("Saved diagram removed.");
                            if (typeof onChanged === "function") onChanged();
                            else renderSection();
                        });
                    });
                });
            }

            renderSection();
            void isStale;
        }

        function renderSiwesDiagramsTab() {
            setCrumb("SIWES", "Logbook · Technical Diagrams");
            setQuickAction("Create with KOLEVO AI", function() {
                aiState.mode = "diagram";
                navigate("siwes-ai");
            });
            const weeksWithDiag = (state.data.siwes.logbook || [])
                .filter(function(w) { return Boolean(w.diagram && w.diagram.enabled); })
                .sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });
            const cloudDiagrams = Array.isArray(state.data.siwes.savedDiagrams) ? state.data.siwes.savedDiagrams : [];
            const totalCount = weeksWithDiag.length + cloudDiagrams.length;

            main.innerHTML =
                '<div class="view-stage">' +
                buildSiwesLogbookTabsHtml() +
                '<div class="cmd-header" style="padding-bottom: 1rem; margin-bottom: 1rem;">' +
                '<div><span class="cmd-eyebrow">Logbook</span><h1 class="cmd-title">Technical Diagrams</h1>' +
                '<p class="cmd-meta">Saved black-and-white ITF-style schematics attached to your weekly logbook records. Unsaved AI suggestions never appear here.</p></div>' +
                '<div class="module-actions"><button class="btn btn-ai btn-sm" type="button" id="lb-diag-open-ai">' + ICONS.sparkles + ' Open Diagram Studio</button></div></div>' +
                (totalCount ?
                    '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1rem;">' +
                    cloudDiagrams.map(function(d) {
                        const svgStr = d.spec && Array.isArray(d.spec.nodes) && d.spec.nodes.length ? buildCustomDiagramSvg(d.spec) : "";
                        return '<article class="cmd-card">' +
                            '<div class="cmd-card-head"><h2 class="cmd-card-title">' + (d.week_number ? "Week " + esc(d.week_number) + " · " : "") + esc(d.title || "Technical Diagram") + '</h2><span class="diag-badge diag-badge--saved">Saved</span></div>' +
                            '<div class="cmd-card-body">' +
                            (svgStr ? '<div class="ai-diagram-preview">' + svgStr + '</div>' : "") +
                            (d.caption ? '<p class="field-hint" style="margin-bottom: 0.65rem;">' + esc(d.caption) + '</p>' : "") +
                            '<div style="display: flex; flex-wrap: wrap; gap: 0.45rem;">' +
                            (svgStr ? '<button class="btn btn-secondary btn-sm" type="button" data-sd-tab-dl="' + esc(d.id) + '">Download SVG</button>' : "") +
                            '<button class="btn btn-secondary btn-sm" style="color:var(--coral-700);" type="button" data-sd-tab-del="' + esc(d.id) + '">Remove</button>' +
                            '</div></div></article>';
                    }).join("") +
                    weeksWithDiag.map(function(w) {
                        const svgStr = (w.diagram && w.diagram.customSpec) ?
                            buildCustomDiagramSvg(w.diagram.customSpec) :
                            buildBwDiagramSvg(w.diagram);
                        return '<article class="cmd-card">' +
                            '<div class="cmd-card-head"><h2 class="cmd-card-title">Week ' + esc(w.week) + ' · ' + esc(w.diagram.title || "Technical Diagram") + '</h2></div>' +
                            '<div class="cmd-card-body">' +
                            '<div class="ai-diagram-preview">' + svgStr + '</div>' +
                            (w.diagram.caption ? '<p class="field-hint" style="margin-bottom: 0.65rem;">' + esc(w.diagram.caption) + '</p>' : "") +
                            '<div style="display: flex; flex-wrap: wrap; gap: 0.45rem;">' +
                            '<button class="btn btn-secondary btn-sm" type="button" data-dg-tab-dl="' + esc(w.id) + '">Download SVG</button>' +
                            '<button class="btn btn-secondary btn-sm" type="button" data-dg-tab-open="' + esc(w.id) + '">Edit in Week ' + esc(w.week) + '</button>' +
                            '</div></div></article>';
                    }).join("") +
                    '</div>' :
                    '<div class="cmd-card"><div class="cmd-card-body" style="text-align: center; padding: 2.25rem 1.25rem;">' +
                    '<p style="font-weight: 700; color: var(--ink-indigo); margin: 0 0 0.35rem;">No saved technical diagrams yet</p>' +
                    '<p class="field-hint" style="margin: 0 0 1rem;">Expand any week in your Logbook to generate contextual AI diagram suggestions, or launch Diagram Studio.</p>' +
                    '<button class="btn btn-ai btn-sm" type="button" id="lb-diag-empty-ai">' + ICONS.sparkles + ' Launch Diagram Studio</button>' +
                    '</div></div>') +
                '</div>';

            bindSiwesLogbookTabs();
            const openAi = function() {
                aiState.mode = "diagram";
                navigate("siwes-ai");
            };
            const b1 = document.getElementById("lb-diag-open-ai");
            const b2 = document.getElementById("lb-diag-empty-ai");
            if (b1) b1.addEventListener("click", openAi);
            if (b2) b2.addEventListener("click", openAi);
            main.querySelectorAll("[data-sd-tab-dl]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const d = (state.data.siwes.savedDiagrams || []).find(function(x) { return x.id === btn.getAttribute("data-sd-tab-dl"); });
                    if (!d || !d.spec) return;
                    downloadSvgString(buildCustomDiagramSvg(d.spec), "siwes-diagram-" + (d.title || "saved").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg");
                });
            });
            main.querySelectorAll("[data-sd-tab-del]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-sd-tab-del");
                    const d = (state.data.siwes.savedDiagrams || []).find(function(x) { return x.id === id; });
                    if (!d) return;
                    confirmAction("Remove saved diagram?", 'Delete "' + (d.title || "this diagram") + '" permanently?', "Remove", async function() {
                        if (authUser && !d.localOnly) {
                            const delRes = await deleteCloudDiagram(id);
                            if (!delRes.ok) {
                                toast(delRes.error || "Could not delete diagram.", "error");
                                return;
                            }
                        }
                        state.data.siwes.savedDiagrams = (state.data.siwes.savedDiagrams || []).filter(function(x) { return x.id !== id; });
                        writeState(state);
                        renderSiwesDiagramsTab();
                        toast("Saved diagram removed.");
                    });
                });
            });
            main.querySelectorAll("[data-dg-tab-dl]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const rec = state.data.siwes.logbook.find(function(x) { return x.id === btn.getAttribute("data-dg-tab-dl"); });
                    if (!rec || !rec.diagram) return;
                    const svgStr = rec.diagram.customSpec ? buildCustomDiagramSvg(rec.diagram.customSpec) : buildBwDiagramSvg(rec.diagram);
                    downloadSvgString(svgStr, "siwes-week-" + rec.week + "-diagram.svg");
                });
            });
            main.querySelectorAll("[data-dg-tab-open]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const rec = state.data.siwes.logbook.find(function(x) { return x.id === btn.getAttribute("data-dg-tab-open"); });
                    if (!rec) return;
                    siwesLogbookTab = "weekly";
                    editingLogbookId = rec.id;
                    draftAttachments = rec.attachments ? rec.attachments.slice() : [];
                    draftVoiceIds = rec.voiceNoteIds ? rec.voiceNoteIds.slice() : [];
                    showLogbookForm = true;
                    renderSiwesLogbook();
                });
            });
        }

        function renderSiwesLogbook() {
            if (siwesLogbookTab === "daily") {
                renderSiwesDaily();
                injectLogbookTabsIntoMain();
                return;
            }
            if (siwesLogbookTab === "voice") {
                renderSiwesVoiceTab();
                return;
            }
            renderSiwesLogbookWeekly();
            injectLogbookTabsIntoMain();
        }

        function renderSiwesLogbookWeekly() {
            setCrumb("Workspace", "Logbook");
            const setup = state.serviceSetup.siwes || {};
            const configuredDays = normalizeDays(setup.workingDays);
            const workingDays = configuredDays.length ? configuredDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
            const records = (state.data.siwes.logbook || []).slice().sort(function(a, b) { return Number(a.week || 0) - Number(b.week || 0); });
            const maxWeek = records.reduce(function(max, item) { return Math.max(max, Number(item.week) || 0); }, 0);

            function weekStartFor(weekNo) {
                const base = setup.startDate || todayIso();
                return getMondayIso(addDaysIso(base, (Math.max(1, Number(weekNo) || 1) - 1) * 7));
            }
            function slotsFor(weekNo, start) {
                return computeWeekWorkingSlots(start || weekStartFor(weekNo), workingDays);
            }
            function entryText(entry) {
                if (typeof entry === "string") return entry;
                return entry && typeof entry === "object" ? String(entry.text || "") : "";
            }
            function weekStatus(dayEntries, slots) {
                return slots.length && slots.every(function(slot) { return String(dayEntries[slot.day] || "").trim(); }) ? "Completed" : "In progress";
            }
            function cleanRefinedStatement(value) {
                return String(value || "").replace(/^```(?:text|markdown)?\s*/i, "").replace(/\s*```$/, "").replace(/^(?:refined statement|refined entry|here(?:'s| is) the refined statement)\s*:\s*/i, "").trim().split(/\n\s*\n/)[0].trim();
            }

            setQuickAction(showLogbookForm ? "Back to Logbook" : "New weekly entry", function() {
                if (showLogbookForm) {
                    showLogbookForm = false;
                    editingLogbookId = null;
                    draftVoiceIds = [];
                } else {
                    editingLogbookId = null;
                    draftVoiceIds = [];
                    showLogbookForm = true;
                }
                renderSiwesLogbook();
            });

            if (showLogbookForm) {
                const existing = editingLogbookId ? records.find(function(item) { return item.id === editingLogbookId; }) : null;
                const weekNo = existing ? Number(existing.week) : maxWeek + 1;
                const weekStart = existing && existing.weekStart ? existing.weekStart : weekStartFor(weekNo);
                const slots = slotsFor(weekNo, weekStart);
                const savedEntries = existing && existing.dayEntries ? existing.dayEntries : {};
                const dayDraft = {};
                slots.forEach(function(slot) { dayDraft[slot.day] = entryText(savedEntries[slot.day]); });
                let toolsDraft = existing ? String(existing.tools || "") : "";
                let challengesDraft = existing ? String(existing.challenges || "") : "";
                draftVoiceIds = existing && Array.isArray(existing.voiceNoteIds) ? existing.voiceNoteIds.slice() : [];
                const rangeLabel = existing && existing.dateRange ? existing.dateRange : formatWeekRangeLabel(slots);
                const currentStatus = weekStatus(dayDraft, slots);

                main.innerHTML =
                    '<div class="view-stage lb-page">' +
                    '<div class="lb-page-head"><div><span class="cmd-eyebrow">SIWES WORKSPACE</span><h1 class="cmd-title">' + (existing ? 'Edit Week ' + esc(weekNo) : 'New weekly entry') + '</h1><p class="cmd-meta">Document your actual activities for each working day. Your dates are calculated from your placement setup.</p></div><div class="lb-head-actions"><span class="lb-status-pill" id="lb-status-pill">' + esc(currentStatus) + '</span></div></div>' +
                    '<div class="lb-week-meta-grid"><div class="lb-meta-tile"><span>Week</span><strong>' + esc(weekNo) + '</strong></div><div class="lb-meta-tile"><span>Status</span><strong id="lb-status-value">' + esc(currentStatus) + '</strong></div><div class="lb-meta-tile lb-meta-tile--range"><span>Calculated date range</span><strong>' + esc(rangeLabel || 'Set placement dates to calculate') + '</strong></div></div>' +
                    '<form id="lb-simple-form" class="lb-editor">' +
                    '<section class="lb-section"><div class="lb-section-head"><div><h2>Daily activities</h2><p>Write what you actually worked on each day.</p></div><span class="lb-count">' + slots.length + ' working days</span></div>' +
                    '<div class="lb-day-list" id="lb-simple-days">' + slots.map(function(slot) {
                        const value = dayDraft[slot.day] || "";
                        const filled = Boolean(value.trim());
                        return '<article class="lb-day-entry" data-lb-day="' + esc(slot.day) + '"><div class="lb-day-entry-head"><div><strong>' + esc(slot.day) + '</strong><span>' + esc(formatDate(slot.date)) + '</span></div><span class="lb-day-state' + (filled ? ' is-filled' : '') + '" data-lb-day-state="' + esc(slot.day) + '">' + (filled ? 'Recorded' : 'Not recorded') + '</span></div><textarea class="textarea lb-day-text" data-lb-day-text="' + esc(slot.day) + '" rows="3" placeholder="Describe the work you completed or observed on ' + esc(slot.day) + '...">' + esc(value) + '</textarea><div class="lb-day-tools"><button class="btn btn-ai-subtle btn-sm" type="button" data-lb-refine="' + esc(slot.day) + '">Refine with KOLEVO AI</button></div></article>';
                    }).join('') + '</div>' +
                    (slots.length ? '' : '<p class="field-hint">No working days are configured. Monday to Friday are being used for this draft. You can update your placement working days in your account.</p>') +
                    '</section>' +
                    '<section class="lb-section"><div class="lb-section-head"><div><h2>Tools and equipment used</h2><p>Optional details about equipment or systems used during the week.</p></div></div><textarea class="textarea" id="lb-simple-tools" rows="3" placeholder="List tools, equipment or systems used...">' + esc(toolsDraft) + '</textarea></section>' +
                    '<section class="lb-section"><div class="lb-section-head"><div><h2>Challenges encountered</h2><p>Optional notes about difficulties or blockers.</p></div></div><textarea class="textarea" id="lb-simple-challenges" rows="3" placeholder="Describe any challenges encountered...">' + esc(challengesDraft) + '</textarea></section>' +
                    '<section class="lb-section"><div class="lb-section-head"><div><h2>Weekly voice summary</h2><p>Record or upload a voice note summarising your week.</p></div></div><div id="lb-simple-recorder"></div><div class="audio-list" id="lb-simple-voice-list">' + draftVoiceIds.map(function(id) { const note = (state.data.siwes.voiceNotes || []).find(function(v) { return v.id === id; }); return note ? renderAudioCardMarkup(note, {}) : ''; }).join('') + '</div></section>' +
                    '<div class="lb-form-actions"><button class="btn btn-secondary" type="button" id="lb-simple-cancel">Cancel</button><button class="btn btn-primary" type="submit" id="lb-simple-save">Save weekly entry</button></div>' +
                    '</form></div>';

                function refreshStatus() {
                    const status = weekStatus(dayDraft, slots);
                    const value = document.getElementById('lb-status-value');
                    const pill = document.getElementById('lb-status-pill');
                    if (value) value.textContent = status;
                    if (pill) { pill.textContent = status; pill.classList.toggle('is-complete', status === 'Completed'); }
                }
                const dayContainer = document.getElementById('lb-simple-days');
                dayContainer.querySelectorAll('[data-lb-day-text]').forEach(function(field) {
                    field.addEventListener('input', function() {
                        const day = field.getAttribute('data-lb-day-text');
                        dayDraft[day] = field.value;
                        const badge = dayContainer.querySelector('[data-lb-day-state="' + day + '"]');
                        const filled = Boolean(field.value.trim());
                        if (badge) { badge.textContent = filled ? 'Recorded' : 'Not recorded'; badge.classList.toggle('is-filled', filled); }
                        refreshStatus();
                    });
                });
                dayContainer.querySelectorAll('[data-lb-refine]').forEach(function(button) {
                    button.addEventListener('click', function() {
                        const day = button.getAttribute('data-lb-refine');
                        const field = dayContainer.querySelector('[data-lb-day-text="' + day + '"]');
                        if (!field) return;
                        const original = field.value.trim();
                        if (!original) { toast('Enter your actual activity before asking AI to refine it.', 'error'); field.focus(); return; }
                        openAiDrawer({
                            mode: 'logbook',
                            title: day + ' entry refinement',
                            contextLabel: 'Your saved SIWES records are available as context',
                            prefill: 'Refine only the statement below. Preserve every fact. Do not add activities, tools, outcomes, headings, labels, greetings or commentary. Return only one polished statement in plain text.\n\n' + original,
                            onApply: function(result) { const refined = cleanRefinedStatement(result); if (!refined) return; field.value = refined; dayDraft[day] = refined; field.dispatchEvent(new Event('input', { bubbles: true })); },
                        });
                    });
                });

                mountVoiceRecorder(document.getElementById('lb-simple-recorder'), 'siwes', {
                    title: 'Weekly summary voice note',
                    weekNumber: weekNo,
                    defaultPrefix: 'Week ' + weekNo + ' summary',
                    onSaved: function(note) {
                        if (note && note.id && draftVoiceIds.indexOf(note.id) === -1) draftVoiceIds.push(note.id);
                        const list = document.getElementById('lb-simple-voice-list');
                        if (list && note) { list.insertAdjacentHTML('beforeend', renderAudioCardMarkup(note, {})); bindAudioCards(list, 'siwes', {}); }
                    },
                });
                const cancel = document.getElementById('lb-simple-cancel');
                cancel.addEventListener('click', function() { showLogbookForm = false; editingLogbookId = null; draftVoiceIds = []; renderSiwesLogbook(); });
                document.getElementById('lb-simple-form').addEventListener('submit', function(event) {
                    event.preventDefault();
                    const hasActivity = slots.some(function(slot) { return String(dayDraft[slot.day] || '').trim(); });
                    if (!hasActivity) { toast('Add at least one daily activity before saving this week.', 'error'); return; }
                    const dayEntries = {};
                    slots.forEach(function(slot) { dayEntries[slot.day] = { date: slot.date, text: String(dayDraft[slot.day] || '').trim(), voiceNoteIds: [] }; });
                    const summary = buildSummaryFromDayEntries(dayEntries, slots);
                    const payload = {
                        id: existing ? existing.id : uid('lb'),
                        week: weekNo,
                        weekStart: weekStart,
                        dateRange: rangeLabel,
                        status: weekStatus(dayDraft, slots),
                        summary: summary,
                        tools: document.getElementById('lb-simple-tools').value.trim(),
                        skills: existing ? (existing.skills || '') : '',
                        challenges: document.getElementById('lb-simple-challenges').value.trim(),
                        dayEntries: dayEntries,
                        voiceNoteIds: draftVoiceIds.slice(),
                        dailyRecordIds: existing && Array.isArray(existing.dailyRecordIds) ? existing.dailyRecordIds.slice() : [],
                        attachments: existing && Array.isArray(existing.attachments) ? existing.attachments.slice() : [],
                        diagram: existing ? (existing.diagram || null) : null,
                    };
                    if (existing) Object.assign(existing, payload); else state.data.siwes.logbook.push(payload);
                    showLogbookForm = false;
                    editingLogbookId = null;
                    draftVoiceIds = [];
                    saveAndRefresh();
                    toast('Weekly logbook entry saved.', 'success');
                });
                return;
            }

            const q = (searchFilter || '').trim().toLowerCase();
            const filtered = records.filter(function(item) {
                const text = [item.week, item.dateRange, item.summary, item.tools, item.challenges].join(' ').toLowerCase();
                return !q || text.indexOf(q) !== -1;
            });
            const completed = records.filter(function(item) { return item.status === 'Completed'; }).length;
            main.innerHTML =
                '<div class="view-stage lb-page">' +
                '<div class="lb-page-head"><div><span class="cmd-eyebrow">SIWES WORKSPACE</span><h1 class="cmd-title">Logbook</h1><p class="cmd-meta">Your weekly SIWES records, organised by placement week.</p></div><button class="btn btn-primary" type="button" id="lb-new-week">New weekly entry</button></div>' +
                '<div class="lb-overview-strip"><div><strong>' + records.length + '</strong><span>Weeks recorded</span></div><div><strong>' + completed + '</strong><span>Completed weeks</span></div><div><strong>' + (state.data.siwes.voiceNotes || []).length + '</strong><span>Voice summaries</span></div></div>' +
                '<div class="lb-list-toolbar"><label class="lb-search"><span class="sr-only">Search weekly logbook</span><input class="input" id="lb-week-search" type="search" placeholder="Search your weekly records..." value="' + esc(searchFilter || '') + '"></label><span class="field-hint">' + filtered.length + ' of ' + records.length + ' weeks</span></div>' +
                (filtered.length ? '<div class="lb-week-list">' + filtered.map(function(item) {
                    const entries = item.dayEntries || {};
                    const dayRows = Object.keys(entries).map(function(day) { const val = entryText(entries[day]); return val ? '<div class="lb-saved-day"><strong>' + esc(day) + '</strong><p>' + esc(val) + '</p></div>' : ''; }).filter(Boolean).join('');
                    const voiceCount = (item.voiceNoteIds || []).length;
                    return '<article class="lb-week-card"><details class="lb-week-expand"><summary class="lb-week-card-head"><div><span class="lb-week-number">WEEK ' + esc(item.week) + '</span><h2>' + esc(item.dateRange || (item.weekStart ? formatDate(item.weekStart) : 'Date range unavailable')) + '</h2><span class="lb-expand-hint">View daily entries</span></div><div class="lb-week-summary-meta"><span class="lb-status-pill' + (item.status === 'Completed' ? ' is-complete' : '') + '">' + esc(item.status || 'In progress') + '</span><span class="lb-expand-chevron" aria-hidden="true">⌄</span></div></summary>' +
                        '<div class="lb-week-expanded-content">' + (dayRows ? '<div class="lb-saved-days">' + dayRows + '</div>' : (item.summary ? '<p class="lb-week-summary">' + esc(item.summary) + '</p>' : '<p class="field-hint">No daily activities recorded in this week yet.</p>')) +
                        '<div class="lb-week-card-foot"><span>' + (voiceCount ? voiceCount + ' voice summary note(s)' : 'No voice summary') + '</span><div><button class="inline-action" type="button" data-edit-week="' + esc(item.id) + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-delete-week="' + esc(item.id) + '">Delete</button></div></div></div></details></article>';
                }).join('') + '</div>' : renderEmpty(records.length ? 'No matching weekly records' : 'Your Logbook is ready', records.length ? 'Try another search term.' : 'Create your first weekly entry to start documenting your SIWES experience.', records.length ? '' : 'Create weekly entry', 'lb-empty-create')) +
                '</div>';

            document.getElementById('lb-new-week').addEventListener('click', function() { showLogbookForm = true; editingLogbookId = null; draftVoiceIds = []; renderSiwesLogbook(); });
            const emptyCreate = document.getElementById('lb-empty-create');
            if (emptyCreate) emptyCreate.addEventListener('click', function() { showLogbookForm = true; editingLogbookId = null; draftVoiceIds = []; renderSiwesLogbook(); });
            const search = document.getElementById('lb-week-search');
            if (search) search.addEventListener('input', function() { const pos = search.selectionStart || 0; searchFilter = search.value; renderSiwesLogbook(); const next = document.getElementById('lb-week-search'); if (next) { next.focus(); next.setSelectionRange(pos, pos); } });
            main.querySelectorAll('[data-edit-week]').forEach(function(button) { button.addEventListener('click', function() { editingLogbookId = button.getAttribute('data-edit-week'); showLogbookForm = true; renderSiwesLogbook(); }); });
            main.querySelectorAll('[data-delete-week]').forEach(function(button) { button.addEventListener('click', function() { const id = button.getAttribute('data-delete-week'); confirmAction('Delete this weekly record?', 'This removes the weekly logbook entry. Evidence files and voice notes remain in your library.', 'Delete week', function() { state.data.siwes.logbook = state.data.siwes.logbook.filter(function(item) { return item.id !== id; }); saveAndRefresh(); toast('Weekly record deleted.', 'success'); }); }); });
        }

        function renderAcademicSetup() {
            setCrumb("Account", "Academic Setup");
            setQuickAction(null, null);
            const a = state.academic;
            const primaryKey = getPrimaryServiceKey(state.services) || "siwes";
            const showPlacementLink = primaryKey === "siwes" || primaryKey === "swep";

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--indigo"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Academic Setup</h1><p class="view-subtitle">Manage your institution and academic record details.</p></div>' +
                (showPlacementLink ? '<div class="module-actions"><button class="btn btn-secondary btn-sm" type="button" id="ac-open-placement">Placement</button></div>' : "") + '</div>' +
                '<form id="ac-form" style="display: grid; gap: 1.25rem; max-width: 820px;">' +
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Institution &amp; academic record</h2></div><div class="panel-body auth-form">' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="ac-inst">Institution</label>' +
                '<div class="inst-combobox" data-inst-combobox><div class="inst-input-wrap">' +
                '<input class="input inst-search-input" id="ac-inst" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-inst-listbox" value="' + esc(a.institution) + '" placeholder="Search Nigerian institutions or type manually" required />' +
                '<button class="inst-clear-btn" type="button" data-inst-clear aria-label="Clear institution selection" hidden><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>' +
                '</div><div class="inst-dropdown" id="ac-inst-listbox" role="listbox" aria-label="Institution suggestions" hidden></div></div>' +
                "</div>" +
                "</div>" +
                '<div class="form-grid-3">' +
                '<div class="field"><label class="field-label" for="ac-dept">Academic department</label><input class="input" id="ac-dept" type="text" value="' + esc(a.department) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="ac-level">Academic level</label><input class="input" id="ac-level" type="text" value="' + esc(a.level) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="ac-matric">Matriculation / student ID</label><input class="input mono" id="ac-matric" type="text" value="' + esc(a.matricId) + '" required /></div>' +
                "</div></div></section>" +
                '<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem;">' +
                (showPlacementLink ?
                    '<span class="field-hint">Looking for organisation name, assigned unit, supervisor, or working days? Open <strong>Placement</strong>.</span>' :
                    '<span class="field-hint">Selected workspace: <strong>' + esc(SERVICE_META[primaryKey].label) + '</strong></span>') +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;"><span class="save-status" id="ac-save-status" hidden></span><button class="btn btn-primary" type="submit" id="ac-save-btn">Save academic setup</button></div>' +
                "</div></form></div>";

            const openPlBtn = document.getElementById("ac-open-placement");
            if (openPlBtn) openPlBtn.addEventListener("click", function() { navigate("placement"); });
            mountInstitutionCombobox(document.getElementById("ac-inst"), null);

            document.getElementById("ac-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const btn = document.getElementById("ac-save-btn");
                const status = document.getElementById("ac-save-status");
                const nextInst = document.getElementById("ac-inst").value.trim();
                 const nextDept = document.getElementById("ac-dept").value.trim();
                const nextLevel = document.getElementById("ac-level").value.trim();
                const nextMatric = document.getElementById("ac-matric").value.trim();
                if (!nextInst || !nextDept || !nextLevel || !nextMatric) {
                    setSaveStatus(status, "error", "Complete all academic fields.");
                    toast("Complete all academic setup fields before saving.", "error");
                    return;
                }
                const prevAcad = Object.assign({}, state.academic);
                const prevServices = state.services.slice();
                window.KOLEVO_UI.setButtonLoading(btn, true);
                setSaveStatus(status, "saving", "Saving changes...");
                try {
                    state.academic.institution = nextInst;
                    state.academic.department = nextDept;
                    state.academic.level = nextLevel;
                    state.academic.matricId = nextMatric;
                    state.services = [primaryKey];
                    let emailHint = "";
                    if (authUser) {
                        const res = await syncProfileToServer(true);
                        if (!res.ok) {
                            state.academic = prevAcad;
                            state.services = prevServices;
                            setSaveStatus(status, "error", res.error || "Couldn't save. Try again.");
                            toast(res.error || "Couldn't save academic setup. Try again.", "error");
                            return;
                        }
                        emailHint = formatEmailNotifyHint(res.syncMeta);
                    }
                    writeState(state);
                    syncIdentity();
                    renderSidebar();
                    setSaveStatus(status, "saved", (authUser ? "Saved successfully" : "Saved locally in this browser") + emailHint);
                    toast((authUser ? "Academic setup saved." : "Academic setup saved locally.") + emailHint, "success");
                } finally {
                    window.KOLEVO_UI.setButtonLoading(btn, false);
                }
            });
        }

        function openEvidenceModal(key) {
            const isSiwesEv = key === "siwes";
            const weeks = isSiwesEv ?
                (state.data.siwes.logbook || []).slice().sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); }) : [];
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="ev-form">' +
                '<div class="field"><label class="field-label" for="ev-title">Evidence title</label><input class="input" id="ev-title" type="text" required /></div>' +
                '<div class="field"><label class="field-label" for="ev-file">Upload from device' + (authUser ? " (private KOLEVO storage, max 10 MB)" : "") + '</label><input class="input" id="ev-file" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" /><div class="upload-feedback" id="ev-upload-feedback" hidden></div></div>' +
                '<div class="camera-capture-panel"><div class="camera-capture-head"><div><strong>Take a live photo</strong><p class="field-hint">Use your camera to photograph evidence directly into this entry.</p></div><button class="btn btn-secondary btn-sm" type="button" id="ev-camera-start">Open camera</button></div><video id="ev-camera-video" class="camera-preview" autoplay playsinline muted hidden></video><canvas id="ev-camera-canvas" hidden></canvas><div class="camera-capture-actions" id="ev-camera-actions" hidden><button class="btn btn-primary btn-sm" type="button" id="ev-camera-capture">Capture photo</button><button class="btn btn-secondary btn-sm" type="button" id="ev-camera-stop">Stop camera</button></div><p class="field-hint" id="ev-camera-status" role="status"></p><input id="ev-camera-fallback" type="file" accept="image/*" capture="environment" hidden /></div>' +
                (isSiwesEv ?
                    '<div class="field"><label class="field-label" for="ev-week">Link to logbook week (optional)</label><select class="select" id="ev-week"><option value="">Not linked yet</option>' +
                    weeks.map(function(w) { return '<option value="' + esc(w.week) + '">Week ' + esc(w.week) + (w.dateRange ? " · " + esc(w.dateRange) : "") + "</option>"; }).join("") +
                    "</select></div>" :
                    "") +
                '<div class="field"><label class="field-label" for="ev-note">Description</label><input class="input" id="ev-note" type="text" /></div>' +
                '<div class="modal-footer"><button class="btn btn-primary" type="submit" id="ev-save-btn">Save evidence</button></div></form>';
            const modal = openModal({ title: "Attach evidence", content: wrap, onClose: stopEvidenceCamera });
            const fb = wrap.querySelector("#ev-upload-feedback");
            const cameraVideo = wrap.querySelector("#ev-camera-video");
            const cameraCanvas = wrap.querySelector("#ev-camera-canvas");
            const cameraStatus = wrap.querySelector("#ev-camera-status");
            const cameraActions = wrap.querySelector("#ev-camera-actions");
            let evidenceCameraStream = null;
            function stopEvidenceCamera() {
                if (evidenceCameraStream) evidenceCameraStream.getTracks().forEach(function(track) { track.stop(); });
                evidenceCameraStream = null;
                if (cameraVideo) { cameraVideo.pause(); cameraVideo.srcObject = null; cameraVideo.hidden = true; }
                if (cameraActions) cameraActions.hidden = true;
            }
            wrap.querySelector("#ev-camera-start").addEventListener("click", async function() {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    cameraStatus.textContent = "Live camera is unavailable in this browser. Opening your device camera instead.";
                    wrap.querySelector("#ev-camera-fallback").click();
                    return;
                }
                try {
                    stopEvidenceCamera();
                    evidenceCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
                    cameraVideo.srcObject = evidenceCameraStream;
                    cameraVideo.hidden = false;
                    cameraActions.hidden = false;
                    cameraStatus.textContent = "Camera ready. Frame your evidence and capture when ready.";
                    await cameraVideo.play();
                } catch (err) {
                    cameraStatus.textContent = "Camera access was blocked or unavailable. You can still upload a photo from your device.";
                    wrap.querySelector("#ev-camera-fallback").click();
                }
            });
            wrap.querySelector("#ev-camera-stop").addEventListener("click", function() { stopEvidenceCamera(); cameraStatus.textContent = "Camera stopped."; });
            wrap.querySelector("#ev-camera-fallback").addEventListener("change", function(event) {
                const picked = event.target.files && event.target.files[0];
                if (!picked) return;
                const transfer = new DataTransfer();
                transfer.items.add(picked);
                wrap.querySelector("#ev-file").files = transfer.files;
                if (!wrap.querySelector("#ev-title").value.trim()) wrap.querySelector("#ev-title").value = "Camera evidence - " + todayIso();
                cameraStatus.textContent = "Photo selected. Save evidence to upload it.";
            });
            wrap.querySelector("#ev-camera-capture").addEventListener("click", function() {
                if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) { cameraStatus.textContent = "Camera is not ready yet. Try again in a moment."; return; }
                cameraCanvas.width = cameraVideo.videoWidth;
                cameraCanvas.height = cameraVideo.videoHeight;
                const ctx = cameraCanvas.getContext("2d");
                ctx.drawImage(cameraVideo, 0, 0, cameraCanvas.width, cameraCanvas.height);
                cameraCanvas.toBlob(function(blob) {
                    if (!blob) { cameraStatus.textContent = "Could not capture this photo. Try again."; return; }
                    const photo = new File([blob], "kolevo-evidence-" + todayIso() + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
                    const transfer = new DataTransfer();
                    transfer.items.add(photo);
                    wrap.querySelector("#ev-file").files = transfer.files;
                    if (!wrap.querySelector("#ev-title").value.trim()) wrap.querySelector("#ev-title").value = "Camera evidence - " + todayIso();
                    stopEvidenceCamera();
                    cameraStatus.textContent = "Photo captured and attached. Save evidence to upload it.";
                }, "image/jpeg", 0.9);
            });
            wrap.querySelector("#ev-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const file = wrap.querySelector("#ev-file").files[0];
                const saveBtn = wrap.querySelector("#ev-save-btn");
                const weekEl = wrap.querySelector("#ev-week");
                const linkedWeek = weekEl && weekEl.value ? Number(weekEl.value) : null;
                const evTitle = wrap.querySelector("#ev-title").value.trim();
                const evNote = wrap.querySelector("#ev-note").value.trim();

                const commitLocal = function(url, fallbackNote, cloudFile) {
                    const isImg = Boolean((file && (file.type || "").indexOf("image/") === 0) || (cloudFile && String(cloudFile.mime_type || "").indexOf("image/") === 0));
                    const entry = {
                        id: uid("ev"),
                        fileId: cloudFile ? cloudFile.id : undefined,
                        bucketName: cloudFile ? cloudFile.bucket_name : undefined,
                        storagePath: cloudFile ? cloudFile.storage_path : undefined,
                        mimeType: cloudFile ? cloudFile.mime_type : (file ? file.type : ""),
                        cloudBacked: Boolean(cloudFile),
                        signedUrl: cloudFile ? (cloudFile.signedUrl || "") : "",
                        title: evTitle,
                        fileName: file ? file.name : "manual-record.txt",
                        fileSize: file ? formatFileSize(file.size) : "",
                        fileType: isImg ? "image" : (url ? "image" : "document"),
                        linkedWeek: linkedWeek,
                        note: evNote || fallbackNote || "Supporting record",
                        date: todayIso(),
                        previewUrl: cloudFile ? "" : (url || ""),
                    };
                    state.data[key].evidence.unshift(entry);
                    if (!writeState(state) && entry.previewUrl) {
                        entry.previewUrl = "";
                        entry.note = entry.note + " (Preview omitted due to browser storage limit.)";
                        writeState(state);
                        toast("Evidence saved without inline preview due to browser storage limit.", "info");
                    } else {
                        toast(cloudFile ? "Evidence uploaded to cloud storage." : "Evidence saved.", "success");
                    }
                    scheduleCloudWorkspaceSync();
                    stopEvidenceCamera();
                    modal.close();
                    renderView();
                };

                if (file && authUser && !state.isSample) {
                    if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                    showInlineUploadProgress(fb, 10, "Preparing private upload for " + file.name + "...");
                    try {
                        const upRes = await uploadFileToCloudStorage(file, {
                            category: "evidence",
                            service: key,
                            weekNumber: linkedWeek,
                            caption: evTitle || evNote || file.name,
                        }, function(p) {
                            showInlineUploadProgress(fb, p, p < 100 ? "Uploading " + file.name + " (" + p + "%)..." : "Confirming upload...", p === 100 ? "is-success" : "");
                        });
                        if (!upRes.ok || !upRes.file) {
                            showInlineUploadProgress(fb, 100, upRes.error || "Upload failed. Try again.", "is-error");
                            toast(upRes.error || "Could not upload evidence.", "error");
                            return;
                        }
                        commitLocal("", "", upRes.file);
                    } catch (err) {
                        showInlineUploadProgress(fb, 100, (err && err.message) || "Upload failed.", "is-error");
                        toast((err && err.message) || "Could not upload evidence.", "error");
                    } finally {
                        if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                    }
                    return;
                }

                if (file) {
                    if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                    showInlineUploadProgress(fb, 15, "Reading " + file.name + "...");
                    const isImg = (file.type || "").indexOf("image/") === 0;
                    if (isImg) {
                        readFileWithProgress(file, {
                            onProgress: function(p) { showInlineUploadProgress(fb, p, p < 100 ? "Reading image (" + p + "%)..." : "Saving evidence...", p === 100 ? "is-success" : ""); },
                            onDone: function(dataUrl) { commitLocal(dataUrl); },
                            onError: function() {
                                showInlineUploadProgress(fb, 100, "Could not preview image; saving file details instead.", "is-error");
                                if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                                commitLocal("", "File reference saved (preview unavailable in browser).");
                            },
                        });
                    } else {
                        showInlineUploadProgress(fb, 100, "File attached locally (" + formatFileSize(file.size) + ").", "is-success");
                        commitLocal("");
                    }
                } else {
                    commitLocal("");
                }
            });
        }

        function renderEvidence(key) {
            const isSiwes = key === 'siwes';
            setCrumb('Workspace', isSiwes ? 'Evidence Library' : 'Evidence');
            setQuickAction('Add evidence', function() { openEvidenceModal(key); });
            const allItems = (state.data[key] && state.data[key].evidence) || [];
            const query = String(searchFilter || '').trim().toLowerCase();
            const filtered = allItems.filter(function(item) {
                const isImage = item.fileType === 'image' || /^image\//i.test(item.mimeType || '') || Boolean(item.previewUrl);
                if (evidenceFilter === 'image' && !isImage) return false;
                if (evidenceFilter === 'document' && isImage) return false;
                const haystack = [item.title, item.note, item.fileName, item.linkedWeek].join(' ').toLowerCase();
                return !query || haystack.indexOf(query) !== -1;
            }).slice().sort(function(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
            const weeks = isSiwes ? (state.data.siwes.logbook || []).slice().sort(function(a, b) { return Number(a.week || 0) - Number(b.week || 0); }) : [];
            main.innerHTML = '<div class="view-stage ev-page">' +
                '<div class="ev-page-head"><div><span class="cmd-eyebrow">' + (isSiwes ? 'SIWES WORKSPACE' : 'SWEP WORKSPACE') + '</span><h1 class="cmd-title">' + (isSiwes ? 'Evidence Library' : 'Projects & Technical Evidence') + '</h1><p class="cmd-meta">' + (isSiwes ? 'Keep placement photos and documents organised.' : 'Store project files, workshop photos, drawings, measurements and test results.') + '</p></div><button class="btn btn-primary" type="button" id="ev-add-btn">Add evidence</button></div>' +
                '<div class="ev-library-stats"><div><strong>' + allItems.length + '</strong><span>Saved files</span></div><div><strong>' + allItems.filter(function(item) { return item.fileType === 'image' || /^image\//i.test(item.mimeType || '') || Boolean(item.previewUrl); }).length + '</strong><span>Images</span></div><div><strong>' + allItems.filter(function(item) { return item.fileType !== 'image' && !/^image\//i.test(item.mimeType || '') && !item.previewUrl; }).length + '</strong><span>Documents</span></div></div>' +
                '<div class="ev-toolbar"><div class="ev-filters" role="group" aria-label="Filter evidence">' + [['all','All files'],['image','Images'],['document','Documents']].map(function(filter) { return '<button type="button" class="ev-filter-btn' + (evidenceFilter === filter[0] ? ' is-active' : '') + '" data-ev-filter="' + filter[0] + '">' + filter[1] + '</button>'; }).join('') + '</div><input class="input ev-search" id="ev-search" type="search" placeholder="Search files..." value="' + esc(searchFilter || '') + '"></div>' +
                (filtered.length ? '<div class="ev-grid">' + filtered.map(function(item) {
                    const src = item.signedUrl || item.previewUrl || '';
                    const isImage = Boolean(src && (item.fileType === 'image' || /^image\//i.test(item.mimeType || '') || /^data:image\//i.test(src)));
                    const weekControl = isSiwes && weeks.length ? '<label class="ev-week-link"><span>Logbook week</span><select class="select" data-ev-link="' + esc(item.id) + '"><option value="">Choose week</option>' + weeks.map(function(week) { return '<option value="' + esc(week.week) + '"' + (Number(item.linkedWeek) === Number(week.week) ? ' selected' : '') + '>Week ' + esc(week.week) + '</option>'; }).join('') + '</select></label>' : '';
                    return '<article class="ev-card"><div class="ev-preview">' + (isImage ? '<img src="' + esc(src) + '" alt="' + esc(item.title || item.fileName || 'Evidence image') + '" loading="lazy" referrerpolicy="no-referrer">' : '<div class="ev-file-icon">' + ICONS.file + '<span>' + (item.fileName && item.fileName.split('.').pop() ? esc(item.fileName.split('.').pop().toUpperCase().slice(0,5)) : 'FILE') + '</span></div>') + '</div><div class="ev-card-body"><div class="ev-card-title-row"><h2>' + esc(item.title || item.fileName || 'Untitled evidence') + '</h2><span class="ev-type-tag">' + (isImage ? 'Image' : 'Document') + '</span></div><p class="ev-description">' + esc(item.note || 'No description added.') + '</p><p class="ev-file-meta">' + esc(item.fileName || 'Uploaded file') + (item.fileSize ? ' · ' + esc(item.fileSize) : '') + '</p><p class="ev-file-date">' + esc(formatDate(item.date || todayIso())) + (item.cloudBacked ? ' · Private cloud storage' : ' · Local record') + '</p>' + weekControl + '</div><div class="ev-card-actions">' + (item.fileId && authUser ? '<button class="inline-action" type="button" data-open-ev="' + esc(item.id) + '">Download</button>' : '') + '<button class="inline-action inline-action--danger" type="button" data-del-ev="' + esc(item.id) + '">Delete</button></div></article>';
                }).join('') + '</div>' : renderEmpty(allItems.length ? 'No matching files' : 'Your Evidence Library is empty', allItems.length ? 'Try another search or filter.' : 'Upload a document or capture a photo to start building your evidence library.', allItems.length ? '' : 'Add evidence', 'ev-empty-add')) + '</div>';

            document.getElementById('ev-add-btn').addEventListener('click', function() { openEvidenceModal(key); });
            const emptyAdd = document.getElementById('ev-empty-add');
            if (emptyAdd) emptyAdd.addEventListener('click', function() { openEvidenceModal(key); });
            const searchInput = document.getElementById('ev-search');
            if (searchInput) searchInput.addEventListener('input', function() { const pos = searchInput.selectionStart || 0; searchFilter = searchInput.value; renderEvidence(key); const next = document.getElementById('ev-search'); if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_e) {} } });
            main.querySelectorAll('[data-ev-filter]').forEach(function(button) { button.addEventListener('click', function() { evidenceFilter = button.getAttribute('data-ev-filter'); renderEvidence(key); }); });
            main.querySelectorAll('[data-ev-link]').forEach(function(select) { select.addEventListener('change', function() { const item = allItems.find(function(entry) { return entry.id === select.getAttribute('data-ev-link'); }); if (!item) return; item.linkedWeek = select.value ? Number(select.value) : null; writeState(state); scheduleCloudWorkspaceSync(); toast(item.linkedWeek ? 'Evidence linked to Week ' + item.linkedWeek + '.' : 'Evidence week link cleared.', 'success'); renderEvidence(key); }); });
            main.querySelectorAll('[data-open-ev]').forEach(function(button) { button.addEventListener('click', async function() { const item = allItems.find(function(entry) { return entry.id === button.getAttribute('data-open-ev'); }); if (!item || !item.fileId) return; const url = await fetchFreshSignedUrl(item.fileId); if (!url) { toast('Could not retrieve the download link.', 'error'); return; } item.signedUrl = url; const anchor = document.createElement('a'); anchor.href = url; anchor.download = item.fileName || 'evidence'; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; document.body.appendChild(anchor); anchor.click(); anchor.remove(); }); });
            main.querySelectorAll('[data-del-ev]').forEach(function(button) { button.addEventListener('click', function() { const id = button.getAttribute('data-del-ev'); const item = allItems.find(function(entry) { return entry.id === id; }); confirmAction('Delete this evidence?', 'This removes the evidence record' + (item && item.fileId ? ' and its private cloud file' : '') + '.', 'Delete evidence', async function() { if (item && item.fileId && authUser) { const result = await deleteCloudFile(item.fileId); if (!result.ok) { toast(result.error || 'Could not delete the cloud file.', 'error'); return; } } state.data[key].evidence = state.data[key].evidence.filter(function(entry) { return entry.id !== id; }); saveAndRefresh(); toast('Evidence deleted.', 'success'); }); }); });
        }

                function renderPlacementSetup() {
            setCrumb("Account", "Placement");
            setQuickAction(null, null);
            const primaryKey = getPrimaryServiceKey(state.services) || "siwes";
            const activePlacements = (primaryKey === "siwes" || primaryKey === "swep") ? [primaryKey] : [];

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Placement</h1><p class="view-subtitle">Configure your host organisation, assigned workplace department, supervisor, dates, and actual working days.</p></div>' +
                '<div class="module-actions"><button class="btn btn-secondary btn-sm" type="button" id="pl-open-academic">Academic Setup</button></div></div>' +
                (!activePlacements.length ?
                    renderEmpty("No workplace placement required", "Your account is set up for Project Collaboration, which does not use placement dates or working-day logbooks.", "Open My Projects", "pl-empty-btn") :
                    '<form id="pl-form" style="display: grid; gap: 1.25rem; max-width: 820px;">' +
                    activePlacements.map(function(k) {
                        const s = state.serviceSetup[k] || {};
                        const days = normalizeDays(s.workingDays);
                        const isSiwes = k === "siwes";
                        return (
                            '<section class="panel setup-accent-card' + (isSiwes ? "" : " setup-accent-card--mint") + '" style="margin-bottom: 0;">' +
                            '<div class="panel-head"><h2 class="panel-title">' + esc(SERVICE_META[k].label) + '</h2><span class="field-hint">' + (isSiwes ? "Used in logbook & SIWES PDF" : "Used in SWEP overview & PDF") + "</span></div>" +
                            '<div class="panel-body auth-form">' +
                            '<div class="form-grid-2">' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-org">Organisation name</label><input class="input" id="pl-' + k + '-org" type="text" value="' + esc(s.orgName || "") + '" placeholder="Host company or faculty workshop" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-unit">Assigned department / unit</label><input class="input" id="pl-' + k + '-unit" type="text" value="' + esc(s.unit || "") + '" placeholder="Workplace unit (distinct from academic dept.)" /></div>' +
                            "</div>" +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-addr">Organisation address</label><input class="input" id="pl-' + k + '-addr" type="text" value="' + esc(s.orgAddress || "") + '" placeholder="Street, city, state" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-sup">Workplace supervisor</label><input class="input" id="pl-' + k + '-sup" type="text" value="' + esc(s.supervisor || "") + '" placeholder="Full name / title" /></div>' +
                            '<div class="form-grid-2">' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-start">Placement start date</label><input class="input" id="pl-' + k + '-start" type="date" max="2027-12-31" value="' + esc(s.startDate || "") + '" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-end">Expected completion date</label><input class="input" id="pl-' + k + '-end" type="date" max="2027-12-31" value="' + esc(s.endDate || "") + '" /></div>' +
                            "</div>" +
                            '<div class="form-grid-2">' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-rtime">Daily resumption time</label><input class="input" id="pl-' + k + '-rtime" type="time" value="' + esc(s.startTime || "08:00") + '" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-ctime">Daily closing time</label><input class="input" id="pl-' + k + '-ctime" type="time" value="' + esc(s.endTime || "16:30") + '" /></div>' +
                            "</div>" +
                            '<div class="field"><span class="field-label" id="pl-' + k + '-days-label">Working days (' + (days.length ? days.length + " selected" : "select actual days") + ')</span>' +
                            '<div class="days-picker" id="pl-' + k + '-days">' +
                            FULL_WEEKDAYS.map(function(d) {
                                return '<button class="day-btn' + (days.includes(d) ? " is-active" : "") + '" type="button" data-pl-day="' + k + ":" + d + '">' + d + "</button>";
                            }).join("") +
                            "</div><span class=\"field-hint\">Weekly logbook entries display strictly the days you select here.</span></div>" +
                            "</div></section>"
                        );
                    }).join("") +
                    '<div style="display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 0.75rem;"><span class="save-status" id="pl-save-status" hidden></span><button class="btn btn-primary" type="submit" id="pl-save-btn">Save placement</button></div>' +
                    "</form>") +
                "</div>";

            document.getElementById("pl-open-academic").addEventListener("click", function() { navigate("academic"); });
            const eb = document.getElementById("pl-empty-btn");
            if (eb) eb.addEventListener("click", function() { navigate("projects-list"); });

            main.querySelectorAll("[data-pl-day]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const parts = btn.getAttribute("data-pl-day").split(":");
                    const k = parts[0];
                    const day = parts[1];
                    state.serviceSetup[k] = state.serviceSetup[k] || {};
                    state.serviceSetup[k].workingDays = normalizeDays(state.serviceSetup[k].workingDays);
                    const arr = state.serviceSetup[k].workingDays;
                    const idx = arr.indexOf(day);
                    if (idx >= 0) arr.splice(idx, 1);
                    else arr.push(day);
                    arr.sort(function(x, y) { return FULL_WEEKDAYS.indexOf(x) - FULL_WEEKDAYS.indexOf(y); });
                    btn.classList.toggle("is-active", arr.includes(day));
                    const lbl = document.getElementById("pl-" + k + "-days-label");
                    if (lbl) lbl.textContent = "Working days (" + (arr.length ? arr.length + " selected" : "select actual days") + ")";
                });
            });

            const form = document.getElementById("pl-form");
            if (form) {
                form.addEventListener("submit", async function(e) {
                    e.preventDefault();
                    const btn = document.getElementById("pl-save-btn");
                    const status = document.getElementById("pl-save-status");
                    const prevSetup = JSON.parse(JSON.stringify(state.serviceSetup || {}));
                    window.KOLEVO_UI.setButtonLoading(btn, true);
                    setSaveStatus(status, "saving", "Saving changes...");
                    try {
                        for (let i = 0; i < activePlacements.length; i++) {
                            const k = activePlacements[i];
                            const startVal = document.getElementById("pl-" + k + "-start").value;
                            const endVal = document.getElementById("pl-" + k + "-end").value;
                            if ((startVal && startVal > "2027-12-31") || (endVal && endVal > "2027-12-31")) {
                                setSaveStatus(status, "error", "Placement dates are currently limited to 2027.");
                                toast("Choose a placement date on or before 31 December 2027.", "error");
                                return;
                            }
                            if (startVal && endVal && !computeTrainingDuration(startVal, endVal).valid) {
                                setSaveStatus(status, "error", "Completion date must be after start date.");
                                toast("Expected completion date must be on or after the start date.", "error");
                                return;
                            }
                            state.serviceSetup[k] = state.serviceSetup[k] || {};
                            state.serviceSetup[k].orgName = document.getElementById("pl-" + k + "-org").value.trim();
                            state.serviceSetup[k].orgAddress = document.getElementById("pl-" + k + "-addr").value.trim();
                            state.serviceSetup[k].unit = document.getElementById("pl-" + k + "-unit").value.trim();
                            state.serviceSetup[k].supervisor = document.getElementById("pl-" + k + "-sup").value.trim();
                            state.serviceSetup[k].startDate = startVal;
                            state.serviceSetup[k].endDate = endVal;
                            state.serviceSetup[k].startTime = document.getElementById("pl-" + k + "-rtime").value;
                            state.serviceSetup[k].endTime = document.getElementById("pl-" + k + "-ctime").value;
                            state.serviceSetup[k].workingDays = normalizeDays(state.serviceSetup[k].workingDays);
                        }
                        let emailHint = "";
                        if (authUser) {
                            const res = await syncProfileToServer(true);
                            if (!res.ok) {
                                state.serviceSetup = prevSetup;
                                setSaveStatus(status, "error", res.error || "Couldn't save. Try again.");
                                toast(res.error || "Couldn't save placement details. Try again.", "error");
                                return;
                            }
                            emailHint = formatEmailNotifyHint(res.syncMeta);
                        }
                        writeState(state);
                        setSaveStatus(status, "saved", (authUser ? "Saved successfully" : "Saved locally in this browser") + emailHint);
                        toast((authUser ? "Placement saved." : "Placement saved locally.") + emailHint, "success");
                    } finally {
                        window.KOLEVO_UI.setButtonLoading(btn, false);
                    }
                });
            }
        }

        function renderSettings() {
            setCrumb("Account", "Settings");
            setQuickAction(null, null);
            const s = state.settings || {};
            const acctName = state.account.fullName || "Student";
            const primaryKey = getPrimaryServiceKey(state.services) || "siwes";
            const effectiveAvatar = getEffectiveAvatarUrl();
            const avatarMarkup = effectiveAvatar ?
                '<img src="' + esc(effectiveAvatar) + '" alt="' + esc(acctName) + ' profile photo" referrerpolicy="no-referrer" />' :
                esc(getInitials(acctName));

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Settings</h1><p class="view-subtitle">Manage your account details, profile photo, password, and reminder preferences.</p></div></div>' +
                '<div style="display: grid; gap: 1.25rem; max-width: 760px;">' +
                // 1. Personal Info & Profile Photo
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Personal information &amp; profile photo</h2></div><div class="panel-body">' +
                '<div class="settings-photo-row">' +
                '<div class="settings-avatar-lg" id="set-avatar-preview">' + avatarMarkup + "</div>" +
                '<div style="display: grid; gap: 0.45rem;">' +
                '<p class="field-label">Profile photo</p>' +
                '<p class="field-hint">' + ((state.account.hasCustomAvatar || state.account.avatarDataUrl) ? "Using your custom uploaded photo." : (effectiveAvatar ? "Showing your Google account photo. Upload a custom image to override it." : "Choose an image to display beside your name and messages.")) + '</p>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">' +
                '<label class="btn btn-secondary btn-sm" style="cursor: pointer;">Upload photo<input id="set-photo-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden /></label>' +
                ((state.account.hasCustomAvatar || state.account.avatarDataUrl) ? '<button class="btn btn-secondary btn-sm" type="button" id="set-photo-remove" style="color: var(--coral-700);">Remove custom photo</button>' : "") +
                "</div>" +
                '<div class="upload-feedback" id="set-photo-feedback" hidden></div></div></div>' +
                '<form class="auth-form" id="set-profile-form" novalidate>' +
                '<div class="field"><label class="field-label" for="set-name">Full name</label><input class="input" id="set-name" type="text" value="' + esc(state.account.fullName || "") + '" required /></div>' +
                '<div class="field"><label class="field-label" for="set-email">Email address</label><input class="input" id="set-email" type="email" value="' + esc(state.account.email || "") + '"' + (authUser ? " readonly" : " required") + " /></div>" +
                '<div id="set-profile-err" class="field-error" hidden></div>' +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;"><button class="btn btn-primary btn-sm" type="submit" id="set-profile-save">Save personal info</button><span class="save-status" id="set-profile-status" hidden></span></div>' +
                "</form></div></section>" +
                // 2. Change Password
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Change password</h2></div><div class="panel-body">' +
                '<form class="auth-form" id="set-pw-form" novalidate>' +
                (authUser && authUser.providers && authUser.providers.indexOf("email") === -1 ?
                    '<p class="field-hint">Your account currently uses Google sign-in. You can set a password below to enable email/password sign-in too.</p>' :
                    '<div class="field"><label class="field-label" for="set-pw-current">Current password</label><input class="input" id="set-pw-current" type="password" autocomplete="current-password" placeholder="Enter current password" required /></div>') +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="set-pw-new">New password</label><input class="input" id="set-pw-new" type="password" autocomplete="new-password" placeholder="Enter a new password" required /><div class="strength-meter" id="set-pw-strength" data-score="0" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>' +
                '<div class="field"><label class="field-label" for="set-pw-confirm">Confirm new password</label><input class="input" id="set-pw-confirm" type="password" autocomplete="new-password" placeholder="Re-enter new password" required /></div>' +
                "</div>" +
                '<div id="set-pw-err" class="field-error" hidden></div>' +
                '<p class="field-hint">' + (authUser ? "Password updates are saved directly to your account." : "Passwords are never stored in browser storage. Sign in to update credentials.") + "</p>" +
                '<div><button class="btn btn-secondary btn-sm" type="submit" id="set-pw-save">' + (authUser ? "Update password" : "Validate password change") + "</button></div>" +
                "</form></div></section>" +
                // 3. Notifications & Reminder Preferences (only active, wired settings)
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Reminders</h2><span class="save-status" id="set-rem-status" hidden></span></div><div class="panel-body" style="display: grid; gap: 0.25rem;">' +
                '<label class="toggle-row"><span><strong class="field-label" style="display: block;">Show open reminders on Dashboard</strong><span class="field-hint">Displays pending deadlines on your main Dashboard.</span></span><input type="checkbox" id="set-digest"' + (s.reminderDigest !== false ? " checked" : "") + " /></label>" +
                '<div style="padding-top: 0.9rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;">' +
                '<label class="field-label" for="set-lead-days">Default reminder lead time</label>' +
                '<select class="select" id="set-lead-days" style="max-width: 210px;">' + [
                    ["1", "1 day before due"],
                    ["2", "2 days before due"],
                    ["3", "3 days before due"],
                    ["7", "1 week before due"]
                ].map(function(opt) {
                    return '<option value="' + opt[0] + '"' + (String(s.reminderLeadDays || "2") === opt[0] ? " selected" : "") + ">" + opt[1] + "</option>";
                }).join("") +
                "</select></div></div></section>" +
                // 4. Session, Data & Account Management
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Session &amp; account</h2></div><div class="panel-body" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">' +
                '<div><p class="field-label" style="margin-bottom: 0.25rem;">Manage your account session</p><p class="field-hint">Sign out or permanently delete your KOLEVO account and its saved workspace data.</p></div>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="set-signout-btn">Sign out</button>' +
                '<button class="btn btn-primary btn-sm pwa-install-btn" type="button" id="pwa-install-btn">Install to home screen</button>' +
                (authUser ? '<button class="btn btn-secondary btn-sm" type="button" id="request-delete-account">Delete account</button>' : "") +
                "</div></div></section>" +
                "</div></div>";

            // Profile photo handlers
            renderSettingsNavBindings();
            document.getElementById("set-photo-input").addEventListener("change", async function(e) {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const fb = document.getElementById("set-photo-feedback");
                if (file.type && file.type.indexOf("image/") !== 0) {
                    showInlineUploadProgress(fb, 100, "Selected file is not a supported browser image format.", "is-error");
                    toast("Choose an image file that your browser can display.", "error");
                    e.target.value = "";
                    return;
                }
                if (authUser && !state.isSample) {
                    showInlineUploadProgress(fb, 12, "Uploading profile photo...");
                    try {
                        const oldAvatarFileId = state.account.avatarFileId || "";
                        const upRes = await uploadFileToCloudStorage(file, {
                            category: "avatar",
                            service: "account",
                            caption: "Profile photo",
                        }, function(p) {
                            showInlineUploadProgress(fb, p, p < 100 ? "Uploading photo (" + p + "%)..." : "Updating profile...", p === 100 ? "is-success" : "");
                        });
                        if (!upRes.ok || !upRes.file) {
                            showInlineUploadProgress(fb, 100, upRes.error || "Could not upload profile photo.", "is-error");
                            toast(upRes.error || "Could not upload profile photo.", "error");
                            return;
                        }
                        if (oldAvatarFileId && oldAvatarFileId !== upRes.file.id) {
                            deleteCloudFile(oldAvatarFileId).catch(function() { /* non-fatal */ });
                        }
                        state.account.avatarFileId = upRes.file.id;
                        state.account.avatarUrl = upRes.file.signedUrl || "";
                        state.account.avatarDataUrl = "";
                        state.account.hasCustomAvatar = true;
                        writeState(state);
                        syncIdentity();
                        renderSettings();
                        toast("Profile photo updated and synced.", "success");
                    } catch (err) {
                        showInlineUploadProgress(fb, 100, (err && err.message) || "Upload failed.", "is-error");
                        toast((err && err.message) || "Could not upload profile photo.", "error");
                    } finally {
                        e.target.value = "";
                    }
                    return;
                }
                showInlineUploadProgress(fb, 15, "Reading " + file.name + "...");
                readFileWithProgress(file, {
                    onProgress: function(p) {
                        showInlineUploadProgress(fb, p, p < 100 ? "Loading photo (" + p + "%)..." : "Saving photo...", p === 100 ? "is-success" : "");
                    },
                    onDone: function(dataUrl) {
                        const prev = state.account.avatarDataUrl;
                        state.account.avatarDataUrl = dataUrl;
                        if (writeState(state)) {
                            syncIdentity();
                            renderSettings();
                            toast("Profile photo updated.", "success");
                        } else {
                            state.account.avatarDataUrl = prev;
                            showInlineUploadProgress(fb, 100, "Browser storage could not hold this image. Sign in for cloud storage.", "is-error");
                        }
                    },
                    onError: function() {
                        showInlineUploadProgress(fb, 100, "Could not read selected image.", "is-error");
                        toast("Could not read selected image.", "error");
                    },
                });
                e.target.value = "";
            });

            const rmPhotoBtn = document.getElementById("set-photo-remove");
            if (rmPhotoBtn) {
                rmPhotoBtn.addEventListener("click", async function() {
                    if (authUser && state.account.avatarFileId) {
                        const delRes = await deleteCloudFile(state.account.avatarFileId);
                        if (!delRes.ok) {
                            toast(delRes.error || "Could not remove profile photo from storage.", "error");
                            return;
                        }
                    } else if (authUser && state.account.hasCustomAvatar) {
                        const token = await getAuthBearerToken();
                        if (token) {
                            const fRes = await fetch("./api/files?category=avatar", { headers: { Authorization: "Bearer " + token } }).catch(function() { return null; });
                            const fData = fRes && fRes.ok ? await fRes.json().catch(function() { return {}; }) : {};
                            if (Array.isArray(fData.files)) {
                                for (let i = 0; i < fData.files.length; i++) {
                                    await deleteCloudFile(fData.files[i].id).catch(function() { /* ignore */ });
                                }
                            }
                        }
                    }
                    delete state.account.avatarDataUrl;
                    delete state.account.avatarFileId;
                    state.account.hasCustomAvatar = false;
                    state.account.avatarUrl = authUser ? getSafeExternalAvatarUrl(authUser.imageUrl) : "";
                    writeState(state);
                    syncIdentity();
                    renderSettings();
                    toast("Profile photo removed.");
                });
            }

            // Graceful fallback to initials if Google avatar URL fails to load
            const setAvImg = main.querySelector("#set-avatar-preview img");
            if (setAvImg) {
                setAvImg.addEventListener("error", function() {
                    const box = document.getElementById("set-avatar-preview");
                    if (box) box.textContent = getInitials(acctName);
                }, { once: true });
            }

            // Personal info submit (confirmed remote save with rollback on failure)
            document.getElementById("set-profile-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const err = document.getElementById("set-profile-err");
                const status = document.getElementById("set-profile-status");
                err.hidden = true;
                const name = document.getElementById("set-name").value.trim();
                const email = document.getElementById("set-email").value.trim();
                if (name.length < 2) {
                    err.textContent = "Enter your full name (at least 2 characters).";
                    err.hidden = false;
                    return;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    err.textContent = "Enter a valid email address.";
                    err.hidden = false;
                    return;
                }
                const btn = document.getElementById("set-profile-save");
                const prev = { fullName: state.account.fullName, email: state.account.email };
                window.KOLEVO_UI.setButtonLoading(btn, true);
                setSaveStatus(status, "saving", "Saving changes...");
                try {
                    state.account.fullName = name;
                    if (!authUser) state.account.email = email;
                    let emailHint = "";
                    if (authUser) {
                        const res = await syncProfileToServer(true);
                        if (!res.ok) {
                            Object.assign(state.account, prev);
                            setSaveStatus(status, "error", res.error || "Couldn't save. Try again.");
                            toast(res.error || "Couldn't save personal info. Try again.", "error");
                            return;
                        }
                        emailHint = formatEmailNotifyHint(res.syncMeta);
                    }
                    writeState(state);
                    syncIdentity();
                    setSaveStatus(status, "saved", (authUser ? "Saved successfully" : "Saved locally in this browser") + emailHint);
                    toast((authUser ? "Personal information saved." : "Personal information saved locally.") + emailHint, "success");
                } finally {
                    window.KOLEVO_UI.setButtonLoading(btn, false);
                }
            });

            // Change password
            const pwNew = document.getElementById("set-pw-new");
            const pwStrength = document.getElementById("set-pw-strength");
            pwNew.addEventListener("input", function() {
                const pw = pwNew.value;
                let score = 0;
                if (pw.length >= 8) score++;
                if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
                if (/\d/.test(pw)) score++;
                if (/[^A-Za-z0-9]/.test(pw)) score++;
                pwStrength.setAttribute("data-score", String(score));
            });
            document.getElementById("set-pw-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const err = document.getElementById("set-pw-err");
                err.hidden = true;
                const curEl = document.getElementById("set-pw-current");
                const cur = curEl ? curEl.value : "";
                const np = pwNew.value;
                const cf = document.getElementById("set-pw-confirm").value;
                const requireCur = Boolean(curEl);
                if (requireCur && !cur) {
                    err.textContent = "Enter your current password.";
                    err.hidden = false;
                    return;
                }
                if (np !== cf) {
                    err.textContent = "New passwords do not match.";
                    err.hidden = false;
                    return;
                }
                if (requireCur && np === cur) {
                    err.textContent = "New password must differ from current password.";
                    err.hidden = false;
                    return;
                }
                const btn = document.getElementById("set-pw-save");
                window.KOLEVO_UI.setButtonLoading(btn, true);
                if (auth && authUser) {
                    try {
                        await auth.updatePassword({
                            currentPassword: cur,
                            newPassword: np,
                            skipCurrentCheck: !requireCur,
                        });
                        document.getElementById("set-pw-form").reset();
                        pwStrength.setAttribute("data-score", "0");
                        toast("Password updated successfully.", "success");
                    } catch (updateErr) {
                        err.textContent = auth.formatAuthError(updateErr);
                        err.hidden = false;
                    } finally {
                        window.KOLEVO_UI.setButtonLoading(btn, false);
                    }
                    return;
                }
                document.getElementById("set-pw-form").reset();
                pwStrength.setAttribute("data-score", "0");
                window.KOLEVO_UI.setButtonLoading(btn, false);
                toast("Password format validated. Sign in to update credentials.", "success");
            });

            // Reminder preferences (real async sync with rollback on failure)
            state.settings = state.settings || {};
            const remStatus = document.getElementById("set-rem-status");
            const persistSetting = async function(msg, revertFn) {
                setSaveStatus(remStatus, "saving", "Saving changes...");
                if (authUser) {
                    const res = await syncProfileToServer(true);
                    if (!res.ok) {
                        if (typeof revertFn === "function") revertFn();
                        setSaveStatus(remStatus, "error", res.error || "Couldn't save. Try again.");
                        toast(res.error || "Couldn't save reminder preference. Try again.", "error");
                        return;
                    }
                }
                writeState(state);
                setSaveStatus(remStatus, "saved", authUser ? "Saved successfully" : "Saved locally");
                toast(authUser ? msg : msg + " (local browser only)", "success");
            };
            document.getElementById("set-digest").addEventListener("change", function(e) {
                const prev = state.settings.reminderDigest;
                const next = e.target.checked;
                state.settings.reminderDigest = next;
                persistSetting("Reminder display preference saved.", function() {
                    state.settings.reminderDigest = prev;
                    e.target.checked = prev !== false;
                });
            });
            document.getElementById("set-lead-days").addEventListener("change", function(e) {
                const prev = state.settings.reminderLeadDays;
                const next = e.target.value;
                state.settings.reminderLeadDays = next;
                persistSetting("Lead time preference saved.", function() {
                    state.settings.reminderLeadDays = prev;
                    e.target.value = String(prev || "2");
                });
            });

            const deleteRequestBtn = document.getElementById("request-delete-account");
            if (deleteRequestBtn) deleteRequestBtn.addEventListener("click", function() {
                const wrap = document.createElement("div");
                wrap.innerHTML =
                    '<div role="status" style="padding:0.9rem 1rem;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;color:#1d4ed8;margin-bottom:1rem;">' +
                    '<strong style="display:block;margin-bottom:0.3rem;">Awaiting account deletion</strong>' +
                    '<span style="font-size:0.9rem;line-height:1.5;">Your account will be marked for deletion. You will be signed out and cannot sign in again until the platform completes the deletion.</span></div>' +
                    '<p style="font-size:0.9rem;color:var(--ink-body);line-height:1.55;margin-bottom:1rem;">Choose how to contact KOLEVO to confirm your request. Your account is not deleted automatically by this action.</p>' +
                    '<div style="display:grid;gap:0.65rem;">' +
                    '<button class="btn btn-primary" type="button" id="delete-contact-whatsapp">Text me on WhatsApp</button>' +
                    '<button class="btn btn-secondary" type="button" id="delete-contact-email">Email me</button>' +
                    '</div>';
                const modal = openModal({ title: "Request account deletion", content: wrap });

                async function submitDeletionRequest(method, button) {
                    const contactTab = window.open("about:blank", "_blank");
                    if (button) window.KOLEVO_UI.setButtonLoading(button, true);
                    try {
                        const token = await getAuthBearerToken();
                        if (!token) throw new Error("Your session has expired. Sign in again before submitting this request.");
                        const response = await fetch("./api/account/deletion-request", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: "Bearer " + token,
                                Accept: "application/json",
                            },
                            body: JSON.stringify({ contactMethod: method }),
                            cache: "no-store",
                        });
                        const result = await response.json().catch(function() { return {}; });
                        if (!response.ok) throw new Error(result.error || "Could not submit your deletion request.");

                        const fullName = String(state.account.fullName || "KOLEVO user");
                        const email = String(state.account.email || (authUser && authUser.email) || "");
                        const message = "Hello KOLEVO, I have requested permanent deletion of my account.\nName: " + fullName + "\nEmail: " + email;
                        const contactUrl = method === "whatsapp"
                            ? "https://wa.me/2348155887584?text=" + encodeURIComponent(message)
                            : "mailto:poakinosho@gmail.com?subject=" + encodeURIComponent("KOLEVO account deletion request") + "&body=" + encodeURIComponent(message);

                        cleanupMedia();
                        ["siwes", "swep", "projects"].forEach(function(service) {
                            try { localStorage.removeItem(STORAGE_KEY + "_" + service); } catch (_err) {}
                        });
                        try {
                            localStorage.removeItem(STORAGE_KEY);
                            localStorage.removeItem(SESSION_KEY);
                            localStorage.removeItem(ACTIVE_SERVICE_KEY);
                            try { localStorage.removeItem(AI_LOCAL_HISTORY_KEY); } catch (_err) {}
                            sessionStorage.clear();
                            if (window.indexedDB) window.indexedDB.deleteDatabase(AUDIO_DB_NAME);
                        } catch (_err) {}
                        setSessionActive(false, true);
                        if (auth) {
                            try { await auth.signOut({ redirect: false }); } catch (_err) {}
                        }
                        modal.close();
                        if (contactTab) {
                            try { contactTab.location.href = contactUrl; } catch (_err) { window.open(contactUrl, "_blank"); }
                        } else {
                            window.location.href = contactUrl;
                        }
                        window.setTimeout(function() {
                            window.location.replace("./login.html?account=deletion-pending");
                        }, method === "email" ? 900 : 250);
                    } catch (err) {
                        if (contactTab) { try { contactTab.close(); } catch (_err) {} }
                        toast(err && err.message ? err.message : "Could not submit your deletion request.", "error");
                        if (button) window.KOLEVO_UI.setButtonLoading(button, false);
                    }
                }

                wrap.querySelector("#delete-contact-whatsapp").addEventListener("click", function() {
                    submitDeletionRequest("whatsapp", this);
                });
                wrap.querySelector("#delete-contact-email").addEventListener("click", function() {
                    submitDeletionRequest("email", this);
                });
            });

            document.getElementById("set-signout-btn").addEventListener("click", async function() {
                cleanupMedia();
                setSessionActive(false, true);
                if (auth) {
                    try {
                        await auth.signOut({ redirectUrl: "./login.html" });
                        return;
                    } catch (err) {
                        toast(auth.formatAuthError(err), "error");
                        return;
                    }
                }
                window.location.replace("./login.html");
            });
        }

        function renderSettingsNavBindings() {
            const a = document.getElementById("set-go-academic");
            const p = document.getElementById("set-go-placement");
            if (a) a.addEventListener("click", function() { navigate("academic"); });
            if (p) p.addEventListener("click", function() { navigate("placement"); });
        }

        function renderView() {
            document.body.classList.toggle("service-swep-active", currentView.indexOf("swep-") === 0);
            switch (currentView) {
                case "dashboard":
                    return renderDashboard();
                case "siwes-overview":
                    return renderDashboard();
                case "siwes-logbook":
                    return renderSiwesLogbook();
                case "siwes-daily":
                    siwesLogbookTab = "daily";
                    return renderSiwesLogbook();
                case "siwes-voice":
                    siwesLogbookTab = "voice";
                    return renderSiwesLogbook();
                case "siwes-evidence":
                    return renderEvidence("siwes");
                case "siwes-ai":
                    return renderKolevoAI();
                case "siwes-reports":
                    aiState.mode = "report";
                    return renderKolevoAI();
                case "siwes-reminders":
                    return renderDashboard();
                case "swep-overview":
                    return renderServiceOverview("swep");
                case "swep-records":
                    return renderSwepRecords();
                case "swep-activities":
                    return renderSwepRecords();
                case "swep-voice":
                    return renderSwepRecords();
                case "swep-evidence":
                    return renderEvidence("swep");
                case "swep-reports":
                    return renderSwepReportPdf();
                case "swep-ai":
                    aiState.mode = "chat";
                    return renderKolevoAI();
                case "projects-overview":
                    return renderProjectsOverview();
                case "projects-list":
                    return renderProjectsList();
                case "projects-tasks":
                    return renderProjectsTasks();
                case "projects-brainstorm":
                    return renderBrainstormingRoom();
                case "projects-collab":
                    return renderProjectsCollab();
                case "projects-docs":
                    return renderSimpleProjectFeed("documents", "Documents", "Shared outlines, data sheets, and drafts.", "Add document");
                case "projects-meetings":
                    return renderSimpleProjectFeed("meetings", "Meetings & Notes", "Track team check-ins and decisions.", "Add meeting note");
                case "projects-announcements":
                    return renderSimpleProjectFeed("announcements", "Announcements", "Key deadlines and team notices.", "Post announcement");
                case "profile":
                    return renderSettings();
                case "academic":
                    return renderAcademicSetup();
                case "placement":
                    return renderPlacementSetup();
                case "settings":
                    return renderSettings();
                default:
                    return renderDashboard();
            }
        }

        syncIdentity();
        renderSidebar();
        renderView();
    }

    function boot() {
        const page = document.body.getAttribute("data-page");
        if (page === "login") initLoginPage();
        else if (page === "register") initRegisterPage();
        else if (page === "dashboard") initDashboardPage();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
})();
