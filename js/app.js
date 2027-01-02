/* ==========================================================================
   KOLEVO APPLICATION ENGINE — Phase 2 Refinement
   Pure Vanilla JavaScript · HTML5 MediaRecorder + IndexedDB Audio Storage
   Local Demonstration Persistence Only (No Backend / Auth Provider Yet)
   ========================================================================== */

(function() {
    "use strict";

    const STORAGE_KEY = "kolevo_demo_workspace_v2";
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
                    '<span class="inst-option-meta">Enter manually &mdash; choose your institution type below</span>' +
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
        chevronLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
        camera: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
        upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
        download: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
        layoutGrid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
        list: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
        plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
        trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
        copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
        panelLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
        close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        stop: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
        refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
        arrowRight: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
        globe: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        compass: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
        externalLink: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
        layers: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
        activity: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
        toolbox: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="2" y1="13" x2="22" y2="13"/><line x1="12" y1="11" x2="12" y2="15"/></svg>',
        arrowDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
        code: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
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
            const raw = localStorage.getItem(STORAGE_KEY);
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
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (_err) {
            toast("Could not save changes locally (browser storage full).", "error");
            return false;
        }
    }

    function setSessionActive(active) {
        try {
            if (active) {
                localStorage.setItem(SESSION_KEY, "active");
                sessionStorage.removeItem(SESSION_KEY);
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
            institutionType: profile.institution_type,
            department: profile.department,
            level: profile.level,
            matricId: profile.matric_id,
        };
        const primary = getPrimaryServiceKey(profile.services);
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

        const primary = getPrimaryServiceKey(profile.services);
        const hasServiceSelected = Boolean(primary && (settings.serviceSelected === true || String(profile.institution || "").trim()));
        if (!hasServiceSelected) return 2;

        const acad = {
            institution: profile.institution,
            institutionType: profile.institution_type,
            department: profile.department,
            level: profile.level,
            matricId: profile.matric_id,
        };
        if (!isAcademicComplete(acad)) return 3;
        if (!isPlacementComplete(primary, profile.service_setup)) return 4;
        return 5;
    }

    async function routeAuthenticatedUser(auth, remember) {
        setSessionActive(false, remember !== false);
        if (!auth || typeof auth.fetchProfile !== "function") {
            window.location.replace("./register.html?onboarding=1");
            return;
        }
        try {
            const profile = await auth.fetchProfile();
            const resumeStep = getOnboardingResumeStep(profile);
            if (resumeStep === 0) {
                window.location.replace("./app.html");
            } else {
                window.location.replace("./register.html?onboarding=1");
            }
        } catch (_err) {
            // Fall back to dashboard where auth/profile check runs cleanly.
            window.location.replace("./app.html");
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
                attendance: [],
                equipment: [],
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
                    { id: uid("rm"), title: "Submit Week 2 logbook for supervisor signature", due: "2026-03-20", done: false },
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
                username: "aminabello",
                hasPassword: true,
                createdAt: todayIso(),
            },
            academic: {
                institution: "University of Lagos",
                institutionType: "University",
                department: "Electrical & Electronics Engineering",
                level: "400 Level",
                matricId: "ENG/2022/0148",
            },
            services: ["siwes", "swep", "projects"],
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
            alertBox.textContent = message;
            alertBox.hidden = false;
        }

        // Show clear notice when redirected after submitting an account deletion request
        try {
            const loginParams = new URLSearchParams(window.location.search);
            if (loginParams.get("deletion") === "pending" && configNotice) {
                configNotice.textContent =
                    "Your account deletion request is currently being processed. Please contact KOLEVO support if you need assistance.";
                configNotice.hidden = false;
            }
        } catch (_err) {
            // ignore URL parsing errors
        }

        function openRecoveryPasswordModal() {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Choose a new password for your KOLEVO account.</p>' +
                '<form class="modal-form" id="recovery-pw-form">' +
                '<div class="field"><label class="field-label" for="rec-newpw">New password</label><input class="input" id="rec-newpw" type="password" autocomplete="new-password" placeholder="At least 8 characters" required /></div>' +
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
                if (np.length < 8) {
                    errEl.textContent = "New password must be at least 8 characters.";
                    errEl.hidden = false;
                    return;
                }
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
            if (!alertBox) return;
            alertBox.innerHTML = "";
            const text = document.createElement("span");
            text.textContent =
                "Your email address (" +
                email +
                ") has not been verified yet. Check your inbox or ";
            const resendLink = document.createElement("button");
            resendLink.type = "button";
            resendLink.className = "auth-link-btn";
            resendLink.textContent = "resend verification email";
            resendLink.addEventListener("click", async function() {
                resendLink.disabled = true;
                try {
                    await auth.resendEmailVerification(email);
                    toast("Verification email resent to " + email + ".", "success");
                } catch (err) {
                    showLoginError(auth.formatAuthError(err));
                } finally {
                    resendLink.disabled = false;
                }
            });
            const tail = document.createElement("span");
            tail.textContent = ".";
            alertBox.appendChild(text);
            alertBox.appendChild(resendLink);
            alertBox.appendChild(tail);
            alertBox.hidden = false;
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
                    await routeAuthenticatedUser(auth, true);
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
                        await routeAuthenticatedUser(auth, true);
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
                if (auth.isAuthenticated()) {
                    await routeAuthenticatedUser(auth, true);
                    return;
                }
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
                    await routeAuthenticatedUser(auth, true);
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

        forgotBtn.addEventListener("click", function() {
            const wrap = document.createElement("div");
            if (!auth || !auth.isSupabaseConfigured()) {
                wrap.innerHTML =
                    '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Password reset sends a recovery email through Supabase Auth once configured.</p>' +
                    '<div class="notice notice--info">Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to enable password resets.</div>';
                openModal({ title: "Forgot password", content: wrap });
                return;
            }

            wrap.innerHTML =
                '<p style="font-size: 0.9rem; color: var(--ink-body); margin-bottom: 1rem;">Enter your account email. We will send a password reset link (or recovery code if configured in your email template).</p>' +
                '<form class="modal-form" id="forgot-form">' +
                '<div class="field"><label class="field-label" for="fg-email">Email address</label><input class="input" id="fg-email" type="email" placeholder="you@university.edu" required /><span class="field-error" id="fg-err" hidden></span></div>' +
                '<div id="fg-sent-notice" class="notice notice--success" hidden></div>' +
                '<div id="fg-reset-fields" hidden>' +
                '<div class="field"><label class="field-label" for="fg-code">Recovery code (optional, if your email includes one)</label><input class="input mono" id="fg-code" type="text" inputmode="numeric" placeholder="Enter recovery code" /></div>' +
                '<div class="field"><label class="field-label" for="fg-newpw">New password</label><input class="input" id="fg-newpw" type="password" autocomplete="new-password" placeholder="At least 8 characters" /></div>' +
                '</div>' +
                '<div class="modal-footer"><button class="btn btn-primary" id="fg-submit" type="submit">Send reset link</button></div></form>';
            const modal = openModal({ title: "Forgot password", content: wrap });
            let step = "request";
            let resetEmail = "";
            const errEl = wrap.querySelector("#fg-err");
            const sentNotice = wrap.querySelector("#fg-sent-notice");
            const resetFields = wrap.querySelector("#fg-reset-fields");
            const submitEl = wrap.querySelector("#fg-submit");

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
                        if (sentNotice) {
                            sentNotice.textContent =
                                "Reset instructions sent to " +
                                email +
                                ". Click the link in your email to set a new password, or enter the recovery code below if included.";
                            sentNotice.hidden = false;
                        }
                        resetFields.hidden = false;
                        submitEl.textContent = "Update password with code";
                        toast("Password reset email sent to " + email + ".", "success");
                    } else {
                        const code = wrap.querySelector("#fg-code").value.trim();
                        const newPw = wrap.querySelector("#fg-newpw").value;
                        if (!code) {
                            throw new Error("Click the link in your email, or enter the recovery code included in the email.");
                        }
                        const res = await auth.completePasswordReset({ email: resetEmail, code: code, password: newPw });
                        modal.close();
                        if (res.status === "complete") {
                            toast("Password updated. Continuing to KOLEVO.", "success");
                            await routeAuthenticatedUser(auth, true);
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
        const preselect = params.get("service");
        const initialService = preselect && SERVICE_META[preselect] ? preselect : "";

        let registeredEmail = "";
        let authenticatedMode = false;
        let activeUser = null;
        let existingSettings = {};
        let existingServiceSetup = {};

        const draft = {
            step: 1,
            maxReached: 1,
            account: { fullName: "", email: "", username: "", password: "", confirmPassword: "" },
            selectedService: initialService,
            serviceSelected: Boolean(initialService),
            academic: { institution: "", institutionType: "", department: "", level: "", matricId: "" },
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

        const regInstInput = document.getElementById("reg-institution");
        const regInstTypeEl = document.getElementById("reg-inst-type");
        if (regInstInput) {
            mountInstitutionCombobox(regInstInput, regInstTypeEl || null);
        }

        function hydrateDraftFromProfile(user, profile) {
            activeUser = user || activeUser;
            const p = profile && typeof profile === "object" ? profile : {};
            const st = p.settings && typeof p.settings === "object" ? p.settings : {};
            existingSettings = Object.assign({}, existingSettings, st);
            existingServiceSetup = p.service_setup && typeof p.service_setup === "object" ? p.service_setup : {};

            draft.account.fullName = p.full_name || (activeUser && activeUser.fullName) || draft.account.fullName || "";
            draft.account.email = p.email || (activeUser && activeUser.email) || draft.account.email || "";
            draft.account.username = p.username || (activeUser && activeUser.username) || draft.account.username || "";

            const primary = getPrimaryServiceKey(p.services);
            const profileHasExplicitService = Boolean(primary && (st.serviceSelected === true || String(p.institution || "").trim()));
            if (profileHasExplicitService) {
                draft.selectedService = primary;
                draft.serviceSelected = true;
            } else if (initialService && !draft.selectedService) {
                draft.selectedService = initialService;
            }

            draft.academic.institution = p.institution || draft.academic.institution || "";
            draft.academic.institutionType = p.institution_type || draft.academic.institutionType || "";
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
            const instTypeInput = document.getElementById("reg-inst-type");
            const deptInput = document.getElementById("reg-department");
            const levelInput = document.getElementById("reg-level");
            const matricInput = document.getElementById("reg-matric");
            if (instInput) instInput.value = draft.academic.institution;
            if (instTypeInput) instTypeInput.value = draft.academic.institutionType;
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
                full_name: draft.account.fullName || (activeUser && activeUser.fullName) || "",
                username: draft.account.username || (activeUser && activeUser.username) || "",
                services: draft.selectedService ? [draft.selectedService] : ["siwes"],
                settings: mergedSettings,
            };
            if (draft.academic.institution) payload.institution = draft.academic.institution;
            if (draft.academic.institutionType) payload.institution_type = draft.academic.institutionType;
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
                    username: draft.account.username || (activeUser && activeUser.username) || "",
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
            activeUser = user || (auth ? auth.getCurrentUser() : null);
            let profile = null;
            if (auth && typeof auth.fetchProfile === "function") {
                try {
                    profile = await auth.fetchProfile();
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
                '<div class="field"><label class="field-label" for="' + key + '-start">Placement start date</label><input class="input" id="' + key + '-start" type="date" value="' + esc(d.startDate) + '" required /><span class="field-error" data-error-for="' + key + '-start" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-end">Expected completion date</label><input class="input" id="' + key + '-end" type="date" value="' + esc(d.endDate) + '" required /><span class="field-error" data-error-for="' + key + '-end" hidden></span></div>' +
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
                (draft.account.username ? '<div><span class="summary-label">Username</span><span class="summary-value">' + esc(draft.account.username) + "</span></div>" : "") +
                "</div></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Selected service</span><button class="auth-link-btn" type="button" data-edit-step="2">Edit</button></div>' +
                '<p class="summary-value">' + esc(svcMeta.label) + "</p></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Academic profile</span><button class="auth-link-btn" type="button" data-edit-step="3">Edit</button></div>' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Institution</span><span class="summary-value">' + esc(draft.academic.institution) + "</span></div>" +
                '<div><span class="summary-label">Type</span><span class="summary-value">' + esc(draft.academic.institutionType) + "</span></div>" +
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
                const fullNameEl = document.getElementById("reg-fullname");
                const emailEl = document.getElementById("reg-email");
                const userEl = document.getElementById("reg-username");
                const pwEl = document.getElementById("reg-password");
                const confirmEl = document.getElementById("reg-confirm");
                draft.account.fullName = fullNameEl ? fullNameEl.value.trim() : "";
                draft.account.email = emailEl ? emailEl.value.trim() : "";
                draft.account.username = userEl ? userEl.value.trim() : "";
                draft.account.password = pwEl ? pwEl.value : "";
                draft.account.confirmPassword = confirmEl ? confirmEl.value : "";

                if (draft.account.fullName.length < 2) {
                    setError("reg-fullname", "Please enter your full name.");
                    ok = false;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.account.email)) {
                    setError("reg-email", "Enter a valid email address.");
                    ok = false;
                }
                if (userEl && !/^[a-zA-Z0-9._-]{1,32}$/.test(draft.account.username)) {
                    setError("reg-username", "Use letters, numbers, dots, underscores, or hyphens (up to 32 characters).");
                    ok = false;
                }
                if (draft.account.password.length < 8) {
                    setError("reg-password", "Password must be at least 8 characters.");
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
                const instEl = document.getElementById("reg-institution");
                const instTypeEl = document.getElementById("reg-inst-type");
                const deptEl = document.getElementById("reg-department");
                const levelEl = document.getElementById("reg-level");
                const matricEl = document.getElementById("reg-matric");
                draft.academic.institution = instEl ? instEl.value.trim() : "";
                draft.academic.institutionType = instTypeEl ? instTypeEl.value : (draft.academic.institutionType || "");
                draft.academic.department = deptEl ? deptEl.value.trim() : "";
                draft.academic.level = levelEl ? levelEl.value : "";
                draft.academic.matricId = matricEl ? matricEl.value.trim() : "";

                if (!draft.academic.institution) {
                    setError("reg-institution", "Please select or type your institution.");
                    ok = false;
                }
                if (instTypeEl && !draft.academic.institutionType) {
                    setError("reg-inst-type", "Choose your institution type.");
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
                        username: (draft && draft.account && draft.account.username) || "",
                        services: draft.selectedService ? [draft.selectedService] : [],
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
                        await enterAuthenticatedOnboarding(auth.getCurrentUser());
                        return;
                    }
                } catch (err) {
                    showOnboardingError(auth.formatAuthError(err));
                    return;
                }
                if (auth.isAuthenticated()) {
                    setSessionActive(false, true);
                    await enterAuthenticatedOnboarding(auth.getCurrentUser());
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
                        await enterAuthenticatedOnboarding(auth.getCurrentUser());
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
                                "We sent a verification email to " +
                                draft.account.email +
                                ". Click the link in your email or enter the 6-digit code below to continue your setup.";
                        }
                        if (verifyWrap) verifyWrap.hidden = false;
                        if (continueLoginBtn) continueLoginBtn.hidden = false;
                        goToStep(6);
                        return;
                    }
                    if (res.status === "complete") {
                        setSessionActive(false, true);
                        activeUser = auth.getCurrentUser();
                        authenticatedMode = true;
                        // Create initial incomplete profile row so onboarding resumes reliably
                        try {
                            await auth.syncProfile({
                                full_name: draft.account.fullName,
                                services: draft.selectedService ? [draft.selectedService] : ["siwes"],
                                settings: {
                                    onboardingCompleted: false,
                                    serviceSelected: false,
                                    onboardingStep: 2,
                                },
                            });
                        } catch (_syncErr) {
                            // Step 2 save will retry syncing cleanly.
                        }
                        if (onboardingSignoutNote && onboardingUserEmail) {
                            onboardingUserEmail.textContent = draft.account.email;
                            onboardingSignoutNote.hidden = false;
                        }
                        if (googleSignupSlot) googleSignupSlot.hidden = true;
                        if (googleSignupBtn) googleSignupBtn.hidden = true;
                        draft.maxReached = Math.max(draft.maxReached, 2);
                        toast("Account created. Next, choose your service.", "success");
                        goToStep(2);
                        return;
                    }
                    showOnboardingError("Registration needs additional verification (" + res.status + "). Check your Supabase Auth settings.");
                } catch (err) {
                    showOnboardingError(auth.formatAuthError(err));
                } finally {
                    window.KOLEVO_UI.setButtonLoading(nextBtn, false);
                }
                return;
            }

            // Steps 2, 3, 4: Save progress to Supabase before advancing so interrupted onboarding resumes cleanly.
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

        function dismissKolevoSplash() {
            const splash = document.getElementById("kolevo-splash");
            if (!splash || splash.dataset.dismissed === "1") return;
            splash.dataset.dismissed = "1";
            splash.classList.add("is-hidden");
            window.setTimeout(function() {
                if (splash && splash.parentNode) splash.remove();
            }, 420);
        }
        window.setTimeout(dismissKolevoSplash, 4000);

        function buildProfileSyncPayload(curState) {
            const primary = getPrimaryServiceKey(curState.services) || "siwes";
            return {
                full_name: curState.account && curState.account.fullName ? curState.account.fullName : "",
                institution: curState.academic && curState.academic.institution ? curState.academic.institution : "",
                institution_type: curState.academic && curState.academic.institutionType ? curState.academic.institutionType : "",
                department: curState.academic && curState.academic.department ? curState.academic.department : "",
                level: curState.academic && curState.academic.level ? curState.academic.level : "",
                matric_id: curState.academic && curState.academic.matricId ? curState.academic.matricId : "",
                services: [primary],
                service_setup: curState.serviceSetup && typeof curState.serviceSetup === "object" ? curState.serviceSetup : {},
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
                username: strictOverwrite ?
                    (serverProfile.username != null ? String(serverProfile.username) : "") :
                    (serverProfile.username != null ? String(serverProfile.username) : (state.account.username || (authUser && authUser.username) || "")),
                avatarUrl: hasCustomRemoteAvatar ? serverAvatarUrl : (serverAvatarUrl || initialAvatarUrl || (strictOverwrite ? "" : state.account.avatarUrl || "")),
                avatarDataUrl: hasCustomRemoteAvatar ? "" : state.account.avatarDataUrl || "",
                hasCustomAvatar: hasCustomRemoteAvatar,
                avatarStorageUri: hasCustomRemoteAvatar ? serverAvatarRaw : "",
                createdAt: serverProfile.created_at ?
                    String(serverProfile.created_at).slice(0, 10) : state.account.createdAt || todayIso(),
            });
            state.academic = Object.assign({}, state.academic, {
                institution: serverProfile.institution != null ? String(serverProfile.institution) : (strictOverwrite ? "" : (state.academic.institution || "")),
                institutionType: serverProfile.institution_type != null ? String(serverProfile.institution_type) : (strictOverwrite ? "" : (state.academic.institutionType || "")),
                department: serverProfile.department != null ? String(serverProfile.department) : (strictOverwrite ? "" : (state.academic.department || "")),
                level: serverProfile.level != null ? String(serverProfile.level) : (strictOverwrite ? "" : (state.academic.level || "")),
                matricId: serverProfile.matric_id != null ? String(serverProfile.matric_id) : (strictOverwrite ? "" : (state.academic.matricId || "")),
            });
            const primarySvc = getPrimaryServiceKey(serverProfile.services) || getPrimaryServiceKey(state.services) || "siwes";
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
                    body: JSON.stringify({ data: stripInlineBinaryForCloud(state.data) }),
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
                const res = await fetch("./api/files", {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const data = await res.json().catch(function() { return {}; });
                if (res.ok && data.persistence === "supabase" && Array.isArray(data.files)) {
                    cloudPersistenceState.files = "supabase";
                    const evList = state.data.siwes.evidence || [];
                    const vnList = state.data.siwes.voiceNotes || [];
                    data.files.forEach(function(f) {
                        if (f.category === "evidence" && f.service === "siwes") {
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
                        } else if (f.category === "voice_note" && f.service === "siwes") {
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
                                    const wk = (state.data.siwes.logbook || []).find(function(w) { return Number(w.week) === Number(f.week_number); });
                                    if (wk) {
                                        wk.voiceNoteIds = Array.isArray(wk.voiceNoteIds) ? wk.voiceNoteIds : [];
                                        if (wk.voiceNoteIds.indexOf(newVnId) === -1) wk.voiceNoteIds.push(newVnId);
                                    }
                                }
                            }
                        }
                    });
                    state.data.siwes.evidence = evList;
                    state.data.siwes.voiceNotes = vnList;
                }
            } catch (_e) { /* non-fatal */ }

            // 2. Hydrate saved_diagrams
            try {
                const dRes = await fetch("./api/diagrams", {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const dData = await dRes.json().catch(function() { return {}; });
                if (dRes.ok && dData.persistence === "supabase" && Array.isArray(dData.diagrams)) {
                    cloudPersistenceState.diagrams = "supabase";
                    ensureSiwesMeta();
                    state.data.siwes.savedDiagrams = dData.diagrams.filter(function(d) { return d.service === "siwes"; });
                }
            } catch (_e) { /* non-fatal */ }
        }

        async function loadAndReconcileCloudWorkspace() {
            if (!auth || !authUser || !state || state.isSample) return;
            const token = await getAuthBearerToken();
            if (!token) return;
            try {
                const res = await fetch("./api/workspace", {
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
                return { ok: false, localOnly: true, error: "Sign in to upload files to your account storage." };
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
                            username: authUser.username,
                            avatarDataUrl: "",
                            avatarUrl: initialAvatarUrl,
                            createdAt: authUser.createdAt ? String(authUser.createdAt).slice(0, 10) : todayIso(),
                        },
                        academic: meta.academic && typeof meta.academic === "object" ?
                            meta.academic : { institution: "", institutionType: "", department: "", level: "", matricId: "" },
                        services: Array.isArray(meta.services) && meta.services.length ? [meta.services[0]] : ["siwes"],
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
                        username: state.account.username || authUser.username || "",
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
        let selectedLogbookWeek = null;
        let selectedLogbookDate = "";
        let logbookSaveFeedback = { mode: "", text: "" };
        let evidenceFilter = "all";
        let evidenceViewMode = "grid";
        let activeCameraStream = null;
        let aiHistoryDrawerOpen = false;
        const aiState = {
            mode: "general",
            webSearch: true,
            researchDepth: "standard",
            historyQuery: "",
            streamStatus: "",
            stickToBottom: true,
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
        const AI_LOCAL_HISTORY_KEY = "kolevo_ai_conversations_v1";

        function stopActiveCamera() {
            if (activeCameraStream) {
                try {
                    activeCameraStream.getTracks().forEach(function(t) { t.stop(); });
                } catch (_err) { /* ignore */ }
                activeCameraStream = null;
            }
        }

        function cleanupMedia() {
            stopActiveCamera();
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
            dismissKolevoSplash();
            return;
        }

        if (authCheckingState) authCheckingState.hidden = true;
        gate.hidden = true;
        shell.hidden = false;
        dismissKolevoSplash();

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
                    id: "swep",
                    label: "SWEP",
                    accent: "swep",
                    items: [
                        { view: "swep-records", label: "Program and Activities", icon: ICONS.wrench, accent: "swep" },
                        { view: "swep-attendance", label: "Attendance", icon: ICONS.calendar || ICONS.check, accent: "swep" },
                        { view: "swep-evidence", label: "Evidence and Equipment", icon: ICONS.image, accent: "swep" },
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

            if (primary !== "siwes") {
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
            const activeServices = Array.isArray(state.services) && state.services.length ? state.services : ["siwes"];
            if (view.indexOf("siwes-") === 0) return activeServices.includes("siwes");
            if (view.indexOf("swep-") === 0) return activeServices.includes("swep");
            if (view.indexOf("projects-") === 0) return activeServices.includes("projects");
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
            const showUpload = opts.allowUpload === true;

            container.innerHTML =
                '<div class="recorder-bar">' +
                '<div class="recorder-info">' +
                '<span class="recorder-title">' + esc(opts.title || "Record audio voice note") + '</span>' +
                '<span class="recorder-status" data-rec-status>' +
                (supported ?
                    (authUser ? "Ready · Saved securely to your private account storage." : "Ready · Stored locally in this browser.") :
                    "Microphone recording is unavailable in this browser.") +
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
                    statusEl.textContent = "Uploading audio to private storage...";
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
                        statusEl.textContent = "Account storage upload failed: " + (upRes.error || "keeping local backup copy.");
                        toast(upRes.error || "Could not save audio to your account storage. Keeping local copy in browser.", "error");
                    }
                }

                // Keep local IndexedDB copy for instant offline playback as cache/fallback
                try {
                    await AudioStore.saveBlob(entryId, blob);
                } catch (_err) {
                    if (!cloudFile) {
                        statusEl.textContent = "Could not store recording locally or in your account storage.";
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
                statusEl.textContent = (cloudFile ? "Saved to account storage (" : "Saved locally (") + formatDuration(entry.durationSec) + ").";
                toast(existingReplace ? "Voice note replaced." : (cloudFile ? "Voice note saved to your account storage." : "Voice note saved locally."), "success");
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
                                toast(delRes.error || "Could not delete audio file from private storage.", "error");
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
            { id: "general", label: "Ask Anything", shortLabel: "Ask", icon: "chat", defaultWeb: true, headline: "What would you like to explore?", hint: "Ask general, coding, math, science, writing, or everyday questions — with optional live web search." },
            { id: "research", label: "Research", shortLabel: "Research", icon: "globe", defaultWeb: true, headline: "Deep research with cited sources.", hint: "Investigate topics with live web grounding, compare options side by side, or paste a link to summarize." },
            { id: "logbook", label: "Training Records", shortLabel: "Logbook", icon: "book", defaultWeb: false, headline: "Refine real training records.", hint: "Polish entries strictly from activities you actually performed. Nothing is ever fabricated." },
            { id: "diagram", label: "Diagrams", shortLabel: "Diagrams", icon: "layers", defaultWeb: false, headline: "Draft editable technical diagrams.", hint: "Generate clean black-and-white flowcharts, block diagrams, and network schematics ready to download or attach." },
            { id: "report", label: "Reports", shortLabel: "Reports", icon: "file", defaultWeb: false, headline: "Structure formal reports.", hint: "Draft report chapters grounded strictly in your saved academic, placement, and weekly records." },
            { id: "progress", label: "Progress", shortLabel: "Progress", icon: "activity", defaultWeb: false, headline: "Audit your saved progress.", hint: "Spot missing weeks, unrecorded days, and evidence gaps across your workspace." },
        ];

        const AI_STARTER_PROMPTS = {
            general: [
                { icon: "code", title: "Write & explain code", text: "Write a clean Python function to validate email addresses and explain each step." },
                { icon: "sparkles", title: "Break down a concept", text: "Explain how PID controllers work with a clear real-world engineering example." },
                { icon: "layers", title: "Compare clearly", text: "Compare REST APIs vs GraphQL for a web app project in a concise table." },
                { icon: "book", title: "Build a study plan", text: "Create a 5-day revision plan for learning SQL joins and database indexing." },
            ],
            research: [
                { icon: "globe", title: "Standards & safety", text: "What international safety standards apply during electrical distribution panel inspection?" },
                { icon: "layers", title: "Side-by-side comparison", text: "Compare preventive, predictive, and corrective maintenance strategies with examples." },
                { icon: "activity", title: "Recent developments", text: "Summarize recent advances in grid-scale battery storage and solar inverter efficiency." },
                { icon: "code", title: "Engineering deep dive", text: "Research best practices for securing Node.js and PostgreSQL APIs in production." },
            ],
            logbook: [
                { icon: "note", title: "Polish today's notes", text: "Improve the clarity and technical wording of my latest recorded activity without adding new facts." },
                { icon: "book", title: "Structure rough points", text: "Turn these rough notes from today into a structured logbook entry." },
                { icon: "wrench", title: "Clarify tools used", text: "Rewrite my draft activity description so the tools and steps read clearly and professionally." },
                { icon: "file", title: "Refine weekly tone", text: "Make this weekly summary concise and formal while keeping every recorded fact unchanged." },
            ],
            diagram: [
                { icon: "layers", title: "Maintenance workflow", text: "Create a flowchart diagram for inspecting, testing, and logging equipment maintenance." },
                { icon: "activity", title: "Control loop", text: "Create a block diagram showing a sensor-controller-actuator feedback loop." },
                { icon: "globe", title: "Network topology", text: "Create a network diagram showing router, firewall, switch, server, and workstation nodes." },
                { icon: "code", title: "Software data flow", text: "Create a data flow diagram from user input through API validation to database storage." },
            ],
            report: [
                { icon: "file", title: "Chapter 1 outline", text: "Draft Chapter 1 Introduction strictly from my saved academic profile and placement setup." },
                { icon: "book", title: "Chapter 3 work done", text: "Draft Chapter 3 Work Done strictly from my saved weekly logbook entries." },
                { icon: "note", title: "Challenges & lessons", text: "Summarize the challenges and technical lessons explicitly recorded in my logbook." },
                { icon: "check", title: "Conclusion draft", text: "Draft a concise Chapter 4 conclusion grounded in my saved records." },
            ],
            progress: [
                { icon: "search", title: "Find missing weeks", text: "Review my saved records and highlight missing weeks, unrecorded gaps, and missing evidence." },
                { icon: "calendar", title: "Weekly review prep", text: "What should I prioritise documenting before my next weekly supervisor review?" },
                { icon: "image", title: "Evidence check", text: "Which recorded weeks currently have zero linked evidence files or diagrams?" },
                { icon: "check", title: "Action checklist", text: "List the top three concrete actions to complete my documentation this week." },
            ],
            academic: [
                { icon: "sparkles", title: "Core concept", text: "Explain what a single-line diagram is and how to read it during industrial training." },
                { icon: "file", title: "Analysis method", text: "Summarize the purpose of a root cause analysis report in simple terms." },
            ],
        };

        function getAiModeMeta(modeId) {
            const found = AI_MODES.find(function(m) { return m.id === modeId; });
            if (found) return found;
            if (modeId === "academic") return AI_MODES[0];
            return AI_MODES[0];
        }

        function getSourceDomain(rawUrl) {
            try {
                const u = new URL(String(rawUrl || ""));
                return u.hostname.replace(/^www\./i, "");
            } catch (_err) {
                return "";
            }
        }

        function formatAiRelativeTime(iso) {
            if (!iso) return "";
            const ts = Date.parse(iso);
            if (!ts || isNaN(ts)) return "";
            const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
            if (diffSec < 60) return "Just now";
            const diffMin = Math.floor(diffSec / 60);
            if (diffMin < 60) return diffMin + "m ago";
            const diffHr = Math.floor(diffMin / 60);
            if (diffHr < 24) return diffHr + "h ago";
            const diffDay = Math.floor(diffHr / 24);
            if (diffDay < 7) return diffDay + "d ago";
            return formatDate(iso);
        }

        function isSafeHttpLink(url) {
            const s = String(url || "").trim();
            return /^https?:\/\/[^\s<>"']+$/i.test(s);
        }

        function highlightCodeHtml(rawCode, rawLang) {
            const code = String(rawCode || "");
            const lang = String(rawLang || "").trim().toLowerCase();
            if (!code || lang === "text" || lang === "txt" || lang === "plain" || lang === "plaintext" || code.length > 24000) {
                return esc(code);
            }
            const isSql = lang === "sql" || lang === "postgres" || lang === "postgresql" || lang === "mysql";
            const isPy = lang === "py" || lang === "python";
            const isSh = lang === "sh" || lang === "bash" || lang === "shell" || lang === "zsh" || lang === "yaml" || lang === "yml" || lang === "toml";
            const isHtml = lang === "html" || lang === "xml" || lang === "svg" || lang === "htm";
            const isJson = lang === "json" || lang === "jsonc";
            const isCss = lang === "css" || lang === "scss" || lang === "sass";

            if (isHtml) {
                return code.replace(/(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][\w:-]*)|("[^"]*"|'[^']*')|(\s[a-zA-Z_:][\w:.-]*)(?=\s*=)/g, function(m, cmt, tag, str, attr) {
                    if (cmt) return '<span class="tok-comment">' + esc(cmt) + "</span>";
                    if (tag) return '<span class="tok-keyword">' + esc(tag) + "</span>";
                    if (str) return '<span class="tok-string">' + esc(str) + "</span>";
                    if (attr) return '<span class="tok-attr">' + esc(attr) + "</span>";
                    return esc(m);
                }).replace(/(^|>)([^<]+)(?=<|$)/g, function(_m, p, txt) {
                    return p + txt;
                });
            }

            // Build token regex safely so every raw chunk is escaped exactly once
            const sqlKw = /^(?:select|from|where|insert|into|values|update|set|delete|create|table|alter|drop|index|primary|key|foreign|references|join|inner|left|right|full|outer|on|as|and|or|not|null|is|in|exists|group|by|order|asc|desc|limit|offset|having|union|all|distinct|case|when|then|else|end|default|unique|check|constraint|begin|commit|rollback|with|returning|cascade|grant|policy|for|using|true|false)$/i;
            const pyKw = /^(?:def|class|return|if|elif|else|for|while|break|continue|pass|import|from|as|try|except|finally|raise|with|yield|lambda|and|or|not|in|is|None|True|False|async|await|global|nonlocal|assert|del)$/;
            const shKw = /^(?:if|then|elif|else|fi|for|while|do|done|case|esac|in|function|export|local|return|exit|echo|cd|ls|cp|mv|rm|mkdir|grep|curl|npm|npx|node|git|python|python3|pip|true|false)$/;
            const cssKw = /^(?:@media|@keyframes|@import|@supports|important|none|auto|flex|grid|block|inline|inline-flex|relative|absolute|fixed|sticky|hidden|solid|transparent|inherit)$/;
            const genKw = /^(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|new|class|extends|super|this|import|export|from|default|async|await|typeof|instanceof|in|of|true|false|null|undefined|void|interface|type|enum|implements|public|private|protected|readonly|static|struct|fn|impl|pub|mut|match|package|go|defer|int|float|double|string|bool|boolean|void|char|auto|final|override)$/;

            const pattern = isSql
                ? /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|''|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_]\w*\b)/g
                : (isPy || isSh)
                    ? /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_]\w*\b)(?=\s*\()|(\b[a-zA-Z_]\w*\b)/g
                    : isJson
                        ? /("(?:\\.|[^"\\])*")(\s*:)?|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g
                        : isCss
                            ? /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|([a-zA-Z-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|ms|s|deg|fr)?\b)|(@?[a-zA-Z-]+)/g
                            : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_$][\w$]*\b)(?=\s*\()|(\b[a-zA-Z_$][\w$]*\b)/g;

            let out = "";
            let lastIdx = 0;
            let match;
            while ((match = pattern.exec(code)) !== null) {
                if (match.index > lastIdx) {
                    out += esc(code.slice(lastIdx, match.index));
                }
                const full = match[0];
                if (isJson) {
                    if (match[1]) {
                        if (match[2]) {
                            out += '<span class="tok-attr">' + esc(match[1]) + "</span>" + esc(match[2]);
                        } else {
                            out += '<span class="tok-string">' + esc(match[1]) + "</span>";
                        }
                    } else if (match[3]) {
                        out += '<span class="tok-keyword">' + esc(match[3]) + "</span>";
                    } else if (match[4]) {
                        out += '<span class="tok-number">' + esc(match[4]) + "</span>";
                    } else {
                        out += esc(full);
                    }
                } else if (isCss) {
                    if (match[1]) out += '<span class="tok-comment">' + esc(match[1]) + "</span>";
                    else if (match[2]) out += '<span class="tok-string">' + esc(match[2]) + "</span>";
                    else if (match[3]) out += '<span class="tok-attr">' + esc(match[3]) + "</span>";
                    else if (match[4]) out += '<span class="tok-number">' + esc(match[4]) + "</span>";
                    else if (match[5] && cssKw.test(match[5])) out += '<span class="tok-keyword">' + esc(match[5]) + "</span>";
                    else out += esc(full);
                } else if (isSql) {
                    if (match[1]) out += '<span class="tok-comment">' + esc(match[1]) + "</span>";
                    else if (match[2]) out += '<span class="tok-string">' + esc(match[2]) + "</span>";
                    else if (match[3]) out += '<span class="tok-number">' + esc(match[3]) + "</span>";
                    else if (match[4] && sqlKw.test(match[4])) out += '<span class="tok-keyword">' + esc(match[4]) + "</span>";
                    else out += esc(full);
                } else if (isPy || isSh) {
                    if (match[1]) out += '<span class="tok-comment">' + esc(match[1]) + "</span>";
                    else if (match[2]) out += '<span class="tok-string">' + esc(match[2]) + "</span>";
                    else if (match[3]) out += '<span class="tok-number">' + esc(match[3]) + "</span>";
                    else if (match[4]) {
                        const kwSet = isPy ? pyKw : shKw;
                        out += '<span class="' + (kwSet.test(match[4]) ? "tok-keyword" : "tok-fn") + '">' + esc(match[4]) + "</span>";
                    } else if (match[5] && (isPy ? pyKw : shKw).test(match[5])) {
                        out += '<span class="tok-keyword">' + esc(match[5]) + "</span>";
                    } else {
                        out += esc(full);
                    }
                } else {
                    if (match[1]) out += '<span class="tok-comment">' + esc(match[1]) + "</span>";
                    else if (match[2]) out += '<span class="tok-string">' + esc(match[2]) + "</span>";
                    else if (match[3]) out += '<span class="tok-number">' + esc(match[3]) + "</span>";
                    else if (match[4]) {
                        out += '<span class="' + (genKw.test(match[4]) ? "tok-keyword" : "tok-fn") + '">' + esc(match[4]) + "</span>";
                    } else if (match[5] && genKw.test(match[5])) {
                        out += '<span class="tok-keyword">' + esc(match[5]) + "</span>";
                    } else {
                        out += esc(full);
                    }
                }
                lastIdx = pattern.lastIndex;
            }
            if (lastIdx < code.length) {
                out += esc(code.slice(lastIdx));
            }
            return out;
        }

        function renderMathExpression(rawExpr, isBlock) {
            const SYMBOLS = {
                alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε",
                zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
                lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ",
                rho: "ρ", varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ",
                phi: "φ", varphi: "ϕ", chi: "χ", psi: "ψ", omega: "ω",
                Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
                Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
                times: "×", div: "÷", cdot: "·", pm: "±", mp: "∓", ast: "∗", star: "⋆",
                neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥", ge: "≥", approx: "≈",
                equiv: "≡", sim: "∼", simeq: "≃", cong: "≅", propto: "∝",
                infty: "∞", partial: "∂", nabla: "∇", forall: "∀", exists: "∃", nexists: "∄",
                in: "∈", notin: "∉", ni: "∋", subset: "⊂", supset: "⊃", subseteq: "⊆", supseteq: "⊇",
                cup: "∪", cap: "∩", setminus: "∖", emptyset: "∅", varnothing: "∅",
                rightarrow: "→", to: "→", leftarrow: "←", leftrightarrow: "↔",
                Rightarrow: "⇒", implies: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⇔",
                mapsto: "↦", uparrow: "↑", downarrow: "↓",
                sum: "∑", prod: "∏", int: "∫", iint: "∬", oint: "∮",
                angle: "∠", perp: "⊥", parallel: "∥", degree: "°", circ: "∘",
                ldots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱", dots: "…",
                therefore: "∴", because: "∵", land: "∧", lor: "∨", lnot: "¬", neg: "¬",
                cdotp: "·", quad: " ", qquad: "  ",
                sin: "sin", cos: "cos", tan: "tan", cot: "cot", sec: "sec", csc: "csc",
                arcsin: "arcsin", arccos: "arccos", arctan: "arctan",
                sinh: "sinh", cosh: "cosh", tanh: "tanh",
                log: "log", ln: "ln", exp: "exp", lim: "lim", max: "max", min: "min",
                sup: "sup", inf: "inf", det: "det", deg: "deg", mod: "mod", gcd: "gcd",
            };

            function readBraceGroup(str, startIdx) {
                let i = startIdx;
                while (i < str.length && str[i] === " ") i++;
                if (i >= str.length) return { content: "", next: i };
                if (str[i] === "{") {
                    let depth = 0;
                    const begin = i + 1;
                    while (i < str.length) {
                        if (str[i] === "\\" && i + 1 < str.length) {
                            i += 2;
                            continue;
                        }
                        if (str[i] === "{") depth++;
                        else if (str[i] === "}") {
                            depth--;
                            if (depth === 0) {
                                return { content: str.slice(begin, i), next: i + 1 };
                            }
                        }
                        i++;
                    }
                    return { content: str.slice(begin), next: str.length };
                }
                if (str[i] === "\\") {
                    const m = str.slice(i).match(/^\\[a-zA-Z]+|^\\./);
                    if (m) return { content: m[0], next: i + m[0].length };
                }
                return { content: str[i], next: i + 1 };
            }

            function convertTex(input) {
                let s = String(input || "").trim();
                // Handle environments: aligned, align*, cases, pmatrix, bmatrix, matrix
                s = s.replace(/\\begin\{(pmatrix|bmatrix|vmatrix|matrix|cases|aligned|align\*|gather\*?)\}([\s\S]*?)\\end\{\1\}/g, function(_m, env, body) {
                    const rows = body.split(/\\\\/).map(function(row) {
                        const cols = row.split("&").map(function(cell) { return "<span>" + convertTex(cell.trim()) + "</span>"; });
                        return '<span class="ai-math-row">' + cols.join("") + "</span>";
                    }).join("");
                    if (env === "pmatrix") return '<span class="ai-matrix ai-matrix--paren">' + rows + "</span>";
                    if (env === "bmatrix") return '<span class="ai-matrix ai-matrix--brack">' + rows + "</span>";
                    if (env === "vmatrix") return '<span class="ai-matrix ai-matrix--bar">' + rows + "</span>";
                    if (env === "cases") return '<span class="ai-matrix ai-matrix--cases">' + rows + "</span>";
                    return '<span class="ai-math-aligned">' + rows + "</span>";
                });

                let out = "";
                let i = 0;
                while (i < s.length) {
                    const ch = s[i];
                    if (ch === "\\" && i + 1 < s.length) {
                        // Spacing & delimiters
                        const next = s[i + 1];
                        if (next === "," || next === ";" || next === ":" || next === " ") {
                            out += "&#8201;";
                            i += 2;
                            continue;
                        }
                        if (next === "{" || next === "}" || next === "$" || next === "%" || next === "_" || next === "&" || next === "#") {
                            out += esc(next);
                            i += 2;
                            continue;
                        }
                        if (next === "\\") {
                            out += "<br />";
                            i += 2;
                            continue;
                        }
                        const cmdMatch = s.slice(i).match(/^\\([a-zA-Z]+)/);
                        if (cmdMatch) {
                            const cmd = cmdMatch[1];
                            let after = i + cmdMatch[0].length;
                            if (cmd === "left" || cmd === "right") {
                                while (after < s.length && s[after] === " ") after++;
                                if (s[after] === ".") {
                                    i = after + 1;
                                    continue;
                                }
                                i = after;
                                continue;
                            }
                            if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
                                const num = readBraceGroup(s, after);
                                const den = readBraceGroup(s, num.next);
                                out += '<span class="ai-frac"><span class="ai-frac-num">' + convertTex(num.content) + '</span><span class="ai-frac-den">' + convertTex(den.content) + "</span></span>";
                                i = den.next;
                                continue;
                            }
                            if (cmd === "sqrt") {
                                let degHtml = "";
                                let p = after;
                                while (p < s.length && s[p] === " ") p++;
                                if (s[p] === "[") {
                                    const closeIdx = s.indexOf("]", p + 1);
                                    if (closeIdx > p) {
                                        degHtml = '<sup class="ai-sqrt-deg">' + convertTex(s.slice(p + 1, closeIdx)) + "</sup>";
                                        p = closeIdx + 1;
                                    }
                                }
                                const rad = readBraceGroup(s, p);
                                out += degHtml + '<span class="ai-sqrt"><span class="ai-sqrt-sign" aria-hidden="true">&radic;</span><span class="ai-sqrt-body">' + convertTex(rad.content) + "</span></span>";
                                i = rad.next;
                                continue;
                            }
                            if (cmd === "text" || cmd === "textrm" || cmd === "mathrm" || cmd === "operatorname") {
                                const grp = readBraceGroup(s, after);
                                out += '<span class="ai-math-text">' + esc(grp.content) + "</span>";
                                i = grp.next;
                                continue;
                            }
                            if (cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bm") {
                                const grp = readBraceGroup(s, after);
                                out += "<strong>" + convertTex(grp.content) + "</strong>";
                                i = grp.next;
                                continue;
                            }
                            if (cmd === "mathit") {
                                const grp = readBraceGroup(s, after);
                                out += "<em>" + convertTex(grp.content) + "</em>";
                                i = grp.next;
                                continue;
                            }
                            if (cmd === "vec" || cmd === "hat" || cmd === "bar" || cmd === "overline") {
                                const grp = readBraceGroup(s, after);
                                const cls = cmd === "bar" || cmd === "overline" ? "ai-math-overline" : "ai-math-accent";
                                out += '<span class="' + cls + '">' + convertTex(grp.content) + "</span>";
                                i = grp.next;
                                continue;
                            }
                            if (Object.prototype.hasOwnProperty.call(SYMBOLS, cmd)) {
                                const sym = SYMBOLS[cmd];
                                const isFn = /^(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|exp|lim|max|min|sup|inf|det|deg|mod|gcd)$/.test(cmd);
                                out += isFn ? '<span class="ai-math-fn">' + esc(sym) + "</span>" : esc(sym);
                                i = after;
                                continue;
                            }
                            out += esc(cmd);
                            i = after;
                            continue;
                        }
                        out += esc(next);
                        i += 2;
                        continue;
                    }
                    if (ch === "^") {
                        const sup = readBraceGroup(s, i + 1);
                        out += "<sup>" + convertTex(sup.content) + "</sup>";
                        i = sup.next;
                        continue;
                    }
                    if (ch === "_") {
                        const sub = readBraceGroup(s, i + 1);
                        out += "<sub>" + convertTex(sub.content) + "</sub>";
                        i = sub.next;
                        continue;
                    }
                    if (ch === "{") {
                        const grp = readBraceGroup(s, i);
                        out += convertTex(grp.content);
                        i = grp.next;
                        continue;
                    }
                    if (ch === "}") {
                        i++;
                        continue;
                    }
                    if (ch === "-") {
                        out += "&minus;";
                        i++;
                        continue;
                    }
                    out += esc(ch);
                    i++;
                }
                return out;
            }

            const rendered = convertTex(rawExpr);
            return isBlock ?
                '<div class="ai-math-block" role="math" aria-label="' + esc(String(rawExpr || "").trim()) + '">' + rendered + "</div>" :
                '<span class="ai-math-inline" role="math">' + rendered + "</span>";
        }

        function renderSafeMarkdown(rawText) {
            const raw = String(rawText || "");
            // Hide raw ```diagram-json blocks from the prose stream once parsed (rendered visually instead)
            const cleaned = raw.replace(/```diagram-json[\s\S]*?(```|$)/g, function(_m, close) {
                return close === "```" ? "\n[Diagram preview generated below]\n" : "\n[Generating diagram schematic...]\n";
            });

            const codeBlocks = [];
            const mathBlocks = [];
            function pushCodeBlock(lang, code) {
                const idx = codeBlocks.length;
                const cleanLang = String(lang || "").trim().toLowerCase() || "code";
                const body = String(code || "").replace(/\n$/, "");
                codeBlocks.push(
                    '<div class="ai-code-block">' +
                    '<div class="ai-code-head"><span class="ai-code-lang">' + esc(cleanLang) + "</span>" +
                    '<button type="button" class="ai-code-copy" data-ai-code-copy="1">Copy</button></div>' +
                    '<pre><code>' + highlightCodeHtml(body, cleanLang) + "</code></pre></div>"
                );
                return "\n@@CODEBLOCK_" + idx + "@@\n";
            }
            function pushMathBlock(expr) {
                const idx = mathBlocks.length;
                mathBlocks.push(renderMathExpression(expr, true));
                return "\n@@MATHBLOCK_" + idx + "@@\n";
            }

            let withPlaceholders = cleaned.replace(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g, function(_m, lang, code) {
                return pushCodeBlock(lang, code);
            });
            // Handle an open trailing fence cleanly while streaming so code never flickers as raw backticks
            withPlaceholders = withPlaceholders.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]+)$/, function(_m, lang, code) {
                return pushCodeBlock(lang, code);
            });
            // Extract block LaTeX equations ($$...$$ and \[...\]) before inline/line parsing
            withPlaceholders = withPlaceholders.replace(/\$\$([\s\S]+?)\$\$/g, function(_m, expr) {
                return pushMathBlock(expr);
            });
            withPlaceholders = withPlaceholders.replace(/\\\[([\s\S]+?)\\\]/g, function(_m, expr) {
                return pushMathBlock(expr);
            });

            function formatInline(str) {
                const tokens = [];
                function stash(html) {
                    const idx = tokens.length;
                    tokens.push(html);
                    return "@@INL_" + idx + "@@";
                }
                let src = String(str || "");
                // 1. Stash inline code first so math/markdown inside backticks stay untouched
                src = src.replace(/`([^`\n]+)`/g, function(_m, c) {
                    return stash("<code>" + esc(c) + "</code>");
                });
                // 2. Stash inline math \( ... \)
                src = src.replace(/\\\(([^)\n]*(?:\)[^\\][^)\n]*)*?)\\\)/g, function(_m, expr) {
                    return stash(renderMathExpression(expr, false));
                });
                // 3. Stash inline math $ ... $ while strictly avoiding currency like "$5 and $10"
                src = src.replace(/\$([^\$\n]+?)\$/g, function(full, inner) {
                    const trimmed = inner.trim();
                    if (!trimmed) return full;
                    if (/^\s|\s$/.test(inner)) return full;
                    if (/^\d+(?:[.,]\d+)?(?:\s*(?:to|and|or|-)\s*\d|$)/i.test(trimmed) && !/[\\^_=+*/]/.test(trimmed)) return full;
                    if (!/[\\^_=+\-*/()a-zA-Z]/.test(trimmed)) return full;
                    return stash(renderMathExpression(trimmed, false));
                });
                // 4. Escape remaining prose and format markdown
                let out = esc(src);
                out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
                out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
                out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, function(_m, label, url) {
                    return isSafeHttpLink(url) ?
                        '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" :
                        label;
                });
                // 5. Restore stashed code/math tokens
                out = out.replace(/@@INL_(\d+)@@/g, function(_m, idx) {
                    return tokens[Number(idx)] || "";
                });
                return out;
            }

            const lines = withPlaceholders.split(/\r?\n/);
            const html = [];
            let listType = "";
            let tableRows = [];

            function closeList() {
                if (listType) {
                    html.push("</" + listType + ">");
                    listType = "";
                }
            }

            function isTableRowLine(s) {
                return /^\|.*\|$/.test(s);
            }

            function isTableDividerLine(s) {
                return /^\|[\s:-]+(?:\|[\s:-]+)+\|$/.test(s);
            }

            function flushTable() {
                if (!tableRows.length) return;
                const parsed = tableRows.map(function(r) {
                    return r.replace(/^\||\|$/g, "").split("|").map(function(cell) { return cell.trim(); });
                });
                let headerRow = null;
                let bodyRows = parsed;
                if (parsed.length >= 2 && isTableDividerLine(tableRows[1])) {
                    headerRow = parsed[0];
                    bodyRows = parsed.slice(2);
                }
                let out = '<div class="ai-table-wrap"><table class="ai-table">';
                if (headerRow) {
                    out += "<thead><tr>" + headerRow.map(function(c) { return "<th>" + formatInline(c) + "</th>"; }).join("") + "</tr></thead>";
                }
                if (bodyRows.length) {
                    out += "<tbody>" + bodyRows.map(function(row) {
                        return "<tr>" + row.map(function(c) { return "<td>" + formatInline(c) + "</td>"; }).join("") + "</tr>";
                    }).join("") + "</tbody>";
                }
                out += "</table></div>";
                html.push(out);
                tableRows = [];
            }

            lines.forEach(function(line) {
                const trimmed = line.trim();
                if (isTableRowLine(trimmed)) {
                    closeList();
                    tableRows.push(trimmed);
                    return;
                } else if (tableRows.length) {
                    flushTable();
                }

                const cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
                if (cbMatch) {
                    closeList();
                    html.push(codeBlocks[Number(cbMatch[1])] || "");
                    return;
                }
                const mbMatch = trimmed.match(/^@@MATHBLOCK_(\d+)@@$/);
                if (mbMatch) {
                    closeList();
                    html.push(mathBlocks[Number(mbMatch[1])] || "");
                    return;
                }
                if (!trimmed) {
                    closeList();
                    return;
                }
                if (/^---+$|^\*\*\*+$/.test(trimmed)) {
                    closeList();
                    html.push("<hr />");
                    return;
                }
                if (/^>\s?/.test(trimmed)) {
                    closeList();
                    html.push("<blockquote>" + formatInline(trimmed.replace(/^>\s?/, "")) + "</blockquote>");
                    return;
                }
                if (/^###+\s+/.test(trimmed)) {
                    closeList();
                    html.push("<h4>" + formatInline(trimmed.replace(/^###+\s+/, "")) + "</h4>");
                    return;
                }
                if (/^#{1,2}\s+/.test(trimmed)) {
                    closeList();
                    html.push("<h3>" + formatInline(trimmed.replace(/^#{1,2}\s+/, "")) + "</h3>");
                    return;
                }
                if (/^\d+\.\s+/.test(trimmed)) {
                    if (listType !== "ol") {
                        closeList();
                        html.push("<ol>");
                        listType = "ol";
                    }
                    html.push("<li>" + formatInline(trimmed.replace(/^\d+\.\s+/, "")) + "</li>");
                    return;
                }
                if (/^[-*]\s+/.test(trimmed)) {
                    if (listType !== "ul") {
                        closeList();
                        html.push("<ul>");
                        listType = "ul";
                    }
                    html.push("<li>" + formatInline(trimmed.replace(/^[-*]\s+/, "")) + "</li>");
                    return;
                }
                closeList();
                html.push("<p>" + formatInline(trimmed) + "</p>");
            });
            if (tableRows.length) flushTable();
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
            const siwes = (state.data && state.data.siwes) || {};
            const acad = state.academic || {};
            const setup = (state.serviceSetup && state.serviceSetup.siwes) || {};
            const logbook = (siwes.logbook || []).slice().sort(function(a, b) {
                return (Number(a.week) || 0) - (Number(b.week) || 0);
            });
            const daily = (siwes.dailyRecords || []).slice(0, 30);
            const ev = (siwes.evidence || []).slice(0, 30);
            const rem = (siwes.reminders || []).slice(0, 20);
            const swep = (state.data && state.data.swep) || {};
            const swepRecords = getSwepUnifiedEntries().slice(0, 40);
            return {
                activeService: getPrimaryServiceKey(state.services) || "siwes",
                swepProgramAndActivity: swepRecords.map(function(r) { return { week: r.week, program: r.title, instructor: r.instructor, status: r.status, activities: String(r.activity || "").slice(0, 600), understanding: String(r.understanding || "").slice(0, 300) }; }),
                swepStats: { programAndActivityRecords: swepRecords.length, voiceNotes: (swep.voiceNotes || []).length, evidenceItems: (swep.evidence || []).length },
                studentName: state.account ? state.account.fullName : "",
                academic: {
                    institution: acad.institution || "",
                    department: acad.department || "",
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
                    completedWeeks: logbook.filter(function(w) { return w.status === "Completed"; }).length,
                    dailyRecords: (siwes.dailyRecords || []).length,
                    evidenceItems: (siwes.evidence || []).length,
                    voiceNotes: (siwes.voiceNotes || []).length,
                    openReminders: rem.filter(function(r) { return !r.done; }).length,
                },
                weeklyLogbook: logbook.map(function(w) {
                    return {
                        week: w.week,
                        dateRange: w.dateRange || "",
                        status: w.status || "Draft",
                        summary: String(w.summary || "").slice(0, 600),
                        tools: String(w.tools || "").slice(0, 240),
                        challenges: String(w.challenges || "").slice(0, 300),
                        attachmentsCount: (w.attachments || []).length,
                        hasDiagram: Boolean(w.diagram),
                    };
                }),
                recentDailyRecords: daily.map(function(d) {
                    return {
                        date: d.date || "",
                        day: d.dayOfWeek || "",
                        status: d.status || "Draft",
                        title: String(d.title || "").slice(0, 120),
                        description: String(d.description || "").slice(0, 400),
                        tools: String(d.tools || "").slice(0, 160),
                    };
                }),
                evidence: ev.map(function(e) {
                    return {
                        title: e.title || e.fileName || "Attachment",
                        fileName: e.fileName || "",
                        date: e.date || "",
                        linkedWeek: e.linkedWeek || null,
                        note: String(e.note || "").slice(0, 160),
                    };
                }),
                openReminders: rem.filter(function(r) { return !r.done; }).map(function(r) {
                    return { title: r.title, due: r.due };
                }),
            };
        }

        function readLocalAiConversations() {
            try {
                const parsed = JSON.parse(localStorage.getItem(AI_LOCAL_HISTORY_KEY) || "[]");
                return Array.isArray(parsed) ? parsed : [];
            } catch (_err) {
                return [];
            }
        }

        function writeLocalAiConversations(list) {
            try {
                localStorage.setItem(AI_LOCAL_HISTORY_KEY, JSON.stringify((list || []).slice(0, 25)));
            } catch (_err) { /* ignore quota */ }
        }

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

            const reqBody = {
                mode: opts.mode || "general",
                prompt: opts.prompt || "",
                history: opts.history || [],
                conversationId: opts.conversationId || undefined,
                workspaceContext: opts.workspaceContext || buildAiWorkspaceContext(),
            };
            if (typeof opts.webSearch === "boolean") reqBody.webSearch = opts.webSearch;
            if (opts.researchDepth) reqBody.researchDepth = opts.researchDepth;

            let res;
            try {
                res = await fetch("./api/ai/stream", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token,
                        Accept: "text/event-stream",
                    },
                    body: JSON.stringify(reqBody),
                    signal: opts.signal,
                });
            } catch (fetchErr) {
                if (fetchErr && fetchErr.name === "AbortError") {
                    if (opts.onAbort) opts.onAbort();
                    return;
                }
                if (opts.onError) opts.onError("Could not reach KOLEVO AI. Check your connection and retry.");
                return;
            }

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
                else if (eventName === "status" && opts.onStatus) opts.onStatus(payload);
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
                    return '<div class="ai-msg ai-msg--assistant"><span class="ai-msg-role">KOLEVO AI</span><div class="ai-msg-body">' + renderSafeMarkdown(m.text || "Thinking...") + "</div>" + sourcesHtml + applyBtn + "</div>";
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
            document.body.setAttribute("data-active-service", primary);
            if (primary !== "siwes") {
                setCrumb(primary === "swep" ? "SWEP" : null, "Dashboard");
                setQuickAction(primary === "swep" ? "Add weekly record" : null, primary === "swep" ? function() { openSwepUnifiedRecordModal(); } : null);
                const firstNameOther = (state.account.fullName || "Student").trim().split(/\s+/)[0] || "Student";
                if (primary === "swep") {
                    const setup = (state.serviceSetup && state.serviceSetup.swep) || {};
                    const swepRecords = getSwepUnifiedRecords();
                    const totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(setup)) || 24);
                    let currentWeek = 1;
                    for (let candidate = 1; candidate <= totalWeeks; candidate++) {
                        const recorded = swepRecords.find(function(group) { return Number(String(group.week).match(/\d+/)?.[0]) === candidate; });
                        if (!recorded || recorded.status !== "Completed") { currentWeek = candidate; break; }
                        currentWeek = Math.min(totalWeeks, candidate + 1);
                    }
                    let placementLabel = "Set placement dates in Settings to calculate your placement range.";
                    if (setup.startDate) {
                        placementLabel = setup.endDate ? ("Next record: Week " + currentWeek + " of " + totalWeeks + " · " + formatDate(setup.startDate) + " – " + formatDate(setup.endDate)) : ("Next record: Week " + currentWeek + " · Started " + formatDate(setup.startDate));
                    }
                    const weekMap = {};
                    swepRecords.forEach(function(group) {
                        const n = Number(String(group.week).match(/\d+/)?.[0]);
                        if (n) weekMap[n] = group;
                    });
                    const completedWeeks = swepRecords.filter(function(g) { return g.status === "Completed"; }).length;
                    const inProgressWeeks = swepRecords.filter(function(g) { return g.status === "In progress"; }).length;
                    const swepAttendance = Array.isArray(state.data.swep.attendance) ? state.data.swep.attendance : [];
                    const swepAttended = swepAttendance.filter(function(a) { return a.status === "attended"; }).length;
                    const swepEquipmentCount = Array.isArray(state.data.swep.equipment) ? state.data.swep.equipment.length : 0;
                    const progressPct = totalWeeks ? Math.min(100, Math.round((completedWeeks / totalWeeks) * 100)) : 0;
                    const weekCells = [];
                    for (let wn = 1; wn <= totalWeeks; wn++) {
                        const group = weekMap[wn];
                        const status = group ? group.status : "Not recorded";
                        const cls = (status === "Completed" ? " is-done" : status === "In progress" ? " is-draft" : "") + (wn === currentWeek ? " is-current" : "");
                        weekCells.push('<button type="button" class="dash-week-cell swep-week-cell' + cls + '" data-swep-week="' + wn + '" title="Week ' + wn + ': ' + status + '" aria-label="Week ' + wn + ': ' + status + '">W' + wn + '</button>');
                    }
                    const circumference = 125.66;
                    const dashOffset = circumference * (1 - progressPct / 100);
                    main.innerHTML = '<div class="view-stage dash-stage swep-dashboard-stage">' +
                        '<header class="swep-dashboard-hero"><div class="swep-dashboard-hero-copy"><p class="dash-eyebrow">SWEP Workspace</p><h1 class="dash-title">Welcome back, ' + esc(firstNameOther) + '.</h1><p class="dash-subtitle">Your practical training workspace at a glance.</p></div><div class="swep-dashboard-ring-wrap"><div class="swep-progress-ring"><svg viewBox="0 0 48 48" role="img" aria-label="' + progressPct + '% placement completion"><circle class="swep-ring-track" cx="24" cy="24" r="20"></circle><circle class="swep-ring-value" cx="24" cy="24" r="20" style="stroke-dasharray:125.66;stroke-dashoffset:' + dashOffset.toFixed(2) + '"></circle></svg><strong>' + progressPct + '%</strong></div><span>Overall progress</span></div></header>' +
                        '<section class="dash-metrics swep-dash-metrics"><div class="dash-metric"><span class="dash-metric-label">Completed weeks</span><span class="dash-metric-value">' + completedWeeks + '<span class="dash-metric-denom"> / ' + totalWeeks + '</span></span><span class="dash-metric-sub">' + inProgressWeeks + ' week(s) in progress</span></div><div class="dash-metric"><span class="dash-metric-label">Program and Activities</span><span class="dash-metric-value">' + swepRecords.length + '</span><span class="dash-metric-sub">Weekly records saved</span></div><div class="dash-metric"><span class="dash-metric-label">Days attended</span><span class="dash-metric-value">' + swepAttended + '</span><span class="dash-metric-sub">Marked from completed weekly records</span></div><div class="dash-metric"><span class="dash-metric-label">Equipment</span><span class="dash-metric-value">' + swepEquipmentCount + '</span><span class="dash-metric-sub">Tools registered</span></div></section>' +
                        '<section class="kv-card swep-placement-progress"><div class="kv-card-head"><div><h2 class="kv-card-title">Placement weeks</h2><p class="kv-card-meta">' + esc(placementLabel) + '</p></div><span class="dash-pct-readout">' + completedWeeks + ' / ' + totalWeeks + '</span></div><div class="kv-card-body"><div class="dash-track" role="progressbar" aria-valuenow="' + progressPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="SWEP placement completion"><div class="dash-track-fill swep-dash-track-fill" style="width:' + progressPct + '%"></div></div><div class="dash-week-matrix">' + weekCells.join('') + '</div><div class="dash-week-legend"><span><i class="dash-legend-dot is-done"></i>Completed</span><span><i class="dash-legend-dot is-draft"></i>In progress</span><span><i class="dash-legend-dot"></i>Not recorded</span><span><i class="dash-legend-dot is-current"></i>Current week</span></div></div></section>' +
                        '<section class="kv-card"><div class="kv-card-head"><h2 class="kv-card-title">Recent Program and Activities</h2><button class="inline-action" type="button" data-go="swep-records">View records</button></div>' + (swepRecords.length ? '<div class="dash-activity-list">' + swepRecords.slice(-5).reverse().map(function(g) { return '<button type="button" class="dash-activity-row" data-go="swep-records"><div class="dash-activity-copy"><p class="dash-activity-title">' + esc(g.week) + '</p><p class="dash-activity-meta">' + esc(g.status) + ' · ' + g.entries.length + ' record(s)</p></div><span class="dash-activity-arrow">' + ICONS.arrowRight + '</span></button>'; }).join('') + '</div>' : '<div class="kv-card-body"><p class="kv-muted-line">No weekly records yet. Add your first Program and Activities entry.</p><button class="btn btn-primary btn-sm" type="button" data-go="swep-records">Open Program and Activities</button></div>') + '</section></div>';
                    main.querySelectorAll('[data-go]').forEach(function(b) { b.addEventListener('click', function() { navigate(b.getAttribute('data-go')); }); });
                    main.querySelectorAll('[data-swep-week]').forEach(function(b) { b.addEventListener('click', function() { navigate('swep-records'); }); });
                } else {
                    const openTasks = state.data.projects.tasks.filter(function(t) { return t.status !== "Done"; }).length;
                    main.innerHTML = '<div class="view-stage"><header class="dash-hero"><div><p class="dash-eyebrow">Student Workspace</p><h1 class="dash-title">Welcome back, ' + esc(firstNameOther) + '.</h1><p class="dash-subtitle">' + esc(state.academic.institution || "Institution not set") + (state.academic.department ? " · " + esc(state.academic.department) : "") + '</p></div></header><div class="kv-card"><div class="kv-card-head"><h2 class="kv-card-title">Project Collaboration Preview</h2><button class="btn btn-primary btn-sm" type="button" data-go="projects-overview">Open Projects</button></div><div class="kv-card-body"><p class="kv-muted-line">Project Collaboration is planned for an upcoming phase of KOLEVO.</p><p class="kv-muted-line" style="margin-top:.5rem;">' + state.data.projects.items.length + ' project(s) · ' + openTasks + ' open task(s).</p></div></div></div>';
                    main.querySelectorAll('[data-go]').forEach(function(b) { b.addEventListener('click', function() { navigate(b.getAttribute('data-go')); }); });
                }
                return;
            }

            setCrumb("Workspace", "Dashboard");
            setQuickAction("Log Daily Entry", function() {
                selectedLogbookDate = todayIso();
                const setupTmp = state.serviceSetup.siwes || {};
                if (setupTmp.startDate) {
                    const diffDays = Math.floor((Date.parse(todayIso()) - Date.parse(getMondayIso(setupTmp.startDate))) / 86400000);
                    selectedLogbookWeek = Math.max(1, Math.min(52, Math.floor(diffDays / 7) + 1));
                }
                editingDailyId = null;
                navigate("siwes-logbook");
            });

            const fullName = (state.account.fullName || "Student").trim();
            const firstName = fullName.split(/\s+/)[0] || "Student";
            const setup = state.serviceSetup.siwes || {};
            const acad = state.academic || {};
            const siwes = state.data.siwes || {};
            const logbook = (siwes.logbook || []).slice().sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });
            const dailies = Array.isArray(siwes.dailyRecords) ? siwes.dailyRecords : [];
            const voices = Array.isArray(siwes.voiceNotes) ? siwes.voiceNotes : [];
            const cfgDays = normalizeDays(setup.workingDays);

            // Compute expected placement duration & completion strictly from real configured dates + saved records
            let totalWeeks = 24;
            if (setup.startDate && setup.endDate) {
                const ms = Date.parse(setup.endDate) - Date.parse(setup.startDate);
                if (ms > 0) totalWeeks = Math.max(1, Math.min(52, Math.round(ms / (7 * 86400000))));
            } else {
                totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(setup)) || 24);
            }

            const weekByNum = {};
            logbook.forEach(function(w) { weekByNum[Number(w.week)] = w; });
            const completedWeeks = logbook.filter(function(w) { return w.status === "Completed"; }).length;
            const recordedWeeks = logbook.filter(function(w) {
                const hasDays = w.dayEntries && Object.keys(w.dayEntries).some(function(k) { return w.dayEntries[k] && String(w.dayEntries[k].text || "").trim(); });
                return hasDays || String(w.summary || "").trim();
            }).length;
            const draftWeeks = Math.max(0, recordedWeeks - completedWeeks);
            const progressPct = totalWeeks ? Math.min(100, Math.round((completedWeeks / totalWeeks) * 100)) : 0;

            // Determine current calendar week number if placement dates are configured
            let activeCalendarWeek = 1;
            let elapsedLabel = "Set placement dates in Settings to track calendar pace.";
            if (setup.startDate && setup.endDate) {
                const startMs = Date.parse(setup.startDate);
                const endMs = Date.parse(setup.endDate);
                const nowMs = Date.now();
                if (nowMs < startMs) {
                    elapsedLabel = "Training begins " + formatDate(setup.startDate);
                    activeCalendarWeek = 1;
                } else if (nowMs > endMs) {
                    elapsedLabel = "Placement period concluded " + formatDate(setup.endDate);
                    activeCalendarWeek = totalWeeks;
                } else {
                    const calPct = Math.round(((nowMs - startMs) / (endMs - startMs)) * 100);
                    const wElapsed = Math.max(1, Math.min(totalWeeks, Math.floor((nowMs - startMs) / (7 * 86400000)) + 1));
                    activeCalendarWeek = wElapsed;
                    elapsedLabel = "Week " + wElapsed + " of " + totalWeeks + " · " + calPct + "% of placement period elapsed";
                }
            } else if (setup.startDate) {
                const startMs = Date.parse(setup.startDate);
                const nowMs = Date.now();
                if (nowMs >= startMs) {
                    activeCalendarWeek = Math.max(1, Math.min(totalWeeks, Math.floor((nowMs - startMs) / (7 * 86400000)) + 1));
                    elapsedLabel = "Currently in Week " + activeCalendarWeek + " · Started " + formatDate(setup.startDate);
                } else {
                    elapsedLabel = "Starts " + formatDate(setup.startDate);
                }
            }

            // Compute subtitle strictly from real profile data
            const subtitleParts = [];
            if (acad.institution) subtitleParts.push(acad.institution);
            if (acad.department) subtitleParts.push(acad.department);
            if (setup.orgName) subtitleParts.push(setup.orgName);
            const heroSubtitle = subtitleParts.length ? subtitleParts.join(" · ") : "Your SIWES training workspace at a glance.";

            // Count real records logged this active week
            const activeWeekStart = setup.startDate ?
                getMondayIso(addDaysIso(setup.startDate, (activeCalendarWeek - 1) * 7)) :
                getMondayIso(todayIso());
            const activeWeekEnd = addDaysIso(activeWeekStart, 6);
            const savedThisWeekCount = dailies.filter(function(d) {
                return d.date && d.date >= activeWeekStart && d.date <= activeWeekEnd;
            }).length;

            // Real recent activity timeline (Logbook weeks, Daily records, Voice notes)
            const timeline = [];
            dailies.forEach(function(d) {
                const wkNum = setup.startDate && d.date ?
                    Math.max(1, Math.floor((Date.parse(d.date) - Date.parse(getMondayIso(setup.startDate))) / (7 * 86400000)) + 1) :
                    null;
                timeline.push({
                    sortDate: d.updatedAt || d.date || "",
                    displayDate: d.date || "",
                    title: (d.description || d.title || "Daily record").split(/\n/)[0].slice(0, 140),
                    meta: "Daily record" + (wkNum ? " · Week " + wkNum : "") + (d.status ? " · " + d.status : ""),
                    kind: "daily",
                    week: wkNum || activeCalendarWeek,
                    date: d.date || "",
                });
            });
            logbook.forEach(function(w) {
                if (!String(w.summary || "").trim()) return;
                timeline.push({
                    sortDate: w.updatedAt || w.weekStart || "",
                    displayDate: w.weekStart || "",
                    title: "Week " + w.week + (w.dateRange ? " · " + w.dateRange : ""),
                    meta: "Weekly logbook · " + (w.status || "Draft"),
                    kind: "week",
                    week: Number(w.week) || 1,
                    date: "",
                });
            });
            voices.forEach(function(v) {
                timeline.push({
                    sortDate: v.date || v.createdAt || "",
                    displayDate: v.date || "",
                    title: v.title || "Voice note recording",
                    meta: "Voice note" + (v.durationSec ? " · " + formatDuration(v.durationSec) : "") + (v.weekNumber ? " · Week " + v.weekNumber : ""),
                    kind: "voice",
                    week: v.weekNumber || activeCalendarWeek,
                    date: v.date || "",
                });
            });
            timeline.sort(function(a, b) { return String(b.sortDate || "").localeCompare(String(a.sortDate || "")); });

            // Week cells matrix
            const matrixCells = [];
            for (let wn = 1; wn <= totalWeeks; wn++) {
                const rec = weekByNum[wn];
                const hasWeekDaily = setup.startDate ?
                    (function() {
                        const ws = getMondayIso(addDaysIso(setup.startDate, (wn - 1) * 7));
                        const we = addDaysIso(ws, 6);
                        return dailies.some(function(d) { return d.date && d.date >= ws && d.date <= we; });
                    })() :
                    false;
                const isDone = rec && rec.status === "Completed";
                const isDraft = (rec && !isDone) || (!rec && hasWeekDaily);
                const isCurrent = wn === activeCalendarWeek;
                const cls = (isDone ? " is-done" : (isDraft ? " is-draft" : "")) + (isCurrent ? " is-current" : "");
                const label = "Week " + wn + ": " + (isDone ? "Completed" : (isDraft ? "In progress" : "Not recorded yet"));
                matrixCells.push(
                    '<button type="button" class="dash-week-cell' + cls + '" data-open-week="' + wn + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">W' + wn + "</button>"
                );
            }

            const missingSetup = !setup.orgName || !setup.startDate || !cfgDays.length;

            main.innerHTML =
                '<div class="view-stage dash-stage">' +
                // 1. Welcome section with ONLY 3 quick actions
                '<header class="dash-hero">' +
                '<div class="dash-hero-copy">' +
                '<p class="dash-eyebrow">SIWES Command Centre</p>' +
                '<h1 class="dash-title">Welcome back, ' + esc(firstName) + '.</h1>' +
                '<p class="dash-subtitle">' + esc(heroSubtitle) + '</p>' +
                '</div>' +
                '<div class="dash-actions" role="group" aria-label="Quick actions">' +
                '<button class="btn btn-primary" type="button" data-dash-nav="log-daily">' + ICONS.plus + '<span>Log Daily Entry</span></button>' +
                '<button class="btn btn-secondary" type="button" data-dash-nav="logbook">' + ICONS.book + '<span>Logbook</span></button>' +
                '</div></header>' +
                (missingSetup ?
                    '<div class="kv-inline-banner" role="status"><span>Complete your host organisation, placement dates, and working days in Settings so weekly date ranges stay accurate.</span><button class="btn btn-secondary btn-sm" type="button" data-go="placement">Edit placement</button></div>' :
                    "") +
                // 2. Real KPI strip (strictly derived from saved records)
                '<section class="dash-metrics" aria-label="SIWES progress metrics">' +
                '<div class="dash-metric"><span class="dash-metric-label">Completed weeks</span><span class="dash-metric-value">' + completedWeeks + '<span class="dash-metric-denom"> / ' + totalWeeks + '</span></span><span class="dash-metric-sub">' + draftWeeks + ' week(s) in progress</span></div>' +
                '<div class="dash-metric"><span class="dash-metric-label">Daily records</span><span class="dash-metric-value">' + dailies.length + '</span><span class="dash-metric-sub">' + savedThisWeekCount + ' logged in Week ' + activeCalendarWeek + '</span></div>' +
                '<div class="dash-metric"><span class="dash-metric-label">Voice notes</span><span class="dash-metric-value">' + voices.length + '</span><span class="dash-metric-sub">' + (voices.length ? "Saved audio recordings" : "None recorded yet") + '</span></div>' +
                '<div class="dash-metric"><span class="dash-metric-label">Overall completion</span><span class="dash-metric-value">' + progressPct + '%</span><span class="dash-metric-sub">' + esc(setup.startDate && setup.endDate ? ("Ends " + formatDate(setup.endDate)) : "Set end date in placement") + '</span></div>' +
                '</section>' +
                // 3. Asymmetric 2-column command grid
                '<div class="dash-grid">' +
                '<div class="dash-col-main">' +
                // Weekly Progress Presentation
                '<section class="kv-card">' +
                '<div class="kv-card-head">' +
                '<div><h2 class="kv-card-title">Weekly training progress</h2><p class="kv-card-meta">' + esc(elapsedLabel) + '</p></div>' +
                '<span class="dash-pct-readout">' + progressPct + '%</span>' +
                '</div>' +
                '<div class="kv-card-body">' +
                '<div class="dash-track" role="progressbar" aria-valuenow="' + progressPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="SIWES completion progress">' +
                '<div class="dash-track-fill" style="width: ' + progressPct + '%;"></div></div>' +
                '<div class="dash-week-matrix">' + matrixCells.join("") + '</div>' +
                '<div class="dash-week-legend">' +
                '<span><i class="dash-legend-dot is-done"></i>Completed</span>' +
                '<span><i class="dash-legend-dot is-draft"></i>In progress</span>' +
                '<span><i class="dash-legend-dot"></i>Not recorded</span>' +
                '<span><i class="dash-legend-dot is-current"></i>Current week</span>' +
                '</div>' +
                '</div></section>' +
                // Recent Activity
                '<section class="kv-card">' +
                '<div class="kv-card-head"><h2 class="kv-card-title">Recent activity</h2><button class="inline-action" type="button" data-dash-nav="logbook">Open Logbook</button></div>' +
                (timeline.length ?
                    '<div class="dash-activity-list">' + timeline.slice(0, 7).map(function(item) {
                        return '<button type="button" class="dash-activity-row" data-act-week="' + esc(item.week || 1) + '" data-act-date="' + esc(item.date || "") + '">' +
                            '<div class="dash-activity-copy">' +
                            '<p class="dash-activity-title">' + esc(item.title) + '</p>' +
                            '<p class="dash-activity-meta">' + esc(item.meta) + (item.displayDate ? " · " + esc(formatDate(item.displayDate)) : "") + '</p>' +
                            '</div>' +
                            '<span class="dash-activity-arrow" aria-hidden="true">' + ICONS.arrowRight + '</span>' +
                            '</button>';
                    }).join("") + '</div>' :
                    '<div class="kv-card-body"><p class="kv-muted-line">No saved records yet. Click Log Daily Entry to record your first day of training.</p></div>') +
                '</section>' +
                '</div>' +
                '<div class="dash-col-side">' +
                // Live KOLEVO AI Insights (compact, grounded, streaming)
                '<section class="kv-card kv-card--ai">' +
                '<div class="kv-card-head">' +
                '<h2 class="kv-card-title kv-card-title--ai">' + ICONS.sparkles + '<span>KOLEVO AI Insights</span></h2>' +
                '<button class="btn btn-ai-subtle btn-sm" type="button" id="dash-ai-run"' + (aiState.dashboardInsightStreaming ? " disabled" : "") + '>' +
                (aiState.dashboardInsight ? "Refresh" : "Summarise") + '</button>' +
                '</div>' +
                '<div class="kv-card-body">' +
                '<div id="dash-ai-error" class="ai-error-banner" style="margin: 0 0 0.75rem;"' + (aiState.dashboardInsightError ? "" : " hidden") + '>' + esc(aiState.dashboardInsightError || "") + '</div>' +
                '<div id="dash-ai-body" class="ai-msg-body dash-ai-body">' +
                (aiState.dashboardInsight ?
                    renderSafeMarkdown(aiState.dashboardInsight) :
                    '<p class="kv-muted-line">Generate a concise progress summary from your actual saved placement and logbook entries.</p>') +
                '</div>' +
                '<div class="dash-ai-foot">' +
                (aiState.dashboardInsightStreaming ? '<button class="btn btn-secondary btn-sm" type="button" id="dash-ai-stop">Stop</button>' : "") +
                '</div></div></section>' +
                // Placement Snapshot
                '<section class="kv-card">' +
                '<div class="kv-card-head"><h2 class="kv-card-title">Placement details</h2><button class="inline-action" type="button" data-go="placement">Edit</button></div>' +
                '<div class="kv-card-body"><dl class="dash-kv">' +
                '<div><dt>Organisation</dt><dd>' + esc(setup.orgName || "Not set") + '</dd></div>' +
                '<div><dt>Department / Unit</dt><dd>' + esc(setup.unit || "Not set") + '</dd></div>' +
                '<div><dt>Supervisor</dt><dd>' + esc(setup.supervisor || "Not set") + '</dd></div>' +
                '<div><dt>Working days</dt><dd>' + esc(cfgDays.length ? cfgDays.map(function(d) { return DAY_SHORT_MAP[d]; }).join(", ") : "Not set") + '</dd></div>' +
                '<div><dt>Start date</dt><dd>' + esc(setup.startDate ? formatDate(setup.startDate) : "Not set") + '</dd></div>' +
                '<div><dt>End date</dt><dd>' + esc(setup.endDate ? formatDate(setup.endDate) : "Not set") + '</dd></div>' +
                '</dl></div></section>' +
                '</div></div></div>';

            // Bindings
            main.querySelectorAll("[data-go]").forEach(function(b) {
                b.addEventListener("click", function() { navigate(b.getAttribute("data-go")); });
            });
            main.querySelectorAll("[data-dash-nav]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const dest = b.getAttribute("data-dash-nav");
                    if (dest === "log-daily") {
                        selectedLogbookWeek = activeCalendarWeek;
                        selectedLogbookDate = todayIso();
                        navigate("siwes-logbook");
                        window.setTimeout(function() {
                            const ta = document.getElementById("lb-main-note");
                            if (ta) ta.focus();
                        }, 60);
                    } else if (dest === "logbook") {
                        selectedLogbookWeek = activeCalendarWeek;
                        navigate("siwes-logbook");
                    } else if (dest === "ai") {
                        navigate("siwes-ai");
                    }
                });
            });
            main.querySelectorAll("[data-open-week]").forEach(function(cell) {
                cell.addEventListener("click", function() {
                    selectedLogbookWeek = Number(cell.getAttribute("data-open-week")) || 1;
                    selectedLogbookDate = "";
                    navigate("siwes-logbook");
                });
            });
            main.querySelectorAll("[data-act-week]").forEach(function(row) {
                row.addEventListener("click", function() {
                    selectedLogbookWeek = Number(row.getAttribute("data-act-week")) || activeCalendarWeek;
                    selectedLogbookDate = row.getAttribute("data-act-date") || "";
                    navigate("siwes-logbook");
                });
            });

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
                        prompt: "Summarize my actual SIWES training progress, logbook documentation gaps, and recommended next actions based strictly on my saved records.",
                        signal: ctrl.signal,
                        onDelta: function(chunk) {
                            aiState.dashboardInsight += chunk;
                            const bodyEl = document.getElementById("dash-ai-body");
                            if (bodyEl) bodyEl.innerHTML = renderSafeMarkdown(aiState.dashboardInsight);
                        },
                        onError: function(msg) {
                            aiState.dashboardInsightError = msg;
                        },
                        onAbort: function() { /* keep partial output */ },
                        onDone: function() { /* done */ },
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
            const token = await getAuthBearerToken();
            if (!token) {
                aiState.conversations = readLocalAiConversations();
                aiState.persistence = "local";
                aiState.conversationsLoaded = true;
                return;
            }
            try {
                const res = await fetch("./api/ai/conversations", {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                const data = await res.json().catch(function() { return {}; });
                if (res.ok && data.persistence === "supabase") {
                    aiState.conversations = Array.isArray(data.conversations) ? data.conversations : [];
                    aiState.persistence = "supabase";
                } else {
                    aiState.conversations = readLocalAiConversations();
                    aiState.persistence = "local";
                }
            } catch (_err) {
                aiState.conversations = readLocalAiConversations();
                aiState.persistence = "local";
            }
            aiState.conversationsLoaded = true;
            try {
                const statusRes = await fetch("./api/ai/status", {
                    headers: { Authorization: "Bearer " + token },
                    cache: "no-store",
                });
                if (statusRes.ok) {
                    const st = await statusRes.json().catch(function() { return {}; });
                    aiState.configured = Boolean(st.configured);
                }
            } catch (_err) { /* ignore */ }
        }

        function saveLocalAiSnapshot(title) {
            if (aiState.persistence !== "local" || !aiState.messages.length) return;
            const list = readLocalAiConversations();
            const id = aiState.conversationId || uid("aic");
            aiState.conversationId = id;
            const entry = {
                id: id,
                mode: aiState.mode,
                title: (title || aiState.messages[0].text || "Conversation").replace(/\s+/g, " ").slice(0, 72),
                updated_at: new Date().toISOString(),
                messages: aiState.messages.slice(-40),
            };
            const filtered = list.filter(function(c) { return c.id !== id; });
            filtered.unshift(entry);
            writeLocalAiConversations(filtered);
            aiState.conversations = filtered;
        }

        function openInsertLogbookStatementModal(rawStatement) {
            const statement = String(rawStatement || "").trim();
            if (!statement) return;
            const setup = (state.serviceSetup && state.serviceSetup.siwes) || {};
            const siwes = ensureSiwesMeta();
            siwes.logbook = Array.isArray(siwes.logbook) ? siwes.logbook : [];
            siwes.dailyRecords = Array.isArray(siwes.dailyRecords) ? siwes.dailyRecords : [];

            const configuredDays = normalizeDays(setup.workingDays);
            const effectiveDays = configuredDays.length ? configuredDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
            const defaultDate = selectedLogbookDate || todayIso();
            const anchorMonday = setup.startDate ? getMondayIso(setup.startDate) : getMondayIso(defaultDate);

            const wrap = document.createElement("div");
            wrap.className = "ai-insert-modal";
            wrap.innerHTML =
                '<form class="modal-form" id="ai-insert-form">' +
                '<div class="field">' +
                '<label class="field-label" for="ai-insert-date">Target logbook date</label>' +
                '<input class="input" id="ai-insert-date" type="date" value="' + esc(defaultDate) + '" required />' +
                "</div>" +
                '<div class="field">' +
                '<label class="field-label">Statement to insert</label>' +
                '<div class="ai-insert-preview" id="ai-insert-preview">' + esc(statement) + "</div>" +
                '<p class="field-hint">Only the refined statement above will be saved into the selected day\'s activity field.</p>' +
                "</div>" +
                '<div class="modal-footer">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="ai-insert-cancel">Cancel</button>' +
                '<button class="btn btn-primary btn-sm" type="submit" id="ai-insert-confirm">Insert statement</button>' +
                "</div></form>";

            const modal = openModal({ title: "Insert into Logbook", content: wrap });
            const cancelBtn = wrap.querySelector("#ai-insert-cancel");
            if (cancelBtn) cancelBtn.addEventListener("click", function() { modal.close(); });

            wrap.querySelector("#ai-insert-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const dateInp = wrap.querySelector("#ai-insert-date");
                const targetDate = (dateInp && dateInp.value) || defaultDate;
                const dayName = getWeekdayName(targetDate) || "Monday";
                const headline = statement.split(/[\n.!?]/)[0].trim().slice(0, 72) || (dayName + " logbook entry");

                // Update dailyRecords with ONLY the refined statement
                let dr = siwes.dailyRecords.find(function(d) { return d.date === targetDate; });
                if (dr) {
                    dr.entryType = dr.entryType || "quick";
                    dr.dayOfWeek = dayName;
                    dr.title = headline;
                    dr.description = statement;
                    dr.status = "Completed";
                    dr.updatedAt = new Date().toISOString();
                } else {
                    dr = {
                        id: uid("dr"),
                        entryType: "quick",
                        date: targetDate,
                        dayOfWeek: dayName,
                        resumptionTime: "",
                        closingTime: "",
                        title: headline,
                        description: statement,
                        tools: "",
                        technologies: "",
                        skills: "",
                        challenges: "",
                        lessons: "",
                        notes: "",
                        status: "Completed",
                        attachments: [],
                        voiceNoteIds: [],
                        updatedAt: new Date().toISOString(),
                    };
                    siwes.dailyRecords.unshift(dr);
                }

                // Sync matching weekly logbook record so Dashboard, PDF export & AI context stay aligned
                const targetMonday = getMondayIso(targetDate);
                const diffDays = Math.floor((Date.parse(targetMonday) - Date.parse(anchorMonday)) / 86400000);
                const weekNum = Math.max(1, Math.min(52, Math.floor(diffDays / 7) + 1));
                const activeSlots = computeWeekWorkingSlots(targetMonday, effectiveDays);
                const dateRangeLabel = activeSlots.length ?
                    formatWeekRangeLabel(activeSlots) :
                    (formatDate(targetMonday) + " – " + formatDate(addDaysIso(targetMonday, 6)));

                let weekRec = siwes.logbook.find(function(w) { return Number(w.week) === weekNum; });
                if (!weekRec) {
                    weekRec = {
                        id: uid("lb"),
                        week: weekNum,
                        weekStart: targetMonday,
                        dateRange: dateRangeLabel,
                        status: "Draft",
                        summary: "",
                        tools: "",
                        skills: "",
                        dailyRecordIds: [],
                        challenges: "",
                        dayEntries: {},
                        voiceNoteIds: [],
                        attachments: [],
                    };
                    siwes.logbook.push(weekRec);
                }
                weekRec.weekStart = targetMonday;
                weekRec.dateRange = dateRangeLabel;
                weekRec.dayEntries = weekRec.dayEntries && typeof weekRec.dayEntries === "object" ? weekRec.dayEntries : {};
                const prevVoiceIds = (weekRec.dayEntries[dayName] && Array.isArray(weekRec.dayEntries[dayName].voiceNoteIds)) ?
                    weekRec.dayEntries[dayName].voiceNoteIds : [];
                weekRec.dayEntries[dayName] = {
                    date: targetDate,
                    text: statement,
                    voiceNoteIds: prevVoiceIds.slice(),
                };
                weekRec.dailyRecordIds = Array.from(new Set((weekRec.dailyRecordIds || []).concat([dr.id])));
                weekRec.summary = buildSummaryFromDayEntries(weekRec.dayEntries, activeSlots) || statement;
                const filledCount = activeSlots.filter(function(sl) {
                    const entry = weekRec.dayEntries[sl.day];
                    return Boolean(entry && ((entry.text && entry.text.trim()) || (Array.isArray(entry.voiceNoteIds) && entry.voiceNoteIds.length)));
                }).length;
                weekRec.status = (activeSlots.length && filledCount >= activeSlots.length) ? "Completed" : "Draft";
                weekRec.updatedAt = new Date().toISOString();

                selectedLogbookWeek = weekNum;
                selectedLogbookDate = targetDate;
                logbookSaveFeedback = { mode: "saved", text: "Inserted refined statement for " + dayName + ", " + formatDate(targetDate) + "." };
                writeState(state);
                scheduleCloudWorkspaceSync();
                modal.close();
                toast("Inserted into Week " + weekNum + " (" + dayName + ").", "success");
            });
        }

        function renderKolevoAI() {
            setCrumb("Intelligence", "KOLEVO AI");
            setQuickAction("New chat", function() {
                if (aiState.abortController) { try { aiState.abortController.abort(); } catch (_e) { /* ignore */ } }
                aiState.conversationId = null;
                aiState.messages = [];
                aiState.error = "";
                aiState.streamStatus = "";
                aiState.streaming = false;
                aiHistoryDrawerOpen = false;
                renderKolevoAI();
            });

            if (!aiState.conversationsLoaded) {
                loadAiConversations().then(function() {
                    if ((currentView === "siwes-ai" || currentView === "swep-ai")) renderKolevoAI();
                });
            }

            const modeMeta = getAiModeMeta(aiState.mode);
            const starters = AI_STARTER_PROMPTS[aiState.mode] || AI_STARTER_PROMPTS.general;
            const chapters = (state.data.siwes && state.data.siwes.reportChapters) || [];
            const weeks = ((state.data.siwes && state.data.siwes.logbook) || [])
                .slice()
                .sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });

            function buildHistoryItemsHtml(query) {
                const q = String(query || "").trim().toLowerCase();
                const filtered = aiState.conversations.filter(function(c) {
                    if (!q) return true;
                    const mLabel = getAiModeMeta(c.mode).label.toLowerCase();
                    return String(c.title || "").toLowerCase().indexOf(q) !== -1 || mLabel.indexOf(q) !== -1;
                });
                if (!aiState.conversations.length) {
                    return '<div class="ai-history-empty">' +
                        '<strong>No conversations yet</strong>' +
                        '<span>Ask a question or start a research thread to save it here.</span>' +
                        '</div>';
                }
                if (!filtered.length) {
                    return '<div class="ai-history-empty">' +
                        '<strong>No matches</strong>' +
                        '<span>Try another keyword to find a past conversation.</span>' +
                        '</div>';
                }
                return filtered.map(function(c) {
                    const active = c.id === aiState.conversationId;
                    const cMode = getAiModeMeta(c.mode);
                    const relTime = formatAiRelativeTime(c.updated_at);
                    return '<div class="ai-history-item' + (active ? " is-active" : "") + '" data-ai-load="' + esc(c.id) + '">' +
                        '<button type="button" class="ai-history-load" data-ai-load-btn="' + esc(c.id) + '">' +
                        '<span class="ai-history-title">' + esc(c.title || "Conversation") + "</span>" +
                        '<span class="ai-history-meta">' + esc(cMode.shortLabel) + (relTime ? " · " + esc(relTime) : "") + "</span>" +
                        "</button>" +
                        '<button class="ai-history-del" type="button" data-ai-del="' + esc(c.id) + '" aria-label="Delete conversation">' + ICONS.trash + "</button>" +
                        "</div>";
                }).join("");
            }

            const historyHtml = buildHistoryItemsHtml(aiState.historyQuery);

            const typingIndicatorHtml =
                '<div class="ai-thinking" aria-label="KOLEVO AI is working on your response">' +
                '<div class="ai-typing" aria-hidden="true"><span></span><span></span><span></span></div>' +
                '<span class="ai-thinking-label" id="ai-thinking-label">' +
                esc(aiState.streamStatus || (aiState.webSearch ? "Searching web sources and drafting response..." : "Thinking...")) +
                "</span></div>";

            const modeTabsHtml = AI_MODES.map(function(m) {
                const isActive = m.id === modeMeta.id;
                return '<button type="button" class="ai-mode-tab' + (isActive ? " is-active" : "") + '" data-ai-mode="' + esc(m.id) + '" aria-pressed="' + String(isActive) + '">' +
                    '<span class="ai-mode-tab-icon" aria-hidden="true">' + (ICONS[m.icon] || ICONS.chat) + "</span>" +
                    '<span>' + esc(m.shortLabel) + "</span></button>";
            }).join("");

            const messagesHtml = aiState.messages.length ?
                aiState.messages.map(function(m, idx) {
                    if (m.role === "user") {
                        return '<article class="ai-msg-row ai-msg-row--user">' +
                            '<div class="ai-msg ai-msg--user">' + esc(m.text) + "</div>" +
                            "</article>";
                    }
                    const isLast = idx === aiState.messages.length - 1;
                    const isThinking = aiState.streaming && isLast && !String(m.text || "").trim();
                    const spec = extractDiagramSpec(m.text);
                    const diagramHtml = spec ?
                        '<div class="ai-diagram-box">' +
                        '<div class="ai-diagram-head">' +
                        '<strong>Editable Diagram · ' + esc(spec.title) + "</strong>" +
                        '<span class="ai-diagram-sub">Black &amp; white ITF style</span></div>' +
                        '<div class="ai-diagram-preview" id="ai-diag-svg-' + idx + '">' + buildCustomDiagramSvg(spec) + "</div>" +
                        '<div class="form-grid-2" style="margin-bottom: 0.6rem;">' +
                        '<div class="field"><label class="field-label">Diagram title</label><input class="input" type="text" data-diag-title="' + idx + '" value="' + esc(spec.title) + '" /></div>' +
                        '<div class="field"><label class="field-label">Caption</label><input class="input" type="text" data-diag-cap="' + idx + '" value="' + esc(spec.caption) + '" /></div>' +
                        "</div>" +
                        '<div class="ai-diagram-nodes">' +
                        spec.nodes.map(function(n, ni) {
                            return '<input class="input" type="text" data-diag-node="' + idx + ":" + ni + '" value="' + esc(n.label) + '" aria-label="Node ' + (ni + 1) + ' label" />';
                        }).join("") + "</div>" +
                        '<div class="ai-diagram-actions">' +
                        '<button class="btn btn-secondary btn-sm" type="button" data-diag-dl="' + idx + '">' + ICONS.download + " Download SVG</button>" +
                        (weeks.length ?
                            '<select class="select ai-diag-week" data-diag-week="' + idx + '">' +
                            weeks.map(function(w) { return '<option value="' + esc(w.id) + '">Week ' + esc(w.week) + "</option>"; }).join("") +
                            '</select><button class="btn btn-primary btn-sm" type="button" data-diag-attach="' + idx + '">Attach to week</button>' :
                            '<span class="field-hint">Save a logbook week to attach this diagram.</span>') +
                        "</div></div>" :
                        "";

                    const validSources = Array.isArray(m.sources) ?
                        m.sources.filter(function(s) { return s && isSafeHttpLink(s.url); }) : [];
                    const sourcesHtml = validSources.length ?
                        '<div class="ai-sources">' +
                        '<div class="ai-sources-head">' +
                        '<span class="ai-sources-title">Sources · ' + validSources.length + "</span>" +
                        "</div>" +
                        '<div class="ai-sources-grid">' +
                        validSources.map(function(s, si) {
                            const domain = getSourceDomain(s.url) || "web";
                            return '<a class="ai-source-card" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' +
                                '<div class="ai-source-card-top">' +
                                '<span class="ai-source-index">' + (si + 1) + "</span>" +
                                '<span class="ai-source-domain">' + esc(domain) + "</span>" +
                                '<span class="ai-source-ext" aria-hidden="true">' + ICONS.externalLink + "</span>" +
                                "</div>" +
                                '<span class="ai-source-name">' + esc(s.title || domain) + "</span>" +
                                "</a>";
                        }).join("") + "</div></div>" :
                        "";

                    const metaParts = ["KOLEVO AI"];
                    if (m.grounded) metaParts.push("Web grounded");
                    if (m.depth === "deep") metaParts.push("Deep research");
                    if (m.urlContext) metaParts.push("Link context");
                    if (m.stopped) metaParts.push("Stopped");

                    const actions = [];
                    if (m.text && m.text.trim() && !(aiState.streaming && isLast)) {
                        actions.push('<button class="ai-msg-action" type="button" data-ai-copy="' + idx + '">' + ICONS.copy + "<span>Copy</span></button>");
                        if (isLast && aiState.lastPrompt) {
                            actions.push('<button class="ai-msg-action" type="button" data-ai-regen="1">' + ICONS.refresh + "<span>Regenerate</span></button>");
                        }
                        if (aiState.mode === "logbook") {
                            actions.push('<button class="ai-msg-action ai-msg-action--primary" type="button" data-ai-insert-logbook="' + idx + '">' + ICONS.arrowRight + "<span>Insert into Logbook</span></button>");
                        }
                        if (aiState.mode === "report" && chapters.length) {
                            actions.push('<button class="ai-msg-action ai-msg-action--primary" type="button" data-ai-save-chapter="' + idx + '"><span>Save to chapter</span></button>');
                        }
                    }

                    return (
                        '<article class="ai-msg-row ai-msg-row--assistant">' +
                        '<div class="ai-msg-avatar" aria-hidden="true">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
                        '<path d="M12 3l2 6.2L20 11l-6 2-2 6-2-6-6-2 6-1.8L12 3z"/></svg></div>' +
                        '<div class="ai-msg ai-msg--assistant">' +
                        '<div class="ai-msg-meta">' + metaParts.map(function(p, pi) {
                            return pi === 0 ? "<strong>" + esc(p) + "</strong>" : "<span>· " + esc(p) + "</span>";
                        }).join(" ") + "</div>" +
                        '<div class="ai-msg-body">' + (isThinking ? typingIndicatorHtml : renderSafeMarkdown(m.text || "")) + "</div>" +
                        diagramHtml +
                        sourcesHtml +
                        (actions.length ? '<div class="ai-msg-actions">' + actions.join("") + "</div>" : "") +
                        "</div></article>"
                    );
                }).join("") :
                '<div class="ai-empty">' +
                '<div class="ai-empty-mark" aria-hidden="true">' +
                '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/>' +
                "</svg></div>" +
                '<p class="ai-empty-kicker">KOLEVO AI · ' + esc(modeMeta.label) + "</p>" +
                '<h2 class="ai-empty-title">' + esc(modeMeta.headline) + "</h2>" +
                '<p class="ai-empty-sub">' + esc(modeMeta.hint) + "</p>" +
                '<div class="ai-starters">' +
                starters.map(function(st) {
                    return '<button class="ai-starter-btn" type="button" data-ai-starter="' + esc(st.text) + '">' +
                        '<span class="ai-starter-icon" aria-hidden="true">' + (ICONS[st.icon] || ICONS.sparkles) + "</span>" +
                        '<div class="ai-starter-copy">' +
                        '<span class="ai-starter-title">' + esc(st.title) + "</span>" +
                        '<span class="ai-starter-text">' + esc(st.text) + "</span>" +
                        "</div>" +
                        '<span class="ai-starter-arrow" aria-hidden="true">' + ICONS.arrowRight + "</span>" +
                        "</button>";
                }).join("") +
                "</div></div>";

            const configNotice = aiState.configured === false ?
                '<div class="ai-error-banner"><span>Live AI is not configured on the server yet. Add GEMINI_API_KEY in your server environment variables to enable responses.</span></div>' :
                "";

            const reportToolbar = aiState.mode === "report" && chapters.length ?
                '<div class="ai-context-strip">' +
                '<label class="ai-context-label" for="ai-report-chapter">Target chapter</label>' +
                '<select class="select ai-context-select" id="ai-report-chapter">' +
                chapters.map(function(ch) {
                    return '<option value="' + esc(ch.id) + '"' + (ch.id === aiState.reportChapterId ? " selected" : "") + ">" + esc(ch.title) + "</option>";
                }).join("") +
                "</select>" +
                '<button class="btn btn-secondary btn-sm" type="button" id="ai-report-pdf">' + ICONS.download + " Export PDF</button>" +
                "</div>" :
                "";

            const showDepthToggle = modeMeta.id === "general" || modeMeta.id === "research";
            const composerPlaceholder =
                modeMeta.id === "research" ?
                "Ask a research question or paste a URL to investigate…" :
                modeMeta.id === "general" ?
                "Ask anything — concepts, code, research, comparisons, or paste a link…" :
                "Message KOLEVO AI (" + modeMeta.label.toLowerCase() + ")…";

            main.innerHTML =
                '<div class="ai-workspace' + (aiHistoryDrawerOpen ? " is-history-open" : "") + '">' +
                '<div class="ai-sidebar-backdrop" id="ai-sidebar-backdrop" aria-hidden="true"></div>' +
                '<aside class="ai-sidebar" id="ai-sidebar" aria-label="Conversation history">' +
                '<div class="ai-sidebar-head">' +
                '<button class="btn btn-primary btn-sm ai-new-chat-btn" type="button" id="ai-new-chat">' + ICONS.plus + " New chat</button>" +
                '<button class="ai-icon-btn ai-sidebar-close" type="button" id="ai-sidebar-close" aria-label="Close conversation history">' + ICONS.close + "</button>" +
                "</div>" +
                '<div class="ai-history-search-wrap">' +
                '<span class="ai-history-search-icon" aria-hidden="true">' + ICONS.search + "</span>" +
                '<input type="search" class="ai-history-search" id="ai-history-search" placeholder="Filter conversations…" value="' + esc(aiState.historyQuery || "") + '" aria-label="Filter conversations" />' +
                "</div>" +
                '<div class="ai-history-section-label">Recent threads</div>' +
                '<div class="ai-history-list" id="ai-history-list">' + historyHtml + "</div>" +
                '<div class="ai-sidebar-foot">' +
                '<span class="ai-sync-note">' + (aiState.persistence === "supabase" ? "Synced to your account" : "Saved in this browser") + "</span>" +
                "</div>" +
                "</aside>" +
                '<section class="ai-chat-pane" aria-label="KOLEVO AI conversation">' +
                '<header class="ai-chat-head">' +
                '<div class="ai-chat-head-left">' +
                '<button class="ai-icon-btn ai-history-toggle" type="button" id="ai-history-toggle" aria-label="Toggle conversation history" aria-expanded="' + String(Boolean(aiHistoryDrawerOpen)) + '">' + ICONS.panelLeft + "</button>" +
                '<div class="ai-head-brand">' +
                '<span class="ai-head-mark" aria-hidden="true">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/></svg></span>' +
                '<div class="ai-head-title-wrap">' +
                '<h1 class="ai-head-title">KOLEVO AI</h1>' +
                '<span class="ai-head-sub">' + esc(modeMeta.label) + "</span>" +
                "</div></div>" +
                '<button class="ai-icon-btn ai-mobile-new-chat" type="button" id="ai-mobile-new-chat" aria-label="Start new chat">' + ICONS.plus + "</button>" +
                "</div>" +
                '<div class="ai-mode-tabs" role="group" aria-label="Assistant mode">' + modeTabsHtml + "</div>" +
                "</header>" +
                reportToolbar +
                configNotice +
                '<div class="ai-messages-wrap">' +
                '<div class="ai-messages" id="ai-messages" role="log" aria-live="polite">' +
                '<div class="ai-messages-inner">' + messagesHtml + "</div>" +
                "</div>" +
                '<button type="button" class="ai-scroll-bottom" id="ai-scroll-bottom" aria-label="Jump to latest message" hidden>' +
                ICONS.arrowDown + '<span>Latest</span></button>' +
                "</div>" +
                (aiState.error ?
                    '<div class="ai-error-banner" role="alert"><span>' + esc(aiState.error) + "</span>" +
                    (aiState.lastPrompt ? '<button class="btn btn-secondary btn-sm ai-retry-btn" type="button" id="ai-retry-btn">' + ICONS.refresh + "<span>Retry</span></button>" : "") + "</div>" :
                    "") +
                '<div class="ai-composer-shell">' +
                '<form class="ai-composer' + (aiState.streaming ? " is-streaming" : "") + '" id="ai-composer-form">' +
                '<textarea class="ai-composer-input" id="ai-prompt-input" rows="1" placeholder="' + esc(composerPlaceholder) + '"' + (aiState.streaming ? " disabled" : "") + ' aria-label="Message KOLEVO AI"></textarea>' +
                '<div class="ai-composer-bar">' +
                '<div class="ai-composer-tools">' +
                '<button type="button" class="ai-tool-toggle' + (aiState.webSearch ? " is-active" : "") + '" id="ai-web-toggle" aria-pressed="' + String(Boolean(aiState.webSearch)) + '">' +
                ICONS.globe + "<span>Web Search</span></button>" +
                (showDepthToggle ?
                    '<div class="ai-depth-switch" role="group" aria-label="Response depth">' +
                    '<button type="button" class="ai-depth-btn' + (aiState.researchDepth !== "deep" ? " is-active" : "") + '" data-ai-depth="standard" aria-pressed="' + String(aiState.researchDepth !== "deep") + '">Standard</button>' +
                    '<button type="button" class="ai-depth-btn' + (aiState.researchDepth === "deep" ? " is-active" : "") + '" data-ai-depth="deep" aria-pressed="' + String(aiState.researchDepth === "deep") + '">Deep</button>' +
                    "</div>" :
                    "") +
                "</div>" +
                '<div class="ai-composer-submit">' +
                '<span class="ai-composer-hint">' + (aiState.streaming ? "Generating response…" : "Enter to send · Shift+Enter newline") + "</span>" +
                (aiState.streaming ?
                    '<button class="ai-stop-btn" type="button" id="ai-stop-btn" aria-label="Stop generating">' + ICONS.stop + "<span>Stop</span></button>" :
                    '<button class="ai-send-btn" type="submit" id="ai-send-btn" disabled aria-label="Send message">' + ICONS.send + "<span>Send</span></button>") +
                "</div></div></form>" +
                '<p class="ai-composer-disclaimer">KOLEVO AI can make mistakes. Verify important details and cited sources.</p>' +
                "</div></section></div>";

            const msgEl = document.getElementById("ai-messages");
            const jumpBtn = document.getElementById("ai-scroll-bottom");
            function updateJumpButton() {
                const scroller = document.getElementById("ai-messages");
                const jBtn = document.getElementById("ai-scroll-bottom");
                if (!scroller || !jBtn) return;
                const distFromBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
                aiState.stickToBottom = distFromBottom < 120;
                jBtn.hidden = distFromBottom < 200;
            }
            if (msgEl) {
                if (aiState.stickToBottom !== false) {
                    msgEl.scrollTop = msgEl.scrollHeight;
                }
                msgEl.addEventListener("scroll", updateJumpButton, { passive: true });
            }
            if (jumpBtn && msgEl) {
                jumpBtn.addEventListener("click", function() {
                    aiState.stickToBottom = true;
                    msgEl.scrollTo({ top: msgEl.scrollHeight, behavior: "smooth" });
                    jumpBtn.hidden = true;
                });
            }

            const historyToggle = document.getElementById("ai-history-toggle");
            const sidebarClose = document.getElementById("ai-sidebar-close");
            const backdrop = document.getElementById("ai-sidebar-backdrop");

            function setDrawerOpen(next) {
                aiHistoryDrawerOpen = Boolean(next);
                const ws = main.querySelector(".ai-workspace");
                if (ws) ws.classList.toggle("is-history-open", aiHistoryDrawerOpen);
                if (historyToggle) historyToggle.setAttribute("aria-expanded", String(aiHistoryDrawerOpen));
            }
            if (historyToggle) historyToggle.addEventListener("click", function() { setDrawerOpen(!aiHistoryDrawerOpen); });
            if (sidebarClose) sidebarClose.addEventListener("click", function() { setDrawerOpen(false); });
            if (backdrop) backdrop.addEventListener("click", function() { setDrawerOpen(false); });

            function bindHistoryHandlers() {
                const listRoot = document.getElementById("ai-history-list");
                if (!listRoot) return;
                listRoot.querySelectorAll("[data-ai-load-btn]").forEach(function(btn) {
                    btn.addEventListener("click", async function() {
                        const id = btn.getAttribute("data-ai-load-btn");
                        aiHistoryDrawerOpen = false;
                        if (aiState.persistence === "supabase") {
                            const token = await getAuthBearerToken();
                            if (!token) return;
                            const res = await fetch("./api/ai/conversations/" + encodeURIComponent(id), {
                                headers: { Authorization: "Bearer " + token },
                                cache: "no-store",
                            });
                            const data = await res.json().catch(function() { return {}; });
                            if (res.ok && data.conversation) {
                                aiState.conversationId = data.conversation.id;
                                aiState.mode = data.conversation.mode || aiState.mode;
                                aiState.messages = (data.messages || []).map(function(m) {
                                    return { role: m.role, text: m.content || "", sources: Array.isArray(m.sources) ? m.sources : [] };
                                });
                                aiState.error = "";
                                renderKolevoAI();
                            } else {
                                toast(data.error || "Could not load conversation.", "error");
                            }
                        } else {
                            const local = readLocalAiConversations().find(function(c) { return c.id === id; });
                            if (local) {
                                aiState.conversationId = local.id;
                                aiState.mode = local.mode || aiState.mode;
                                aiState.messages = Array.isArray(local.messages) ? local.messages.slice() : [];
                                aiState.error = "";
                                renderKolevoAI();
                            }
                        }
                    });
                });

                listRoot.querySelectorAll("[data-ai-del]").forEach(function(delBtn) {
                    delBtn.addEventListener("click", function(e) {
                        e.stopPropagation();
                        const id = delBtn.getAttribute("data-ai-del");
                        confirmAction("Delete conversation?", "This removes the conversation history permanently.", "Delete", async function() {
                            if (aiState.persistence === "supabase") {
                                const token = await getAuthBearerToken();
                                if (token) {
                                    await fetch("./api/ai/conversations/" + encodeURIComponent(id), {
                                        method: "DELETE",
                                        headers: { Authorization: "Bearer " + token },
                                    });
                                }
                                aiState.conversations = aiState.conversations.filter(function(c) { return c.id !== id; });
                            } else {
                                const next = readLocalAiConversations().filter(function(c) { return c.id !== id; });
                                writeLocalAiConversations(next);
                                aiState.conversations = next;
                            }
                            if (aiState.conversationId === id) {
                                aiState.conversationId = null;
                                aiState.messages = [];
                            }
                            renderKolevoAI();
                        });
                    });
                });
            }
            bindHistoryHandlers();

            const histSearch = document.getElementById("ai-history-search");
            if (histSearch) {
                histSearch.addEventListener("input", function() {
                    aiState.historyQuery = histSearch.value;
                    const listRoot = document.getElementById("ai-history-list");
                    if (listRoot) {
                        listRoot.innerHTML = buildHistoryItemsHtml(aiState.historyQuery);
                        bindHistoryHandlers();
                    }
                });
            }

            main.querySelectorAll("[data-ai-mode]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const nextMode = btn.getAttribute("data-ai-mode");
                    if (!nextMode || nextMode === aiState.mode) return;
                    aiState.mode = nextMode;
                    const nextMeta = getAiModeMeta(nextMode);
                    aiState.webSearch = Boolean(nextMeta.defaultWeb);
                    aiState.error = "";
                    renderKolevoAI();
                });
            });

            const webToggle = document.getElementById("ai-web-toggle");
            if (webToggle) {
                webToggle.addEventListener("click", function() {
                    aiState.webSearch = !aiState.webSearch;
                    webToggle.classList.toggle("is-active", aiState.webSearch);
                    webToggle.setAttribute("aria-pressed", String(aiState.webSearch));
                });
            }

            main.querySelectorAll("[data-ai-depth]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const depth = btn.getAttribute("data-ai-depth") === "deep" ? "deep" : "standard";
                    aiState.researchDepth = depth;
                    main.querySelectorAll("[data-ai-depth]").forEach(function(other) {
                        const active = other.getAttribute("data-ai-depth") === depth;
                        other.classList.toggle("is-active", active);
                        other.setAttribute("aria-pressed", String(active));
                    });
                });
            });

            function resetToNewChat() {
                if (aiState.abortController) { try { aiState.abortController.abort(); } catch (_e) { /* ignore */ } }
                aiState.conversationId = null;
                aiState.messages = [];
                aiState.error = "";
                aiState.streamStatus = "";
                aiState.streaming = false;
                aiHistoryDrawerOpen = false;
                renderKolevoAI();
            }
            const newChatBtn = document.getElementById("ai-new-chat");
            if (newChatBtn) newChatBtn.addEventListener("click", resetToNewChat);
            const mobileNewChatBtn = document.getElementById("ai-mobile-new-chat");
            if (mobileNewChatBtn) mobileNewChatBtn.addEventListener("click", resetToNewChat);

            const chSel = document.getElementById("ai-report-chapter");
            if (chSel) chSel.addEventListener("change", function() { aiState.reportChapterId = chSel.value; });
            const pdfBtn = document.getElementById("ai-report-pdf");
            if (pdfBtn) pdfBtn.addEventListener("click", function() { exportServicePdf("siwes", pdfBtn); });

            // Code block Copy button delegation
            if (msgEl) {
                msgEl.addEventListener("click", function(e) {
                    const btn = e.target && e.target.closest ? e.target.closest("[data-ai-code-copy]") : null;
                    if (!btn) return;
                    const wrap = btn.closest(".ai-code-block");
                    const codeEl = wrap ? wrap.querySelector("code") : null;
                    if (!codeEl || !navigator.clipboard) return;
                    navigator.clipboard.writeText(codeEl.textContent || "").then(function() {
                        btn.textContent = "Copied";
                        window.setTimeout(function() { btn.textContent = "Copy"; }, 1400);
                    });
                });
            }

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
                    const spec = diagramDrafts[Number(btn.getAttribute("data-diag-dl"))];
                    if (spec) downloadSvgString(buildCustomDiagramSvg(spec), "kolevo-ai-diagram.svg");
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

            main.querySelectorAll("[data-ai-copy]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const msg = aiState.messages[Number(btn.getAttribute("data-ai-copy"))];
                    if (!msg || !navigator.clipboard) return;
                    navigator.clipboard.writeText(msg.text || "").then(function() {
                        toast("Copied to clipboard.", "success");
                    });
                });
            });

            main.querySelectorAll("[data-ai-insert-logbook]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const msg = aiState.messages[Number(btn.getAttribute("data-ai-insert-logbook"))];
                    if (msg && msg.text && msg.text.trim()) {
                        openInsertLogbookStatementModal(msg.text.trim());
                    }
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

            async function sendAiPrompt(promptText, opts) {
                const clean = String(promptText || "").trim();
                if (!clean || aiState.streaming) return;
                const isRegen = Boolean(opts && opts.regenerate);
                aiState.error = "";
                aiState.streamStatus = "";
                aiState.lastPrompt = clean;
                if (isRegen && aiState.messages.length >= 2 && aiState.messages[aiState.messages.length - 1].role === "assistant") {
                    aiState.messages.pop();
                } else {
                    aiState.messages.push({ role: "user", text: clean });
                }
                const reply = {
                    role: "assistant",
                    text: "",
                    sources: [],
                    grounded: Boolean(aiState.webSearch),
                    depth: showDepthToggle ? aiState.researchDepth : "standard",
                    urlContext: /https?:\/\/[^\s<>"']+/i.test(clean),
                };
                aiState.messages.push(reply);
                aiState.streaming = true;
                aiState.stickToBottom = true;
                const ctrl = new AbortController();
                aiState.abortController = ctrl;
                renderKolevoAI();

                await streamKolevoAi({
                    mode: aiState.mode,
                    webSearch: Boolean(aiState.webSearch),
                    researchDepth: showDepthToggle ? aiState.researchDepth : "standard",
                    prompt: clean,
                    history: aiState.messages.slice(0, -2),
                    conversationId: aiState.persistence === "supabase" ? aiState.conversationId : null,
                    signal: ctrl.signal,
                    onMeta: function(meta) {
                        if (meta && meta.conversationId && meta.persisted) {
                            aiState.conversationId = meta.conversationId;
                            aiState.persistence = "supabase";
                        }
                        if (meta && typeof meta.grounded === "boolean") reply.grounded = meta.grounded;
                        if (meta && typeof meta.urlContext === "boolean") reply.urlContext = meta.urlContext;
                    },
                    onStatus: function(st) {
                        if (st && st.message) {
                            aiState.streamStatus = st.message;
                            const lbl = document.getElementById("ai-thinking-label");
                            if (lbl) lbl.textContent = st.message;
                        }
                    },
                    onDelta: function(chunk) {
                        reply.text += chunk;
                        const boxes = main.querySelectorAll(".ai-msg--assistant .ai-msg-body");
                        const lastBox = boxes[boxes.length - 1];
                        if (lastBox) lastBox.innerHTML = renderSafeMarkdown(reply.text);
                        const scroller = document.getElementById("ai-messages");
                        if (scroller && aiState.stickToBottom !== false) {
                            scroller.scrollTop = scroller.scrollHeight;
                        } else {
                            updateJumpButton();
                        }
                    },
                    onSources: function(sources) {
                        reply.sources = sources;
                    },
                    onError: function(errMsg) {
                        aiState.error = errMsg;
                        if (!reply.text.trim()) aiState.messages.pop();
                    },
                    onAbort: function() {
                        if (!reply.text.trim()) {
                            aiState.messages.pop();
                        } else {
                            reply.stopped = true;
                        }
                    },
                    onDone: function() {
                        if (reply.text.trim()) saveLocalAiSnapshot(clean);
                    },
                });

                aiState.streaming = false;
                aiState.streamStatus = "";
                aiState.abortController = null;
                if (aiState.persistence === "supabase" && aiState.conversationId) {
                    loadAiConversations().then(function() { if ((currentView === "siwes-ai" || currentView === "swep-ai")) renderKolevoAI(); });
                } else if ((currentView === "siwes-ai" || currentView === "swep-ai")) {
                    renderKolevoAI();
                }
            }

            main.querySelectorAll("[data-ai-regen]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    if (aiState.lastPrompt) sendAiPrompt(aiState.lastPrompt, { regenerate: true });
                });
            });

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
            const sendBtn = document.getElementById("ai-send-btn");
            if (form && inp) {
                function syncComposerState() {
                    inp.style.height = "auto";
                    inp.style.height = Math.min(180, Math.max(46, inp.scrollHeight)) + "px";
                    if (sendBtn) {
                        sendBtn.disabled = aiState.streaming || !inp.value.trim();
                    }
                }
                syncComposerState();
                inp.addEventListener("input", syncComposerState);
                form.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const val = inp.value.trim();
                    if (!val || aiState.streaming) return;
                    inp.value = "";
                    syncComposerState();
                    sendAiPrompt(val);
                });
                inp.addEventListener("keydown", function(e) {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (!inp.value.trim() || aiState.streaming) return;
                        form.dispatchEvent(new Event("submit"));
                    }
                });
            }
        }

        /* ----------------------------------------------------------------------
           2. Dedicated Service Overviews (SWEP)
           ---------------------------------------------------------------------- */
        function renderServiceOverview(key) {
            const label = SERVICE_META[key].short;
            const isSiwes = key === "siwes";
            const overviewFirstName = (state.account.fullName || "Student").trim().split(/\s+/)[0] || "Student";
            setCrumb(label, label + " Overview");
            setQuickAction(isSiwes ? "Quick Daily Record" : "Add weekly record", function() {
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

            const swepUnified = isSiwes ? [] : getSwepUnifiedRecords();
            const primaryCount = isSiwes ? state.data.siwes.logbook.length : swepUnified.length;
            const donePrimary = isSiwes ?
                state.data.siwes.logbook.filter(function(x) { return x.status === "Completed"; }).length :
                swepUnified.filter(function(x) { return x.status === "Completed"; }).length;
            const draftPrimary = primaryCount - donePrimary;
            const secondaryCount = isSiwes ? state.data.siwes.dailyRecords.length : (state.data.swep.voiceNotes || []).length;
            const evidenceCount = state.data[key].evidence.length;
            const voiceCount = (state.data[key].voiceNotes || []).length;
            const openReminders = state.data[key].reminders.filter(function(r) { return !r.done; }).length;
            const pct = primaryCount ? Math.round((donePrimary / primaryCount) * 100) : 0;

            const recentRecords = isSiwes ?
                state.data.siwes.dailyRecords.slice().sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4) :
                swepUnified.slice(0, 4);

            const recentWeeks = isSiwes ?
                state.data.siwes.logbook.slice().sort(function(a, b) { return (Number(b.week) || 0) - (Number(a.week) || 0); }).slice(0, 3) :
                swepUnified.slice(0, 3);

            main.innerHTML =
                '<div class="view-stage">' +
                (isSiwes ?
                    '<div class="module-header module-header--blue"><div><span class="module-eyebrow">' + esc(SERVICE_META[key].label) + '</span><h1 class="view-title">' + esc(label) + ' Overview</h1><p class="view-subtitle">Track logbook progress, daily activity records, evidence, and upcoming SIWES actions.</p></div><div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="ov-download-pdf">Download PDF</button></div></div>' :
                    '<section class="swep-dashboard-hero"><div class="swep-dashboard-hero-copy"><p class="dash-eyebrow">SWEP Workspace</p><h1 class="dash-title">Welcome back, ' + esc(overviewFirstName) + '.</h1><p class="dash-subtitle">Your practical training workspace at a glance.</p></div><div class="swep-dashboard-hero-actions"><button class="btn btn-primary" type="button" data-go="swep-records">' + ICONS.book + '<span>Program and Activities</span></button><button class="btn btn-secondary" type="button" id="ov-download-pdf">Download PDF</button></div></section>') +
                '<div class="kpi-grid">' +
                '<div class="kpi-card ' + (isSiwes ? "kpi-card--blue" : "kpi-card--mint") + '"><span class="kpi-label">' + (isSiwes ? "Logged weeks" : "Program and Activities") + '</span><span class="kpi-value tabular">' + primaryCount + '</span><span class="kpi-meta">' + donePrimary + " completed (" + pct + "%)</span></div>" +
                '<div class="kpi-card"><span class="kpi-label">' + (isSiwes ? "Daily records" : "Voice notes") + '</span><span class="kpi-value tabular">' + secondaryCount + '</span><span class="kpi-meta">Saved entries</span></div>' +
                '<div class="kpi-card"><span class="kpi-label">Evidence items</span><span class="kpi-value tabular">' + evidenceCount + '</span><span class="kpi-meta">Files &amp; photos</span></div>' +
                '<div class="kpi-card"><span class="kpi-label">Voice notes</span><span class="kpi-value tabular">' + voiceCount + '</span><span class="kpi-meta">Recorded audio</span></div>' +
                "</div>" +
                '<div class="overview-focus-grid" style="margin-bottom: 1.25rem;">' +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + (isSiwes ? "Logbook activity &amp; progress" : "Programme progress") + '</h2><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open logbook" : "View records") + "</button></div>" +
                '<div class="panel-body" style="display: grid; gap: 1rem;">' +
                '<div><div class="preview-progress-top"><span>' + (isSiwes ? "Weekly completion" : "Station completion") + '</span><span class="tabular">' + pct + '%</span></div><div class="progress-track"><div class="progress-fill ' + (isSiwes ? "progress-fill--blue" : "progress-fill--mint") + '" style="--progress:' + (pct / 100).toFixed(2) + '"></div></div></div>' +
                '<div class="overview-status-list">' +
                '<div class="overview-status-item"><div><strong>' + donePrimary + " completed · " + draftPrimary + ' in draft</strong><br/><span>' + (isSiwes ? "Weekly logbook status" : "Workshop station status") + '</span></div><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">Open</button></div>' +
                '<div class="overview-status-item"><div><strong>' + voiceCount + ' voice recording' + (voiceCount === 1 ? "" : "s") + '</strong><br/><span>Saved locally with your entries</span></div><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-records") + '">Manage</button></div>' +
                "</div>" +
                (recentWeeks.length ?
                    '<div class="entry-list" style="border: 1px solid var(--border-hairline); border-radius: var(--radius-sm);">' + recentWeeks.map(function(w) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + (isSiwes ? ("Week " + w.week + " · " + esc(w.dateRange)) : esc(w.week + " · " + w.title)) + '</p><p class="field-hint">' + esc(w.status || "Draft") + '</p></div></div>';
                    }).join("") + "</div>" :
                    '<p class="field-hint">' + (isSiwes ? "No weekly logbook entries yet. Start your first week from Logbook." : "No Program and Activities records yet. Add your first weekly record.") + "</p>") +
                "</div></div>" +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + esc(label) + ' actions</h2></div>' +
                '<div class="panel-body" style="display: grid; gap: 0.65rem;">' +
                '<button class="btn ' + (isSiwes ? "btn-accent" : "btn-primary") + '" ' + (isSiwes ? "" : 'style="background: var(--mint-600);" ') + 'type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-records") + '">' + (isSiwes ? "Add Quick Daily Record" : "Add Program and Activities") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open Weekly Logbook" : "Open Program and Activities") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-evidence">Manage Evidence</button>' +
                "</div></div></div>" +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Recent ' + esc(label) + ' records</h2><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-records") + '">View all</button></div>' +
                (recentRecords.length ?
                    '<div class="entry-list">' + recentRecords.map(function(r) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(isSiwes ? r.title : (r.week + " · " + r.title)) + '</p><p class="field-hint">' + esc(isSiwes ? formatDate(r.date) : "Program and Activities") + " · " + esc(r.status || "Saved") + '</p></div></div>';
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
            setCrumb("SIWES", "Quick Daily Record");
            const setup = state.serviceSetup.siwes || {};
            const scheduledDays = normalizeDays(setup.workingDays);

            setQuickAction(showDailyForm ? "Back to Quick Daily Record" : "Open full daily record form", function() {
                if (showDailyForm) {
                    showDailyForm = false;
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    renderSiwesDaily();
                } else {
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    showDailyForm = true;
                    renderSiwesDaily();
                }
            });

            if (showDailyForm) {
                const existing = editingDailyId ?
                    state.data.siwes.dailyRecords.find(function(x) { return x.id === editingDailyId; }) :
                    null;
                const initDate = existing ? existing.date : todayIso();
                const initDay = getWeekdayName(initDate);

                const linkedVoices = state.data.siwes.voiceNotes.filter(function(v) { return draftVoiceIds.includes(v.id); });

                main.innerHTML =
                    '<div class="view-stage">' +
                    '<div class="view-header"><div><h1 class="view-title">' + (existing ? "Edit detailed daily record" : "Full daily record form") + '</h1><p class="view-subtitle">Complete all relevant fields, attendance times, tools, reflections, files, and voice notes.</p></div></div>' +
                    '<form class="editor-card" id="daily-full-form">' +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">1. Date, day &amp; attendance times</p>' +
                    '<div><span class="field-hint" style="display: block; margin-bottom: 0.4rem;">Your configured working days: ' + esc(scheduledDays.length ? scheduledDays.join(", ") : "not configured yet") + "</span>" + renderWeekdayChips(scheduledDays) + "</div>" +
                    '<div class="form-grid-3">' +
                    '<div class="field"><label class="field-label" for="dr-date">Record date</label><input class="input" id="dr-date" type="date" value="' + esc(initDate) + '" required /></div>' +
                    '<div class="field"><label class="field-label" for="dr-day">Day of the week</label><input class="input" id="dr-day" type="text" value="' + esc(initDay) + '" readonly /></div>' +
                    '<div class="field"><label class="field-label" for="dr-status">Status</label><select class="select" id="dr-status"><option value="Draft"' + (existing && existing.status === "Draft" ? " selected" : "") + '>Draft</option><option value="Completed"' + (existing && existing.status === "Completed" ? " selected" : "") + ">Completed</option></select></div>" +
                    "</div>" +
                    '<div id="dr-day-hint" class="field-hint"></div>' +
                    '<div class="siwes-holiday-row" id="dr-holiday-row"></div>' +
                    '<div class="siwes-exception-grid">' +
                    '<div class="field"><label class="field-label" for="dr-exc-type">Day exception (optional)</label><select class="select" id="dr-exc-type">' +
                    SIWES_EXCEPTION_TYPES.map(function(et) { return '<option value="' + esc(et.value) + '">' + esc(et.label) + '</option>'; }).join("") +
                    '</select></div>' +
                    '<div class="field"><label class="field-label" for="dr-exc-note">Exception note (optional)</label><input class="input" id="dr-exc-note" type="text" placeholder="e.g. Verified public holiday or site outage details" /></div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="dr-rtime">Work resumption time</label><input class="input" id="dr-rtime" type="time" value="' + esc(existing ? (existing.resumptionTime || setup.startTime || "08:00") : (setup.startTime || "08:00")) + '" required /></div>' +
                    '<div class="field"><label class="field-label" for="dr-ctime">Work closing time</label><input class="input" id="dr-ctime" type="time" value="' + esc(existing ? (existing.closingTime || setup.endTime || "16:30") : (setup.endTime || "16:30")) + '" required /></div>' +
                    "</div></div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">2. Activities performed &amp; observations</p>' +
                    '<div class="field"><label class="field-label" for="dr-title">Main activities performed</label><input class="input" id="dr-title" type="text" value="' + esc(existing ? existing.title : "") + '" placeholder="Concise headline of tasks completed" required /></div>' +
                    '<div class="field"><label class="field-label" for="dr-desc">Detailed description of work completed</label><textarea class="textarea" id="dr-desc" placeholder="Describe procedures, steps taken, and outcomes..." required>' + esc(existing ? (existing.description || "") : "") + '</textarea><div class="siwes-wc-row" id="dr-desc-wc" hidden></div></div>' +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="dr-tools">Tools and equipment used</label><input class="input" id="dr-tools" type="text" value="' + esc(existing ? (existing.tools || "") : "") + '" placeholder="e.g. Multimeter, clamp meter" /></div>' +
                    '<div class="field"><label class="field-label" for="dr-tech">Technologies or processes observed</label><input class="input" id="dr-tech" type="text" value="' + esc(existing ? (existing.technologies || "") : "") + '" placeholder="e.g. Protection relay logic" /></div>' +
                    "</div></div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">3. Reflection &amp; learning</p>' +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="dr-skills">Skills acquired</label><textarea class="textarea" id="dr-skills" style="min-height: 84px;" placeholder="Technical or workplace skills practised">' + esc(existing ? (existing.skills || "") : "") + "</textarea></div>" +
                    '<div class="field"><label class="field-label" for="dr-challenges">Challenges encountered</label><textarea class="textarea" id="dr-challenges" style="min-height: 84px;" placeholder="Difficulties or blockers experienced">' + esc(existing ? (existing.challenges || "") : "") + "</textarea></div>" +
                    "</div>" +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="dr-lessons">Lessons learned</label><textarea class="textarea" id="dr-lessons" style="min-height: 84px;" placeholder="Key takeaways from today">' + esc(existing ? (existing.lessons || "") : "") + "</textarea></div>" +
                    '<div class="field"><label class="field-label" for="dr-notes">Student’s additional notes</label><textarea class="textarea" id="dr-notes" style="min-height: 84px;" placeholder="Questions for your supervisor or follow-ups">' + esc(existing ? (existing.notes || "") : "") + "</textarea></div>" +
                    "</div></div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">4. Integrated voice notes &amp; recording history</p>' +
                    '<div id="dr-voice-recorder"></div>' +
                    '<div id="dr-voice-list" class="audio-list">' +
                    linkedVoices.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("") +
                    "</div>" +
                    '<div id="dr-voice-picker"></div>' +
                    renderSiwesVoiceToLogDrawer("dr", "dr-desc", renderSiwesDaily) +
                    "</div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">5. Photo &amp; document attachments</p>' +
                    '<div class="field"><label class="field-label" for="dr-file-input">Attach files</label><input class="input" id="dr-file-input" type="file" multiple /><div class="upload-feedback" id="dr-upload-feedback" hidden></div></div>' +
                    '<div class="attach-list" id="dr-attach-list">' +
                    draftAttachments.map(function(a, i) {
                        return '<div class="attach-item"><span>' + esc(a.name) + ' · <span class="field-hint">' + esc(a.size) + '</span></span><button class="inline-action inline-action--danger" type="button" data-rm-att="' + i + '">Remove</button></div>';
                    }).join("") +
                    "</div></div>" +
                    '<div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 1rem;">' +
                    '<button class="btn btn-secondary" type="button" id="dr-cancel-btn">Cancel</button>' +
                    '<button class="btn btn-primary" type="submit" id="dr-save-btn">Save daily record</button>' +
                    "</div></form></div>";

                const dateInp = document.getElementById("dr-date");
                const dayInp = document.getElementById("dr-day");
                const dayHint = document.getElementById("dr-day-hint");

                function updateDayCheck() {
                    const wd = getWeekdayName(dateInp.value);
                    dayInp.value = wd;
                    if (!wd || !scheduledDays.length) {
                        dayHint.textContent = "";
                    } else if (scheduledDays.includes(wd)) {
                        dayHint.textContent = wd + " is one of your configured working days.";
                        dayHint.style.color = "var(--mint-700)";
                    } else {
                        dayHint.textContent = wd + " is outside your configured working days (" + scheduledDays.join(", ") + "). You can still log it if you worked that day.";
                        dayHint.style.color = "var(--status-warning)";
                    }
                    const holRow = document.getElementById("dr-holiday-row");
                    const excSel = document.getElementById("dr-exc-type");
                    const excNote = document.getElementById("dr-exc-note");
                    const exc = getSiwesDayException(dateInp.value);
                    if (holRow) holRow.innerHTML = renderHolidayBadgeHtml(dateInp.value);
                    if (excSel) excSel.value = exc ? exc.type : "";
                    if (excNote) excNote.value = exc ? (exc.note || "") : "";
                }
                updateDayCheck();
                dateInp.addEventListener("change", updateDayCheck);
                const drExcType = document.getElementById("dr-exc-type");
                const drExcNote = document.getElementById("dr-exc-note");

                function persistDrExc() {
                    setSiwesDayException(dateInp.value, drExcType ? drExcType.value : "", drExcNote ? drExcNote.value : "");
                    const holRow = document.getElementById("dr-holiday-row");
                    if (holRow) holRow.innerHTML = renderHolidayBadgeHtml(dateInp.value);
                }
                if (drExcType) drExcType.addEventListener("change", persistDrExc);
                if (drExcNote) drExcNote.addEventListener("change", persistDrExc);
                wireHandwritingCounter(document.getElementById("dr-desc"), document.getElementById("dr-desc-wc"));
                bindSiwesVoiceToLogDrawer("dr", "dr-desc", renderSiwesDaily);

                function refreshDrVoiceUI() {
                    if (activeAudioEl) {
                        try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                        activeAudioEl = null;
                        activeAudioBtn = null;
                    }
                    const vList = document.getElementById("dr-voice-list");
                    const vPicker = document.getElementById("dr-voice-picker");
                    const linked = state.data.siwes.voiceNotes.filter(function(v) { return draftVoiceIds.includes(v.id); });
                    const unlinked = state.data.siwes.voiceNotes.filter(function(v) { return !draftVoiceIds.includes(v.id); });
                    if (vList) {
                        vList.innerHTML = linked.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("");
                        bindAudioCards(vList, "siwes", {
                            onDetach: function(id) {
                                draftVoiceIds = draftVoiceIds.filter(function(x) { return x !== id; });
                                refreshDrVoiceUI();
                            },
                            onChanged: refreshDrVoiceUI,
                        });
                    }
                    if (vPicker) {
                        vPicker.innerHTML = unlinked.length ?
                            '<details class="recording-history-details"><summary class="recording-history-summary"><span>Saved recording history (' + unlinked.length + ' available to play or attach)</span><span>Toggle</span></summary>' +
                            '<div class="recording-history-body"><div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin-bottom: 0.75rem;">' +
                            '<select class="select" id="dr-attach-vn-select" style="max-width: 300px;"><option value="">Select recording to attach...</option>' +
                            unlinked.map(function(v) { return '<option value="' + v.id + '">' + esc(v.title) + "</option>"; }).join("") +
                            '</select><button class="btn btn-secondary btn-sm" type="button" id="dr-attach-vn-btn">Attach</button></div>' +
                            '<div class="audio-list" id="dr-history-list">' + unlinked.map(function(v) { return renderAudioCardMarkup(v); }).join("") + "</div></div></details>" :
                            "";
                        const attachVnBtn = document.getElementById("dr-attach-vn-btn");
                        if (attachVnBtn) {
                            attachVnBtn.addEventListener("click", function() {
                                const sel = document.getElementById("dr-attach-vn-select").value;
                                if (!sel) return;
                                if (!draftVoiceIds.includes(sel)) draftVoiceIds.push(sel);
                                refreshDrVoiceUI();
                            });
                        }
                        const hList = document.getElementById("dr-history-list");
                        if (hList) bindAudioCards(hList, "siwes", { onChanged: refreshDrVoiceUI });
                    }
                }

                function refreshDrAttachUI() {
                    const aList = document.getElementById("dr-attach-list");
                    if (!aList) return;
                    aList.innerHTML = draftAttachments.map(function(a, i) {
                        return '<div class="attach-item"><span>' + esc(a.name) + ' · <span class="field-hint">' + esc(a.size) + '</span></span><button class="inline-action inline-action--danger" type="button" data-rm-att="' + i + '">Remove</button></div>';
                    }).join("");
                    aList.querySelectorAll("[data-rm-att]").forEach(function(b) {
                        b.addEventListener("click", function() {
                            draftAttachments.splice(Number(b.getAttribute("data-rm-att")), 1);
                            refreshDrAttachUI();
                        });
                    });
                }

                mountVoiceRecorder(document.getElementById("dr-voice-recorder"), "siwes", {
                    defaultPrefix: "Daily record note",
                    onSaved: function(entry) {
                        draftVoiceIds.push(entry.id);
                        refreshDrVoiceUI();
                    },
                });
                refreshDrVoiceUI();
                refreshDrAttachUI();

                document.getElementById("dr-file-input").addEventListener("change", function(e) {
                    const files = Array.from(e.target.files || []);
                    const fb = document.getElementById("dr-upload-feedback");
                    if (!files.length) return;
                    files.forEach(function(file, idx) {
                        showInlineUploadProgress(fb, Math.round(((idx + 0.5) / files.length) * 100), "Adding " + file.name + "...");
                        draftAttachments.push({
                            id: uid("att"),
                            name: file.name,
                            size: formatFileSize(file.size),
                            type: (file.type || "").indexOf("image/") === 0 ? "image" : "document",
                            previewUrl: "",
                        });
                    });
                    showInlineUploadProgress(fb, 100, files.length + " file(s) attached to this record.", "is-success");
                    e.target.value = "";
                    refreshDrAttachUI();
                });

                document.getElementById("dr-cancel-btn").addEventListener("click", function() {
                    showDailyForm = false;
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    renderSiwesDaily();
                });

                document.getElementById("daily-full-form").addEventListener("submit", function(e) {
                    e.preventDefault();
                    const btn = document.getElementById("dr-save-btn");
                    const payload = {
                        id: existing ? existing.id : uid("dr"),
                        entryType: "detailed",
                        date: dateInp.value,
                        dayOfWeek: getWeekdayName(dateInp.value),
                        resumptionTime: document.getElementById("dr-rtime").value,
                        closingTime: document.getElementById("dr-ctime").value,
                        title: document.getElementById("dr-title").value.trim(),
                        description: document.getElementById("dr-desc").value.trim(),
                        tools: document.getElementById("dr-tools").value.trim(),
                        technologies: document.getElementById("dr-tech").value.trim(),
                        skills: document.getElementById("dr-skills").value.trim(),
                        challenges: document.getElementById("dr-challenges").value.trim(),
                        lessons: document.getElementById("dr-lessons").value.trim(),
                        notes: document.getElementById("dr-notes").value.trim(),
                        status: document.getElementById("dr-status").value,
                        attachments: draftAttachments.slice(),
                        voiceNoteIds: draftVoiceIds.slice(),
                    };
                    if (!payload.title || !payload.description) return;
                    window.KOLEVO_UI.setButtonLoading(btn, true);
                    window.setTimeout(function() {
                        if (existing) Object.assign(existing, payload);
                        else state.data.siwes.dailyRecords.unshift(payload);

                        showDailyForm = false;
                        editingDailyId = null;
                        draftAttachments = [];
                        draftVoiceIds = [];
                        saveAndRefresh();
                        toast("Daily record saved.", "success");
                    }, 180);
                });
                return;
            }

            // DEFAULT VIEW: Streamlined Quick Daily Record + Saved Records List
            const editingQuick = editingDailyId ?
                state.data.siwes.dailyRecords.find(function(x) { return x.id === editingDailyId; }) :
                null;
            const qInitDate = editingQuick ? editingQuick.date : todayIso();
            const qInitNote = editingQuick ? (editingQuick.description || editingQuick.title || "") : "";

            const rows = state.data.siwes.dailyRecords.slice().sort(function(a, b) {
                return String(b.date).localeCompare(String(a.date));
            });
            const totalVoiceHistory = state.data.siwes.voiceNotes.length;

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">SIWES / Industrial Training</span><h1 class="view-title">Quick Daily Record</h1><p class="view-subtitle">Capture today’s activity fast with a short note, voice recording, or attachment—no attendance times required.</p></div></div>' +
                '<section class="quick-record-card" aria-labelledby="qr-heading">' +
                '<div class="quick-record-head"><div><h2 class="panel-title" id="qr-heading">' + (editingQuick ? "Edit quick record" : "New quick entry") + '</h2><p class="field-hint">Saved entries appear directly below and can be linked inside your weekly logbook.</p></div>' +
                '<button class="btn btn-secondary btn-sm" type="button" id="qr-open-full">Open full daily record form</button></div>' +
                '<div class="quick-schedule-bar"><span class="field-hint" style="font-weight: 600;">Configured schedule:</span>' + renderWeekdayChips(scheduledDays) + '<span class="field-hint" id="qr-day-hint"></span></div>' +
                '<form class="auth-form" id="quick-daily-form">' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="qr-date">Record date</label><input class="input" id="qr-date" type="date" value="' + esc(qInitDate) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="qr-file-input">Attachments</label><input class="input" id="qr-file-input" type="file" multiple /><div class="upload-feedback" id="qr-upload-feedback" hidden></div></div>' +
                "</div>" +
                '<div class="field"><label class="field-label" for="qr-note">Short activity note</label><textarea class="textarea" id="qr-note" style="min-height: 92px;" placeholder="What did you work on or observe today?" required>' + esc(qInitNote) + '</textarea><div class="siwes-wc-row" id="qr-note-wc" hidden></div></div>' +
                '<div class="siwes-holiday-row" id="qr-holiday-row"></div>' +
                '<div class="siwes-exception-grid">' +
                '<div class="field"><label class="field-label" for="qr-exc-type">Day exception (optional)</label><select class="select" id="qr-exc-type">' +
                SIWES_EXCEPTION_TYPES.map(function(et) { return '<option value="' + esc(et.value) + '">' + esc(et.label) + '</option>'; }).join("") +
                '</select></div>' +
                '<div class="field"><label class="field-label" for="qr-exc-note">Exception note (optional)</label><input class="input" id="qr-exc-note" type="text" placeholder="Optional note for holiday, sick leave, downtime..." /></div>' +
                '</div>' +
                '<div id="qr-voice-recorder"></div>' +
                '<div id="qr-voice-list" class="audio-list"></div>' +
                '<div id="qr-voice-history"></div>' +
                renderSiwesVoiceToLogDrawer("qr", "qr-note", renderSiwesDaily) +
                '<div id="qr-attach-list" class="attach-list"></div>' +
                '<div style="display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.65rem; padding-top: 0.4rem;">' +
                (editingQuick ? '<button class="btn btn-secondary btn-sm" type="button" id="qr-cancel-edit">Cancel edit</button>' : "") +
                '<button class="btn btn-secondary" type="button" id="qr-save-draft">Save as draft</button>' +
                '<button class="btn btn-primary" type="submit" id="qr-save-final">Save record</button>' +
                "</div></form></section>" +
                '<div class="view-header" style="margin-top: 1.5rem; margin-bottom: 0.85rem;"><div><h2 style="font-size: 1.15rem;">Saved daily records</h2><p class="field-hint">' + rows.length + " record(s) · " + totalVoiceHistory + " voice recording(s) saved locally</p></div></div>" +
                (rows.length ?
                    '<div style="display: grid; gap: 1rem;">' +
                    rows.map(function(r) {
                        const attachedVoices = state.data.siwes.voiceNotes.filter(function(v) {
                            return (r.voiceNoteIds || []).includes(v.id);
                        });
                        const isQuick = r.entryType === "quick";
                        return (
                            '<article class="panel" style="margin-bottom: 0;">' +
                            '<div class="panel-head">' +
                            '<div><h3 class="panel-title">' + esc(r.title) + '</h3><div class="meta-line" style="margin-top: 0.2rem;"><span>' + esc(r.dayOfWeek || getWeekdayName(r.date)) + ", " + esc(formatDate(r.date)) + '</span>' +
                            (!isQuick && r.resumptionTime ? '<span class="meta-sep">·</span><span>' + esc(r.resumptionTime) + " – " + esc(r.closingTime || "--:--") + "</span>" : "") +
                            '<span class="meta-sep">·</span><span class="record-type-tag">' + (isQuick ? "Quick" : "Detailed") + '</span><span class="meta-sep">·</span><span class="status-text ' + (r.status === "Completed" ? "status-text--done" : "status-text--draft") + '">' + esc(r.status) + "</span></div>" +
                            (renderHolidayBadgeHtml(r.date) ? '<div class="siwes-holiday-row">' + renderHolidayBadgeHtml(r.date) + '</div>' : '') +
                            "</div>" +
                            '<div class="entry-actions"><button class="inline-action" type="button" data-edit-dr="' + r.id + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-del-dr="' + r.id + '">Delete</button></div>' +
                            "</div>" +
                            '<div class="panel-body">' +
                            '<p style="font-size: 0.92rem; color: var(--ink-body); line-height: 1.55;">' + esc(r.description || r.details || "") + "</p>" +
                            (!isQuick && (r.tools || r.technologies || r.skills || r.challenges || r.lessons || r.notes) ?
                                '<div class="daily-detail-grid">' +
                                (r.tools ? '<div><span class="summary-label">Tools &amp; equipment</span><p style="font-size: 0.85rem;">' + esc(r.tools) + "</p></div>" : "") +
                                (r.technologies ? '<div><span class="summary-label">Technologies / processes</span><p style="font-size: 0.85rem;">' + esc(r.technologies) + "</p></div>" : "") +
                                (r.skills ? '<div><span class="summary-label">Skills acquired</span><p style="font-size: 0.85rem;">' + esc(r.skills) + "</p></div>" : "") +
                                (r.challenges ? '<div><span class="summary-label">Challenges</span><p style="font-size: 0.85rem;">' + esc(r.challenges) + "</p></div>" : "") +
                                (r.lessons ? '<div><span class="summary-label">Lessons learned</span><p style="font-size: 0.85rem;">' + esc(r.lessons) + "</p></div>" : "") +
                                (r.notes ? '<div><span class="summary-label">Additional notes</span><p style="font-size: 0.85rem;">' + esc(r.notes) + "</p></div>" : "") +
                                "</div>" :
                                "") +
                            (attachedVoices.length ?
                                '<div style="margin-top: 1rem;"><span class="summary-label" style="margin-bottom: 0.45rem;">Attached voice notes</span><div class="audio-list" data-dr-audio="' + r.id + '">' +
                                attachedVoices.map(function(v) { return renderAudioCardMarkup(v); }).join("") +
                                "</div></div>" :
                                "") +
                            ((r.attachments || []).length ?
                                '<div style="margin-top: 0.85rem;"><span class="summary-label" style="margin-bottom: 0.4rem;">Attachments</span><div class="attach-list">' +
                                r.attachments.map(function(a) { return '<div class="attach-item"><span>' + esc(a.name) + " · " + esc(a.size) + "</span></div>"; }).join("") +
                                "</div></div>" :
                                "") +
                            "</div></article>"
                        );
                    }).join("") +
                    "</div>" :
                    renderEmpty("No daily records recorded yet", "Save your first entry using the Quick Daily Record card above.", null, null)) +
                "</div>";

            const qDate = document.getElementById("qr-date");
            const qDayHint = document.getElementById("qr-day-hint");

            function updateQuickDayCheck() {
                const wd = getWeekdayName(qDate.value);
                if (!wd || !scheduledDays.length) {
                    qDayHint.textContent = wd ? wd : "";
                    qDayHint.style.color = "var(--ink-muted)";
                } else if (scheduledDays.includes(wd)) {
                    qDayHint.textContent = wd + " (scheduled day)";
                    qDayHint.style.color = "var(--mint-700)";
                } else {
                    qDayHint.textContent = wd + " (outside configured schedule)";
                    qDayHint.style.color = "var(--status-warning)";
                }
                const qHolRow = document.getElementById("qr-holiday-row");
                const qExcSel = document.getElementById("qr-exc-type");
                const qExcNote = document.getElementById("qr-exc-note");
                const exc = getSiwesDayException(qDate.value);
                if (qHolRow) qHolRow.innerHTML = renderHolidayBadgeHtml(qDate.value);
                if (qExcSel) qExcSel.value = exc ? exc.type : "";
                if (qExcNote) qExcNote.value = exc ? (exc.note || "") : "";
            }
            updateQuickDayCheck();
            qDate.addEventListener("change", updateQuickDayCheck);
            const qrExcType = document.getElementById("qr-exc-type");
            const qrExcNote = document.getElementById("qr-exc-note");

            function persistQrExc() {
                setSiwesDayException(qDate.value, qrExcType ? qrExcType.value : "", qrExcNote ? qrExcNote.value : "");
                const qHolRow = document.getElementById("qr-holiday-row");
                if (qHolRow) qHolRow.innerHTML = renderHolidayBadgeHtml(qDate.value);
            }
            if (qrExcType) qrExcType.addEventListener("change", persistQrExc);
            if (qrExcNote) qrExcNote.addEventListener("change", persistQrExc);
            wireHandwritingCounter(document.getElementById("qr-note"), document.getElementById("qr-note-wc"));
            bindSiwesVoiceToLogDrawer("qr", "qr-note", renderSiwesDaily);

            function refreshQrVoiceUI() {
                if (activeAudioEl) {
                    try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                    activeAudioEl = null;
                    activeAudioBtn = null;
                }
                const vList = document.getElementById("qr-voice-list");
                const hWrap = document.getElementById("qr-voice-history");
                const linked = state.data.siwes.voiceNotes.filter(function(v) { return draftVoiceIds.includes(v.id); });
                const unlinked = state.data.siwes.voiceNotes.filter(function(v) { return !draftVoiceIds.includes(v.id); });
                if (vList) {
                    vList.innerHTML = linked.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("");
                    bindAudioCards(vList, "siwes", {
                        onDetach: function(id) {
                            draftVoiceIds = draftVoiceIds.filter(function(x) { return x !== id; });
                            refreshQrVoiceUI();
                        },
                        onChanged: refreshQrVoiceUI,
                    });
                }
                if (hWrap) {
                    hWrap.innerHTML = unlinked.length ?
                        '<details class="recording-history-details"><summary class="recording-history-summary"><span>Previous recordings history (' + unlinked.length + ')</span><span>Show / Attach</span></summary>' +
                        '<div class="recording-history-body"><div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin-bottom: 0.75rem;">' +
                        '<select class="select" id="qr-attach-vn-select" style="max-width: 300px;"><option value="">Attach an existing recording...</option>' +
                        unlinked.map(function(v) { return '<option value="' + v.id + '">' + esc(v.title) + "</option>"; }).join("") +
                        '</select><button class="btn btn-secondary btn-sm" type="button" id="qr-attach-vn-btn">Attach</button></div>' +
                        '<div class="audio-list" id="qr-history-list">' + unlinked.map(function(v) { return renderAudioCardMarkup(v); }).join("") + "</div></div></details>" :
                        "";
                    const attachBtn = document.getElementById("qr-attach-vn-btn");
                    if (attachBtn) {
                        attachBtn.addEventListener("click", function() {
                            const sel = document.getElementById("qr-attach-vn-select").value;
                            if (sel && !draftVoiceIds.includes(sel)) draftVoiceIds.push(sel);
                            refreshQrVoiceUI();
                        });
                    }
                    const hList = document.getElementById("qr-history-list");
                    if (hList) bindAudioCards(hList, "siwes", { onChanged: refreshQrVoiceUI });
                }
            }

            function refreshQrAttachUI() {
                const aList = document.getElementById("qr-attach-list");
                if (!aList) return;
                aList.innerHTML = draftAttachments.map(function(a, i) {
                    return '<div class="attach-item"><span>' + esc(a.name) + ' · <span class="field-hint">' + esc(a.size) + '</span></span><button class="inline-action inline-action--danger" type="button" data-qr-rm-att="' + i + '">Remove</button></div>';
                }).join("");
                aList.querySelectorAll("[data-qr-rm-att]").forEach(function(b) {
                    b.addEventListener("click", function() {
                        draftAttachments.splice(Number(b.getAttribute("data-qr-rm-att")), 1);
                        refreshQrAttachUI();
                    });
                });
            }

            mountVoiceRecorder(document.getElementById("qr-voice-recorder"), "siwes", {
                defaultPrefix: "Quick record note",
                onSaved: function(entry) {
                    draftVoiceIds.push(entry.id);
                    refreshQrVoiceUI();
                },
            });
            refreshQrVoiceUI();
            refreshQrAttachUI();

            document.getElementById("qr-file-input").addEventListener("change", function(e) {
                const files = Array.from(e.target.files || []);
                const fb = document.getElementById("qr-upload-feedback");
                if (!files.length) return;
                files.forEach(function(file, idx) {
                    showInlineUploadProgress(fb, Math.round(((idx + 0.5) / files.length) * 100), "Adding " + file.name + "...");
                    draftAttachments.push({
                        id: uid("att"),
                        name: file.name,
                        size: formatFileSize(file.size),
                        type: (file.type || "").indexOf("image/") === 0 ? "image" : "document",
                        previewUrl: "",
                    });
                });
                showInlineUploadProgress(fb, 100, files.length + " file(s) attached.", "is-success");
                e.target.value = "";
                refreshQrAttachUI();
            });

            document.getElementById("qr-open-full").addEventListener("click", function() {
                editingDailyId = editingQuick ? editingQuick.id : null;
                showDailyForm = true;
                renderSiwesDaily();
            });

            const cancelEditBtn = document.getElementById("qr-cancel-edit");
            if (cancelEditBtn) {
                cancelEditBtn.addEventListener("click", function() {
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    renderSiwesDaily();
                });
            }

            function saveQuickEntry(statusValue, triggerBtn) {
                const noteText = document.getElementById("qr-note").value.trim();
                if (!noteText) {
                    toast("Write a short activity note before saving.", "error");
                    document.getElementById("qr-note").focus();
                    return;
                }
                const headline = noteText.split(/[\n.!?]/)[0].trim().slice(0, 72) || "Quick daily entry";
                const payload = {
                    id: editingQuick ? editingQuick.id : uid("dr"),
                    entryType: "quick",
                    date: qDate.value || todayIso(),
                    dayOfWeek: getWeekdayName(qDate.value || todayIso()),
                    resumptionTime: "",
                    closingTime: "",
                    title: headline,
                    description: noteText,
                    tools: "",
                    technologies: "",
                    skills: "",
                    challenges: "",
                    lessons: "",
                    notes: "",
                    status: statusValue,
                    attachments: draftAttachments.slice(),
                    voiceNoteIds: draftVoiceIds.slice(),
                };
                window.KOLEVO_UI.setButtonLoading(triggerBtn, true);
                window.setTimeout(function() {
                    if (editingQuick) Object.assign(editingQuick, payload);
                    else state.data.siwes.dailyRecords.unshift(payload);
                    editingDailyId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    saveAndRefresh();
                    toast(statusValue === "Draft" ? "Quick record saved as draft." : "Quick daily record saved.", "success");
                }, 160);
            }

            document.getElementById("qr-save-draft").addEventListener("click", function() {
                saveQuickEntry("Draft", document.getElementById("qr-save-draft"));
            });
            document.getElementById("quick-daily-form").addEventListener("submit", function(e) {
                e.preventDefault();
                saveQuickEntry("Completed", document.getElementById("qr-save-final"));
            });

            main.querySelectorAll("[data-dr-audio]").forEach(function(el) { bindAudioCards(el, "siwes", { onChanged: renderSiwesDaily }); });
            main.querySelectorAll("[data-edit-dr]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    editingDailyId = btn.getAttribute("data-edit-dr");
                    const rec = state.data.siwes.dailyRecords.find(function(x) { return x.id === editingDailyId; });
                    draftAttachments = rec && rec.attachments ? rec.attachments.slice() : [];
                    draftVoiceIds = rec && rec.voiceNoteIds ? rec.voiceNoteIds.slice() : [];
                    showDailyForm = !(rec && rec.entryType === "quick");
                    renderSiwesDaily();
                });
            });
            main.querySelectorAll("[data-del-dr]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-del-dr");
                    confirmAction("Delete daily record?", "Remove this daily record permanently from local browser storage?", "Delete", function() {
                        state.data.siwes.dailyRecords = state.data.siwes.dailyRecords.filter(function(x) { return x.id !== id; });
                        if (editingDailyId === id) {
                            editingDailyId = null;
                            draftAttachments = [];
                            draftVoiceIds = [];
                        }
                        saveAndRefresh();
                        toast("Daily record deleted.");
                    });
                });
            });
        }

        /* ----------------------------------------------------------------------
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
            const wkCount = (siwes.logbook || []).length;
            const drCount = (siwes.dailyRecords || []).length;
            const vnCount = (siwes.voiceNotes || []).length;
            const dgCount = (siwes.logbook || []).filter(function(w) { return Boolean(w.diagram); }).length;
            const tabs = [
                { id: "weekly", label: "Weekly Logbook", count: wkCount },
                { id: "daily", label: "Daily Records", count: drCount },
                { id: "voice", label: "Voice Notes", count: vnCount },
                { id: "diagrams", label: "Technical Diagrams", count: dgCount },
            ];
            return (
                '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 1rem;">' +
                '<div class="seg-tabs" style="margin-bottom: 0;" role="tablist" aria-label="Logbook sections">' +
                tabs.map(function(t) {
                    return '<button type="button" role="tab" aria-selected="' + String(siwesLogbookTab === t.id) + '" class="seg-tab' + (siwesLogbookTab === t.id ? " is-active" : "") + '" data-lb-tab="' + t.id + '">' +
                        esc(t.label) + ' <span class="seg-tab-count">' + t.count + "</span></button>";
                }).join("") +
                '</div>' +
                '<button class="btn btn-ai-subtle btn-sm" type="button" id="lb-ask-ai-btn">' + ICONS.sparkles + ' Ask KOLEVO AI</button>' +
                '</div>'
            );
        }

        function bindSiwesLogbookTabs() {
            main.querySelectorAll("[data-lb-tab]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const next = btn.getAttribute("data-lb-tab");
                    if (next === siwesLogbookTab) return;
                    siwesLogbookTab = next;
                    showLogbookForm = false;
                    editingLogbookId = null;
                    showDailyForm = false;
                    editingDailyId = null;
                    renderSiwesLogbook();
                });
            });
            const askBtn = document.getElementById("lb-ask-ai-btn");
            if (askBtn) {
                askBtn.addEventListener("click", function() {
                    openAiDrawer({
                        mode: siwesLogbookTab === "diagrams" ? "diagram" : "logbook",
                        title: siwesLogbookTab === "diagrams" ? "Diagram Assistant" : "Logbook Assistant",
                        contextLabel: "Your saved SIWES logbook and daily records are attached as context",
                        prefill: siwesLogbookTab === "diagrams" ?
                            "Suggest an ITF black-and-white technical schematic based on my recent recorded activities." : "Help improve the clarity and technical tone of my latest entry without inventing any facts.",
                    });
                });
            }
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
            setCrumb("SIWES", "Logbook · Voice Notes");
            setQuickAction(null, null);
            const notes = state.data.siwes.voiceNotes || [];
            main.innerHTML =
                '<div class="view-stage">' +
                buildSiwesLogbookTabsHtml() +
                '<div class="cmd-header" style="padding-bottom: 1rem; margin-bottom: 1rem;">' +
                '<div><span class="cmd-eyebrow">Logbook</span><h1 class="cmd-title">Voice Notes</h1>' +
                '<p class="cmd-meta">Record quick audio observations right from the field. Audio stays stored locally in this browser via IndexedDB.</p></div></div>' +
                '<div id="lb-voice-recorder-slot"></div>' +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Saved recordings (' + notes.length + ')</h2></div>' +
                '<div class="panel-body" id="lb-voice-list-slot">' +
                (notes.length ?
                    notes.map(function(v) { return renderAudioCardMarkup(v, {}); }).join("") :
                    '<p class="field-hint">No voice notes recorded yet. Click Record above to save your first audio note.</p>') +
                '</div></div></div>';
            bindSiwesLogbookTabs();
            const recSlot = document.getElementById("lb-voice-recorder-slot");
            if (recSlot) mountVoiceRecorder(recSlot, "siwes", { onSaved: renderSiwesVoiceTab });
            const listSlot = document.getElementById("lb-voice-list-slot");
            if (listSlot && notes.length) bindAudioCards(listSlot, "siwes", { onChanged: renderSiwesVoiceTab });
        }

        function formatEmailNotifyHint() {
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
                                    toast(saveRes.error || "Could not save diagram to your account storage.", "error");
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
            setCrumb("Workspace", "Logbook");
            setQuickAction("Download PDF", function() {
                exportServicePdf("siwes", topbarAction);
            });

            const setup = state.serviceSetup.siwes || {};
            const siwes = ensureSiwesMeta();
            siwes.logbook = Array.isArray(siwes.logbook) ? siwes.logbook : [];
            siwes.dailyRecords = Array.isArray(siwes.dailyRecords) ? siwes.dailyRecords : [];
            siwes.voiceNotes = Array.isArray(siwes.voiceNotes) ? siwes.voiceNotes : [];

            const configuredDays = normalizeDays(setup.workingDays);
            const effectiveDays = configuredDays.length ? configuredDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

            // Compute expected total placement weeks strictly from real configured dates
            let totalWeeks = 24;
            if (setup.startDate && setup.endDate) {
                const ms = Date.parse(setup.endDate) - Date.parse(setup.startDate);
                if (ms > 0) totalWeeks = Math.max(1, Math.min(52, Math.round(ms / (7 * 86400000))));
            } else {
                totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(setup)) || 24);
            }

            // Include any higher saved week number so no record is ever hidden
            siwes.logbook.forEach(function(w) {
                if (Number(w.week) > totalWeeks) totalWeeks = Math.min(52, Number(w.week));
            });

            const anchorMonday = setup.startDate ? getMondayIso(setup.startDate) : getMondayIso(todayIso());

            function getWeekStart(wn) {
                return addDaysIso(anchorMonday, (Math.max(1, Number(wn) || 1) - 1) * 7);
            }

            function computeCalendarWeekNow() {
                if (!setup.startDate) return 1;
                const diff = Math.floor((Date.parse(todayIso()) - Date.parse(anchorMonday)) / 86400000);
                return Math.max(1, Math.min(totalWeeks, Math.floor(diff / 7) + 1));
            }

            if (!selectedLogbookWeek || selectedLogbookWeek < 1) {
                selectedLogbookWeek = computeCalendarWeekNow();
            }
            if (selectedLogbookWeek > totalWeeks) {
                selectedLogbookWeek = totalWeeks;
            }

            const activeWeekNum = Number(selectedLogbookWeek);
            const activeWeekStart = getWeekStart(activeWeekNum);
            const activeSlots = computeWeekWorkingSlots(activeWeekStart, effectiveDays);
            const weekEndIso = addDaysIso(activeWeekStart, 6);
            const dateRangeLabel = activeSlots.length ?
                formatWeekRangeLabel(activeSlots) :
                (formatDate(activeWeekStart) + " – " + formatDate(weekEndIso));

            // Resolve active day inside the selected week
            const today = todayIso();
            let activeSlot = null;
            if (selectedLogbookDate) {
                activeSlot = activeSlots.find(function(sl) { return sl.date === selectedLogbookDate; }) || null;
            }
            if (!activeSlot) {
                activeSlot = activeSlots.find(function(sl) { return sl.date === today; }) || activeSlots[0] || { day: getWeekdayName(activeWeekStart) || "Monday", date: activeWeekStart };
            }
            selectedLogbookDate = activeSlot.date;

            // Helper to read saved record for a given slot
            let weekRecord = siwes.logbook.find(function(w) { return Number(w.week) === activeWeekNum; }) || null;

            function getSlotRecord(slot) {
                const dr = siwes.dailyRecords.find(function(d) { return d.date === slot.date; }) || null;
                const de = weekRecord && weekRecord.dayEntries && weekRecord.dayEntries[slot.day];
                const text = dr ?
                    String(dr.description || dr.title || "").trim() :
                    (de && de.text ? String(de.text).trim() : "");
                const voiceIds = Array.from(new Set(
                    []
                    .concat(dr && Array.isArray(dr.voiceNoteIds) ? dr.voiceNoteIds : [])
                    .concat(de && Array.isArray(de.voiceNoteIds) ? de.voiceNoteIds : [])
                ));
                return { dailyRecord: dr, dayEntry: de || null, text: text, voiceIds: voiceIds, hasContent: text.length > 0 || voiceIds.length > 0 };
            }

            const slotSnapshots = activeSlots.map(function(sl) {
                return { slot: sl, info: getSlotRecord(sl) };
            });
            const savedDaysCount = slotSnapshots.filter(function(s) { return s.info.hasContent; }).length;

            // Compute week status automatically (no manual status input!)
            let weekStatus = "Not started";
            let weekStatusCls = "lb-status--empty";
            if (weekRecord && weekRecord.status === "Completed" && savedDaysCount > 0) {
                weekStatus = "Completed";
                weekStatusCls = "lb-status--done";
            } else if (activeSlots.length && savedDaysCount >= activeSlots.length) {
                weekStatus = "Completed";
                weekStatusCls = "lb-status--done";
            } else if (savedDaysCount > 0 || (weekRecord && String(weekRecord.summary || "").trim())) {
                weekStatus = "In progress";
                weekStatusCls = "lb-status--progress";
            }

            // Active day's record & voice notes
            const activeSnap = getSlotRecord(activeSlot);
            const dayVoiceIds = Array.from(new Set(activeSnap.voiceIds.concat(draftVoiceIds || [])));
            const dayVoices = siwes.voiceNotes.filter(function(v) { return dayVoiceIds.indexOf(v.id) !== -1; });
            const weekVoices = siwes.voiceNotes.filter(function(v) {
                const linkedInWeek = weekRecord && Array.isArray(weekRecord.voiceNoteIds) && weekRecord.voiceNoteIds.indexOf(v.id) !== -1;
                return linkedInWeek || Number(v.weekNumber) === activeWeekNum;
            });
            const savedWeekEntries = slotSnapshots.filter(function(s) { return s.info.hasContent; });

            // Precompute status per week for the week navigator
            const weekSelectOpts = [];
            for (let wn = 1; wn <= totalWeeks; wn++) {
                const wRec = siwes.logbook.find(function(w) { return Number(w.week) === wn; });
                const ws = getWeekStart(wn);
                const we = addDaysIso(ws, 6);
                const hasDaily = siwes.dailyRecords.some(function(d) { return d.date && d.date >= ws && d.date <= we; });
                const tag = (wRec && wRec.status === "Completed") ? " · Completed" : ((hasDaily || (wRec && wRec.summary)) ? " · In progress" : "");
                weekSelectOpts.push('<option value="' + wn + '"' + (wn === activeWeekNum ? " selected" : "") + '>Week ' + wn + tag + "</option>");
            }

            // Render streamlined week window strip (shows up to 8 neighboring weeks around active week)
            const pillStart = Math.max(1, Math.min(activeWeekNum - 3, Math.max(1, totalWeeks - 7)));
            const pillEnd = Math.min(totalWeeks, pillStart + 7);
            const weekPillsHtml = [];
            for (let pw = pillStart; pw <= pillEnd; pw++) {
                const pwRec = siwes.logbook.find(function(w) { return Number(w.week) === pw; });
                const pws = getWeekStart(pw);
                const pwe = addDaysIso(pws, 6);
                const pwHas = siwes.dailyRecords.some(function(d) { return d.date && d.date >= pws && d.date <= pwe; }) || Boolean(pwRec && pwRec.summary);
                const pwDone = pwRec && pwRec.status === "Completed";
                const stateCls = pwDone ? " is-done" : (pwHas ? " is-progress" : "");
                weekPillsHtml.push(
                    '<button type="button" class="lb-week-pill' + (pw === activeWeekNum ? " is-active" : "") + stateCls + '" data-lb-jump-week="' + pw + '">W' + pw + "</button>"
                );
            }

            const saveBarHtml = logbookSaveFeedback.text ?
                '<div class="lb-save-feedback lb-save-feedback--' + esc(logbookSaveFeedback.mode || "saved") + '" id="lb-save-feedback" role="status" aria-live="polite">' + esc(logbookSaveFeedback.text) + "</div>" :
                '<div class="lb-save-feedback" id="lb-save-feedback" role="status" aria-live="polite" hidden></div>';

            main.innerHTML =
                '<div class="view-stage lb-stage">' +
                // 1. Clean Weekly Navigation Bar
                '<nav class="lb-nav-bar" aria-label="Logbook week navigation">' +
                '<div class="lb-nav-controls">' +
                '<button type="button" class="btn btn-secondary btn-sm lb-nav-arrow" id="lb-prev-week"' + (activeWeekNum <= 1 ? " disabled" : "") + ' aria-label="Previous week">' + ICONS.chevronLeft + "</button>" +
                '<select class="select lb-week-select" id="lb-week-select" aria-label="Select training week">' + weekSelectOpts.join("") + "</select>" +
                '<button type="button" class="btn btn-secondary btn-sm lb-nav-arrow" id="lb-next-week"' + (activeWeekNum >= totalWeeks ? " disabled" : "") + ' aria-label="Next week">' + ICONS.chevronRight + "</button>" +
                "</div>" +
                '<div class="lb-week-pills" role="group" aria-label="Quick week jump">' + weekPillsHtml.join("") + "</div>" +
                "</nav>" +
                // 2. Week Number + Status + Calculated Date Range SIDE BY SIDE
                '<header class="lb-week-meta-bar">' +
                '<div class="lb-meta-item"><span class="lb-meta-label">Week</span><h1 class="lb-meta-value lb-meta-week">Week ' + activeWeekNum + "</h1></div>" +
                '<div class="lb-meta-sep" aria-hidden="true"></div>' +
                '<div class="lb-meta-item"><span class="lb-meta-label">Status</span><span class="lb-meta-value lb-status ' + weekStatusCls + '"><i class="lb-status-dot" aria-hidden="true"></i>' + esc(weekStatus) + "</span></div>" +
                '<div class="lb-meta-sep" aria-hidden="true"></div>' +
                '<div class="lb-meta-item lb-meta-item--range"><span class="lb-meta-label">Date range</span><span class="lb-meta-value lb-meta-range">' + esc(dateRangeLabel) + "</span></div>" +
                '<div class="lb-meta-count">' + savedDaysCount + " / " + activeSlots.length + " days logged</div>" +
                "</header>" +
                // 3. Quick Daily Record (ONE main activity textarea + voice-note recording + save feedback)
                '<section class="kv-card lb-editor-card" aria-labelledby="lb-quick-title">' +
                '<div class="kv-card-head">' +
                '<h2 class="kv-card-title" id="lb-quick-title">Quick Daily Record</h2>' +
                '<span class="lb-active-day-label">' + esc(activeSlot.day) + ", " + esc(formatDate(activeSlot.date)) + "</span>" +
                "</div>" +
                '<div class="kv-card-body lb-editor-body">' +
                '<div class="lb-day-tabs" role="tablist" aria-label="Working days for Week ' + activeWeekNum + '">' +
                slotSnapshots.map(function(s) {
                    const isSel = s.slot.date === activeSlot.date;
                    const shortDate = formatDate(s.slot.date).replace(/,?\s*\d{4}$/, "");
                    return '<button type="button" role="tab" aria-selected="' + String(isSel) + '" class="lb-day-tab' + (isSel ? " is-active" : "") + (s.info.hasContent ? " is-saved" : "") + '" data-lb-day="' + esc(s.slot.date) + '">' +
                        '<span class="lb-day-name">' + esc(DAY_SHORT_MAP[s.slot.day] || s.slot.day.slice(0, 3)) + "</span>" +
                        '<span class="lb-day-date">' + esc(shortDate) + "</span>" +
                        (s.info.hasContent ? '<i class="lb-day-dot" aria-label="Saved"></i>' : "") +
                        "</button>";
                }).join("") +
                "</div>" +
                '<form class="lb-quick-form" id="lb-quick-form">' +
                '<div class="field">' +
                '<label class="field-label" for="lb-main-note">Activity for ' + esc(activeSlot.day) + " (" + esc(formatDate(activeSlot.date)) + ")</label>" +
                '<textarea class="textarea lb-main-textarea" id="lb-main-note" rows="5" placeholder="Write what you worked on or observed on ' + esc(activeSlot.day) + '...">' + esc(activeSnap.text) + "</textarea>" +
                "</div>" +
                '<div class="lb-voice-block">' +
                '<div id="lb-day-voice-recorder"></div>' +
                (dayVoices.length ? '<div class="audio-list" id="lb-day-voice-list">' + dayVoices.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("") + "</div>" : "") +
                "</div>" +
                '<div class="lb-form-footer">' +
                saveBarHtml +
                '<div class="lb-form-actions">' +
                (activeSnap.hasContent ? '<button type="button" class="btn btn-secondary btn-sm" id="lb-clear-day">Delete day</button>' : "") +
                '<button type="submit" class="btn btn-primary" id="lb-save-day-btn">Save record</button>' +
                "</div></div>" +
                "</form>" +
                "</div></section>" +
                // 4. Saved Records for Selected Week
                '<section class="lb-saved-section" aria-labelledby="lb-saved-heading">' +
                '<div class="lb-saved-head">' +
                '<h2 class="lb-saved-title" id="lb-saved-heading">Saved records · Week ' + activeWeekNum + "</h2>" +
                '<span class="lb-saved-sub">' + savedWeekEntries.length + (savedWeekEntries.length === 1 ? " entry" : " entries") + (weekVoices.length ? " · " + weekVoices.length + " voice note(s)" : "") + "</span>" +
                "</div>" +
                (savedWeekEntries.length ?
                    '<div class="lb-saved-list">' + savedWeekEntries.map(function(s) {
                        const entryVoices = siwes.voiceNotes.filter(function(v) { return s.info.voiceIds.indexOf(v.id) !== -1; });
                        const isEditingThis = s.slot.date === activeSlot.date;
                        return '<article class="lb-saved-card' + (isEditingThis ? " is-selected" : "") + '">' +
                            '<div class="lb-saved-card-head">' +
                            '<div class="lb-saved-card-title">' +
                            '<strong>' + esc(s.slot.day) + "</strong>" +
                            '<span class="lb-saved-date">' + esc(formatDate(s.slot.date)) + "</span>" +
                            "</div>" +
                            '<div class="lb-saved-card-actions">' +
                            '<button type="button" class="inline-action" data-lb-edit-date="' + esc(s.slot.date) + '">' + (isEditingThis ? "Editing" : "Edit") + "</button>" +
                            '<button type="button" class="inline-action inline-action--danger" data-lb-del-date="' + esc(s.slot.date) + '">Delete</button>' +
                            "</div></div>" +
                            (s.info.text ? '<p class="lb-saved-text">' + esc(s.info.text) + "</p>" : '<p class="kv-muted-line">Voice note saved for this day.</p>') +
                            (entryVoices.length ?
                                '<div class="audio-list lb-saved-audio" data-lb-card-audio="' + esc(s.slot.date) + '">' +
                                entryVoices.map(function(v) { return renderAudioCardMarkup(v, { allowReplace: false }); }).join("") +
                                "</div>" :
                                "") +
                            "</article>";
                    }).join("") + "</div>" :
                    '<div class="empty-state lb-empty">' +
                    '<p class="empty-state__title">No records saved for Week ' + activeWeekNum + " yet</p>" +
                    '<p class="empty-state__desc">Use Quick Daily Record above to save your activity or voice note for ' + esc(activeSlot.day) + ".</p>" +
                    "</div>") +
                "</section>" +
                "</div>";

            // Clear transient banner timer reference for next interaction
            function showSaveBanner(mode, text) {
                logbookSaveFeedback = { mode: mode, text: text };
                const el = document.getElementById("lb-save-feedback");
                if (!el) return;
                el.hidden = !text;
                el.textContent = text || "";
                el.className = "lb-save-feedback" + (mode ? " lb-save-feedback--" + mode : "");
            }

            // Persist active day entry + keep weekly logbook record synchronized
            function upsertDayEntry(noteText, voiceIdsToKeep) {
                const cleanText = String(noteText || "").trim();
                const combinedVoices = Array.from(new Set(voiceIdsToKeep || []));
                const headline = cleanText ?
                    cleanText.split(/[\n.!?]/)[0].trim().slice(0, 72) || (activeSlot.day + " logbook entry") :
                    (combinedVoices.length ? (activeSlot.day + " voice note") : "");

                // 1. Update dailyRecords
                let dr = siwes.dailyRecords.find(function(d) { return d.date === activeSlot.date; });
                if (dr) {
                    dr.entryType = dr.entryType || "quick";
                    dr.dayOfWeek = activeSlot.day;
                    dr.title = headline || dr.title;
                    dr.description = cleanText;
                    dr.voiceNoteIds = combinedVoices.slice();
                    dr.status = "Completed";
                    dr.updatedAt = new Date().toISOString();
                } else {
                    dr = {
                        id: uid("dr"),
                        entryType: "quick",
                        date: activeSlot.date,
                        dayOfWeek: activeSlot.day,
                        resumptionTime: "",
                        closingTime: "",
                        title: headline || (activeSlot.day + " record"),
                        description: cleanText,
                        tools: "",
                        technologies: "",
                        skills: "",
                        challenges: "",
                        lessons: "",
                        notes: "",
                        status: "Completed",
                        attachments: [],
                        voiceNoteIds: combinedVoices.slice(),
                        updatedAt: new Date().toISOString(),
                    };
                    siwes.dailyRecords.unshift(dr);
                }

                // 2. Ensure weekly logbook record stays synchronized for Dashboard progress, PDF export & AI context
                if (!weekRecord) {
                    weekRecord = {
                        id: uid("lb"),
                        week: activeWeekNum,
                        weekStart: activeWeekStart,
                        dateRange: dateRangeLabel,
                        status: "Draft",
                        summary: "",
                        tools: "",
                        skills: "",
                        dailyRecordIds: [],
                        challenges: "",
                        dayEntries: {},
                        voiceNoteIds: [],
                        attachments: [],
                    };
                    siwes.logbook.push(weekRecord);
                }
                weekRecord.weekStart = activeWeekStart;
                weekRecord.dateRange = dateRangeLabel;
                weekRecord.dayEntries = weekRecord.dayEntries && typeof weekRecord.dayEntries === "object" ? weekRecord.dayEntries : {};
                weekRecord.dayEntries[activeSlot.day] = {
                    date: activeSlot.date,
                    text: cleanText,
                    voiceNoteIds: combinedVoices.slice(),
                };
                weekRecord.voiceNoteIds = Array.from(new Set((weekRecord.voiceNoteIds || []).concat(combinedVoices)));
                weekRecord.dailyRecordIds = Array.from(new Set((weekRecord.dailyRecordIds || []).concat([dr.id])));
                const rebuiltSummary = buildSummaryFromDayEntries(weekRecord.dayEntries, activeSlots);
                weekRecord.summary = rebuiltSummary || cleanText;
                const filledCount = activeSlots.filter(function(sl) {
                    const entry = weekRecord.dayEntries[sl.day];
                    return Boolean(entry && ((entry.text && entry.text.trim()) || (Array.isArray(entry.voiceNoteIds) && entry.voiceNoteIds.length)));
                }).length;
                weekRecord.status = (activeSlots.length && filledCount >= activeSlots.length) ? "Completed" : "Draft";
                weekRecord.updatedAt = new Date().toISOString();
            }

            function removeDayEntryByDate(isoDate) {
                const slot = activeSlots.find(function(sl) { return sl.date === isoDate; });
                siwes.dailyRecords = siwes.dailyRecords.filter(function(d) { return d.date !== isoDate; });
                if (weekRecord && weekRecord.dayEntries && slot) {
                    delete weekRecord.dayEntries[slot.day];
                    weekRecord.summary = buildSummaryFromDayEntries(weekRecord.dayEntries, activeSlots) || "";
                    const filledCount = activeSlots.filter(function(sl) {
                        const entry = weekRecord.dayEntries[sl.day];
                        return Boolean(entry && ((entry.text && entry.text.trim()) || (Array.isArray(entry.voiceNoteIds) && entry.voiceNoteIds.length)));
                    }).length;
                    weekRecord.status = (activeSlots.length && filledCount >= activeSlots.length) ? "Completed" : "Draft";
                    weekRecord.updatedAt = new Date().toISOString();
                }
                if (isoDate === activeSlot.date) draftVoiceIds = [];
            }

            // Navigation handlers
            function jumpToWeek(nextWeek) {
                const clamped = Math.max(1, Math.min(totalWeeks, Number(nextWeek) || 1));
                if (clamped === activeWeekNum) return;
                selectedLogbookWeek = clamped;
                selectedLogbookDate = "";
                draftVoiceIds = [];
                logbookSaveFeedback = { mode: "", text: "" };
                renderSiwesLogbook();
            }

            const prevBtn = document.getElementById("lb-prev-week");
            if (prevBtn) prevBtn.addEventListener("click", function() { jumpToWeek(activeWeekNum - 1); });
            const nextBtn = document.getElementById("lb-next-week");
            if (nextBtn) nextBtn.addEventListener("click", function() { jumpToWeek(activeWeekNum + 1); });
            const weekSel = document.getElementById("lb-week-select");
            if (weekSel) weekSel.addEventListener("change", function() { jumpToWeek(weekSel.value); });
            main.querySelectorAll("[data-lb-jump-week]").forEach(function(btn) {
                btn.addEventListener("click", function() { jumpToWeek(btn.getAttribute("data-lb-jump-week")); });
            });

            // Day switch handlers
            main.querySelectorAll("[data-lb-day]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const d = btn.getAttribute("data-lb-day");
                    if (!d || d === activeSlot.date) return;
                    selectedLogbookDate = d;
                    draftVoiceIds = [];
                    logbookSaveFeedback = { mode: "", text: "" };
                    renderSiwesLogbook();
                });
            });

            // Integrated voice recorder for active day (uses real Supabase Storage + IndexedDB)
            const recSlot = document.getElementById("lb-day-voice-recorder");
            if (recSlot) {
                mountVoiceRecorder(recSlot, "siwes", {
                    title: "Voice note · " + activeSlot.day,
                    weekNumber: activeWeekNum,
                    defaultPrefix: "Week " + activeWeekNum + " · " + activeSlot.day,
                    allowUpload: true,
                    onSaved: function(vn) {
                        if (vn && vn.id) {
                            const currentText = (document.getElementById("lb-main-note") || {}).value || activeSnap.text || "";
                            const updatedVoices = Array.from(new Set(dayVoiceIds.concat([vn.id])));
                            draftVoiceIds = updatedVoices.slice();
                            upsertDayEntry(currentText, updatedVoices);
                            writeState(state);
                            scheduleCloudWorkspaceSync();
                            logbookSaveFeedback = { mode: "saved", text: "Voice note saved to " + activeSlot.day + "." };
                        }
                        renderSiwesLogbook();
                    },
                });
            }

            const dayVoiceListEl = document.getElementById("lb-day-voice-list");
            if (dayVoiceListEl) {
                bindAudioCards(dayVoiceListEl, "siwes", {
                    weekNumber: activeWeekNum,
                    onDetach: function(vnId) {
                        const nextIds = dayVoiceIds.filter(function(id) { return id !== vnId; });
                        draftVoiceIds = nextIds.slice();
                        const currentText = (document.getElementById("lb-main-note") || {}).value || "";
                        if (currentText.trim() || nextIds.length) {
                            upsertDayEntry(currentText, nextIds);
                        } else {
                            removeDayEntryByDate(activeSlot.date);
                        }
                        writeState(state);
                        scheduleCloudWorkspaceSync();
                        logbookSaveFeedback = { mode: "saved", text: "Voice note detached from " + activeSlot.day + "." };
                        renderSiwesLogbook();
                    },
                    onChanged: function() { renderSiwesLogbook(); },
                });
            }

            // Audio cards in saved entries
            main.querySelectorAll("[data-lb-card-audio]").forEach(function(wrap) {
                bindAudioCards(wrap, "siwes", {
                    weekNumber: activeWeekNum,
                    onChanged: function() { renderSiwesLogbook(); },
                });
            });

            // Save Quick Daily Record form
            const formEl = document.getElementById("lb-quick-form");
            if (formEl) {
                formEl.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const noteEl = document.getElementById("lb-main-note");
                    const saveBtn = document.getElementById("lb-save-day-btn");
                    const text = noteEl ? noteEl.value.trim() : "";
                    if (!text && !dayVoiceIds.length) {
                        showSaveBanner("error", "Write an activity note or record a voice note before saving.");
                        if (noteEl) noteEl.focus();
                        return;
                    }
                    showSaveBanner("saving", "Saving entry...");
                    if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                    try {
                        upsertDayEntry(text, dayVoiceIds);
                        const savedOk = writeState(state);
                        scheduleCloudWorkspaceSync();
                        draftVoiceIds = [];
                        if (!savedOk) {
                            showSaveBanner("error", "Browser storage limit reached. Try removing unused local files.");
                            toast("Could not save locally — storage limit reached.", "error");
                            if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                            return;
                        }
                        logbookSaveFeedback = { mode: "saved", text: "Saved for " + activeSlot.day + ", " + formatDate(activeSlot.date) + "." };
                        toast("Saved " + activeSlot.day + " logbook entry.", "success");
                        renderSiwesLogbook();
                    } catch (err) {
                        showSaveBanner("error", (err && err.message) || "Could not save record. Try again.");
                        if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                    }
                });
            }

            // Delete active day entry
            const clearBtn = document.getElementById("lb-clear-day");
            if (clearBtn) {
                clearBtn.addEventListener("click", function() {
                    confirmAction(
                        "Delete " + activeSlot.day + " record?",
                        "Remove the saved activity text for " + formatDate(activeSlot.date) + " from your logbook?",
                        "Delete",
                        function() {
                            removeDayEntryByDate(activeSlot.date);
                            writeState(state);
                            scheduleCloudWorkspaceSync();
                            logbookSaveFeedback = { mode: "saved", text: "Entry deleted." };
                            toast("Daily record deleted.");
                            renderSiwesLogbook();
                        }
                    );
                });
            }

            // Saved cards Edit / Delete actions
            main.querySelectorAll("[data-lb-edit-date]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const targetDate = btn.getAttribute("data-lb-edit-date");
                    selectedLogbookDate = targetDate;
                    draftVoiceIds = [];
                    logbookSaveFeedback = { mode: "", text: "" };
                    renderSiwesLogbook();
                    window.setTimeout(function() {
                        const ta = document.getElementById("lb-main-note");
                        if (ta) {
                            ta.focus();
                            ta.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                    }, 40);
                });
            });

            main.querySelectorAll("[data-lb-del-date]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const targetDate = btn.getAttribute("data-lb-del-date");
                    confirmAction(
                        "Delete daily record?",
                        "Remove the saved entry for " + formatDate(targetDate) + " from your logbook?",
                        "Delete",
                        function() {
                            removeDayEntryByDate(targetDate);
                            writeState(state);
                            scheduleCloudWorkspaceSync();
                            logbookSaveFeedback = { mode: "saved", text: "Entry deleted." };
                            toast("Daily record deleted.");
                            renderSiwesLogbook();
                        }
                    );
                });
            });
        }

        /* ----------------------------------------------------------------------
           5. Voice Notes Hub (Uses Real MediaRecorder + IndexedDB Player)
           ---------------------------------------------------------------------- */
        function renderVoiceNotes(key) {
            setCrumb(SERVICE_META[key].short, "Voice Notes");
            setQuickAction(null, null);
            const list = state.data[key].voiceNotes;

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="view-header"><div><h1 class="view-title">' + esc(SERVICE_META[key].short) + ' Voice Notes</h1><p class="view-subtitle">Record, play, seek, rename, or delete memos. You can also record directly inside Daily Records and Logbook entries.</p></div></div>' +
                '<div id="hub-recorder" style="margin-bottom: 1.25rem;"></div>' +
                (list.length ?
                    '<div class="audio-list" id="hub-audio-list">' + list.map(function(v) { return renderAudioCardMarkup(v); }).join("") + "</div>" :
                    renderEmpty("No voice notes recorded yet", "Use the recorder above to capture your first audio memo locally.", null, null)) +
                "</div>";

            mountVoiceRecorder(document.getElementById("hub-recorder"), key, {
                defaultPrefix: SERVICE_META[key].short + " note",
                onSaved: function() { renderVoiceNotes(key); },
            });
            const listEl = document.getElementById("hub-audio-list");
            if (listEl) bindAudioCards(listEl, key, { onChanged: function() { renderVoiceNotes(key); } });
        }

        /* ----------------------------------------------------------------------
           6. Remaining Modules (SWEP, Evidence, Reports, Reminders, Projects, Account)
           ---------------------------------------------------------------------- */
        function getSwepUnifiedEntries() {
            const swep = state.data.swep || {};
            const programmeRecords = Array.isArray(swep.programmeRecords) ? swep.programmeRecords : [];
            const activities = Array.isArray(swep.activities) ? swep.activities : [];
            const mappedProgramme = programmeRecords.map(function(item) {
                const legacyProgram = item.station && !["Program and Activity", "Program and Activities"].includes(item.station) ? item.station : "";
                const combinedActivity = [legacyProgram, item.activitiesPerformed || item.summary || ""].filter(Boolean).join("\n");
                return { source: "programme", ref: item, id: item.id, week: item.week || "Unassigned week", date: item.date || "", title: "Program and Activities", instructor: item.supervisor || item.instructor || "", equipment: item.equipment || item.tools || "", location: item.location || item.trainingType || "", status: String(combinedActivity).trim() ? "Completed" : "In progress", activity: combinedActivity, understanding: item.understanding || item.lessons || "" };
            });
            const mappedActivities = activities.map(function(item) {
                const legacyProgram = item.title && item.title !== "Practical activity" && item.title !== "Program and Activities" ? item.title : "";
                const combinedActivity = [legacyProgram, item.notes || ""].filter(Boolean).join("\n");
                return { source: "activity", ref: item, id: item.id, week: item.week || (item.weekNumber ? "Week " + item.weekNumber : "Unassigned week"), date: item.date || "", title: "Program and Activities", instructor: item.supervisor || item.instructor || "", equipment: item.equipment || item.tools || "", location: item.location || item.trainingType || "", status: String(combinedActivity).trim() ? "Completed" : "In progress", activity: combinedActivity, understanding: item.understanding || "" };
            });
            return mappedProgramme.concat(mappedActivities).sort(function(a, b) {
                return String(b.date || b.week).localeCompare(String(a.date || a.week));
            });
        }

        function getSwepUnifiedRecords() {
            const setup = (state.serviceSetup && state.serviceSetup.swep) || {};
            const entries = getSwepUnifiedEntries();
            const totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(setup)) || 24);
            const usedWeeks = new Set();
            const legacyHighWeeks = new Set();
            entries.forEach(function(entry) {
                const match = String(entry.week || "").match(/\d+/);
                if (!match) return;
                const number = Number(match[0]);
                if (number >= 1 && number <= totalWeeks) usedWeeks.add(number);
                else if (number > totalWeeks) legacyHighWeeks.add(number);
            });
            const legacyWeekMap = {};
            Array.from(legacyHighWeeks).sort(function(a, b) { return a - b; }).forEach(function(oldWeek) {
                let next = 1;
                while (usedWeeks.has(next) && next <= totalWeeks) next++;
                if (next <= totalWeeks) { legacyWeekMap[oldWeek] = next; usedWeeks.add(next); }
            });
            const grouped = {};
            entries.forEach(function(entry) {
                let week = String(entry.week || "").trim();
                const match = week.match(/\d+/);
                if (match && Number(match[0]) > totalWeeks && legacyWeekMap[Number(match[0])]) {
                    week = "Week " + legacyWeekMap[Number(match[0])];
                }
                week = week || "Unassigned week";
                entry.week = week;
                if (!grouped[week]) grouped[week] = { id: "week-" + week.toLowerCase().replace(/[^a-z0-9]+/g, "-"), week: week, entries: [] };
                grouped[week].entries.push(entry);
            });
            return Object.keys(grouped).map(function(key) {
                const group = grouped[key];
                group.status = group.entries.length && group.entries.every(function(entry) { return String(entry.activity || "").trim().length > 0; }) ? "Completed" : "In progress";
                group.title = group.entries.length + (group.entries.length === 1 ? " record" : " records");
                return group;
            }).sort(function(a, b) { return String(a.week).localeCompare(String(b.week), undefined, { numeric: true }); });
        }

        function openSwepUnifiedRecordModal(item) {
            const existing = item ? item.ref : null;
            const currentActivity = item ? item.activity : "";
            const currentUnderstanding = item ? item.understanding : "";
            const currentInstructor = item ? item.instructor : "";
            const currentEquipment = item ? (item.equipment || "") : "";
            const currentLocation = item ? (item.location || "") : "";
            const swepSetup = (state.serviceSetup && state.serviceSetup.swep) || {};
            const totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(swepSetup)) || 24);
            const existingGroups = getSwepUnifiedRecords();
            const nextWeek = (function() {
                const usedNums = existingGroups.map(function(g) { return Number(String(g.week).match(/\d+/)?.[0]) || 0; }).filter(Boolean);
                for (let n = 1; n <= totalWeeks; n++) {
                    if (usedNums.indexOf(n) === -1) return n;
                }
                return Math.min(totalWeeks + 1, (usedNums.length ? Math.max.apply(null, usedNums) + 1 : 1));
            })();
            const assignedWeekNumber = item ? Math.max(1, Number(String(item.week).match(/\d+/)?.[0]) || nextWeek) : nextWeek;
            const workingDays = normalizeDays(swepSetup.workingDays).length ? normalizeDays(swepSetup.workingDays) : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
            const wrap = document.createElement("div");
            function attendanceDatesForWeek(weekNum) {
                const monday = swepSetup.startDate ? getMondayIso(addDaysIso(swepSetup.startDate, (weekNum - 1) * 7)) : getMondayIso(todayIso());
                return workingDays.map(function(day) {
                    const dayIndex = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(day);
                    return addDaysIso(monday, Math.max(0, dayIndex));
                }).filter(function(date) { return (!swepSetup.startDate || date >= swepSetup.startDate) && (!swepSetup.endDate || date <= swepSetup.endDate); });
            }
            function dayOptions(weekNum, selected) {
                const start = swepSetup.startDate ? getMondayIso(addDaysIso(swepSetup.startDate, (weekNum - 1) * 7)) : getMondayIso(todayIso());
                return workingDays.map(function(day) {
                    const offset = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(day);
                    const date = addDaysIso(start, offset < 0 ? 0 : offset);
                    if ((swepSetup.startDate && date < swepSetup.startDate) || (swepSetup.endDate && date > swepSetup.endDate)) return '';
                    return '<label class="swep-day-choice"><input type="checkbox" name="su-attendance-day" value="' + esc(date) + '"' + (selected.indexOf(date) >= 0 ? ' checked' : '') + ' /><span><strong>' + esc(day) + '</strong><small>' + esc(formatDate(date)) + '</small></span></label>';
                }).join("");
            }
            const savedAttendance = (state.data.swep && Array.isArray(state.data.swep.attendance) ? state.data.swep.attendance : [])
                .filter(function(a) { return Number(a.weekNumber) === assignedWeekNumber && a.status === "attended"; }).map(function(a) { return a.date; });
            const selectedAttendance = savedAttendance.length ? savedAttendance : attendanceDatesForWeek(assignedWeekNumber);
            const initialStatusLabel = String(currentActivity || "").trim() ? "Completed" : "In progress";
            wrap.innerHTML =
                '<form class="modal-form" id="swep-unified-form">' +
                '<div class="field" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;padding:0.6rem 0.85rem;border:1px solid var(--border-hairline);border-radius:var(--radius-sm);background:var(--surface-muted);">' +
                '<div><span class="field-label" style="display:block;margin:0;">Training week</span><strong style="font-size:0.95rem;">Week ' + assignedWeekNumber + '</strong></div>' +
                '<div style="text-align:right;"><span class="field-label" style="display:block;margin:0;">Status (automatic)</span><strong id="su-auto-status" style="font-size:0.85rem;color:var(--mint-700);">' + initialStatusLabel + '</strong></div>' +
                '</div>' +
                '<div class="field"><label class="field-label" for="su-activity">Program and Activities</label><textarea class="textarea" id="su-activity" rows="4" placeholder="Describe the practical programme and activities performed this week...">' + esc(currentActivity) + '</textarea></div>' +
                '<div class="field"><label class="field-label" for="su-equipment">Equipment and Tools</label><textarea class="textarea" id="su-equipment" rows="2" placeholder="List machines, instruments, tools, or software used this week...">' + esc(currentEquipment) + '</textarea></div>' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="su-location">Training location / type</label><input class="input" id="su-location" type="text" placeholder="e.g. Mechanical Workshop / Lab / Field" value="' + esc(currentLocation) + '" /></div>' +
                '<div class="field"><label class="field-label" for="su-instructor">Instructor name</label><input class="input" id="su-instructor" type="text" value="' + esc(currentInstructor) + '" /></div>' +
                '</div>' +
                '<div class="field"><span class="field-label">Days attended</span><p class="field-hint">Monday–Friday are selected by default. Adjust manually if needed; saving a completed week syncs your attendance log.</p><div class="swep-day-grid" id="su-attendance-days">' + dayOptions(assignedWeekNumber, selectedAttendance) + '</div></div>' +
                '<div class="field"><label class="field-label" for="su-understanding">What I understood / learned</label><textarea class="textarea" id="su-understanding" rows="4" placeholder="Record the knowledge, skills, and lessons gained...">' + esc(currentUnderstanding) + '</textarea></div>' +
                '<div class="field"><div class="swep-week-voice-wrap"><span class="field-label">Voice note for this week</span><div id="su-week-voice-recorder"></div></div></div>' +
                '<div class="modal-footer" style="justify-content:space-between; flex-wrap:wrap;"><button class="btn btn-ai-subtle btn-sm" type="button" id="su-refine-ai">' + ICONS.sparkles + ' Refine with KOLEVO AI</button><button class="btn btn-primary" type="submit">Save record</button></div></form>';
            const modal = openModal({ title: item ? "Edit Week " + assignedWeekNumber + " Record" : "New Week " + assignedWeekNumber + " Record", content: wrap });
            const activityField = wrap.querySelector("#su-activity");
            const equipmentField = wrap.querySelector("#su-equipment");
            const locationField = wrap.querySelector("#su-location");
            const understandingField = wrap.querySelector("#su-understanding");
            const statusReadout = wrap.querySelector("#su-auto-status");
            const updateAutoStatus = function() {
                if (statusReadout) statusReadout.textContent = activityField.value.trim() ? "Completed" : "In progress";
            };
            activityField.addEventListener("input", updateAutoStatus);
            mountVoiceRecorder(wrap.querySelector("#su-week-voice-recorder"), "swep", { weekNumber: assignedWeekNumber, title: "Record a voice note for this week", onSaved: function() { toast("Weekly voice note saved.", "success"); } });
            wrap.querySelector("#su-refine-ai").addEventListener("click", function() {
                const draft = activityField.value.trim();
                const equip = equipmentField.value.trim();
                const lessons = understandingField.value.trim();
                openAiDrawer({ mode: "logbook", title: "SWEP record assistant", contextLabel: "SWEP Program and Activities context attached", prefill: "Refine the following SWEP practical training record into a clear, accurate, first-person logbook entry. Preserve the actual facts and do not invent activities, tools, measurements, or outcomes. Return only the refined record.\n\nProgram and Activities:\n" + draft + (equip ? "\n\nEquipment and Tools:\n" + equip : "") + (lessons ? "\n\nWhat I understood / learned:\n" + lessons : ""), onApply: function(text) { activityField.value = String(text || "").trim(); updateAutoStatus(); } });
            });
            wrap.querySelector("#swep-unified-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const weekNumber = assignedWeekNumber;
                const week = "Week " + weekNumber;
                const instructor = wrap.querySelector("#su-instructor").value.trim();
                const activity = activityField.value.trim();
                const equipment = equipmentField.value.trim();
                const location = locationField.value.trim();
                const understanding = understandingField.value.trim();
                const attendedDates = Array.from(wrap.querySelectorAll('input[name="su-attendance-day"]:checked')).map(function(x) { return x.value; });
                const status = activity ? "Completed" : "In progress";
                const swep = state.data.swep || (state.data.swep = {});
                swep.attendance = Array.isArray(swep.attendance) ? swep.attendance : [];
                if (item && item.source === "activity") {
                    Object.assign(existing, { week: week, weekNumber: weekNumber, title: "Program and Activities", instructor: instructor, supervisor: instructor, equipment: equipment, location: location, status: status, notes: activity, understanding: understanding, updatedAt: new Date().toISOString() });
                } else {
                    const payload = { id: existing ? existing.id : uid("sp"), station: "Program and Activities", week: week, weekNumber: weekNumber, supervisor: instructor, instructor: instructor, equipment: equipment, location: location, status: status, summary: activity, activitiesPerformed: activity, understanding: understanding, updatedAt: new Date().toISOString() };
                    if (existing) Object.assign(existing, payload);
                    else state.data.swep.programmeRecords.push(payload);
                }
                if (activity) {
                    swep.attendance = swep.attendance.filter(function(a) { return Number(a.weekNumber) !== weekNumber; });
                    attendedDates.forEach(function(date) {
                        const found = swep.attendance.find(function(a) { return a.date === date; });
                        const attendance = { id: found ? found.id : uid("att"), date: date, status: "attended", weekNumber: weekNumber, source: "logbook", updatedAt: new Date().toISOString() };
                        if (found) Object.assign(found, attendance); else swep.attendance.push(attendance);
                    });
                }
                modal.close();
                saveAndRefresh();
            });
        }

        function renderSwepAttendance() {
            setCrumb("SWEP", "Attendance");
            setQuickAction("Add weekly record", function() { openSwepUnifiedRecordModal(); });
            const swep = state.data.swep || (state.data.swep = {});
            swep.attendance = Array.isArray(swep.attendance) ? swep.attendance : [];
            const swepSetup = (state.serviceSetup && state.serviceSetup.swep) || {};
            const totalWeeks = Math.max(1, Number(inferPlacementDurationWeeks(swepSetup)) || 12);
            const workingDays = normalizeDays(swepSetup.workingDays).length ? normalizeDays(swepSetup.workingDays) : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
            const dayOffsets = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

            function getWeekDays(weekNum) {
                const monday = swepSetup.startDate ? getMondayIso(addDaysIso(swepSetup.startDate, (weekNum - 1) * 7)) : getMondayIso(addDaysIso(todayIso(), (weekNum - 1) * 7));
                return workingDays.map(function(day) {
                    const offset = dayOffsets.indexOf(day);
                    const date = addDaysIso(monday, offset < 0 ? 0 : offset);
                    return { day: day, date: date };
                }).filter(function(entry) {
                    return (!swepSetup.startDate || entry.date >= swepSetup.startDate) && (!swepSetup.endDate || entry.date <= swepSetup.endDate);
                });
            }

            let totalExpected = 0;
            let totalAttended = 0;
            const unifiedGroups = getSwepUnifiedRecords();
            const weekCards = Array.from({ length: totalWeeks }, function(_, idx) {
                const weekNum = idx + 1;
                const days = getWeekDays(weekNum);
                const weekLabel = "Week " + weekNum;
                const group = unifiedGroups.find(function(g) { return Number(String(g.week).match(/\d+/)?.[0]) === weekNum; });
                const isCompletedWeek = Boolean(group && group.status === "Completed");
                let weekAttendedCount = 0;
                const dayButtons = days.map(function(d) {
                    totalExpected++;
                    const rec = swep.attendance.find(function(a) { return a.date === d.date; });
                    const attended = Boolean(rec && rec.status === "attended");
                    if (attended) {
                        totalAttended++;
                        weekAttendedCount++;
                    }
                    return '<button type="button" class="swep-att-day' + (attended ? ' is-attended' : '') + '" data-att-date="' + esc(d.date) + '" data-att-week="' + weekNum + '" aria-pressed="' + (attended ? 'true' : 'false') + '">' +
                        '<span class="swep-att-day-name">' + esc(d.day.slice(0, 3)) + '</span>' +
                        '<span class="swep-att-day-date">' + esc(formatDate(d.date)) + '</span>' +
                        '<span class="swep-att-day-state">' + (attended ? 'Present' : 'Tap to mark') + '</span>' +
                        '</button>';
                }).join("");
                const summaryText = days.length ? (weekAttendedCount + " of " + days.length + " days attended") : "Outside configured placement dates";
                return '<section class="swep-att-week-card">' +
                    '<div class="swep-att-week-head"><div><strong>' + esc(weekLabel) + '</strong><span>' + esc(summaryText) + (isCompletedWeek ? ' · Logbook completed' : '') + '</span></div>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-att-open-record="' + weekNum + '">' + (group ? 'Edit week record' : 'Open week record') + '</button></div>' +
                    (days.length ? '<div class="swep-att-day-grid">' + dayButtons + '</div>' : '<p class="field-hint" style="margin:0;">Adjust your SWEP placement dates in Settings to schedule days for this week.</p>') +
                    '</section>';
            }).join("");

            const ratePct = totalExpected > 0 ? Math.round((totalAttended / totalExpected) * 100) : 0;
            main.innerHTML =
                '<div class="view-stage swep-workspace-stage">' +
                '<div class="module-header module-header--mint"><div><span class="module-eyebrow">SWEP</span><h1 class="view-title">Attendance</h1><p class="view-subtitle">Track and update your daily workshop attendance. Completed weekly records stay synced with your attendance log automatically.</p></div></div>' +
                '<div class="swep-att-stats">' +
                '<div class="swep-att-stat"><span>Days attended</span><strong>' + totalAttended + ' / ' + totalExpected + '</strong></div>' +
                '<div class="swep-att-stat"><span>Attendance rate</span><strong>' + ratePct + '%</strong></div>' +
                '<div class="swep-att-stat"><span>Total weeks</span><strong>' + totalWeeks + '</strong></div>' +
                '</div>' +
                '<div class="swep-att-week-list">' + weekCards + '</div>' +
                '</div>';

            main.querySelectorAll("[data-att-date]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const date = btn.getAttribute("data-att-date");
                    const weekNum = Number(btn.getAttribute("data-att-week")) || 1;
                    if (!date) return;
                    const idx = swep.attendance.findIndex(function(a) { return a.date === date; });
                    if (idx >= 0 && swep.attendance[idx].status === "attended") {
                        swep.attendance.splice(idx, 1);
                        toast("Marked " + formatDate(date) + " as not attended.", "info");
                    } else if (idx >= 0) {
                        swep.attendance[idx].status = "attended";
                        swep.attendance[idx].weekNumber = weekNum;
                        swep.attendance[idx].updatedAt = new Date().toISOString();
                        toast("Marked " + formatDate(date) + " as attended.", "success");
                    } else {
                        swep.attendance.push({
                            id: uid("att"),
                            date: date,
                            status: "attended",
                            weekNumber: weekNum,
                            source: "manual",
                            updatedAt: new Date().toISOString(),
                        });
                        toast("Marked " + formatDate(date) + " as attended.", "success");
                    }
                    saveAndRefresh();
                });
            });

            main.querySelectorAll("[data-att-open-record]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const weekNum = Number(btn.getAttribute("data-att-open-record")) || 1;
                    const group = unifiedGroups.find(function(g) { return Number(String(g.week).match(/\d+/)?.[0]) === weekNum; });
                    const existingEntry = group && group.entries && group.entries[0] ? group.entries[0] : null;
                    openSwepUnifiedRecordModal(existingEntry);
                });
            });
        }

        function renderSwepRecords() {
            setCrumb("SWEP", "Program and Activities");
            setQuickAction("Add weekly record", function() { openSwepUnifiedRecordModal(); });
            const rows = getSwepUnifiedRecords();
            const cards = rows.map(function(group, index) {
                const entryMarkup = group.entries.map(function(r) {
                    const recordId = esc(r.id || "");
                    return '<article class="swep-record-entry"><div class="swep-record-entry-head"><strong>' + esc(r.title) + '</strong><span>' + (String(r.activity || '').trim() ? 'Completed' : 'In progress') + (r.location ? ' · ' + esc(r.location) : '') + (r.instructor ? ' · Instructor: ' + esc(r.instructor) : '') + '</span></div>' +
                        '<div class="swep-record-section"><span class="field-label">Program and Activities</span><p>' + esc(r.activity || "No activity details recorded yet.") + '</p></div>' +
                        (r.equipment ? '<div class="swep-record-section"><span class="field-label">Equipment and Tools</span><p>' + esc(r.equipment) + '</p></div>' : '') +
                        (r.understanding ? '<div class="swep-record-section"><span class="field-label">What I understood / learned</span><p>' + esc(r.understanding) + '</p></div>' : '') +
                        '<div class="swep-record-actions"><button class="btn btn-secondary btn-sm" type="button" data-edit-swep-record="' + recordId + '">Edit record</button><button class="btn btn-ai-subtle btn-sm" type="button" data-ask-swep-ai="' + recordId + '">' + ICONS.sparkles + ' Ask KOLEVO AI</button></div></article>';
                }).join("");
                return '<details class="swep-week-record"' + (index === 0 ? ' open' : '') + '>' +
                    '<summary class="swep-week-summary"><span class="swep-week-summary-main"><strong>' + esc(group.week) + '</strong><span>' + group.entries.length + ' record(s) · ' + esc(group.status) + '</span></span><span class="swep-week-toggle" aria-hidden="true"></span></summary>' +
                    '<div class="swep-week-body">' + entryMarkup + '</div></details>';
            }).join("");
            main.innerHTML =
                '<div class="view-stage swep-workspace-stage"><div class="module-header module-header--mint"><div><span class="module-eyebrow">SWEP</span><h1 class="view-title">Program and Activities</h1><p class="view-subtitle">Record your practical work, activities performed, instructor guidance, and what you learned each week.</p></div></div>' +
                '<div class="swep-record-toolbar"><div><h2 class="panel-title">Weekly records</h2><p class="field-hint">Select a week to open and edit its practical training record.</p></div><button class="btn btn-primary btn-sm" type="button" id="swep-add-record">' + ICONS.plus + ' Add weekly record</button></div>' +
                (rows.length ? '<div class="swep-week-record-list">' + cards + '</div>' : renderEmpty("No Program and Activities records yet", "Add your first weekly practical training record.", "Add weekly record", "empty-swep-record")) + '</div>';
            const addBtn = document.getElementById("swep-add-record");
            const emptyBtn = document.getElementById("empty-swep-record");
            if (addBtn) addBtn.addEventListener("click", function() { openSwepUnifiedRecordModal(); });
            if (emptyBtn) emptyBtn.addEventListener("click", function() { openSwepUnifiedRecordModal(); });
            main.querySelectorAll("[data-edit-swep-record]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const item = rows.reduce(function(found, group) { return found || group.entries.find(function(x) { return String(x.id) === btn.getAttribute("data-edit-swep-record"); }); }, null);
                    if (item) openSwepUnifiedRecordModal(item);
                });
            });
            main.querySelectorAll("[data-ask-swep-ai]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const item = rows.reduce(function(found, group) { return found || group.entries.find(function(x) { return String(x.id) === btn.getAttribute("data-ask-swep-ai"); }); }, null);
                    if (!item) return;
                    openAiDrawer({ mode: "logbook", title: "Ask KOLEVO AI about this week", contextLabel: "SWEP Program and Activity context attached", prefill: "Help me review this SWEP record and suggest improvements without inventing facts.\n\nWeek: " + item.week + "\nProgram: " + item.title + "\nActivities: " + item.activity + "\nWhat I learned: " + item.understanding });
                });
            });
        }

        function openSwepRecordModal(existing) { openSwepUnifiedRecordModal(existing ? { source: "programme", ref: existing, id: existing.id, week: existing.week, title: existing.station, instructor: existing.supervisor, status: existing.status, activity: existing.summary, understanding: existing.understanding } : null); }
        function openSwepActivityModal() { openSwepUnifiedRecordModal(); }
        function renderSwepActivities() { renderSwepRecords(); }


        function getEvidenceWeeksSorted() {
            return ((state.data && state.data.siwes && state.data.siwes.logbook) || [])
                .slice()
                .sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });
        }

        function openEvidencePreviewModal(item) {
            if (!item) return;
            const src = item.signedUrl || item.previewUrl || "";
            const wrap = document.createElement("div");
            wrap.className = "ev-preview-modal";
            const isImg = Boolean(src && (item.fileType === "image" || String(item.mimeType || "").indexOf("image/") === 0 || /^data:image\//i.test(src)));
            wrap.innerHTML =
                (isImg ?
                    '<div class="ev-preview-modal-media"><img src="' + esc(src) + '" alt="' + esc(item.title || item.fileName || "Evidence preview") + '" referrerpolicy="no-referrer" /></div>' :
                    '<div class="ev-preview-modal-doc">' + ICONS.file + '<p>' + esc(item.fileName || "Document") + '</p></div>') +
                '<div class="ev-preview-modal-info">' +
                (item.note ? '<p class="ev-preview-modal-note">' + esc(item.note) + "</p>" : "") +
                '<p class="ev-meta">' +
                esc(item.fileName || "file") +
                (item.fileSize ? " · " + esc(item.fileSize) : "") +
                (item.date ? " · " + esc(formatDate(item.date)) : "") +
                (item.linkedWeek ? " · Week " + esc(item.linkedWeek) : "") +
                "</p></div>" +
                '<div class="modal-footer">' +
                (item.fileId && authUser ? '<button class="btn btn-primary btn-sm" type="button" id="ev-modal-dl">' + ICONS.download + " Download</button>" : "") +
                "</div>";
            openModal({ title: item.title || item.fileName || "Evidence preview", content: wrap });
            const dl = wrap.querySelector("#ev-modal-dl");
            if (dl) {
                dl.addEventListener("click", async function() {
                    const url = await fetchFreshSignedUrl(item.fileId);
                    if (!url) { toast("Could not retrieve download link.", "error"); return; }
                    item.signedUrl = url;
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = item.fileName || "evidence";
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                });
            }
        }

        async function saveEvidenceFileItem(key, fileOrBlob, meta, onProgress) {
            const evTitle = String((meta && meta.title) || "").trim();
            const evNote = String((meta && meta.note) || "").trim();
            const linkedWeek = meta && meta.weekNumber ? Number(meta.weekNumber) : null;
            const origName = (meta && meta.fileName) || (fileOrBlob && fileOrBlob.name) || ("evidence-" + Date.now() + ".jpg");
            const mime = (fileOrBlob && fileOrBlob.type) || (meta && meta.mimeType) || "";
            const isImg = Boolean(
                mime.indexOf("image/") === 0 ||
                /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(origName)
            );

            const commitEntry = function(previewUrl, cloudFile, fallbackNote) {
                const entry = {
                    id: uid("ev"),
                    fileId: cloudFile ? cloudFile.id : undefined,
                    bucketName: cloudFile ? cloudFile.bucket_name : undefined,
                    storagePath: cloudFile ? cloudFile.storage_path : undefined,
                    mimeType: cloudFile ? cloudFile.mime_type : mime,
                    cloudBacked: Boolean(cloudFile),
                    signedUrl: cloudFile ? (cloudFile.signedUrl || "") : "",
                    title: evTitle || origName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Evidence item",
                    fileName: origName,
                    fileSize: fileOrBlob ? formatFileSize(fileOrBlob.size) : "",
                    fileType: isImg ? "image" : "document",
                    linkedWeek: linkedWeek,
                    note: evNote || fallbackNote || "",
                    date: todayIso(),
                    previewUrl: cloudFile ? "" : (previewUrl || ""),
                };
                state.data[key].evidence.unshift(entry);
                const savedOk = writeState(state);
                if (!savedOk && entry.previewUrl) {
                    entry.previewUrl = "";
                    entry.note = (entry.note ? entry.note + " " : "") + "(Preview omitted due to browser storage limit.)";
                    writeState(state);
                }
                scheduleCloudWorkspaceSync();
                return { ok: true, entry: entry, cloudBacked: Boolean(cloudFile), omittedPreview: !savedOk };
            };

            if (fileOrBlob && authUser && !state.isSample) {
                if (typeof onProgress === "function") onProgress(8, "Preparing secure upload for " + origName + "...");
                const upRes = await uploadFileToCloudStorage(fileOrBlob, {
                    category: "evidence",
                    service: key,
                    originalFilename: origName,
                    mimeType: mime || undefined,
                    weekNumber: linkedWeek,
                    caption: evTitle || evNote || origName,
                }, function(p) {
                    if (typeof onProgress === "function") {
                        onProgress(p, p < 100 ? "Uploading " + origName + " (" + p + "%)..." : "Saving evidence metadata...");
                    }
                });
                if (!upRes.ok || !upRes.file) {
                    return { ok: false, error: upRes.error || "Could not upload evidence file." };
                }
                return commitEntry("", upRes.file, "");
            }

            if (fileOrBlob && isImg) {
                const dataUrl = await new Promise(function(resolve) {
                    if (typeof onProgress === "function") onProgress(25, "Reading image locally...");
                    readFileWithProgress(fileOrBlob, {
                        onProgress: function(p) { if (typeof onProgress === "function") onProgress(p, p < 100 ? "Reading image (" + p + "%)..." : "Saving evidence..."); },
                        onDone: function(url) { resolve(url || ""); },
                        onError: function() { resolve(""); },
                    });
                });
                return commitEntry(dataUrl, null, dataUrl ? "" : "File reference saved (preview unavailable in browser).");
            }

            if (typeof onProgress === "function") onProgress(100, "Saved locally.");
            return commitEntry("", null, "");
        }

        function openCameraCaptureModal(key) {
            const isSiwesEv = key === "siwes";
            const weeks = isSiwesEv ? getEvidenceWeeksSorted() : [];
            const wrap = document.createElement("div");
            wrap.className = "ev-cam-modal";
            wrap.innerHTML =
                '<div class="ev-cam-viewport" id="ev-cam-viewport">' +
                '<video id="ev-cam-video" class="ev-cam-video" autoplay playsinline muted></video>' +
                '<img id="ev-cam-preview" class="ev-cam-preview" alt="Captured evidence photo" hidden />' +
                '<canvas id="ev-cam-canvas" hidden></canvas>' +
                '<div class="ev-cam-state" id="ev-cam-state" role="status">Starting camera…</div>' +
                "</div>" +
                '<div class="ev-cam-error" id="ev-cam-error" role="alert" hidden></div>' +
                '<div class="ev-cam-controls" id="ev-cam-live-controls">' +
                '<button class="btn btn-primary" type="button" id="ev-cam-shutter" disabled>' + ICONS.camera + " Capture photo</button>" +
                '<button class="btn btn-secondary" type="button" id="ev-cam-cancel">Cancel</button>' +
                "</div>" +
                '<form class="modal-form ev-cam-meta" id="ev-cam-form" hidden>' +
                '<div class="field"><label class="field-label" for="ev-cam-title">Photo title</label><input class="input" id="ev-cam-title" type="text" placeholder="e.g., Control panel wiring inspection" required /></div>' +
                (isSiwesEv && weeks.length ?
                    '<div class="field"><label class="field-label" for="ev-cam-week">Assign to logbook week (optional)</label><select class="select" id="ev-cam-week"><option value="">Assign week later…</option>' +
                    weeks.map(function(w) { return '<option value="' + esc(w.week) + '">Week ' + esc(w.week) + (w.dateRange ? " · " + esc(w.dateRange) : "") + "</option>"; }).join("") +
                    "</select></div>" :
                    "") +
                '<div class="field"><label class="field-label" for="ev-cam-note">Note (optional)</label><input class="input" id="ev-cam-note" type="text" placeholder="Short description of what this photo shows" /></div>' +
                '<div class="upload-feedback" id="ev-cam-progress" hidden></div>' +
                '<div class="modal-footer ev-cam-review-actions">' +
                '<button class="btn btn-secondary" type="button" id="ev-cam-retake">' + ICONS.refresh + " Retake</button>" +
                '<button class="btn btn-primary" type="submit" id="ev-cam-save">Use photo</button>' +
                "</div></form>";

            const modal = openModal({ title: "Capture evidence photo", content: wrap });
            const videoEl = wrap.querySelector("#ev-cam-video");
            const previewEl = wrap.querySelector("#ev-cam-preview");
            const canvasEl = wrap.querySelector("#ev-cam-canvas");
            const stateEl = wrap.querySelector("#ev-cam-state");
            const errEl = wrap.querySelector("#ev-cam-error");
            const liveControls = wrap.querySelector("#ev-cam-live-controls");
            const shutterBtn = wrap.querySelector("#ev-cam-shutter");
            const cancelBtn = wrap.querySelector("#ev-cam-cancel");
            const formEl = wrap.querySelector("#ev-cam-form");
            const retakeBtn = wrap.querySelector("#ev-cam-retake");
            const saveBtn = wrap.querySelector("#ev-cam-save");
            const progressEl = wrap.querySelector("#ev-cam-progress");

            let capturedBlob = null;
            let capturedObjectUrl = "";
            let closed = false;

            function releaseObjectUrl() {
                if (capturedObjectUrl) {
                    try { URL.revokeObjectURL(capturedObjectUrl); } catch (_e) { /* ignore */ }
                    capturedObjectUrl = "";
                }
            }

            function cleanupCameraModal() {
                if (closed) return;
                closed = true;
                stopActiveCamera();
                releaseObjectUrl();
            }

            // Ensure closing via modal X / backdrop / Escape always stops the webcam stream
            const origClose = modal.close;
            modal.close = function() {
                cleanupCameraModal();
                origClose();
            };
            const modalRoot = wrap.closest(".modal-backdrop, .modal-overlay, [role='dialog']");
            if (modalRoot && typeof MutationObserver === "function") {
                const observer = new MutationObserver(function() {
                    if (!document.body.contains(wrap)) {
                        cleanupCameraModal();
                        observer.disconnect();
                    }
                });
                observer.observe(document.body, { childList: true, subtree: true });
            }

            async function startCamera() {
                errEl.hidden = true;
                stateEl.hidden = false;
                stateEl.textContent = "Starting camera…";
                shutterBtn.disabled = true;
                videoEl.hidden = false;
                previewEl.hidden = true;
                liveControls.hidden = false;
                formEl.hidden = true;

                if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
                    stateEl.hidden = true;
                    errEl.hidden = false;
                    errEl.textContent = "Live camera capture is not supported in this browser. Use Upload from device instead.";
                    return;
                }
                try {
                    stopActiveCamera();
                    const stream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
                        audio: false,
                    });
                    if (closed || !document.body.contains(wrap)) {
                        stream.getTracks().forEach(function(t) { try { t.stop(); } catch (_e) { /* ignore */ } });
                        return;
                    }
                    activeCameraStream = stream;
                    videoEl.srcObject = stream;
                    await videoEl.play().catch(function() { /* autoplay handled by playsinline */ });
                    stateEl.hidden = true;
                    shutterBtn.disabled = false;
                } catch (err) {
                    stateEl.hidden = true;
                    errEl.hidden = false;
                    const name = (err && err.name) || "";
                    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
                        errEl.textContent = "Camera access was denied. Allow camera permission in your browser settings, or upload a photo from your device.";
                    } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
                        errEl.textContent = "No camera device was detected on this device. You can upload an image from your files instead.";
                    } else {
                        errEl.textContent = "Could not start the camera right now. Try refreshing or uploading a photo from your device.";
                    }
                }
            }

            shutterBtn.addEventListener("click", function() {
                const vw = videoEl.videoWidth || 1280;
                const vh = videoEl.videoHeight || 720;
                canvasEl.width = vw;
                canvasEl.height = vh;
                const ctx = canvasEl.getContext("2d");
                if (!ctx) {
                    errEl.hidden = false;
                    errEl.textContent = "Could not capture a frame from the camera.";
                    return;
                }
                ctx.drawImage(videoEl, 0, 0, vw, vh);
                canvasEl.toBlob(function(blob) {
                    if (!blob) {
                        errEl.hidden = false;
                        errEl.textContent = "Failed to process captured image. Please try again.";
                        return;
                    }
                    capturedBlob = blob;
                    releaseObjectUrl();
                    capturedObjectUrl = URL.createObjectURL(blob);
                    previewEl.src = capturedObjectUrl;
                    previewEl.hidden = false;
                    videoEl.hidden = true;
                    liveControls.hidden = true;
                    formEl.hidden = false;
                    stopActiveCamera();
                    const titleInp = wrap.querySelector("#ev-cam-title");
                    if (titleInp && !titleInp.value) {
                        titleInp.value = "Photo evidence " + formatDate(todayIso());
                        titleInp.focus();
                        try { titleInp.select(); } catch (_e) { /* ignore */ }
                    }
                }, "image/jpeg", 0.88);
            });

            retakeBtn.addEventListener("click", function() {
                capturedBlob = null;
                releaseObjectUrl();
                startCamera();
            });

            cancelBtn.addEventListener("click", function() {
                modal.close();
            });

            formEl.addEventListener("submit", async function(e) {
                e.preventDefault();
                if (!capturedBlob) return;
                const titleVal = wrap.querySelector("#ev-cam-title").value.trim();
                const noteVal = wrap.querySelector("#ev-cam-note").value.trim();
                const weekSel = wrap.querySelector("#ev-cam-week");
                const weekNum = weekSel && weekSel.value ? Number(weekSel.value) : null;
                const fileName = "kolevo-photo-" + todayIso() + "-" + Date.now() + ".jpg";

                window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                retakeBtn.disabled = true;
                showInlineUploadProgress(progressEl, 10, "Preparing captured photo…");
                try {
                    const res = await saveEvidenceFileItem(key, capturedBlob, {
                        title: titleVal || "Captured photo",
                        note: noteVal,
                        weekNumber: weekNum,
                        fileName: fileName,
                        mimeType: "image/jpeg",
                    }, function(p, msg) {
                        showInlineUploadProgress(progressEl, p, msg, p === 100 ? "is-success" : "");
                    });
                    if (!res.ok) {
                        showInlineUploadProgress(progressEl, 100, res.error || "Upload failed.", "is-error");
                        toast(res.error || "Could not save captured photo.", "error");
                        return;
                    }
                    toast(res.cloudBacked ? "Photo captured and saved to your account." : "Photo saved to your browser.", "success");
                    modal.close();
                    renderView();
                } catch (err) {
                    showInlineUploadProgress(progressEl, 100, (err && err.message) || "Upload failed.", "is-error");
                    toast((err && err.message) || "Could not save captured photo.", "error");
                } finally {
                    window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                    retakeBtn.disabled = false;
                }
            });

            startCamera();
        }

        function openEvidenceModal(key) {
            const isSiwesEv = key === "siwes";
            const weeks = isSiwesEv ? getEvidenceWeeksSorted() : [];
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="ev-form">' +
                '<div class="field"><label class="field-label" for="ev-title">Evidence title</label><input class="input" id="ev-title" type="text" placeholder="e.g., Signed attendance sheet or lab setup" required /></div>' +
                '<div class="field"><label class="field-label" for="ev-file">Choose file' + (authUser && !state.isSample ? " (private KOLEVO storage, max 10 MB)" : "") + '</label><input class="input" id="ev-file" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" /><div class="upload-feedback" id="ev-upload-feedback" hidden></div></div>' +
                (isSiwesEv && weeks.length ?
                    '<div class="field"><label class="field-label" for="ev-week">Assign to logbook week (optional)</label><select class="select" id="ev-week"><option value="">Assign week later…</option>' +
                    weeks.map(function(w) { return '<option value="' + esc(w.week) + '">Week ' + esc(w.week) + (w.dateRange ? " · " + esc(w.dateRange) : "") + "</option>"; }).join("") +
                    "</select></div>" :
                    "") +
                '<div class="field"><label class="field-label" for="ev-note">Description (optional)</label><input class="input" id="ev-note" type="text" placeholder="Briefly describe what this file supports" /></div>' +
                '<div class="modal-footer">' +
                '<button class="btn btn-secondary" type="button" id="ev-modal-open-cam">' + ICONS.camera + " Use camera</button>" +
                '<button class="btn btn-primary" type="submit" id="ev-save-btn">Save evidence</button>' +
                "</div></form>";

            const modal = openModal({ title: "Upload evidence", content: wrap });
            const fb = wrap.querySelector("#ev-upload-feedback");
            const fileInp = wrap.querySelector("#ev-file");
            const titleInp = wrap.querySelector("#ev-title");

            if (fileInp && titleInp) {
                fileInp.addEventListener("change", function() {
                    const picked = fileInp.files && fileInp.files[0];
                    if (picked && !titleInp.value.trim()) {
                        titleInp.value = picked.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
                    }
                });
            }

            const camSwitch = wrap.querySelector("#ev-modal-open-cam");
            if (camSwitch) {
                camSwitch.addEventListener("click", function() {
                    modal.close();
                    openCameraCaptureModal(key);
                });
            }

            wrap.querySelector("#ev-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const file = fileInp && fileInp.files ? fileInp.files[0] : null;
                const saveBtn = wrap.querySelector("#ev-save-btn");
                const weekEl = wrap.querySelector("#ev-week");
                const linkedWeek = weekEl && weekEl.value ? Number(weekEl.value) : null;
                const evTitle = titleInp.value.trim();
                const evNote = wrap.querySelector("#ev-note").value.trim();

                window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                try {
                    const res = await saveEvidenceFileItem(key, file, {
                        title: evTitle,
                        note: evNote,
                        weekNumber: linkedWeek,
                        fileName: file ? file.name : "note-record.txt",
                        mimeType: file ? file.type : "",
                    }, function(p, msg) {
                        showInlineUploadProgress(fb, p, msg, p === 100 ? "is-success" : "");
                    });
                    if (!res.ok) {
                        showInlineUploadProgress(fb, 100, res.error || "Upload failed. Try again.", "is-error");
                        toast(res.error || "Could not upload evidence.", "error");
                        return;
                    }
                    if (res.omittedPreview) {
                        toast("Saved without inline preview due to browser storage limit.", "info");
                    } else {
                        toast(res.cloudBacked ? "Evidence uploaded to private storage." : "Evidence saved.", "success");
                    }
                    modal.close();
                    renderView();
                } catch (err) {
                    showInlineUploadProgress(fb, 100, (err && err.message) || "Upload failed.", "is-error");
                    toast((err && err.message) || "Could not upload evidence.", "error");
                } finally {
                    window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                }
            });
        }

        function renderEvidence(key) {
            const isSiwesEv = key === "siwes";
            setCrumb(isSiwesEv ? "Workspace" : SERVICE_META[key].short, isSiwesEv ? "Evidence Library" : "Evidence");
            setQuickAction(null, null);

            if (!state.data[key]) state.data[key] = {};
            const allItems = Array.isArray(state.data[key].evidence) ? state.data[key].evidence : [];
            const swepEquipment = key === "swep" ? (Array.isArray(state.data.swep.equipment) ? state.data.swep.equipment : (state.data.swep.equipment = [])) : [];
            const weeks = isSiwesEv ? getEvidenceWeeksSorted() : [];

            if (evidenceFilter === "unlinked") evidenceFilter = "all";
            const q = (searchFilter || "").trim().toLowerCase();
            const filtered = allItems.filter(function(it) {
                const isImg = it.fileType === "image" || String(it.mimeType || "").indexOf("image/") === 0 || /^data:image\//i.test(it.previewUrl || "");
                if (evidenceFilter === "image" && !isImg) return false;
                if (evidenceFilter === "document" && isImg) return false;
                if (!q) return true;
                return ((it.title || "") + " " + (it.fileName || "") + " " + (it.note || "") + (it.linkedWeek ? " week " + it.linkedWeek : "")).toLowerCase().indexOf(q) !== -1;
            });

            const viewMode = evidenceViewMode === "list" ? "list" : "grid";
            const imgCount = allItems.filter(function(it) {
                return it.fileType === "image" || String(it.mimeType || "").indexOf("image/") === 0 || /^data:image\//i.test(it.previewUrl || "");
            }).length;
            const docCount = allItems.length - imgCount;

            function renderItemMarkup(it) {
                const imgSrc = it.signedUrl || it.previewUrl || "";
                const isImg = it.fileType === "image" || String(it.mimeType || "").indexOf("image/") === 0 || /^data:image\//i.test(imgSrc);
                const showImg = Boolean(imgSrc && isImg);
                const weekSelect = isSiwesEv && weeks.length ?
                    '<select class="select ev-week-select" data-ev-link="' + esc(it.id) + '" aria-label="Assign week for ' + esc(it.title || it.fileName || "evidence") + '">' +
                    '<option value="">Assign week…</option>' +
                    weeks.map(function(w) {
                        return '<option value="' + esc(w.week) + '"' + (Number(it.linkedWeek) === Number(w.week) ? " selected" : "") + ">Week " + esc(w.week) + "</option>";
                    }).join("") +
                    "</select>" :
                    "";

                return '<article class="ev-card' + (viewMode === "list" ? " ev-card--list" : "") + '">' +
                    '<button type="button" class="ev-preview" data-ev-preview="' + esc(it.id) + '" aria-label="Preview ' + esc(it.title || it.fileName || "evidence") + '">' +
                    (showImg ?
                        '<img src="' + esc(imgSrc) + '" alt="' + esc(it.title || it.fileName || "Evidence image") + '" referrerpolicy="no-referrer" loading="lazy" />' :
                        '<span class="ev-preview-fallback">' + (isImg ? ICONS.image : ICONS.file) + "</span>") +
                    "</button>" +
                    '<div class="ev-body">' +
                    '<h3 class="ev-title">' + esc(it.title || it.fileName || "Evidence item") + "</h3>" +
                    (it.note ? '<p class="ev-note">' + esc(it.note) + "</p>" : "") +
                    '<p class="ev-meta">' +
                    esc(it.fileName || "file") +
                    (it.fileSize ? " · " + esc(it.fileSize) : "") +
                    (it.date ? " · " + esc(formatDate(it.date)) : "") +
                    (it.cloudBacked ? " · Saved to account" : " · Local browser") +
                    "</p>" +
                    (weekSelect ? '<div class="ev-link-row">' + weekSelect + "</div>" : (it.linkedWeek ? '<p class="ev-meta">Week ' + esc(it.linkedWeek) + "</p>" : "")) +
                    "</div>" +
                    '<div class="ev-card-actions">' +
                    (it.fileId && authUser ? '<button class="inline-action" type="button" data-open-ev="' + esc(it.id) + '">' + ICONS.download + " Download</button>" : "") +
                    '<button class="inline-action inline-action--danger" type="button" data-del-ev="' + esc(it.id) + '">Delete</button>' +
                    "</div></article>";
            }

            const emptyMarkup = allItems.length ?
                '<div class="empty-state ev-empty">' +
                '<p class="empty-state__title">No matching evidence</p>' +
                '<p class="empty-state__desc">Try clearing your search term or switching the filter back to All.</p>' +
                '<button class="btn btn-secondary btn-sm" type="button" id="ev-clear-filters">Clear filters</button>' +
                "</div>" :
                '<div class="empty-state ev-empty">' +
                '<span class="ev-empty-icon" aria-hidden="true">' + ICONS.image + "</span>" +
                '<p class="empty-state__title">Your Evidence Library is empty</p>' +
                '<p class="empty-state__desc">Drop files into the box or browse your device. You can also capture evidence directly with your camera.</p>' +
                '<div class="ev-empty-actions">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="empty-ev-cam">' + ICONS.camera + " Open camera</button>" +
                "</div></div>";

            main.innerHTML =
                '<div class="view-stage ev-stage">' +
                '<header class="ev-header">' +
                '<div class="ev-header-copy">' +
                '<span class="dash-eyebrow">' + esc(isSiwesEv ? "Workspace" : SERVICE_META[key].short) + "</span>" +
                '<h1 class="ev-title-main">' + esc(isSiwesEv ? "Evidence Library" : (key === "swep" ? "Evidence and Equipment" : "Evidence")) + "</h1>" +
                '<p class="ev-subtitle">' + (authUser && !state.isSample ?
                    "Store photographs, signed forms, and supporting files securely in your private KOLEVO storage." :
                    "Store photographs, signed forms, and supporting files locally in this browser.") + "</p>" +
                "</div>" +
                '<div class="ev-header-actions">' +
                '<button class="btn btn-primary btn-sm" type="button" id="ev-cam-btn">' + ICONS.camera + " Open camera</button>" +
                "</div></header>" +
                '<div class="ev-dropzone" id="ev-dropzone" tabindex="0" role="button" aria-label="Drop files here or click to upload evidence">' +
                '<input type="file" id="ev-quick-file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" hidden />' +
                '<div class="ev-dropzone-content">' +
                '<span class="ev-dropzone-icon" aria-hidden="true">' + ICONS.upload + "</span>" +
                '<div class="ev-dropzone-copy">' +
                '<strong>Drop files here to upload</strong>' +
                '<span>Images, PDFs, or office documents (max 10 MB each)</span>' +
                "</div>" +
                '<span class="ev-dropzone-cta">Browse files</span>' +
                "</div>" +
                '<div class="upload-feedback ev-drop-progress" id="ev-batch-progress" hidden></div>' +
                "</div>" +
                (key === "swep" ? '<section class="kv-card swep-equipment-inline"><div class="kv-card-head"><div><h2 class="kv-card-title">Equipment and Tools</h2><p class="kv-card-meta">Record the tools used during practical training and the safety precautions observed.</p></div><span class="dash-pct-readout">' + swepEquipment.length + ' saved</span></div><div class="kv-card-body"><form id="swep-equipment-inline-form" class="swep-equipment-form"><label class="field"><span class="field-label">Tool or equipment name</span><input class="input" id="swep-eq-name" required maxlength="120" placeholder="e.g. Digital multimeter" /></label><label class="field"><span class="field-label">Purpose</span><input class="input" id="swep-eq-purpose" required maxlength="240" placeholder="What is it used for?" /></label><label class="field"><span class="field-label">How it was used</span><textarea class="textarea" id="swep-eq-how" rows="2" placeholder="Describe how you used or observed it..."></textarea></label><label class="field"><span class="field-label">Safety precautions</span><textarea class="textarea" id="swep-eq-safety" rows="2" placeholder="List the safety steps followed..."></textarea></label><button class="btn btn-primary btn-sm" type="submit">Save equipment</button></form>' + (swepEquipment.length ? '<div class="swep-equipment-grid">' + swepEquipment.map(function(item) { return '<article class="swep-equipment-card"><div class="swep-equipment-card-head"><strong>' + esc(item.name) + '</strong><div class="swep-equipment-actions"><button class="inline-action" type="button" data-edit-equipment="' + esc(item.id) + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-remove-equipment="' + esc(item.id) + '">Delete</button></div></div><div><span class="field-label">Purpose</span><p>' + esc(item.purpose || 'Not recorded') + '</p></div><div><span class="field-label">How it was used</span><p>' + esc(item.how || 'Not recorded') + '</p></div><div><span class="field-label">Safety precautions</span><p>' + esc(item.safety || 'Not recorded') + '</p></div></article>'; }).join('') + '</div>' : '<p class="kv-muted-line">No equipment has been recorded yet.</p>') + '</div></section>' : '') +
                '<div class="kv-inline-banner" id="ev-status-banner" role="status" aria-live="polite" hidden></div>' +
                '<div class="ev-toolbar">' +
                '<div class="ev-search-wrap">' +
                '<span class="ev-search-icon" aria-hidden="true">' + ICONS.search + "</span>" +
                '<input class="input ev-search-input" id="ev-search" type="search" placeholder="Search by title, filename, note, or week…" value="' + esc(searchFilter) + '" aria-label="Search evidence" />' +
                "</div>" +
                '<div class="ev-toolbar-right">' +
                '<div class="ev-filters" role="group" aria-label="Filter evidence">' + [
                    ["all", "All (" + allItems.length + ")"],
                    ["image", "Images (" + imgCount + ")"],
                    ["document", "Documents (" + docCount + ")"]
                ].map(function(f) {
                    return '<button type="button" class="ev-filter-btn' + (evidenceFilter === f[0] ? " is-active" : "") + '" data-ev-filter="' + f[0] + '">' + f[1] + "</button>";
                }).join("") +
                "</div>" +
                '<div class="ev-view-toggle" role="group" aria-label="View mode">' +
                '<button type="button" class="ev-toggle-btn' + (viewMode === "grid" ? " is-active" : "") + '" data-ev-view="grid" aria-label="Grid view" aria-pressed="' + String(viewMode === "grid") + '">' + ICONS.layoutGrid + "</button>" +
                '<button type="button" class="ev-toggle-btn' + (viewMode === "list" ? " is-active" : "") + '" data-ev-view="list" aria-label="List view" aria-pressed="' + String(viewMode === "list") + '">' + ICONS.list + "</button>" +
                "</div></div></div>" +
                (filtered.length ?
                    '<div class="' + (viewMode === "list" ? "ev-list" : "ev-grid") + '">' + filtered.map(renderItemMarkup).join("") + "</div>" :
                    emptyMarkup) +
                "</div>";

            // Graceful fallback if a signed/local image fails to load
            main.querySelectorAll(".ev-preview img").forEach(function(imgEl) {
                imgEl.addEventListener("error", function() {
                    const parent = imgEl.parentElement;
                    if (!parent) return;
                    parent.innerHTML = '<span class="ev-preview-fallback">' + ICONS.image + "</span>";
                });
            });

            const statusBanner = document.getElementById("ev-status-banner");

            function setEvBanner(msg, mode) {
                if (!statusBanner) return;
                if (!msg) { statusBanner.hidden = true; return; }
                statusBanner.hidden = false;
                statusBanner.textContent = msg;
                statusBanner.className = "kv-inline-banner" + (mode ? " kv-inline-banner--" + mode : "");
            }

            if (key === "swep") {
                let editingEquipmentId = null;
                const equipmentForm = document.getElementById("swep-equipment-inline-form");
                if (equipmentForm) equipmentForm.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const name = document.getElementById("swep-eq-name").value.trim();
                    const purpose = document.getElementById("swep-eq-purpose").value.trim();
                    if (!name || !purpose) return;
                    const payload = {name: name, purpose: purpose, how: document.getElementById("swep-eq-how").value.trim(), safety: document.getElementById("swep-eq-safety").value.trim(), updatedAt: new Date().toISOString()};
                    if (editingEquipmentId) {
                        const target = swepEquipment.find(function(x) { return String(x.id) === editingEquipmentId; });
                        if (target) Object.assign(target, payload);
                    } else swepEquipment.unshift(Object.assign({id: uid("eq"), createdAt: new Date().toISOString()}, payload));
                    state.data.swep.equipment = swepEquipment;
                    saveAndRefresh();
                });
                main.querySelectorAll("[data-edit-equipment]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        const item = swepEquipment.find(function(x) { return String(x.id) === btn.getAttribute("data-edit-equipment"); });
                        if (!item) return;
                        editingEquipmentId = String(item.id);
                        document.getElementById("swep-eq-name").value = item.name || "";
                        document.getElementById("swep-eq-purpose").value = item.purpose || "";
                        document.getElementById("swep-eq-how").value = item.how || "";
                        document.getElementById("swep-eq-safety").value = item.safety || "";
                        const submit = equipmentForm.querySelector("button[type=submit]");
                        if (submit) submit.textContent = "Update equipment";
                        document.getElementById("swep-eq-name").focus();
                    });
                });
                main.querySelectorAll("[data-remove-equipment]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        state.data.swep.equipment = swepEquipment.filter(function(x) { return String(x.id) !== btn.getAttribute("data-remove-equipment"); });
                        saveAndRefresh();
                    });
                });
            }

            const camBtn = document.getElementById("ev-cam-btn");
            if (camBtn) camBtn.addEventListener("click", function() { openCameraCaptureModal(key); });
            const ebCam = document.getElementById("empty-ev-cam");
            if (ebCam) ebCam.addEventListener("click", function() { openCameraCaptureModal(key); });
            const clearFiltersBtn = document.getElementById("ev-clear-filters");
            if (clearFiltersBtn) {
                clearFiltersBtn.addEventListener("click", function() {
                    searchFilter = "";
                    evidenceFilter = "all";
                    renderEvidence(key);
                });
            }

            // Direct drag-and-drop & quick multi-file upload with real progress
            const dropzone = document.getElementById("ev-dropzone");
            const quickFile = document.getElementById("ev-quick-file");
            const batchProgress = document.getElementById("ev-batch-progress");

            async function handleBatchFiles(fileList) {
                const files = Array.from(fileList || []);
                if (!files.length) return;
                let okCount = 0;
                let failCount = 0;
                for (let i = 0; i < files.length; i++) {
                    const f = files[i];
                    if (f.size > 10 * 1024 * 1024) {
                        failCount++;
                        setEvBanner(f.name + " exceeds the 10 MB limit and was skipped.", "error");
                        continue;
                    }
                    try {
                        const res = await saveEvidenceFileItem(key, f, { fileName: f.name, mimeType: f.type }, function(p, msg) {
                            const label = files.length > 1 ? "(" + (i + 1) + "/" + files.length + ") " + msg : msg;
                            showInlineUploadProgress(batchProgress, p, label, p === 100 ? "is-success" : "");
                        });
                        if (res.ok) okCount++;
                        else failCount++;
                    } catch (_e) {
                        failCount++;
                    }
                }
                if (okCount > 0) {
                    toast("Uploaded " + okCount + " file" + (okCount === 1 ? "" : "s") + (failCount ? " (" + failCount + " failed)." : "."), failCount ? "info" : "success");
                    renderEvidence(key);
                } else if (failCount > 0) {
                    showInlineUploadProgress(batchProgress, 100, "Could not upload selected file(s). Please try again.", "is-error");
                    toast("Upload failed. Check your connection and file type.", "error");
                }
            }

            if (dropzone && quickFile) {
                dropzone.addEventListener("click", function() { quickFile.click(); });
                dropzone.addEventListener("keydown", function(e) {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        quickFile.click();
                    }
                });
                quickFile.addEventListener("change", function() {
                    handleBatchFiles(quickFile.files);
                    quickFile.value = "";
                });
                ["dragenter", "dragover"].forEach(function(evName) {
                    dropzone.addEventListener(evName, function(e) {
                        e.preventDefault();
                        dropzone.classList.add("is-dragover");
                    });
                });
                ["dragleave", "drop"].forEach(function(evName) {
                    dropzone.addEventListener(evName, function(e) {
                        e.preventDefault();
                        dropzone.classList.remove("is-dragover");
                    });
                });
                dropzone.addEventListener("drop", function(e) {
                    if (e.dataTransfer && e.dataTransfer.files) {
                        handleBatchFiles(e.dataTransfer.files);
                    }
                });
            }

            const sInp = document.getElementById("ev-search");
            if (sInp) {
                sInp.addEventListener("input", function() {
                    const pos = sInp.selectionStart || 0;
                    searchFilter = sInp.value;
                    renderEvidence(key);
                    const next = document.getElementById("ev-search");
                    if (next) {
                        next.focus();
                        try { next.setSelectionRange(pos, pos); } catch (_e) { /* ignore */ }
                    }
                });
            }

            main.querySelectorAll("[data-ev-filter]").forEach(function(fb) {
                fb.addEventListener("click", function() {
                    evidenceFilter = fb.getAttribute("data-ev-filter") || "all";
                    renderEvidence(key);
                });
            });

            main.querySelectorAll("[data-ev-view]").forEach(function(vb) {
                vb.addEventListener("click", function() {
                    evidenceViewMode = vb.getAttribute("data-ev-view") === "list" ? "list" : "grid";
                    renderEvidence(key);
                });
            });

            main.querySelectorAll("[data-ev-preview]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-ev-preview");
                    const item = state.data[key].evidence.find(function(x) { return x.id === id; });
                    if (item) openEvidencePreviewModal(item);
                });
            });

            main.querySelectorAll("[data-open-ev]").forEach(function(b) {
                b.addEventListener("click", async function() {
                    const it = state.data[key].evidence.find(function(x) { return x.id === b.getAttribute("data-open-ev"); });
                    if (!it || !it.fileId) return;
                    setEvBanner("Preparing download link…", "");
                    const url = await fetchFreshSignedUrl(it.fileId);
                    if (!url) {
                        setEvBanner("Could not retrieve download link. Please try again.", "error");
                        toast("Could not retrieve download link.", "error");
                        return;
                    }
                    setEvBanner("", "");
                    it.signedUrl = url;
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = it.fileName || "evidence";
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                });
            });

            main.querySelectorAll("[data-ev-link]").forEach(function(sel) {
                sel.addEventListener("change", async function() {
                    const id = sel.getAttribute("data-ev-link");
                    const item = state.data[key].evidence.find(function(x) { return x.id === id; });
                    if (!item) return;
                    item.linkedWeek = sel.value ? Number(sel.value) : null;
                    if (item.fileId && authUser) {
                        const token = await getAuthBearerToken();
                        if (token) {
                            const patchRes = await fetch("./api/files/" + encodeURIComponent(item.fileId), {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
                                body: JSON.stringify({ weekNumber: item.linkedWeek }),
                            }).catch(function() { return null; });
                            if (patchRes && !patchRes.ok) {
                                toast("Updated locally, but could not sync week assignment.", "info");
                            }
                        }
                    }
                    writeState(state);
                    scheduleCloudWorkspaceSync();
                    toast(item.linkedWeek ? "Assigned to Week " + item.linkedWeek + "." : "Week assignment cleared.", "success");
                    renderEvidence(key);
                });
            });

            main.querySelectorAll("[data-del-ev]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-ev");
                    const item = state.data[key].evidence.find(function(x) { return x.id === id; });
                    confirmAction(
                        "Delete evidence?",
                        "Remove \"" + ((item && (item.title || item.fileName)) || "this file") + "\" permanently" + (item && item.fileId ? " from your private storage" : " from browser storage") + "?",
                        "Delete",
                        async function() {
                            if (item && item.fileId && authUser) {
                                const delRes = await deleteCloudFile(item.fileId);
                                if (!delRes.ok) {
                                    toast(delRes.error || "Could not remove file from private storage.", "error");
                                    return;
                                }
                            }
                            state.data[key].evidence = state.data[key].evidence.filter(function(x) { return x.id !== id; });
                            saveAndRefresh();
                            toast("Evidence deleted.");
                        }
                    );
                });
            });
        }

        function buildSiwesChapterDraft(chapterId, selectedEvidenceIds) {
            const acct = state.account || {};
            const acad = state.academic || {};
            const setup = state.serviceSetup.siwes || {};
            const siwes = ensureSiwesMeta();
            const weeks = (siwes.logbook || []).slice().sort(function(a, b) {
                return (Number(a.week) || 0) - (Number(b.week) || 0);
            });
            const dailies = (siwes.dailyRecords || []).slice().sort(function(a, b) {
                return String(a.date).localeCompare(String(b.date));
            });
            const allEvidence = siwes.evidence || [];
            const selEv = allEvidence.filter(function(ev) {
                return selectedEvidenceIds.indexOf(ev.id) !== -1;
            });
            const cfgDays = normalizeDays(setup.workingDays);
            const durationWeeks = inferPlacementDurationWeeks(setup);
            const periodText = (setup.startDate && setup.endDate) ?
                (formatDate(setup.startDate) + " to " + formatDate(setup.endDate) + " (" + durationWeeks + "-week placement schedule)") :
                "[Student to confirm placement start and end dates]";

            const studentName = acct.fullName || "[Student Full Name]";
            const matric = acad.matricId || "[Matriculation Number]";
            const dept = acad.department || "[Department]";
            const faculty = acad.faculty || "";
            const inst = acad.institution || "[Institution Name]";
            const level = acad.level || "[Academic Level]";
            const org = setup.orgName || "[Host Organisation Name]";
            const orgAddr = setup.orgAddress || "[Organisation Address]";
            const unit = setup.unit || "[Assigned Unit / Department]";
            const sup = setup.supervisor || "[Workplace Supervisor Name]";
            const supContact = setup.supervisorContact || "";
            const workDaysText = cfgDays.length ? cfgDays.join(", ") : "[Configured working days not yet set]";

            const lines = [];

            if (chapterId === "ch1") {
                lines.push("1.1 Background of the SIWES Programme");
                lines.push("This report documents the Student Industrial Work Experience Scheme (SIWES) undertaken by " + studentName + " (" + matric + "), a " + level + " student of the Department of " + dept + (faculty ? ", " + faculty : "") + ", " + inst + ".");
                lines.push("");
                lines.push("1.2 Placement Summary");
                lines.push("The industrial training took place at " + org + ", located at " + orgAddr + ", within the " + unit + " unit. The configured placement period ran from " + periodText + ", following the student's scheduled working days (" + workDaysText + ").");
                lines.push("");
                lines.push("1.3 Training Scope Recorded");
                lines.push("This draft is compiled strictly from " + weeks.length + " saved weekly logbook record(s) and " + dailies.length + " saved daily activity record(s) currently stored in KOLEVO.");
                lines.push("");
                lines.push("1.4 Specific Objectives");
                lines.push("[Student to confirm and edit: list the specific learning objectives approved by your department or workplace supervisor for this attachment.]");
            } else if (chapterId === "ch2") {
                lines.push("2.1 Organisation Details");
                lines.push("Host Organisation: " + org);
                lines.push("Address: " + orgAddr);
                lines.push("Assigned Department / Unit: " + unit);
                lines.push("Workplace Supervisor: " + sup + (supContact ? " (" + supContact + ")" : ""));
                lines.push("Placement Period: " + periodText);
                lines.push("Scheduled Working Days: " + workDaysText + ((setup.startTime || setup.endTime) ? " · " + (setup.startTime || "--:--") + " to " + (setup.endTime || "--:--") : ""));
                lines.push("");
                lines.push("2.2 Brief Overview of Operations");
                lines.push("[Student to add verified details: briefly describe the host organisation's mandate, core services or products, and how your assigned unit fits into its workflow.]");
                lines.push("");
                lines.push("2.3 Safety and Reporting Structure");
                lines.push("[Student to confirm: describe the reporting line to your workplace supervisor and any relevant workplace safety or operational procedures observed.]");
            } else if (chapterId === "ch3") {
                lines.push("3.1 Summary of Recorded Activities");
                if (weeks.length) {
                    weeks.forEach(function(wk) {
                        lines.push("Week " + wk.week + (wk.dateRange ? " (" + wk.dateRange + ")" : "") + ":");
                        if (wk.summary && wk.summary.trim()) {
                            lines.push("  " + wk.summary.trim());
                        } else {
                            lines.push("  [No weekly summary saved yet for this week.]");
                        }
                        if (wk.tools && wk.tools.trim()) {
                            lines.push("  Tools / Equipment used: " + wk.tools.trim());
                        }
                        if (wk.diagram && wk.diagram.enabled) {
                            lines.push("  Attached diagram: " + (wk.diagram.title || ("Week " + wk.week + " Technical Diagram")) + (wk.diagram.includeInPdf === false ? " (excluded from PDF)" : " (included in PDF)"));
                        }
                    });
                } else if (dailies.length) {
                    dailies.forEach(function(d) {
                        const parts = [d.title, d.description].filter(Boolean).join(" — ");
                        lines.push(formatDate(d.date) + ": " + (parts || "[Activity details pending]"));
                        if (d.tools || d.technologies) {
                            lines.push("  Tools / Technologies: " + [d.tools, d.technologies].filter(Boolean).join(", "));
                        }
                    });
                } else {
                    lines.push("[No weekly or daily logbook entries have been saved yet. Record your activities first so this chapter reflects verified work done.]");
                }

                const excKeys = Object.keys(siwes.dayExceptions || {}).sort();
                if (excKeys.length) {
                    lines.push("");
                    lines.push("3.2 Public Holidays & Recorded Exceptions");
                    excKeys.forEach(function(dt) {
                        const ex = siwes.dayExceptions[dt];
                        const hol = getNigerianHoliday(dt);
                        lines.push("- " + formatDate(dt) + ": " + ex.type + (hol ? " (" + hol.name + ")" : "") + (ex.note ? " — " + ex.note : ""));
                    });
                }

                const techSet = [];
                dailies.forEach(function(d) {
                    [d.tools, d.technologies].filter(Boolean).forEach(function(v) {
                        const t = String(v).trim();
                        if (t && techSet.indexOf(t) === -1) techSet.push(t);
                    });
                });
                weeks.forEach(function(w) {
                    if (w.tools && w.tools.trim() && techSet.indexOf(w.tools.trim()) === -1) {
                        techSet.push(w.tools.trim());
                    }
                });
                lines.push("");
                lines.push("3.3 Tools, Equipment & Skills Logged");
                if (techSet.length) {
                    lines.push("Recorded tools and technologies across saved logs: " + techSet.join("; ") + ".");
                } else {
                    lines.push("[Student to confirm and list the specific tools, software, instruments, or skills you practiced.]");
                }
            } else {
                const challs = [];
                const lessons = [];
                weeks.forEach(function(w) {
                    if (w.challenges && w.challenges.trim()) {
                        challs.push("Week " + w.week + ": " + w.challenges.trim());
                    }
                });
                dailies.forEach(function(d) {
                    if (d.challenges && d.challenges.trim()) {
                        challs.push(formatDate(d.date) + ": " + d.challenges.trim());
                    }
                    if (d.lessons && d.lessons.trim()) {
                        lessons.push(formatDate(d.date) + ": " + d.lessons.trim());
                    }
                });
                const excList = Object.keys(siwes.dayExceptions || {}).sort().map(function(dt) {
                    const ex = siwes.dayExceptions[dt];
                    return formatDate(dt) + " (" + ex.type + (ex.note ? ": " + ex.note : "") + ")";
                });

                lines.push("4.1 Challenges Encountered");
                if (challs.length) {
                    challs.forEach(function(c) { lines.push("- " + c); });
                } else {
                    lines.push("[No challenges recorded in your weekly or daily logs yet. Add verified challenges here.]");
                }
                if (excList.length) {
                    lines.push("");
                    lines.push("Operational Interruptions / Exceptions Logged:");
                    excList.forEach(function(ex) { lines.push("- " + ex); });
                }

                lines.push("");
                lines.push("4.2 Lessons Learned");
                if (lessons.length) {
                    lessons.forEach(function(l) { lines.push("- " + l); });
                } else {
                    lines.push("[Student to add verified lessons learned during the attachment.]");
                }

                lines.push("");
                lines.push("4.3 Recommendations");
                lines.push("[Student to add practical, experience-based recommendations for future trainees, the host organisation, or the institution.]");
            }

            if (selEv.length) {
                lines.push("");
                lines.push("Referenced Supporting Evidence (Student-Selected):");
                selEv.forEach(function(ev, idx) {
                    lines.push("- Evidence Ref " + (idx + 1) + ": " + (ev.title || ev.fileName || "Attachment") + (ev.date ? " (" + formatDate(ev.date) + ")" : "") + (ev.note ? " — " + ev.note : ""));
                });
            }

            lines.push("");
            lines.push("[Draft note: Prepared strictly from saved KOLEVO records as an editable template. Verify all facts, grammar, and placeholders before saving or submitting.]");
            return lines.join("\n");
        }

        function renderReports(key) {
            setCrumb(SERVICE_META[key].short, "Reports");
            setQuickAction(null, null);
            const isSiwesReport = key === "siwes";
            const chapters = state.data[key].reportChapters;
            let sel = chapters.find(function(c) { return c.id === activeChapter[key]; }) || chapters[0];
            activeChapter[key] = sel.id;
            const words = sel.content.trim() ? sel.content.trim().split(/\s+/).length : 0;

            let siwesBuilderHtml = "";
            if (isSiwesReport) {
                const aiStatus = getSiwesAiStatus();
                const siwes = ensureSiwesMeta();
                const evList = siwes.evidence || [];
                const weekCount = (siwes.logbook || []).length;
                const dailyCount = (siwes.dailyRecords || []).length;
                const acad = state.academic || {};
                const setup = state.serviceSetup.siwes || {};

                let builderBody = "";
                if (!aiStatus.active) {
                    builderBody = renderSiwesPackageAccessCard("AI-Assisted SIWES Report Drafting");
                } else {
                    const evChecksHtml = evList.length ?
                        '<div class="siwes-ev-picker" role="group" aria-label="Select supporting evidence to reference">' +
                        evList.map(function(ev) {
                            return (
                                '<label class="siwes-ev-check">' +
                                '<input type="checkbox" data-rep-ev-id="' + esc(ev.id) + '" />' +
                                '<span><strong>' + esc(ev.title || ev.fileName || "Evidence item") + '</strong>' +
                                (ev.date ? ' <span class="muted">(' + esc(formatDate(ev.date)) + ')</span>' : "") +
                                '</span></label>'
                            );
                        }).join("") +
                        '</div>' :
                        '<p class="siwes-ai-note">No evidence files attached yet. You can still generate a chapter outline from your saved academic, placement, and logbook records.</p>';

                    builderBody =
                        '<p class="siwes-ai-note">Drafts this chapter live with KOLEVO AI using only your saved academic profile, placement details, logbook entries, and the evidence items ticked below. It never invents achievements, metrics, or unverified facts.</p>' +
                        '<div style="display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.75rem; font-size: 0.8rem; color: var(--ink-700);">' +
                        '<span class="badge">' + esc(acad.institution || "Institution not set") + '</span>' +
                        '<span class="badge">' + esc(setup.orgName || "Host org not set") + '</span>' +
                        '<span class="badge">' + weekCount + ' weekly log(s)</span>' +
                        '<span class="badge">' + dailyCount + ' daily record(s)</span>' +
                        '<span class="badge">' + evList.length + ' evidence item(s)</span>' +
                        '</div>' +
                        '<div style="margin-bottom: 0.75rem;">' +
                        '<div class="field-label" style="margin-bottom: 0.35rem;">Supporting evidence to reference in ' + esc(sel.title) + '</div>' +
                        evChecksHtml +
                        '</div>' +
                        '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem;">' +
                        '<button class="btn btn-ai btn-sm" type="button" id="rep-ai-draft-btn">' + ICONS.sparkles + ' Generate chapter draft</button>' +
                        '<button class="btn btn-secondary btn-sm" type="button" id="rep-ai-stop-btn" hidden>Stop</button>' +
                        '<span class="ai-stream-status" id="rep-ai-status" hidden><span class="save-status-dot" aria-hidden="true"></span><span>Generating draft with KOLEVO AI...</span></span>' +
                        '</div>' +
                        '<div id="rep-ai-error" class="ai-error-banner" style="margin-top: 0.65rem;" hidden></div>' +
                        '<div id="rep-ai-output-wrap"></div>';
                }

                siwesBuilderHtml =
                    '<details class="siwes-ai-details" id="rep-ai-details" style="margin-bottom: 1rem;">' +
                    '<summary class="siwes-ai-summary">' +
                    '<span>AI-Assisted Chapter Drafting</span>' +
                    '<span class="siwes-ai-pill">KOLEVO AI</span>' +
                    '</summary>' +
                    '<div class="siwes-ai-panel-body">' + builderBody + '</div>' +
                    '</details>';
            }

            main.innerHTML =
                '<div class="view-stage"><div class="module-header ' + (isSiwesReport ? "module-header--blue" : "module-header--mint") + '"><div><span class="module-eyebrow">' + esc(SERVICE_META[key].short) + '</span><h1 class="view-title">' + esc(SERVICE_META[key].short) + ' Report Builder</h1><p class="view-subtitle">Draft each chapter with KOLEVO AI or manually, then export a formatted academic PDF containing your saved records.</p></div><div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="report-download-pdf">Export PDF</button></div></div>' +
                (isSiwesReport ? renderSiwesAiAccessBanner("rep-ai") : "") +
                '<div class="report-layout"><div class="chapter-nav">' + chapters.map(function(c) {
                    const wc = c.content.trim() ? c.content.trim().split(/\s+/).length : 0;
                    return '<button class="chapter-btn' + (c.id === sel.id ? " is-active" : "") + '" type="button" data-ch="' + c.id + '"><span>' + esc(c.title) + '</span><span class="mono" style="font-size: 0.72rem;">' + wc + "w</span></button>";
                }).join("") + '</div><div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + esc(sel.title) + '</h2><span class="meta-line"><span id="report-wc">' + words + ' words</span>' + (sel.updatedAt ? '<span class="meta-sep">·</span><span>Saved ' + esc(formatDate(sel.updatedAt)) + "</span>" : "") + '</span></div><div class="panel-body">' + siwesBuilderHtml + '<textarea class="textarea" id="report-editor" style="min-height: 280px;" placeholder="Start writing...">' + esc(sel.content) + '</textarea><div style="display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.65rem; margin-top: 1rem;"><button class="btn btn-secondary" type="button" id="report-save-btn">Save draft</button><button class="btn btn-pdf" type="button" id="report-export-footer">Export PDF</button></div></div></div></div></div>';

            main.querySelectorAll("[data-ch]").forEach(function(b) {
                b.addEventListener("click", function() {
                    activeChapter[key] = b.getAttribute("data-ch");
                    renderReports(key);
                });
            });
            const ed = document.getElementById("report-editor");

            function syncReportWc() {
                document.getElementById("report-wc").textContent = (ed.value.trim() ? ed.value.trim().split(/\s+/).length : 0) + " words";
            }
            ed.addEventListener("input", syncReportWc);

            if (isSiwesReport) {
                bindSiwesAiAccessBanner("rep-ai", function() { renderReports(key); });
                bindSiwesTrialRestoreButtons(main, function() { renderReports(key); });

                const draftBtn = document.getElementById("rep-ai-draft-btn");
                const stopBtn = document.getElementById("rep-ai-stop-btn");
                const statusEl = document.getElementById("rep-ai-status");
                const errEl = document.getElementById("rep-ai-error");
                const outWrap = document.getElementById("rep-ai-output-wrap");
                let repAbort = null;

                async function runReportDraftStream() {
                    if (!draftBtn || !outWrap) return;
                    if (repAbort) { try { repAbort.abort(); } catch (_e) { /* ignore */ } }
                    repAbort = new AbortController();

                    const chosenEvIds = Array.from(main.querySelectorAll("[data-rep-ev-id]:checked")).map(function(el) {
                        return el.getAttribute("data-rep-ev-id");
                    });
                    const siwesMeta = ensureSiwesMeta();
                    const selEv = (siwesMeta.evidence || []).filter(function(ev) { return chosenEvIds.indexOf(ev.id) !== -1; });
                    const dur = computeTrainingDuration(state.serviceSetup.siwes && state.serviceSetup.siwes.startDate, state.serviceSetup.siwes && state.serviceSetup.siwes.endDate);

                    const wsCtx = buildAiWorkspaceContext();
                    wsCtx.selectedEvidence = selEv.map(function(ev) {
                        return { title: ev.title || ev.fileName || "Evidence", date: ev.date || "", note: ev.note || "" };
                    });
                    wsCtx.chapterTitle = sel.title;
                    wsCtx.trainingDuration = dur.valid ? dur.label : "Not configured";

                    const prompt = [
                        "Write a polished, formal Nigerian university SIWES technical report draft for the section: \"" + sel.title + "\".",
                        "Use ONLY facts present in the student's saved academic profile, placement details, weekly/daily logbook records, and selected supporting evidence.",
                        "Training period: " + (dur.rangeLabel || "Not configured") + (dur.valid ? " (" + dur.label + ")" : "") + ".",
                        "Do NOT fabricate activities, metrics, equipment, company history, dates, or supervisor comments.",
                        "Where a required academic detail is missing from saved records, insert a clear bracketed placeholder like [Insert verified detail].",
                        "Return clean plain-text academic prose with clear numbered subheadings (no markdown fences).",
                    ].join("\n");

                    errEl.hidden = true;
                    errEl.textContent = "";
                    if (stopBtn) stopBtn.hidden = false;
                    if (statusEl) statusEl.hidden = false;
                    window.KOLEVO_UI.setButtonLoading(draftBtn, true);

                    outWrap.innerHTML =
                        '<div class="siwes-ai-output">' +
                        '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.5rem;">' +
                        '<span class="siwes-ai-pill">AI Draft · Requires student review</span>' +
                        '<span class="muted" id="rep-ai-meta" style="font-size: 0.76rem;">Streaming live from KOLEVO AI</span>' +
                        '</div>' +
                        '<textarea class="textarea" id="rep-ai-preview-text" rows="10" style="min-height: 210px;" placeholder="Draft text will stream here..."></textarea>' +
                        '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.65rem;">' +
                        '<button class="btn btn-primary btn-sm" type="button" id="rep-ai-append-btn" disabled>Append to chapter draft</button>' +
                        '<button class="btn btn-secondary btn-sm" type="button" id="rep-ai-replace-btn" disabled>Replace chapter editor</button>' +
                        '<button class="btn btn-secondary btn-sm" type="button" id="rep-ai-retry-btn" hidden>Retry</button>' +
                        '<span class="muted" style="font-size: 0.76rem;">Review and edit carefully before clicking Save draft.</span>' +
                        '</div></div>';

                    const prevArea = document.getElementById("rep-ai-preview-text");
                    const appendBtn = document.getElementById("rep-ai-append-btn");
                    const replaceBtn = document.getElementById("rep-ai-replace-btn");
                    const retryBtn = document.getElementById("rep-ai-retry-btn");
                    const metaEl = document.getElementById("rep-ai-meta");

                    function enableActions() {
                        const hasText = Boolean(prevArea && prevArea.value.trim());
                        if (appendBtn) appendBtn.disabled = !hasText;
                        if (replaceBtn) replaceBtn.disabled = !hasText;
                    }

                    if (appendBtn && prevArea) {
                        appendBtn.addEventListener("click", function() {
                            const existing = ed.value.trim();
                            ed.value = existing ? (existing + "\n\n" + prevArea.value.trim()) : prevArea.value.trim();
                            syncReportWc();
                            toast("Draft appended to editor. Review carefully and click Save draft.", "success");
                        });
                    }
                    if (replaceBtn && prevArea) {
                        replaceBtn.addEventListener("click", function() {
                            if (ed.value.trim()) {
                                confirmAction("Replace existing chapter text?", "This will replace the current text in the editor with the AI draft.", "Replace", function() {
                                    ed.value = prevArea.value;
                                    syncReportWc();
                                    toast("Chapter editor updated. Click Save draft once reviewed.");
                                });
                            } else {
                                ed.value = prevArea.value;
                                syncReportWc();
                                toast("Chapter editor updated. Click Save draft once reviewed.");
                            }
                        });
                    }
                    if (retryBtn) {
                        retryBtn.addEventListener("click", function() { runReportDraftStream(); });
                    }

                    let accumulated = "";
                    let hadError = false;
                    try {
                        await streamKolevoAi({
                            mode: "report",
                            prompt: prompt,
                            workspaceContext: wsCtx,
                            signal: repAbort.signal,
                            onDelta: function(chunk) {
                                accumulated += chunk;
                                if (prevArea) {
                                    prevArea.value = accumulated;
                                    prevArea.scrollTop = prevArea.scrollHeight;
                                }
                                enableActions();
                            },
                            onDone: function() {
                                if (!hadError && metaEl) metaEl.textContent = "Ready for review · Edit freely before inserting";
                                enableActions();
                            },
                            onAbort: function() {
                                if (metaEl) metaEl.textContent = "Stopped";
                                if (retryBtn) retryBtn.hidden = false;
                                enableActions();
                            },
                            onError: function(msg) {
                                hadError = true;
                                if (errEl) {
                                    errEl.textContent = msg || "Could not generate chapter draft. Try again.";
                                    errEl.hidden = false;
                                }
                                if (metaEl) metaEl.textContent = "Generation failed";
                                if (retryBtn) retryBtn.hidden = false;
                                enableActions();
                            },
                        });
                    } finally {
                        repAbort = null;
                        if (stopBtn) stopBtn.hidden = true;
                        if (statusEl) statusEl.hidden = true;
                        window.KOLEVO_UI.setButtonLoading(draftBtn, false);
                    }
                }

                if (draftBtn && outWrap) {
                    draftBtn.addEventListener("click", runReportDraftStream);
                }
                if (stopBtn) {
                    stopBtn.addEventListener("click", function() {
                        if (repAbort) { try { repAbort.abort(); } catch (_e) { /* ignore */ } }
                    });
                }
            }

            document.getElementById("report-save-btn").addEventListener("click", function() {
                sel.content = ed.value;
                sel.updatedAt = todayIso();
                saveAndRefresh();
                toast("Chapter draft saved.", "success");
            });
            document.getElementById("report-download-pdf").addEventListener("click", function() {
                sel.content = ed.value;
                writeState(state);
                exportServicePdf(key, this);
            });
            document.getElementById("report-export-footer").addEventListener("click", function() {
                sel.content = ed.value;
                writeState(state);
                exportServicePdf(key, this);
            });
        }

        function openReminderModal(key) {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="rm-form"><div class="field"><label class="field-label" for="rm-title">Reminder</label><input class="input" id="rm-title" type="text" required /></div><div class="field"><label class="field-label" for="rm-due">Due date</label><input class="input" id="rm-due" type="date" value="' + todayIso() + '" required /></div><div class="modal-footer"><button class="btn btn-primary" type="submit">Add reminder</button></div></form>';
            const modal = openModal({ title: "New reminder", content: wrap });
            wrap.querySelector("#rm-form").addEventListener("submit", function(e) {
                e.preventDefault();
                state.data[key].reminders.unshift({ id: uid("rm"), title: wrap.querySelector("#rm-title").value.trim(), due: wrap.querySelector("#rm-due").value, done: false });
                modal.close();
                saveAndRefresh();
            });
        }

        function renderReminders(key) {
            setCrumb(SERVICE_META[key].short, "Reminders");
            setQuickAction("Add reminder", function() { openReminderModal(key); });
            const items = state.data[key].reminders;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header ' + (key === "siwes" ? "module-header--blue" : "module-header--mint") + '"><div><span class="module-eyebrow">' + esc(SERVICE_META[key].short) + '</span><h1 class="view-title">Reminders</h1><p class="view-subtitle">Deadlines and supervisor follow-ups.</p></div></div>' +
                (items.length ?
                    '<div class="panel"><div class="entry-list">' + items.map(function(r) {
                        return '<div class="entry-row"><label class="checkbox-label" style="flex: 1;"><input type="checkbox" data-toggle-rm="' + r.id + '"' + (r.done ? " checked" : "") + ' /><span><span class="entry-title" style="' + (r.done ? "text-decoration: line-through; opacity: 0.6;" : "") + '">' + esc(r.title) + '</span><span class="field-hint" style="display: block;">Due ' + esc(formatDate(r.due)) + '</span></span></label><button class="inline-action inline-action--danger" type="button" data-del-rm="' + r.id + '">Delete</button></div>';
                    }).join("") + "</div></div>" :
                    renderEmpty("All clear", "Add upcoming deadlines here.", "Add reminder", "empty-rm-btn")) +
                "</div>";
            const eb = document.getElementById("empty-rm-btn");
            if (eb) eb.addEventListener("click", function() { openReminderModal(key); });
            main.querySelectorAll("[data-toggle-rm]").forEach(function(chk) {
                chk.addEventListener("change", function() {
                    const it = items.find(function(x) { return x.id === chk.getAttribute("data-toggle-rm"); });
                    if (it) {
                        it.done = chk.checked;
                        saveAndRefresh();
                    }
                });
            });
            main.querySelectorAll("[data-del-rm]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-rm");
                    confirmAction("Delete reminder?", "Remove this reminder from your list?", "Delete", function() {
                        state.data[key].reminders = state.data[key].reminders.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Reminder deleted.");
                    });
                });
            });
        }

        function getActiveProject() {
            const items = state.data.projects.items;
            if (!items.length) return null;
            let f = items.find(function(p) { return p.id === state.data.projects.activeProjectId; });
            if (!f) {
                f = items[0];
                state.data.projects.activeProjectId = f.id;
            }
            return f;
        }

        function openProjectModal() {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="prj-form"><div class="field"><label class="field-label" for="prj-title">Project title</label><input class="input" id="prj-title" type="text" required /></div><div class="form-grid-2"><div class="field"><label class="field-label" for="prj-course">Course / group</label><input class="input" id="prj-course" type="text" required /></div><div class="field"><label class="field-label" for="prj-deadline">Deadline</label><input class="input" id="prj-deadline" type="date" value="' + todayIso() + '" required /></div></div><div class="field"><label class="field-label" for="prj-summary">Summary</label><textarea class="textarea" id="prj-summary"></textarea></div><div class="modal-footer"><button class="btn btn-coral" type="submit">Create project</button></div></form>';
            const modal = openModal({ title: "New collaborative project", content: wrap });
            wrap.querySelector("#prj-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const id = uid("prj");
                state.data.projects.items.push({ id: id, title: wrap.querySelector("#prj-title").value.trim(), course: wrap.querySelector("#prj-course").value.trim(), deadline: wrap.querySelector("#prj-deadline").value, summary: wrap.querySelector("#prj-summary").value.trim() || "Collaborative project.", members: [state.account.fullName] });
                state.data.projects.activeProjectId = id;
                modal.close();
                saveAndRefresh();
            });
        }

        function renderProjectsOverview() {
            setCrumb("Project Collaboration", "Project Overview");
            setQuickAction("New project", openProjectModal);
            const prj = getActiveProject();
            const tasks = prj ? state.data.projects.tasks.filter(function(t) { return t.projectId === prj.id; }) : [];
            const done = tasks.filter(function(t) { return t.status === "Done"; }).length;
            const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">' + (prj ? esc(prj.title) : "Project Overview") + '</h1><p class="view-subtitle">' + (prj ? esc(prj.course) + " · Due " + esc(formatDate(prj.deadline)) : "Create a project to collaborate with your team.") + "</p></div>" +
                (prj ? '<div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="prj-download-pdf">Download PDF</button></div>' : "") + "</div>" +
                (prj ?
                    '<div class="kpi-grid"><div class="kpi-card kpi-card--coral"><span class="kpi-label">Progress</span><span class="kpi-value tabular">' + pct + '%</span><span class="kpi-meta">' + done + " of " + tasks.length + ' tasks done</span></div><div class="kpi-card"><span class="kpi-label">Members</span><span class="kpi-value tabular">' + prj.members.length + '</span><span class="kpi-meta">Team</span></div><div class="kpi-card"><span class="kpi-label">Documents</span><span class="kpi-value tabular">' + state.data.projects.documents.filter(function(d) { return d.projectId === prj.id; }).length + '</span><span class="kpi-meta">Shared</span></div><div class="kpi-card"><span class="kpi-label">Announcements</span><span class="kpi-value tabular">' + state.data.projects.announcements.filter(function(a) { return a.projectId === prj.id; }).length + '</span><span class="kpi-meta">Updates</span></div></div>' +
                    '<div class="panel"><div class="panel-head"><h2 class="panel-title">Milestone completion</h2></div><div class="panel-body"><div class="progress-track"><div class="progress-fill progress-fill--coral" style="--progress:' + (pct / 100).toFixed(2) + '"></div></div><p style="font-size: 0.9rem; color: var(--ink-body); margin-top: 1rem;">' + esc(prj.summary) + '</p></div></div>' :
                    renderEmpty("Create your first project", "Organize tasks, team notes, and documents in one workspace.", "Create project", "empty-prj-btn")) +
                "</div>";
            const pdfBtn = document.getElementById("prj-download-pdf");
            if (pdfBtn) pdfBtn.addEventListener("click", function() { exportServicePdf("projects", this); });
            const eb = document.getElementById("empty-prj-btn");
            if (eb) eb.addEventListener("click", openProjectModal);
        }

        function renderProjectsList() {
            setCrumb("Project Collaboration", "My Projects");
            setQuickAction("New project", openProjectModal);
            const items = state.data.projects.items;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">My Projects</h1><p class="view-subtitle">Manage active team workspaces and export formal documentation.</p></div>' +
                (items.length ? '<div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="pl-download-pdf">Download PDF</button></div>' : "") + "</div>" +
                (items.length ?
                    '<div class="panel"><div class="entry-list">' + items.map(function(p) {
                        const act = p.id === state.data.projects.activeProjectId;
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(p.title) + '</p><p class="entry-desc">' + esc(p.summary) + '</p><div class="meta-line"><span>' + esc(p.course) + '</span><span class="meta-sep">·</span><span>Due ' + esc(formatDate(p.deadline)) + "</span>" + (act ? '<span class="meta-sep">·</span><span class="status-text status-text--coral">Active</span>' : "") + '</div></div><div class="entry-actions">' + (!act ? '<button class="inline-action" type="button" data-sel-prj="' + p.id + '">Set active</button>' : "") + '<button class="inline-action inline-action--danger" type="button" data-del-prj="' + p.id + '">Delete</button></div></div>';
                    }).join("") + "</div></div>" :
                    renderEmpty("No projects yet", "Create your first project workspace.", "Create project", "empty-pl-btn")) +
                "</div>";
            const pdfBtn = document.getElementById("pl-download-pdf");
            if (pdfBtn) pdfBtn.addEventListener("click", function() { exportServicePdf("projects", this); });
            const eb = document.getElementById("empty-pl-btn");
            if (eb) eb.addEventListener("click", openProjectModal);
            main.querySelectorAll("[data-sel-prj]").forEach(function(b) {
                b.addEventListener("click", function() {
                    state.data.projects.activeProjectId = b.getAttribute("data-sel-prj");
                    saveAndRefresh();
                });
            });
            main.querySelectorAll("[data-del-prj]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-prj");
                    confirmAction("Delete project?", "Remove this project and all linked tasks permanently from local storage?", "Delete", function() {
                        state.data.projects.items = state.data.projects.items.filter(function(p) { return p.id !== id; });
                        state.data.projects.tasks = state.data.projects.tasks.filter(function(t) { return t.projectId !== id; });
                        if (state.data.projects.activeProjectId === id) state.data.projects.activeProjectId = state.data.projects.items[0] ? state.data.projects.items[0].id : null;
                        saveAndRefresh();
                        toast("Project deleted.");
                    });
                });
            });
        }

        function openTaskModal(prj) {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="tk-form"><div class="field"><label class="field-label" for="tk-title">Task</label><input class="input" id="tk-title" type="text" required /></div><div class="form-grid-2"><div class="field"><label class="field-label" for="tk-owner">Owner</label><input class="input" id="tk-owner" type="text" value="' + esc(state.account.fullName) + '" required /></div><div class="field"><label class="field-label" for="tk-due">Due</label><input class="input" id="tk-due" type="date" value="' + todayIso() + '" /></div></div><div class="field"><label class="field-label" for="tk-status">Status</label><select class="select" id="tk-status"><option value="To do">To do</option><option value="In progress">In progress</option><option value="Done">Done</option></select></div><div class="modal-footer"><button class="btn btn-coral" type="submit">Add task</button></div></form>';
            const modal = openModal({ title: "New task", content: wrap });
            wrap.querySelector("#tk-form").addEventListener("submit", function(e) {
                e.preventDefault();
                state.data.projects.tasks.push({ id: uid("tk"), projectId: prj.id, title: wrap.querySelector("#tk-title").value.trim(), owner: wrap.querySelector("#tk-owner").value.trim(), due: wrap.querySelector("#tk-due").value, status: wrap.querySelector("#tk-status").value });
                modal.close();
                saveAndRefresh();
            });
        }

        function renderProjectsTasks() {
            const prj = getActiveProject();
            setCrumb("Project Collaboration", "Tasks");
            setQuickAction(prj ? "Add task" : "New project", function() {
                if (prj) openTaskModal(prj);
                else openProjectModal();
            });
            if (!prj) {
                main.innerHTML = '<div class="view-stage">' + renderEmpty("No active project", "Create a project first.", "Create project", "empty-pt-btn") + "</div>";
                document.getElementById("empty-pt-btn").addEventListener("click", openProjectModal);
                return;
            }
            const tasks = state.data.projects.tasks.filter(function(t) { return t.projectId === prj.id; });
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">Tasks</h1><p class="view-subtitle">' + esc(prj.title) + "</p></div></div>" +
                '<div class="kanban-grid">' + ["To do", "In progress", "Done"].map(function(col) {
                    const list = tasks.filter(function(t) { return t.status === col; });
                    const next = col === "To do" ? "In progress" : col === "In progress" ? "Done" : "To do";
                    return '<div class="kanban-col"><div class="kanban-head"><span>' + col + '</span><span class="mono" style="font-size: 0.78rem;">' + list.length + "</span></div>" +
                        (list.length ? list.map(function(t) {
                            return '<div class="kanban-card"><p class="kanban-card-title">' + esc(t.title) + '</p><p class="field-hint">' + esc(t.owner) + (t.due ? " · " + esc(formatDate(t.due)) : "") + '</p><div class="kanban-card-actions"><button class="inline-action" type="button" data-mv-tk="' + t.id + '" data-next="' + next + '">' + (col === "Done" ? "Reopen" : "Move → " + next) + '</button><button class="inline-action inline-action--danger" type="button" data-del-tk="' + t.id + '">Delete</button></div></div>';
                        }).join("") : '<p class="field-hint">Empty</p>') + "</div>";
                }).join("") + "</div></div>";
            main.querySelectorAll("[data-mv-tk]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const t = state.data.projects.tasks.find(function(x) { return x.id === b.getAttribute("data-mv-tk"); });
                    if (t) {
                        t.status = b.getAttribute("data-next");
                        saveAndRefresh();
                    }
                });
            });
            main.querySelectorAll("[data-del-tk]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-tk");
                    confirmAction("Delete task?", "Remove this task permanently from this project board?", "Delete", function() {
                        state.data.projects.tasks = state.data.projects.tasks.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Task deleted.");
                    });
                });
            });
        }

        function renderProjectsCollab() {
            const prj = getActiveProject();
            setCrumb("Project Collaboration", "Collaboration");
            setQuickAction(null, null);
            if (!prj) {
                main.innerHTML = '<div class="view-stage">' + renderEmpty("No active project", "Create a project to collaborate.", "Create project", "empty-pc-btn") + "</div>";
                document.getElementById("empty-pc-btn").addEventListener("click", openProjectModal);
                return;
            }
            const posts = state.data.projects.discussions.filter(function(d) { return d.projectId === prj.id; });
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">Collaboration</h1><p class="view-subtitle">' + esc(prj.title) + "</p></div></div>" +
                '<div class="app-grid-2"><div class="panel"><div class="panel-head"><h2 class="panel-title">Updates</h2></div><div class="panel-body"><form id="disc-form" style="display: grid; gap: 0.7rem; margin-bottom: 1rem;"><textarea class="textarea" id="disc-msg" style="min-height: 80px;" required placeholder="Share an update..."></textarea><div><button class="btn btn-coral btn-sm" type="submit">Post update</button></div></form>' +
                (posts.length ? '<div class="entry-list">' + posts.map(function(p) { return '<div class="entry-row" style="padding-inline: 0;"><div class="entry-main"><p class="entry-title">' + esc(p.author) + ' <span class="field-hint">· ' + esc(p.date) + '</span></p><p class="entry-desc">' + esc(p.message) + "</p></div></div>"; }).join("") + "</div>" : '<p class="field-hint">No updates yet.</p>') +
                '</div></div><div class="panel"><div class="panel-head"><h2 class="panel-title">Members</h2></div><div class="panel-body"><ul style="display: grid; gap: 0.6rem; margin-bottom: 1rem;">' +
                prj.members.map(function(m) { return '<li style="display: flex; align-items: center; gap: 0.6rem;"><span class="avatar" style="width: 30px; height: 30px; font-size: 0.7rem;">' + esc(getInitials(m)) + '</span><span>' + esc(m) + "</span></li>"; }).join("") +
                '</ul><form id="mem-form" style="display: flex; gap: 0.5rem;"><input class="input" id="mem-name" type="text" placeholder="Add teammate" required /><button class="btn btn-secondary btn-sm" type="submit">Add</button></form></div></div></div></div>';
            document.getElementById("disc-form").addEventListener("submit", function(e) {
                e.preventDefault();
                state.data.projects.discussions.unshift({ id: uid("dc"), projectId: prj.id, author: state.account.fullName, date: "Just now", message: document.getElementById("disc-msg").value.trim() });
                saveAndRefresh();
            });
            document.getElementById("mem-form").addEventListener("submit", function(e) {
                e.preventDefault();
                prj.members.push(document.getElementById("mem-name").value.trim());
                saveAndRefresh();
            });
        }

        function formatMsgTimestamp(iso) {
            if (!iso) return "";
            const d = new Date(iso);
            if (Number.isNaN(d.getTime())) return String(iso);
            return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
        }

        function avatarToneForName(name) {
            const s = String(name || "");
            let sum = 0;
            for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
            const tones = ["br-avatar--coral", "br-avatar--blue", "br-avatar--mint", ""];
            return tones[sum % tones.length];
        }

        function renderBrainstormingRoom() {
            ensureProjectsRoomStore();
            setCrumb("Project Collaboration", "Brainstorming Room");
            setQuickAction(null, null);

            const projects = state.data.projects.items || [];
            if (!state.data.projects.roomIntroSeen) {
                main.innerHTML =
                    '<div class="view-stage">' +
                    '<section class="br-splash" aria-labelledby="br-splash-title">' +
                    '<svg class="br-splash-visual" viewBox="0 0 360 190" fill="none" role="img" aria-label="Illustration of connected project team ideas">' +
                    '<circle cx="180" cy="95" r="76" fill="#E5533D" fill-opacity="0.06" />' +
                    '<circle cx="115" cy="95" r="46" fill="#2457F5" fill-opacity="0.06" />' +
                    '<circle cx="245" cy="95" r="46" fill="#0E9F6E" fill-opacity="0.07" />' +
                    '<path d="M98 92 C135 55, 225 55, 262 92" stroke="#181B3A" stroke-opacity="0.16" stroke-width="2" stroke-dasharray="5 5" />' +
                    '<path d="M98 110 C138 148, 222 148, 262 110" stroke="#E5533D" stroke-opacity="0.32" stroke-width="2" />' +
                    '<g class="br-node-float">' +
                    '<rect x="28" y="64" width="108" height="44" rx="10" fill="#FFFFFF" stroke="#2457F5" stroke-opacity="0.28" stroke-width="1.5" />' +
                    '<circle cx="48" cy="86" r="10" fill="#2457F5" />' +
                    '<rect x="66" y="79" width="54" height="6" rx="3" fill="#181B3A" fill-opacity="0.72" />' +
                    '<rect x="66" y="90" width="38" height="5" rx="2.5" fill="#5D6382" fill-opacity="0.45" />' +
                    '</g>' +
                    '<g class="br-node-float br-node-float--delay">' +
                    '<rect x="224" y="64" width="108" height="44" rx="10" fill="#FFFFFF" stroke="#0E9F6E" stroke-opacity="0.32" stroke-width="1.5" />' +
                    '<circle cx="244" cy="86" r="10" fill="#0E9F6E" />' +
                    '<rect x="262" y="79" width="54" height="6" rx="3" fill="#181B3A" fill-opacity="0.72" />' +
                    '<rect x="262" y="90" width="42" height="5" rx="2.5" fill="#5D6382" fill-opacity="0.45" />' +
                    '</g>' +
                    '<rect x="128" y="108" width="104" height="54" rx="12" fill="#181B3A" />' +
                    '<circle cx="154" cy="135" r="12" fill="#E5533D" />' +
                    '<path d="M150 135l3 3 5-6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />' +
                    '<rect x="174" y="128" width="42" height="6" rx="3" fill="#FFFFFF" fill-opacity="0.92" />' +
                    '<rect x="174" y="139" width="30" height="5" rx="2.5" fill="#C8CBE0" fill-opacity="0.6" />' +
                    '</svg>' +
                    '<h1 class="br-splash-title" id="br-splash-title">Brainstorming Room</h1>' +
                    '<p class="br-splash-copy">Share ideas, discuss solutions and think through your project together.</p>' +
                    '<button class="btn btn-coral btn-lg" type="button" id="br-enter-btn">Enter Brainstorming Room</button>' +
                    '<p class="field-hint">Each project has its own private room tied to project members. Local preview stores messages in this browser.</p>' +
                    '</section></div>';

                document.getElementById("br-enter-btn").addEventListener("click", function() {
                    state.data.projects.roomIntroSeen = true;
                    writeState(state);
                    renderBrainstormingRoom();
                });
                return;
            }

            const prj = getActiveProject();
            if (!prj) {
                main.innerHTML =
                    '<div class="view-stage">' +
                    '<div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">Brainstorming Room</h1><p class="view-subtitle">Create a project first to open its dedicated team discussion room.</p></div></div>' +
                    renderEmpty("No project room yet", "Every project automatically receives its own Brainstorming Room.", "Create project", "br-empty-prj-btn") +
                    "</div>";
                document.getElementById("br-empty-prj-btn").addEventListener("click", openProjectModal);
                return;
            }

            const currentUser = (state.account.fullName || "Student").trim();
            const memberList = Array.isArray(prj.members) ? prj.members : [];
            const isMember = !memberList.length || memberList.some(function(m) {
                const mn = typeof m === "object" && m ? m.name : m;
                return String(mn || "").trim().toLowerCase() === currentUser.toLowerCase();
            }) || state.isSample;

            if (!isMember) {
                main.innerHTML =
                    '<div class="view-stage">' +
                    '<div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">Brainstorming Room</h1><p class="view-subtitle">' + esc(prj.title) + "</p></div></div>" +
                    '<div class="notice notice--info">Only members listed on this project can access its Brainstorming Room. Add yourself in Collaboration to continue.</div></div>';
                return;
            }

            const room = getProjectRoom(prj.id);
            if (!brainstormRoomLoading) {
                room.lastReadAt = new Date().toISOString();
                writeState(state);
                renderSidebar();
            }

            const q = brainstormSearch.trim().toLowerCase();
            const visibleMessages = room.messages.filter(function(m) {
                if (!q) return true;
                return ((m.text || "") + " " + (m.author || "")).toLowerCase().includes(q);
            });
            const reactionSet = ["👍", "💡", "✅", "❤️"];
            const editingMsg = brainstormEditingId ? room.messages.find(function(m) { return m.id === brainstormEditingId; }) : null;

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">Brainstorming Room</h1><p class="view-subtitle">Dedicated discussion space for ' + esc(prj.title) + '.</p></div>' +
                (projects.length > 1 ?
                    '<div class="module-actions"><select class="select" id="br-project-switch" aria-label="Switch project room" style="min-height: 36px; font-size: 0.82rem; padding: 0.35rem 2rem 0.35rem 0.7rem;">' +
                    projects.map(function(p) {
                        const uc = getRoomUnreadCount(p.id);
                        return '<option value="' + esc(p.id) + '"' + (p.id === prj.id ? " selected" : "") + ">" + esc(p.title) + (uc ? " (" + uc + " unread)" : "") + "</option>";
                    }).join("") + "</select></div>" :
                    "") +
                "</div>" +
                '<div class="notice notice--info" style="margin-bottom: 1rem;">Local demonstration mode: messages and attachments are stored in this browser only. Real-time delivery, shared history, membership permissions, and remote file storage require backend integration.</div>' +
                '<div class="br-shell">' +
                '<div class="br-main">' +
                '<div class="br-room-head">' +
                '<div class="br-room-info"><div class="br-room-name">' + esc(prj.title) + '</div><span class="br-room-id">' + esc(prj.course || "Group") + " · Room ID: " + esc(prj.id) + '</span></div>' +
                '<div class="br-room-controls">' +
                '<input class="input br-search-input" id="br-search" type="search" placeholder="Search messages..." value="' + esc(brainstormSearch) + '" />' +
                '<button class="btn btn-secondary btn-sm br-members-toggle" type="button" id="br-members-toggle">Members (' + memberList.length + ")</button>" +
                "</div></div>" +
                '<div class="br-messages" id="br-messages" aria-live="polite">' +
                (brainstormRoomLoading ?
                    '<div class="br-loading"><span class="br-spinner" aria-hidden="true"></span><span>Loading project room...</span></div>' :
                    visibleMessages.length ?
                    visibleMessages.map(function(m) {
                        const mine = (m.author || "").trim().toLowerCase() === currentUser.toLowerCase();
                        const effectiveMePhoto = getEffectiveAvatarUrl();
                        const avatarHtml = mine && effectiveMePhoto ?
                            '<img src="' + esc(effectiveMePhoto) + '" alt="' + esc(m.author) + '" referrerpolicy="no-referrer" />' :
                            esc(getInitials(m.author || "?"));
                        const reactionsObj = m.reactions || {};
                        const atts = Array.isArray(m.attachments) ? m.attachments : [];
                        return (
                            '<article class="br-msg' + (mine ? " is-mine" : "") + '" data-msg-id="' + esc(m.id) + '">' +
                            '<div class="br-avatar ' + (mine ? "br-avatar--coral" : avatarToneForName(m.author)) + '">' + avatarHtml + "</div>" +
                            '<div class="br-msg-card">' +
                            '<div class="br-msg-head"><span class="br-msg-author">' + esc(m.author) + (mine ? " (You)" : "") + '</span><span class="br-msg-time">' + esc(formatMsgTimestamp(m.createdAt)) + (m.edited ? " · edited" : "") + "</span></div>" +
                            (m.replyTo ? '<div class="br-reply-quote"><strong>' + esc(m.replyTo.author) + ":</strong> " + esc(m.replyTo.excerpt) + "</div>" : "") +
                            (m.text ? '<p class="br-msg-text">' + esc(m.text) + "</p>" : "") +
                            (atts.length ?
                                '<div class="br-msg-attachments">' + atts.map(function(a) {
                                    if (a.previewUrl && /^data:image\//i.test(a.previewUrl)) {
                                        return '<img class="br-msg-img" src="' + esc(a.previewUrl) + '" alt="' + esc(a.name) + '" />';
                                    }
                                    return '<span class="br-msg-file">' + ICONS.paperclip + "<span>" + esc(a.name) + (a.size ? " · " + esc(a.size) : "") + "</span></span>";
                                }).join("") + "</div>" :
                                "") +
                            '<div class="br-msg-footer">' +
                            '<div class="br-reactions">' +
                            reactionSet.map(function(em) {
                                const list = Array.isArray(reactionsObj[em]) ? reactionsObj[em] : [];
                                const active = list.includes(currentUser);
                                return '<button class="br-react-btn' + (active ? " is-active" : "") + '" type="button" data-br-react="' + esc(m.id) + "|" + em + '" aria-pressed="' + String(active) + '">' + em + (list.length ? " " + list.length : "") + "</button>";
                            }).join("") +
                            "</div>" +
                            '<div class="br-msg-actions">' +
                            '<button class="inline-action" type="button" data-br-reply="' + esc(m.id) + '">Reply</button>' +
                            (mine ? '<button class="inline-action" type="button" data-br-edit="' + esc(m.id) + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-br-del="' + esc(m.id) + '">Delete</button>' : "") +
                            "</div></div></div></article>"
                        );
                    }).join("") :
                    '<div class="empty-state" style="margin: auto; border: 0; background: transparent;"><p class="empty-state__title">' + (q ? "No matching messages" : "Start the conversation") + '</p><p class="empty-state__desc">' + (q ? "Try a different search term or clear your filter." : "Share an idea, question, or draft resource to kick off brainstorming for this project.") + "</p></div>") +
                "</div>" +
                '<form class="br-composer" id="br-composer-form">' +
                (brainstormReplyTo ?
                    '<div class="br-reply-banner"><span>Replying to <strong>' + esc(brainstormReplyTo.author) + ':</strong> ' + esc(brainstormReplyTo.excerpt) + '</span><button class="inline-action" type="button" id="br-cancel-reply">Cancel</button></div>' :
                    "") +
                (editingMsg ?
                    '<div class="br-reply-banner"><span>Editing your message</span><button class="inline-action" type="button" id="br-cancel-edit">Cancel</button></div>' :
                    "") +
                '<div id="br-pending-atts" class="attach-list"' + (brainstormAttachments.length ? "" : " hidden") + ">" +
                brainstormAttachments.map(function(a, i) {
                    return '<div class="attach-item"><span>' + esc(a.name) + (a.size ? " · " + esc(a.size) : "") + '</span><button class="inline-action inline-action--danger" type="button" data-br-rm-att="' + i + '">Remove</button></div>';
                }).join("") +
                "</div>" +
                '<div class="upload-feedback" id="br-upload-feedback" hidden></div>' +
                '<div class="br-composer-row">' +
                '<label class="btn btn-secondary btn-sm" style="cursor: pointer; min-height: 44px; padding-inline: 0.7rem;" title="Attach file">' + ICONS.paperclip + '<input id="br-file-input" type="file" multiple hidden /></label>' +
                '<textarea class="textarea br-composer-input" id="br-msg-input" placeholder="' + (editingMsg ? "Edit your message..." : "Write an idea or question for " + esc(prj.title) + "...") + '">' + esc(editingMsg ? editingMsg.text : "") + "</textarea>" +
                '<button class="btn btn-coral btn-sm" type="submit" style="min-height: 44px;" id="br-send-btn">' + ICONS.send + "<span>" + (editingMsg ? "Update" : "Send") + "</span></button>" +
                "</div></form></div>" +
                '<aside class="br-members-panel" id="br-members-panel"' + (window.innerWidth < 960 && !brainstormMembersOpen ? " hidden" : "") + '>' +
                '<div><p class="field-label" style="margin-bottom: 0.15rem;">Project members (' + memberList.length + ')</p><p class="field-hint">Only members of this project can view this room.</p></div>' +
                '<div style="display: grid; gap: 0.65rem;">' +
                memberList.map(function(m) {
                    const name = typeof m === "object" && m ? (m.name || "Member") : String(m);
                    const isMe = name.trim().toLowerCase() === currentUser.toLowerCase();
                    const effectiveMePhoto = getEffectiveAvatarUrl();
                    const avatarHtml = isMe && effectiveMePhoto ?
                        '<img src="' + esc(effectiveMePhoto) + '" alt="' + esc(name) + '" referrerpolicy="no-referrer" />' :
                        esc(getInitials(name));
                    return (
                        '<div class="br-member-row">' +
                        '<div class="br-member-avatar-wrap"><div class="br-avatar ' + (isMe ? "br-avatar--coral" : avatarToneForName(name)) + '" style="width: 32px; height: 32px;">' + avatarHtml + '</div><span class="br-presence-dot' + (isMe ? " is-online" : "") + '" title="' + (isMe ? "Active in this session" : "Presence sync requires backend") + '"></span></div>' +
                        '<div><p class="br-member-name">' + esc(name) + (isMe ? " (You)" : "") + '</p><p class="br-member-meta">' + (isMe ? "Active locally" : "Offline (demo)") + "</p></div></div>"
                    );
                }).join("") +
                "</div>" +
                (projects.length > 1 ?
                    '<div style="margin-top: auto; padding-top: 0.85rem; border-top: 1px solid var(--border-hairline); display: grid; gap: 0.45rem;">' +
                    '<p class="field-label">Your project rooms</p>' +
                    projects.map(function(p) {
                        const active = p.id === prj.id;
                        const uc = getRoomUnreadCount(p.id);
                        return '<button class="btn ' + (active ? "btn-coral" : "btn-secondary") + ' btn-sm" style="justify-content: space-between; text-align: left;" type="button" data-br-switch="' + esc(p.id) + '"><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">' + esc(p.title) + "</span>" + (uc && !active ? "<span>" + uc + "</span>" : "") + "</button>";
                    }).join("") + "</div>" :
                    "") +
                "</aside></div></div>";

            const msgBox = document.getElementById("br-messages");
            if (msgBox && !brainstormRoomLoading && !q) {
                msgBox.scrollTop = msgBox.scrollHeight;
            }

            function switchProjectRoom(pid) {
                if (!pid || pid === prj.id) return;
                state.data.projects.activeProjectId = pid;
                brainstormReplyTo = null;
                brainstormEditingId = null;
                brainstormAttachments = [];
                brainstormSearch = "";
                brainstormRoomLoading = true;
                writeState(state);
                renderBrainstormingRoom();
                window.setTimeout(function() {
                    brainstormRoomLoading = false;
                    renderBrainstormingRoom();
                }, 200);
            }

            const sel = document.getElementById("br-project-switch");
            if (sel) sel.addEventListener("change", function() { switchProjectRoom(sel.value); });
            main.querySelectorAll("[data-br-switch]").forEach(function(b) {
                b.addEventListener("click", function() { switchProjectRoom(b.getAttribute("data-br-switch")); });
            });

            const memToggle = document.getElementById("br-members-toggle");
            if (memToggle) {
                memToggle.addEventListener("click", function() {
                    brainstormMembersOpen = !brainstormMembersOpen;
                    const panel = document.getElementById("br-members-panel");
                    if (panel) panel.hidden = !brainstormMembersOpen;
                });
            }

            const sInp = document.getElementById("br-search");
            if (sInp) {
                sInp.addEventListener("input", function() {
                    const pos = sInp.selectionStart || 0;
                    brainstormSearch = sInp.value;
                    renderBrainstormingRoom();
                    const next = document.getElementById("br-search");
                    if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_e) { /* ignore */ } }
                });
            }

            main.querySelectorAll("[data-br-react]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const parts = btn.getAttribute("data-br-react").split("|");
                    const msg = room.messages.find(function(x) { return x.id === parts[0]; });
                    if (!msg) return;
                    msg.reactions = msg.reactions || {};
                    const em = parts[1];
                    const list = Array.isArray(msg.reactions[em]) ? msg.reactions[em] : [];
                    const idx = list.indexOf(currentUser);
                    if (idx >= 0) list.splice(idx, 1);
                    else list.push(currentUser);
                    msg.reactions[em] = list;
                    writeState(state);
                    renderBrainstormingRoom();
                });
            });

            main.querySelectorAll("[data-br-reply]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const msg = room.messages.find(function(x) { return x.id === btn.getAttribute("data-br-reply"); });
                    if (!msg) return;
                    brainstormEditingId = null;
                    brainstormReplyTo = {
                        id: msg.id,
                        author: msg.author,
                        excerpt: (msg.text || "Attachment").slice(0, 72) + ((msg.text || "").length > 72 ? "..." : ""),
                    };
                    renderBrainstormingRoom();
                    const inp = document.getElementById("br-msg-input");
                    if (inp) inp.focus();
                });
            });

            main.querySelectorAll("[data-br-edit]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    brainstormReplyTo = null;
                    brainstormEditingId = btn.getAttribute("data-br-edit");
                    renderBrainstormingRoom();
                    const inp = document.getElementById("br-msg-input");
                    if (inp) inp.focus();
                });
            });

            main.querySelectorAll("[data-br-del]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-br-del");
                    confirmAction("Delete message?", "Remove this message from the project room?", "Delete", function() {
                        room.messages = room.messages.filter(function(x) { return x.id !== id; });
                        if (brainstormEditingId === id) brainstormEditingId = null;
                        writeState(state);
                        renderBrainstormingRoom();
                        toast("Message deleted.");
                    });
                });
            });

            const cancelReply = document.getElementById("br-cancel-reply");
            if (cancelReply) cancelReply.addEventListener("click", function() {
                brainstormReplyTo = null;
                renderBrainstormingRoom();
            });
            const cancelEdit = document.getElementById("br-cancel-edit");
            if (cancelEdit) cancelEdit.addEventListener("click", function() {
                brainstormEditingId = null;
                renderBrainstormingRoom();
            });

            main.querySelectorAll("[data-br-rm-att]").forEach(function(b) {
                b.addEventListener("click", function() {
                    brainstormAttachments.splice(Number(b.getAttribute("data-br-rm-att")), 1);
                    renderBrainstormingRoom();
                });
            });

            const fInp = document.getElementById("br-file-input");
            if (fInp) {
                fInp.addEventListener("change", function(e) {
                    const files = Array.from(e.target.files || []);
                    const fb = document.getElementById("br-upload-feedback");
                    if (!files.length) return;
                    let pending = files.length;
                    files.forEach(function(file) {
                        const isImg = (file.type || "").indexOf("image/") === 0;
                        if (isImg) {
                            showInlineUploadProgress(fb, 20, "Loading " + file.name + "...");
                            readFileWithProgress(file, {
                                onProgress: function(p) { showInlineUploadProgress(fb, p, p < 100 ? "Loading " + file.name + " (" + p + "%)..." : "Attachment ready.", p === 100 ? "is-success" : ""); },
                                onDone: function(dataUrl) {
                                    brainstormAttachments.push({ id: uid("bratt"), name: file.name, size: formatFileSize(file.size), type: "image", previewUrl: dataUrl });
                                    pending--;
                                    if (pending === 0) renderBrainstormingRoom();
                                },
                                onError: function() {
                                    brainstormAttachments.push({ id: uid("bratt"), name: file.name, size: formatFileSize(file.size), type: "document", previewUrl: "" });
                                    pending--;
                                    toast("Could not preview " + file.name + "; attached as file reference.", "error");
                                    if (pending === 0) renderBrainstormingRoom();
                                },
                            });
                        } else {
                            brainstormAttachments.push({ id: uid("bratt"), name: file.name, size: formatFileSize(file.size), type: "document", previewUrl: "" });
                            pending--;
                            if (pending === 0) renderBrainstormingRoom();
                        }
                    });
                    e.target.value = "";
                });
            }

            const msgInput = document.getElementById("br-msg-input");
            if (msgInput) {
                msgInput.addEventListener("keydown", function(e) {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        document.getElementById("br-composer-form").requestSubmit();
                    }
                });
            }

            document.getElementById("br-composer-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const text = (document.getElementById("br-msg-input").value || "").trim();
                if (!text && !brainstormAttachments.length) {
                    toast("Write a message or attach a file before sending.", "error");
                    return;
                }
                if (brainstormEditingId) {
                    const target = room.messages.find(function(m) { return m.id === brainstormEditingId; });
                    if (target) {
                        target.text = text;
                        target.edited = true;
                    }
                    brainstormEditingId = null;
                    writeState(state);
                    renderBrainstormingRoom();
                    toast("Message updated.", "success");
                    return;
                }
                const msg = {
                    id: uid("br"),
                    author: currentUser,
                    text: text,
                    createdAt: new Date().toISOString(),
                    edited: false,
                    replyTo: brainstormReplyTo ? Object.assign({}, brainstormReplyTo) : null,
                    reactions: {},
                    attachments: brainstormAttachments.slice(),
                };
                room.messages.push(msg);
                room.lastReadAt = new Date().toISOString();
                if (!writeState(state)) {
                    msg.attachments = msg.attachments.map(function(a) { return Object.assign({}, a, { previewUrl: "" }); });
                    writeState(state);
                    toast("Message sent (image preview omitted due to browser storage limit).", "info");
                }
                brainstormReplyTo = null;
                brainstormAttachments = [];
                renderBrainstormingRoom();
            });
        }

        function renderSimpleProjectFeed(type, title, subtitle, btnLabel) {
            const prj = getActiveProject();
            setCrumb("Project Collaboration", title);
            if (!prj) {
                setQuickAction("New project", openProjectModal);
                main.innerHTML = '<div class="view-stage">' + renderEmpty("No active project", "Create a project first.", "Create project", "empty-pf-btn") + "</div>";
                document.getElementById("empty-pf-btn").addEventListener("click", openProjectModal);
                return;
            }
            const addFn = function() {
                const wrap = document.createElement("div");
                wrap.innerHTML = '<form class="modal-form" id="fd-form"><div class="field"><label class="field-label" for="fd-t">Title</label><input class="input" id="fd-t" type="text" required /></div><div class="field"><label class="field-label" for="fd-b">Details</label><textarea class="textarea" id="fd-b" required></textarea></div><div class="modal-footer"><button class="btn btn-coral" type="submit">Save</button></div></form>';
                const modal = openModal({ title: btnLabel, content: wrap });
                wrap.querySelector("#fd-form").addEventListener("submit", function(e) {
                    e.preventDefault();
                    const t = wrap.querySelector("#fd-t").value.trim();
                    const b = wrap.querySelector("#fd-b").value.trim();
                    if (type === "documents") state.data.projects.documents.unshift({ id: uid("doc"), projectId: prj.id, title: t, owner: state.account.fullName, updated: todayIso(), note: b });
                    else if (type === "meetings") state.data.projects.meetings.unshift({ id: uid("mt"), projectId: prj.id, title: t, date: todayIso(), notes: b });
                    else state.data.projects.announcements.unshift({ id: uid("an"), projectId: prj.id, title: t, date: todayIso(), body: b });
                    modal.close();
                    saveAndRefresh();
                });
            };
            setQuickAction(btnLabel, addFn);
            const list = state.data.projects[type].filter(function(x) { return x.projectId === prj.id; });
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--coral"><div><span class="module-eyebrow">Project Collaboration</span><h1 class="view-title">' + esc(title) + '</h1><p class="view-subtitle">' + esc(subtitle) + "</p></div></div>" +
                (list.length ?
                    '<div class="panel"><div class="entry-list">' + list.map(function(it) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(it.title) + '</p><p class="entry-desc">' + esc(it.note || it.notes || it.body || "") + '</p><p class="field-hint">' + esc(formatDate(it.updated || it.date)) + '</p></div><button class="inline-action inline-action--danger" type="button" data-del-fd="' + it.id + '">Delete</button></div>';
                    }).join("") + "</div></div>" :
                    renderEmpty("Nothing here yet", subtitle, btnLabel, "empty-fd-btn")) +
                "</div>";
            const eb = document.getElementById("empty-fd-btn");
            if (eb) eb.addEventListener("click", addFn);
            main.querySelectorAll("[data-del-fd]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-fd");
                    confirmAction("Delete item?", "Remove this entry permanently from " + title + "?", "Delete", function() {
                        state.data.projects[type] = state.data.projects[type].filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Item deleted.");
                    });
                });
            });
        }

        function renderProfile() {
            setCrumb("Account", "Profile");
            setQuickAction(null, null);
            main.innerHTML =
                '<div class="view-stage"><div class="view-header"><div><h1 class="view-title">Profile</h1><p class="view-subtitle">Update your student display information.</p></div></div>' +
                '<div class="panel" style="max-width: 640px;"><div class="panel-body"><form class="auth-form" id="pf-form" novalidate>' +
                '<div class="field"><label class="field-label" for="pf-name">Full name</label><input class="input" id="pf-name" type="text" value="' + esc(state.account.fullName) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="pf-email">Email</label><input class="input" id="pf-email" type="email" value="' + esc(state.account.email) + '"' + (authUser ? " readonly" : " required") + ' /></div>' +
                '<div id="pf-err" class="field-error" hidden></div>' +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;"><button class="btn btn-primary" type="submit" id="pf-save-btn">Save profile</button><span class="save-status" id="pf-save-status" hidden></span></div></form></div></div></div>';
            document.getElementById("pf-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const err = document.getElementById("pf-err");
                const status = document.getElementById("pf-save-status");
                const btn = document.getElementById("pf-save-btn");
                err.hidden = true;
                const name = document.getElementById("pf-name").value.trim();
                const email = document.getElementById("pf-email").value.trim();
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
                            toast(res.error || "Couldn't save profile. Try again.", "error");
                            return;
                        }
                        emailHint = formatEmailNotifyHint(res.syncMeta);
                    }
                    writeState(state);
                    syncIdentity();
                    setSaveStatus(status, "saved", (authUser ? "Saved successfully" : "Saved locally in this browser") + emailHint);
                    toast((authUser ? "Profile saved." : "Profile saved locally.") + emailHint, "success");
                } finally {
                    window.KOLEVO_UI.setButtonLoading(btn, false);
                }
            });
        }

        /* ----------------------------------------------------------------------
           Formal Academic PDF Export Engine (SIWES, SWEP, Project Collaboration)
           Excludes voice audio files — text indicator only.
           ---------------------------------------------------------------------- */
        function pdfSafe(val) {
            return String(val == null ? "" : val)
                .replace(/[\u2018\u2019]/g, "'")
                .replace(/[\u201C\u201D]/g, '"')
                .replace(/[\u2013\u2014]/g, "-")
                .replace(/\u2026/g, "...")
                .replace(/\u00B7/g, " | ")
                .replace(/\u2192/g, "->")
                .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
                .trim();
        }

        function svgStringToPngWithSize(svgStr, scale) {
            return new Promise(function(resolve) {
                if (!svgStr) { resolve(null); return; }
                try {
                    const factor = scale || 2;
                    const vbMatch = String(svgStr).match(/viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
                    const wAttr = String(svgStr).match(/\bwidth=["']([\d.]+)/i);
                    const hAttr = String(svgStr).match(/\bheight=["']([\d.]+)/i);
                    const baseW = Math.max(120, Number((vbMatch && vbMatch[1]) || (wAttr && wAttr[1]) || 660));
                    const baseH = Math.max(80, Number((vbMatch && vbMatch[2]) || (hAttr && hAttr[1]) || 240));
                    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const img = new Image();
                    img.onload = function() {
                        try {
                            const canvas = document.createElement("canvas");
                            canvas.width = Math.round(baseW * factor);
                            canvas.height = Math.round(baseH * factor);
                            const ctx = canvas.getContext("2d");
                            ctx.fillStyle = "#ffffff";
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            const png = canvas.toDataURL("image/png");
                            URL.revokeObjectURL(url);
                            resolve({ dataUrl: png, width: baseW, height: baseH });
                        } catch (_e) {
                            URL.revokeObjectURL(url);
                            resolve(null);
                        }
                    };
                    img.onerror = function() {
                        URL.revokeObjectURL(url);
                        resolve(null);
                    };
                    img.src = url;
                } catch (_e) {
                    resolve(null);
                }
            });
        }

        function getImageDimensionsFromDataUrl(dataUrl) {
            return new Promise(function(resolve) {
                if (!dataUrl || !/^data:image\/(png|jpeg|jpg);base64,/i.test(dataUrl)) {
                    resolve(null);
                    return;
                }
                const img = new Image();
                img.onload = function() {
                    resolve({
                        width: img.naturalWidth || 4,
                        height: img.naturalHeight || 3,
                    });
                };
                img.onerror = function() { resolve(null); };
                img.src = dataUrl;
            });
        }

        function fetchImageUrlToDataUrl(url) {
            return new Promise(function(resolve) {
                if (!url || !/^https:\/\//i.test(url)) { resolve(null); return; }
                fetch(url, { mode: "cors", cache: "no-store" })
                    .then(function(res) {
                        if (!res.ok) throw new Error("fetch failed");
                        return res.blob();
                    })
                    .then(function(blob) {
                        if (!blob || !blob.type || blob.type.indexOf("image/") !== 0 || blob.size > 4000000) {
                            resolve(null);
                            return;
                        }
                        const reader = new FileReader();
                        reader.onload = function() {
                            const raw = typeof reader.result === "string" ? reader.result : "";
                            if (/^data:image\/(png|jpeg|jpg);base64,/i.test(raw)) {
                                resolve(raw);
                            } else {
                                // Convert webp/gif to PNG via canvas for jsPDF compatibility
                                const img = new Image();
                                img.onload = function() {
                                    try {
                                        const c = document.createElement("canvas");
                                        c.width = img.naturalWidth || 800;
                                        c.height = img.naturalHeight || 600;
                                        const ctx = c.getContext("2d");
                                        ctx.fillStyle = "#ffffff";
                                        ctx.fillRect(0, 0, c.width, c.height);
                                        ctx.drawImage(img, 0, 0);
                                        resolve(c.toDataURL("image/jpeg", 0.9));
                                    } catch (_e) { resolve(null); }
                                };
                                img.onerror = function() { resolve(null); };
                                img.src = raw;
                            }
                        };
                        reader.onerror = function() { resolve(null); };
                        reader.readAsDataURL(blob);
                    })
                    .catch(function() { resolve(null); });
            });
        }

        function getSavedDiagramSvg(diagram) {
            if (!diagram || !diagram.enabled) return "";
            if (diagram.customSpec && Array.isArray(diagram.customSpec.nodes) && diagram.customSpec.nodes.length) {
                return buildCustomDiagramSvg(diagram.customSpec);
            }
            return buildBwDiagramSvg(diagram);
        }

        function buildSiwesPdfFileName(acct, acad) {
            const slug = pdfSafe((acad && acad.matricId) || (acct && acct.fullName) || "student")
                .replace(/[^a-zA-Z0-9]+/g, "-")
                .replace(/^-|-$/g, "");
            return "SIWES-Logbook-Report" + (slug ? "-" + slug : "") + ".pdf";
        }

        async function generateServicePdfResult(serviceKey, options) {
            const opts = options || {};
            const jspdfNS = window.jspdf;
            if (!jspdfNS || !jspdfNS.jsPDF) {
                throw new Error("PDF library could not load. Check your internet connection and refresh the page.");
            }

            const isSiwes = serviceKey === "siwes";
            const acct = state.account || {};
            const acad = state.academic || {};
            const setup = (isSiwes || serviceKey === "swep") ? (state.serviceSetup[serviceKey] || {}) : {};
            const prj = serviceKey === "projects" ? getActiveProject() : null;
            const exportDate = formatAcademicDate(todayIso()) || formatDate(todayIso());
            const duration = isSiwes || serviceKey === "swep" ?
                computeTrainingDuration(setup.startDate, setup.endDate) : { valid: false, label: "", rangeLabel: "" };

            const selectedDiagramWeekIds = Array.isArray(opts.diagramWeekIds) ? new Set(opts.diagramWeekIds) : null;
            const selectedCloudDiagramIds = Array.isArray(opts.cloudDiagramIds) ? new Set(opts.cloudDiagramIds) : null;
            const selectedEvidenceIds = Array.isArray(opts.evidenceIds) ? new Set(opts.evidenceIds) : null;
            const selectedVoiceIds = Array.isArray(opts.voiceIds) ? new Set(opts.voiceIds) : null;
            const selectedTranscriptIds = Array.isArray(opts.transcriptIds) ? new Set(opts.transcriptIds) : null;
            const selectedChapterIds = Array.isArray(opts.chapterIds) ? new Set(opts.chapterIds) : null;
            const includeSignatures = opts.includeSignatures !== false;
            const includeInstStamp = opts.includeInstitutionalStamp !== false;
            const polishedByWeek = opts.polishedSummaries && typeof opts.polishedSummaries === "object" ? opts.polishedSummaries : {};

            // Pre-rasterise actual saved technical diagrams (BOTH custom AI specs, saved cloud diagrams & template diagrams — NEVER unsaved suggestions)
            const siwesDiagramAssets = {};
            const siwesCloudDiagramAssets = [];
            if (isSiwes) {
                const dWeeks = (state.data.siwes.logbook || []).slice().sort(function(a, b) {
                    return (Number(a.week) || 0) - (Number(b.week) || 0);
                });
                for (let di = 0; di < dWeeks.length; di += 1) {
                    const dw = dWeeks[di];
                    const wkKey = dw.id || ("w" + dw.week);
                    const allowed = selectedDiagramWeekIds ?
                        selectedDiagramWeekIds.has(wkKey) :
                        (dw.diagram && dw.diagram.enabled && dw.diagram.includeInPdf !== false);
                    if (dw && dw.diagram && dw.diagram.enabled && allowed) {
                        const svgStr = getSavedDiagramSvg(dw.diagram);
                        if (svgStr) {
                            const raster = await svgStringToPngWithSize(svgStr, 2);
                            if (raster && raster.dataUrl && /^data:image\/png;base64,/i.test(raster.dataUrl)) {
                                siwesDiagramAssets[wkKey] = raster;
                            }
                        }
                    }
                }
                const savedCloudDiags = Array.isArray(state.data.siwes.savedDiagrams) ? state.data.siwes.savedDiagrams : [];
                for (let ci = 0; ci < savedCloudDiags.length; ci += 1) {
                    const cd = savedCloudDiags[ci];
                    const cdAllowed = selectedCloudDiagramIds ?
                        selectedCloudDiagramIds.has(cd.id) :
                        (cd.include_in_pdf !== false);
                    if (cdAllowed && cd.spec && Array.isArray(cd.spec.nodes) && cd.spec.nodes.length) {
                        const svgStr = buildCustomDiagramSvg(cd.spec);
                        const raster = await svgStringToPngWithSize(svgStr, 2);
                        if (raster && raster.dataUrl && /^data:image\/png;base64,/i.test(raster.dataUrl)) {
                            siwesCloudDiagramAssets.push({
                                id: cd.id,
                                weekNumber: cd.week_number || null,
                                title: cd.title || "Technical Diagram",
                                caption: cd.caption || "",
                                raster: raster,
                            });
                        }
                    }
                }
            }

            // Pre-measure selected evidence images (supports inline base64 AND private Supabase Storage signed URLs)
            const evAll = (state.data[serviceKey] && state.data[serviceKey].evidence) || [];
            const evList = selectedEvidenceIds ?
                evAll.filter(function(ev) { return selectedEvidenceIds.has(ev.id); }) :
                evAll;
            const evImgDims = {};
            const evImgDataUrls = {};
            for (let ei = 0; ei < evList.length; ei += 1) {
                const ev = evList[ei];
                let imgDataUrl = "";
                if (ev.previewUrl && /^data:image\/(png|jpeg|jpg);base64,/i.test(ev.previewUrl) && ev.previewUrl.length < 1800000) {
                    imgDataUrl = ev.previewUrl;
                } else if (ev.fileType === "image" && (ev.signedUrl || (ev.fileId && authUser))) {
                    let remoteUrl = ev.signedUrl || "";
                    if (!remoteUrl && ev.fileId && authUser) {
                        remoteUrl = await fetchFreshSignedUrl(ev.fileId);
                    }
                    if (remoteUrl) {
                        const fetched = await fetchImageUrlToDataUrl(remoteUrl);
                        if (fetched) imgDataUrl = fetched;
                    }
                }
                if (imgDataUrl) {
                    const dims = await getImageDimensionsFromDataUrl(imgDataUrl);
                    if (dims) {
                        evImgDims[ev.id] = dims;
                        evImgDataUrls[ev.id] = imgDataUrl;
                    }
                }
            }

            const jsPDF = jspdfNS.jsPDF;
            const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const hasAutoTable = typeof doc.autoTable === "function";

            const W = doc.internal.pageSize.getWidth();
            const H = doc.internal.pageSize.getHeight();
            const ML = 17;
            const MR = 17;
            const CW = W - ML - MR;

            // KOLEVO Blue & Academic Navy Palette (NO orange headers)
            const NAVY = [24, 27, 58];
            const BLUE = [36, 87, 245];
            const ACCENT = serviceKey === "swep" ? [14, 159, 110] : BLUE;
            const BLUE_TINT = [237, 242, 255];
            const BODY = [46, 52, 74];
            const MUTED = [96, 104, 128];
            const BORDER = [214, 220, 234];
            const ROW_TINT = [247, 249, 253];
            const WARN_TEXT = [146, 64, 14];

            const docLabel = isSiwes ?
                "SIWES Industrial Training Logbook & Report" :
                serviceKey === "swep" ?
                "SWEP Practical Training Report & Log" :
                (prj ? pdfSafe(prj.title) + " - Collaboration Record" : "Project Collaboration Report");

            const tocEntries = [];
            let y = 26;

            function newContentPage() {
                doc.addPage();
                y = 25;
            }

            function ensureSpace(mm) {
                if (y + mm > H - 22) newContentPage();
            }

            function addSection(num, title) {
                ensureSpace(26);
                const fullTitle = num ? num + ". " + title : title;
                tocEntries.push({ title: fullTitle, page: doc.internal.getNumberOfPages() });
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12.2);
                doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                doc.text(pdfSafe(fullTitle), ML, y);
                y += 2.3;
                doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                doc.setLineWidth(0.75);
                doc.line(ML, y, ML + 28, y);
                doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                doc.setLineWidth(0.25);
                doc.line(ML + 28, y, W - MR, y);
                y += 6.5;
            }

            function addSubheading(text) {
                ensureSpace(14);
                doc.setFont("helvetica", "bold");
                doc.setFontSize(9.8);
                doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                doc.text(pdfSafe(text), ML, y);
                y += 4.8;
            }

            function addParagraph(text, pOpts) {
                const safe = pdfSafe(text || "");
                if (!safe) return;
                const size = (pOpts && pOpts.size) || 9.2;
                const color = (pOpts && pOpts.color) || BODY;
                const italic = Boolean(pOpts && pOpts.italic);
                const bold = Boolean(pOpts && pOpts.bold);
                doc.setFont("helvetica", bold ? "bold" : (italic ? "italic" : "normal"));
                doc.setFontSize(size);
                doc.setTextColor(color[0], color[1], color[2]);
                const lines = doc.splitTextToSize(safe, CW);
                const lineH = size * 0.47;
                lines.forEach(function(ln) {
                    ensureSpace(lineH + 2);
                    doc.text(ln, ML, y);
                    y += lineH;
                });
                y += (pOpts && pOpts.after != null) ? pOpts.after : 3;
            }

            function addTable(head, bodyRows, colWidths, tOpts) {
                if (!hasAutoTable) {
                    bodyRows.forEach(function(row) { addParagraph(row.join(" | "), { size: 8.4, after: 1.5 }); });
                    return;
                }
                const safeHead = head ? [head.map(pdfSafe)] : undefined;
                const safeBody = bodyRows.map(function(r) { return r.map(pdfSafe); });
                const colStyles = {};
                if (colWidths) {
                    colWidths.forEach(function(cw, idx) { colStyles[idx] = { cellWidth: cw }; });
                }
                doc.autoTable({
                    startY: y,
                    head: safeHead,
                    body: safeBody,
                    theme: "grid",
                    showHead: "everyPage",
                    rowPageBreak: "avoid",
                    margin: { top: 23, right: MR, bottom: 20, left: ML },
                    styles: {
                        font: "helvetica",
                        fontSize: (tOpts && tOpts.fontSize) || 8.4,
                        cellPadding: (tOpts && tOpts.cellPadding) || 2.8,
                        textColor: BODY,
                        lineColor: BORDER,
                        lineWidth: 0.2,
                        overflow: "linebreak",
                        valign: "top",
                    },
                    headStyles: {
                        fillColor: (tOpts && tOpts.headFill) || NAVY,
                        textColor: [255, 255, 255],
                        fontStyle: "bold",
                        fontSize: 8.1,
                        cellPadding: 2.8,
                    },
                    alternateRowStyles: {
                        fillColor: ROW_TINT,
                    },
                    columnStyles: Object.assign(colStyles, (tOpts && tOpts.columnStyles) || {}),
                    didParseCell: tOpts && tOpts.didParseCell ? tOpts.didParseCell : undefined,
                });
                y = doc.lastAutoTable.finalY + ((tOpts && tOpts.after != null) ? tOpts.after : 6);
            }

            // ---------- PAGE 1: FORMAL ACADEMIC COVER PAGE ----------
            doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
            doc.setLineWidth(0.7);
            doc.rect(12, 12, W - 24, H - 24);
            doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
            doc.setLineWidth(0.25);
            doc.rect(14.5, 14.5, W - 29, H - 29);

            // Navy & KOLEVO Blue academic top bar
            doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
            doc.rect(14.5, 14.5, W - 29, 4, "F");
            doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
            doc.rect(14.5, 18.5, W - 29, 1.5, "F");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.6);
            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
            doc.text("KOLEVO ACADEMIC WORKSPACE", W - 21, 27.5, { align: "right" });

            let cy = 46;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(14.5);
            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
            if (acad.institution) {
                doc.splitTextToSize(pdfSafe(acad.institution).toUpperCase(), W - 52).forEach(function(ln) {
                    doc.text(ln, W / 2, cy, { align: "center" });
                    cy += 6.4;
                });
            } else {
                doc.text("INSTITUTION: ______________________________", W / 2, cy, { align: "center" });
                cy += 6.8;
            }
            if (acad.faculty) {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(10.2);
                doc.setTextColor(BODY[0], BODY[1], BODY[2]);
                doc.text(pdfSafe(acad.faculty), W / 2, cy + 1.5, { align: "center" });
                cy += 6.5;
            }
            if (acad.department) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10.2);
                doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                doc.text(pdfSafe("Department of " + acad.department.replace(/^Department\s+of\s+/i, "")), W / 2, cy + 1.5, { align: "center" });
                cy += 6.2;
            }
            if (acad.programme) {
                doc.setFont("helvetica", "italic");
                doc.setFontSize(9.4);
                doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                doc.text(pdfSafe(acad.programme), W / 2, cy + 1, { align: "center" });
                cy += 5.8;
            }

            cy += 9;
            doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
            doc.setLineWidth(0.9);
            doc.line(W / 2 - 24, cy, W / 2 + 24, cy);
            cy += 13;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.2);
            doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
            doc.text(
                isSiwes ?
                "STUDENTS' INDUSTRIAL WORK EXPERIENCE SCHEME" :
                serviceKey === "swep" ?
                "STUDENTS' WORK EXPERIENCE PROGRAMME" :
                "ACADEMIC PROJECT COLLABORATION RECORD",
                W / 2,
                cy, { align: "center" }
            );
            cy += 9;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(19.5);
            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
            const coverTitle = isSiwes ?
                "SIWES TECHNICAL REPORT & LOGBOOK" :
                serviceKey === "swep" ?
                "SWEP PRACTICAL TRAINING REPORT" :
                pdfSafe((prj && prj.title) || "PROJECT COLLABORATION REPORT").toUpperCase();
            doc.splitTextToSize(coverTitle, W - 54).forEach(function(ln) {
                doc.text(ln, W / 2, cy, { align: "center" });
                cy += 8.6;
            });

            const coverRows = [];
            coverRows.push(["Student Full Name", acct.fullName || "____________________________"]);
            coverRows.push(["Matriculation / Student ID", acad.matricId || "____________________________"]);
            if (acad.level) coverRows.push(["Academic Level", acad.level]);
            if (acad.department) coverRows.push(["Academic Department", acad.department]);
            if (isSiwes || serviceKey === "swep") {
                coverRows.push(["Host Organisation", setup.orgName || "____________________________"]);
                if (setup.unit) coverRows.push(["Assigned Dept. / Unit", setup.unit]);
                if (setup.supervisor) coverRows.push(["Workplace Supervisor", setup.supervisor]);
                coverRows.push(["Training Period", duration.rangeLabel || "____________________________"]);
                if (duration.valid) {
                    coverRows.push(["Training Duration", duration.label]);
                }
                if (setup.siwesId) {
                    coverRows.push(["SIWES / ITF ID", setup.siwesId]);
                }
            } else if (prj) {
                if (prj.course) coverRows.push(["Course / Category", prj.course]);
                if (prj.deadline) coverRows.push(["Target Deadline", formatAcademicDate(prj.deadline) || formatDate(prj.deadline)]);
                if ((prj.members || []).length) {
                    coverRows.push([
                        "Team Members",
                        prj.members.map(function(m) { return typeof m === "object" && m ? m.name : String(m); }).join(", "),
                    ]);
                }
            }
            coverRows.push(["Date Prepared", exportDate]);

            y = Math.max(cy + 12, 148);
            if (hasAutoTable) {
                doc.autoTable({
                    startY: y,
                    body: coverRows.map(function(r) { return [pdfSafe(r[0]), pdfSafe(r[1])]; }),
                    theme: "plain",
                    margin: { left: 26, right: 26 },
                    styles: {
                        font: "helvetica",
                        fontSize: 9.1,
                        cellPadding: { top: 3.3, bottom: 3.3, left: 4, right: 4 },
                        textColor: NAVY,
                        lineColor: BORDER,
                        lineWidth: { bottom: 0.2 },
                        overflow: "linebreak",
                    },
                    columnStyles: {
                        0: { fontStyle: "bold", textColor: MUTED, cellWidth: 58 },
                        1: { fontStyle: "normal", textColor: NAVY },
                    },
                });
            }

            // Clean blue footer strip on cover page
            doc.setFillColor(BLUE_TINT[0], BLUE_TINT[1], BLUE_TINT[2]);
            doc.rect(14.5, H - 25.5, W - 29, 11, "F");
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.6);
            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
            doc.text("Prepared from saved student records in KOLEVO. Audio recordings are excluded from PDF export.", W / 2, H - 19, { align: "center" });

            // ---------- PAGE 2: TABLE OF CONTENTS ----------
            doc.addPage();
            const tocPageNum = 2;

            // ---------- PAGE 3+: CONTENT ----------
            newContentPage();

            if (isSiwes || serviceKey === "swep") {
                const cfgDays = normalizeDays(setup.workingDays);
                let figureCount = 0;

                addSection("1", isSiwes ? "Student & Host Organisation Information" : "Student & Programme Information");

                addSubheading("1.1 Student Academic Profile");
                const studentInfoRows = [
                    ["Full Name", acct.fullName || "Not provided"],
                    ["Email Address", acct.email || "Not provided"],
                    ["Institution", acad.institution || "Not provided"],
                    ["Institution Type", acad.institutionType || "Not provided"],
                    ["Academic Department", acad.department || "Not provided"],
                    ["Matriculation / Student ID", acad.matricId || "Not provided"],
                    ["Academic Level", acad.level || "Not provided"],
                ];
                if (acad.faculty) studentInfoRows.splice(4, 0, ["Faculty / School", acad.faculty]);
                if (acad.programme) studentInfoRows.splice(acad.faculty ? 6 : 5, 0, ["Programme of Study", acad.programme]);
                addTable(["Field", "Details"], studentInfoRows, [58, CW - 58], { headFill: ACCENT });

                addSubheading("1.2 Placement & Training Period");
                const orgInfoRows = [
                    ["Host Organisation", setup.orgName || "Not configured"],
                    ["Organisation Address", setup.orgAddress || "Not configured"],
                    ["Assigned Department / Unit", setup.unit || "Not specified"],
                    ["Workplace Supervisor", [setup.supervisor, setup.supervisorContact].filter(Boolean).join(" | ") || "Not assigned"],
                    ["Start Date", formatAcademicDate(setup.startDate) || "Not set"],
                    ["Expected Completion Date", formatAcademicDate(setup.endDate) || "Not set"],
                    ["Computed Duration", duration.valid ? duration.label : "Not available (set valid start & completion dates)"],
                    ["Working Days", cfgDays.length ? cfgDays.join(", ") : "Not configured"],
                    ["Daily Hours", (setup.startTime || setup.endTime) ? ((setup.startTime || "--:--") + " - " + (setup.endTime || "--:--")) : "Not configured"],
                ];
                if (setup.siwesId) orgInfoRows.unshift(["SIWES / ITF ID", setup.siwesId]);
                addTable(["Field", "Details"], orgInfoRows, [58, CW - 58], { headFill: NAVY });

                if (isSiwes) {
                    // 2. Weekly Logbook Records
                    addSection("2", "Weekly Logbook Records");
                    const weeks = (state.data.siwes.logbook || []).slice().sort(function(a, b) {
                        return (Number(a.week) || 0) - (Number(b.week) || 0);
                    });
                    if (!weeks.length) {
                        addParagraph("No weekly logbook entries have been recorded yet.", { italic: true, color: MUTED });
                    } else {
                        weeks.forEach(function(wk, wIdx) {
                            if (wIdx > 0) y += 2;
                            const wkKey = wk.id || ("w" + wk.week);
                            const wStart = wk.weekStart || (setup.startDate && parseStrictIsoDate(setup.startDate) ?
                                getMondayIso(addDaysIso(setup.startDate, ((Number(wk.week) || 1) - 1) * 7)) :
                                "");
                            const wEnd = wStart && parseStrictIsoDate(wStart) ? addDaysIso(wStart, 6) : "";
                            const formattedRange = (wStart && parseStrictIsoDate(wStart)) ?
                                (formatAcademicDate(wStart) + " - " + (formatAcademicDate(wEnd) || "")) :
                                (wk.dateRange || "Date range not specified");

                            // Keep week header band together with overview paragraph
                            ensureSpace(34);
                            doc.setFillColor(BLUE_TINT[0], BLUE_TINT[1], BLUE_TINT[2]);
                            doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                            doc.setLineWidth(0.35);
                            doc.rect(ML, y - 3.8, CW, 8.2, "FD");
                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(9.8);
                            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                            doc.text(pdfSafe("Week " + wk.week + "   |   " + formattedRange), ML + 3, y + 1.6);
                            doc.setFontSize(7.8);
                            doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                            doc.text(pdfSafe((wk.status || "Draft").toUpperCase()), W - MR - 3, y + 1.6, { align: "right" });
                            y += 8.6;

                            // Approved AI-polished summary takes precedence ONLY when explicitly approved in export modal
                            const approvedPolished = polishedByWeek[wkKey];
                            const summaryText = (approvedPolished && approvedPolished.approved && approvedPolished.text) ?
                                approvedPolished.text :
                                (wk.summary || "No weekly overview saved.");
                            addParagraph(summaryText, { size: 9.1, after: 2.2 });
                            if (approvedPolished && approvedPolished.approved && approvedPolished.text) {
                                addParagraph("Wording refined with student review and approval for this PDF export.", { size: 7.4, italic: true, color: MUTED, after: 2 });
                            }

                            const metaPairs = [];
                            if (wk.tools) metaPairs.push("Tools & Equipment: " + wk.tools);
                            if (wk.challenges) metaPairs.push("Challenges & Lessons: " + wk.challenges);
                            if ((wk.attachments || []).length) {
                                metaPairs.push("Attached Files: " + wk.attachments.map(function(a) { return a.name; }).join(", "));
                            }
                            if (metaPairs.length) {
                                addParagraph(metaPairs.join("\n"), { size: 8.3, color: MUTED, after: 2.8 });
                            }

                            // Daily activities table distinguishing working days, weekends, holidays & exceptions
                            if (wStart && parseStrictIsoDate(wStart)) {
                                const weekRows = [];
                                for (let dOff = 0; dOff < 7; dOff++) {
                                    const dt = addDaysIso(wStart, dOff);
                                    const dName = getWeekdayName(dt);
                                    const isWorkingCfg = cfgDays.length ? cfgDays.indexOf(dName) !== -1 : (dName !== "Saturday" && dName !== "Sunday");
                                    const isWeekend = dName === "Saturday" || dName === "Sunday";
                                    const de = wk.dayEntries && wk.dayEntries[dName];
                                    const matchedDr = (!de || !de.text) ?
                                        (state.data.siwes.dailyRecords || []).find(function(d) { return d.date === dt; }) :
                                        null;
                                    const hol = getNigerianHoliday(dt);
                                    const exc = getSiwesDayException(dt);
                                    const hasEntry = Boolean((de && de.text && de.text.trim()) || matchedDr);

                                    if (!isWorkingCfg && !hasEntry && !hol && !exc) {
                                        weekRows.push([
                                            dName,
                                            formatAcademicDate(dt) || dt,
                                            isWeekend ? "Weekend — non-working day." : "Scheduled non-working day.",
                                            "Non-working",
                                        ]);
                                        continue;
                                    }

                                    let desc = (de && de.text && de.text.trim()) ?
                                        de.text.trim() :
                                        (matchedDr ? [matchedDr.title, matchedDr.description].filter(Boolean).join(" — ") : "");
                                    if (!desc) {
                                        if (hol) desc = "Public Holiday (" + hol.name + ").";
                                        else if (exc) desc = exc.type + (exc.note ? " — " + exc.note : "");
                                        else desc = "No entry recorded.";
                                    } else {
                                        if (hol) desc += "\n[Public Holiday: " + hol.name + "]";
                                        if (exc) desc += "\n[Exception: " + exc.type + (exc.note ? " — " + exc.note : "") + "]";
                                    }
                                    const statusLabel = exc ?
                                        exc.type :
                                        (hol ? "Holiday" : (hasEntry ? "Recorded" : "Pending"));
                                    weekRows.push([dName, formatAcademicDate(dt) || dt, desc, statusLabel]);
                                }

                                addTable(
                                    ["Day", "Date", "Activity & Observations", "Status"],
                                    weekRows, [25, 27, CW - 76, 24], {
                                        fontSize: 8.1,
                                        cellPadding: 2.4,
                                        headFill: NAVY,
                                        after: 4.5,
                                        didParseCell: function(data) {
                                            if (data.section === "body" && data.column.index === 3) {
                                                const v = String(data.cell.raw || "");
                                                if (v === "Holiday" || v === "Non-working") {
                                                    data.cell.styles.textColor = MUTED;
                                                    data.cell.styles.fontStyle = "italic";
                                                } else if (v !== "Recorded") {
                                                    data.cell.styles.textColor = WARN_TEXT;
                                                } else {
                                                    data.cell.styles.textColor = ACCENT;
                                                    data.cell.styles.fontStyle = "bold";
                                                }
                                            }
                                        },
                                    }
                                );
                            }

                            // Embed actual saved technical diagram (custom AI or template) scaled proportionally
                            const diagAsset = siwesDiagramAssets[wkKey];
                            if (diagAsset && diagAsset.dataUrl) {
                                const maxW = 148;
                                const maxH = 62;
                                const ratio = diagAsset.width / Math.max(1, diagAsset.height);
                                let drawW = maxW;
                                let drawH = drawW / ratio;
                                if (drawH > maxH) {
                                    drawH = maxH;
                                    drawW = drawH * ratio;
                                }
                                const boxX = ML + (CW - drawW) / 2;
                                figureCount += 1;
                                ensureSpace(drawH + 16);
                                try {
                                    doc.setDrawColor(40, 44, 62);
                                    doc.setLineWidth(0.35);
                                    doc.rect(boxX - 1.5, y - 0.5, drawW + 3, drawH + 3);
                                    doc.addImage(diagAsset.dataUrl, "PNG", boxX, y + 1, drawW, drawH, undefined, "FAST");
                                    doc.setFont("helvetica", "italic");
                                    doc.setFontSize(8);
                                    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                                    const diagTitle = (wk.diagram && (wk.diagram.title || (wk.diagram.customSpec && wk.diagram.customSpec.title))) || ("Week " + wk.week + " Technical Diagram");
                                    const diagCap = (wk.diagram && (wk.diagram.caption || (wk.diagram.customSpec && wk.diagram.customSpec.caption))) || "";
                                    const diagLabel = "Figure " + figureCount + ": " + diagTitle + (diagCap ? " - " + diagCap : "");
                                    const capLines = doc.splitTextToSize(pdfSafe(diagLabel), CW - 4);
                                    capLines.forEach(function(cl, cli) {
                                        doc.text(cl, W / 2, y + drawH + 6.5 + cli * 3.6, { align: "center" });
                                    });
                                    y += drawH + 9 + Math.max(0, capLines.length - 1) * 3.6;
                                } catch (_dImgErr) {
                                    addParagraph("[Technical diagram omitted — could not embed for Week " + wk.week + "]", { size: 8, italic: true, color: MUTED });
                                }
                            }
                            const wkCloudDiags = siwesCloudDiagramAssets.filter(function(cd) { return Number(cd.weekNumber) === Number(wk.week); });
                            if (!diagAsset && !wkCloudDiags.length) {
                                addParagraph("No technical diagram attached for Week " + wk.week + ".", { size: 7.9, italic: true, color: MUTED, after: 4 });
                            }
                            wkCloudDiags.forEach(function(cd) {
                                const maxW = 148;
                                const maxH = 62;
                                const ratio = cd.raster.width / Math.max(1, cd.raster.height);
                                let drawW = maxW;
                                let drawH = drawW / ratio;
                                if (drawH > maxH) {
                                    drawH = maxH;
                                    drawW = drawH * ratio;
                                }
                                const boxX = ML + (CW - drawW) / 2;
                                figureCount += 1;
                                ensureSpace(drawH + 16);
                                try {
                                    doc.setDrawColor(40, 44, 62);
                                    doc.setLineWidth(0.35);
                                    doc.rect(boxX - 1.5, y - 0.5, drawW + 3, drawH + 3);
                                    doc.addImage(cd.raster.dataUrl, "PNG", boxX, y + 1, drawW, drawH, undefined, "FAST");
                                    doc.setFont("helvetica", "italic");
                                    doc.setFontSize(8);
                                    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                                    const diagLabel = "Figure " + figureCount + ": " + cd.title + (cd.caption ? " - " + cd.caption : "");
                                    const capLines = doc.splitTextToSize(pdfSafe(diagLabel), CW - 4);
                                    capLines.forEach(function(cl, cli) {
                                        doc.text(cl, W / 2, y + drawH + 6.5 + cli * 3.6, { align: "center" });
                                    });
                                    y += drawH + 9 + Math.max(0, capLines.length - 1) * 3.6;
                                } catch (_dImgErr) {
                                    addParagraph("[Saved technical diagram omitted — could not embed for Week " + wk.week + "]", { size: 8, italic: true, color: MUTED });
                                }
                            });
                        });
                    }

                    // 3. Daily Activity Records
                    addSection("3", "Daily Activity Log Summary");
                    const dailies = (state.data.siwes.dailyRecords || []).slice().sort(function(a, b) {
                        return String(a.date).localeCompare(String(b.date));
                    });
                    if (!dailies.length) {
                        addParagraph("No standalone daily activity records have been saved yet.", { italic: true, color: MUTED });
                    } else {
                        const dRows = dailies.map(function(d) {
                            const parts = [];
                            if (d.title) parts.push(d.title);
                            if (d.description) parts.push(d.description);
                            if (d.tools) parts.push("Tools: " + d.tools);
                            if (d.technologies) parts.push("Technologies: " + d.technologies);
                            if (d.challenges) parts.push("Challenges: " + d.challenges);
                            if (d.lessons) parts.push("Lessons: " + d.lessons);
                            const hol = getNigerianHoliday(d.date);
                            const exc = getSiwesDayException(d.date);
                            if (hol) parts.push("[Public Holiday: " + hol.name + "]");
                            if (exc) parts.push("[Exception: " + exc.type + (exc.note ? " - " + exc.note : "") + "]");
                            return [
                                (formatAcademicDate(d.date) || d.date || "-") + "\n" + (d.dayOfWeek || getWeekdayName(d.date) || ""),
                                parts.join("\n") || "-",
                                d.status || "Saved",
                            ];
                        });
                        addTable(["Date", "Activities & Observations", "Status"], dRows, [34, CW - 58, 24], { headFill: ACCENT });
                    }
                } else {
                    // SWEP: unified Program and Activity section. Legacy programme and activity
                    // entries are combined for display/export without deleting their source records.
                    addSection("2", "Program and Activities Records");
                    const swepEntries = getSwepUnifiedRecords();
                    if (!swepEntries.length) {
                        addParagraph("No Program and Activities records have been saved yet.", { italic: true, color: MUTED });
                    } else {
                        addTable(
                            ["Week", "Program / Practical Area", "Instructor", "Activities and Understanding", "Status"],
                            swepEntries.map(function(r) { return [r.week || "-", r.title || "-", r.instructor || "-", [r.activity, r.understanding ? "What I understood: " + r.understanding : ""].filter(Boolean).join("\n\n") || "-", r.status || "Saved"]; }), [24, 34, 28, CW - 108, 22]
                        );
                    }
                }

                // 4. Supporting Evidence & Voice-Note References
                addSection("4", "Supporting Evidence & References");
                if (!evList.length) {
                    addParagraph("No supporting evidence items selected for this export.", { italic: true, color: MUTED });
                } else {
                    addTable(
                        ["Title", "File Name", "Date", "Description"],
                        evList.map(function(ev) {
                            return [ev.title || "-", ev.fileName || "-", formatAcademicDate(ev.date) || ev.date || "-", ev.note || "-"];
                        }), [42, 42, 26, CW - 110], { headFill: NAVY }
                    );

                    const imgEvs = evList.filter(function(ev) { return Boolean(evImgDims[ev.id]); });
                    if (imgEvs.length) {
                        addSubheading("4.1 Selected Evidence Images");
                        imgEvs.forEach(function(ev) {
                            const dims = evImgDims[ev.id];
                            const maxW = 110;
                            const maxH = 72;
                            const ratio = dims.width / Math.max(1, dims.height);
                            let dw = maxW;
                            let dh = dw / ratio;
                            if (dh > maxH) {
                                dh = maxH;
                                dw = dh * ratio;
                            }
                            ensureSpace(dh + 16);
                            try {
                                const imgSrcUrl = evImgDataUrls[ev.id] || ev.previewUrl;
                                const fmt = /^data:image\/png/i.test(imgSrcUrl) ? "PNG" : "JPEG";
                                doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                                doc.setLineWidth(0.3);
                                doc.rect(ML - 1, y - 0.5, dw + 2, dh + 2);
                                doc.addImage(imgSrcUrl, fmt, ML, y + 0.5, dw, dh, undefined, "FAST");
                                figureCount += 1;
                                doc.setFont("helvetica", "italic");
                                doc.setFontSize(8);
                                doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                                const cap = "Figure " + figureCount + ": " + (ev.title || "Supporting Evidence") + (ev.note ? " - " + ev.note : "") + (ev.date ? " (" + (formatAcademicDate(ev.date) || ev.date) + ")" : "");
                                doc.text(pdfSafe(cap), ML, y + dh + 6);
                                y += dh + 11.5;
                            } catch (_e) {
                                addParagraph("[Image omitted — could not embed " + (ev.fileName || "attachment") + "]", { size: 8, italic: true, color: MUTED });
                            }
                        });
                    }
                }

                // Voice-note references ONLY (no raw audio ever embedded)
                const allVoices = (state.data[serviceKey] && state.data[serviceKey].voiceNotes) || [];
                const voiceRefs = selectedVoiceIds ?
                    allVoices.filter(function(v) { return selectedVoiceIds.has(v.id); }) : [];
                if (voiceRefs.length) {
                    addSubheading("4.2 Voice-Note References (Audio Excluded)");
                    addParagraph("Raw audio files are never embedded in PDF exports. Only labelled reference entries appear below.", { size: 8, italic: true, color: MUTED, after: 2.5 });
                    const vRows = voiceRefs.map(function(v) {
                        const hasRealTranscript = Boolean(v.transcript && String(v.transcript).trim());
                        const includeTx = hasRealTranscript && selectedTranscriptIds && selectedTranscriptIds.has(v.id);
                        return [
                            v.title || "Voice Note",
                            formatAcademicDate(v.date || v.createdAt) || "-",
                            v.durationSec != null ? formatDuration(v.durationSec) : (v.duration || "-"),
                            includeTx ? String(v.transcript).trim() : "Reference only (audio excluded)",
                        ];
                    });
                    addTable(["Label", "Date", "Duration", "Transcript / Note"], vRows, [40, 26, 20, CW - 86], { fontSize: 8.0 });
                }

                // 5. Written Technical Report Chapters
                const allChapters = (state.data[serviceKey] && state.data[serviceKey].reportChapters) || [];
                const chapters = selectedChapterIds ?
                    allChapters.filter(function(ch) { return selectedChapterIds.has(ch.id); }) :
                    allChapters;
                if (chapters.length) {
                    addSection("5", isSiwes ? "Technical Report Chapters" : "Report Sections");
                    chapters.forEach(function(ch) {
                        ensureSpace(22);
                        addSubheading(ch.title + (ch.updatedAt ? " (Saved " + (formatAcademicDate(ch.updatedAt) || ch.updatedAt) + ")" : ""));
                        if (ch.content && ch.content.trim()) {
                            addParagraph(ch.content.trim(), { after: 5 });
                        } else {
                            addParagraph("Not completed yet.", { italic: true, color: MUTED, after: 4 });
                        }
                    });
                }

                // 6. Signature & Verification Areas (strictly blank reserved lines — NO fake signatures)
                if (includeSignatures) {
                    ensureSpace(isSiwes ? 92 : 48);
                    addSection(chapters.length ? "6" : "5", "Signatures & Verification");
                    addTable(
                        ["Role", "Printed Name", "Signature", "Date"], [
                            ["Student", acct.fullName || "______________________", "\n\n", "________________"],
                            [isSiwes ? "Workplace / Industry Supervisor" : "Workshop Supervisor", setup.supervisor || "______________________", "\n\n", "________________"],
                            ["Institutional / Academic Supervisor", "______________________", "\n\n", "________________"],
                        ], [52, 48, 46, CW - 146], { headFill: NAVY }
                    );
                    if (isSiwes && includeInstStamp) {
                        ensureSpace(42);
                        const boxTop = y + 2;
                        const halfW = (CW - 8) / 2;
                        const boxH = 34;

                        // Workplace supervisor remarks & stamp
                        doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.setLineWidth(0.35);
                        doc.rect(ML, boxTop, halfW, boxH);
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(8.1);
                        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.text("Workplace Supervisor Remarks & Stamp", ML + 3, boxTop + 5.5);
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(7.4);
                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                        doc.text("Comments: ___________________________________", ML + 3, boxTop + 14);
                        doc.text("_____________________________________________", ML + 3, boxTop + 20);
                        doc.text("Signature / Date: _____________________________", ML + 3, boxTop + boxH - 4.2);

                        // Institutional verification & stamp
                        const rightX = ML + halfW + 8;
                        doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                        doc.setLineWidth(0.4);
                        if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([2, 1.5], 0);
                        doc.rect(rightX, boxTop, halfW, boxH);
                        if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([], 0);
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(8.1);
                        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.text("Institutional Verification & Official Stamp", rightX + 3, boxTop + 5.5);
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(7.4);
                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                        doc.text("Officer Name: ________________________________", rightX + 3, boxTop + 14);
                        doc.text("Affix departmental / SIWES unit stamp here", rightX + halfW / 2, boxTop + 22, { align: "center" });
                        doc.text("Signature / Date: _____________________________", rightX + 3, boxTop + boxH - 4.2);
                        y = boxTop + boxH + 6;
                    }
                }
            } else {
                // PROJECT COLLABORATION PDF
                addSection("1", "Project Overview");
                if (!prj) {
                    addParagraph("No active project has been created yet.", { italic: true, color: MUTED });
                } else {
                    addTable(
                        ["Field", "Details"], [
                            ["Project Title", prj.title || "-"],
                            ["Institution", acad.institution || "Not provided"],
                            ["Department", acad.department || "Not provided"],
                            ["Course / Category", prj.course || "Not specified"],
                            ["Target Deadline", formatAcademicDate(prj.deadline) || formatDate(prj.deadline)],
                            ["Project Summary", prj.summary || "No summary recorded."],
                        ], [52, CW - 52]
                    );

                    addSection("2", "Project Members & Responsibilities");
                    const members = prj.members || [];
                    if (!members.length) {
                        addParagraph("No project members listed yet.", { italic: true, color: MUTED });
                    } else {
                        addTable(
                            ["Member Name", "Role / Assigned Responsibilities"],
                            members.map(function(m) {
                                if (typeof m === "object" && m) return [m.name || "-", m.role || "Contributor"];
                                const owned = state.data.projects.tasks.filter(function(t) { return t.projectId === prj.id && t.owner === m; }).length;
                                return [String(m), owned ? ("Assigned " + owned + " documented task(s)") : "Role not specified"];
                            }), [62, CW - 62]
                        );
                    }

                    addSection("3", "Tasks & Milestone Status");
                    const tasks = state.data.projects.tasks.filter(function(t) { return t.projectId === prj.id; });
                    if (!tasks.length) {
                        addParagraph("No tasks have been recorded for this project yet.", { italic: true, color: MUTED });
                    } else {
                        addTable(
                            ["Task / Deliverable", "Owner", "Due Date", "Status"],
                            tasks.map(function(t) { return [t.title || "-", t.owner || "-", t.due ? (formatAcademicDate(t.due) || t.due) : "-", t.status || "-"]; }), [CW - 80, 32, 26, 22]
                        );
                    }

                    addSection("4", "Project Documentation");
                    const docs = state.data.projects.documents.filter(function(d) { return d.projectId === prj.id; });
                    if (!docs.length) {
                        addParagraph("No project documents logged yet.", { italic: true, color: MUTED });
                    } else {
                        addTable(
                            ["Document Title", "Owner", "Updated", "Notes"],
                            docs.map(function(d) { return [d.title || "-", d.owner || "-", formatAcademicDate(d.updated) || d.updated || "-", d.note || "-"]; }), [48, 30, 26, CW - 104]
                        );
                    }

                    addSection("5", "Meeting Notes & Team Updates");
                    const meetings = state.data.projects.meetings.filter(function(m) { return m.projectId === prj.id; });
                    const discs = state.data.projects.discussions.filter(function(d) { return d.projectId === prj.id; });
                    if (!meetings.length && !discs.length) {
                        addParagraph("No meeting notes or discussion updates recorded yet.", { italic: true, color: MUTED });
                    } else {
                        if (meetings.length) {
                            addSubheading("Meeting Notes");
                            addTable(
                                ["Date", "Meeting Title", "Notes"],
                                meetings.map(function(m) { return [formatAcademicDate(m.date) || m.date || "-", m.title || "-", m.notes || "-"]; }), [28, 48, CW - 76]
                            );
                        }
                        if (discs.length) {
                            addSubheading("Team Updates");
                            addTable(
                                ["Contributor", "Recorded", "Update"],
                                discs.map(function(d) { return [d.author || "-", d.date || "-", d.message || "-"]; }), [36, 28, CW - 64]
                            );
                        }
                    }
                }
            }

            // ---------- BACK-FILL PAGE 2: TABLE OF CONTENTS ----------
            doc.setPage(tocPageNum);
            let ty = 34;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(14);
            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
            doc.text("Table of Contents", ML, ty);
            ty += 3;
            doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
            doc.setLineWidth(0.75);
            doc.line(ML, ty, ML + 30, ty);
            doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
            doc.setLineWidth(0.25);
            doc.line(ML + 30, ty, W - MR, ty);
            ty += 11;

            tocEntries.forEach(function(item) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10.1);
                doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                doc.text(pdfSafe(item.title), ML, ty);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                doc.text(String(item.page), W - MR, ty, { align: "right" });
                doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([0.7, 1.5], 0);
                const titleW = doc.getTextWidth(pdfSafe(item.title));
                if (ML + titleW + 4 < W - MR - 8) {
                    doc.line(ML + titleW + 4, ty - 0.8, W - MR - 8, ty - 0.8);
                }
                if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([], 0);
                ty += 9;
            });

            ty += 10;
            doc.setFont("helvetica", "italic");
            doc.setFontSize(8.3);
            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
            doc.text("All entries reflect records saved by the student at the time of export. Raw audio files are excluded.", ML, ty);

            // ---------- RUNNING HEADERS & FOOTERS (PAGES 2..N) ----------
            const totalPages = doc.internal.getNumberOfPages();
            for (let p = 2; p <= totalPages; p++) {
                doc.setPage(p);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.6);
                doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                doc.text(pdfSafe(docLabel).slice(0, 74), ML, 13);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                doc.text("KOLEVO", W - MR, 13, { align: "right" });
                doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                doc.setLineWidth(0.25);
                doc.line(ML, 15.8, W - MR, 15.8);

                doc.line(ML, H - 14.5, W - MR, H - 14.5);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.6);
                doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                doc.text(pdfSafe((acct.fullName || "Student") + (acad.matricId ? " | " + acad.matricId : "")), ML, H - 10);
                doc.text("Page " + p + " of " + totalPages, W - MR, H - 10, { align: "right" });
            }

            const fileName = isSiwes ?
                buildSiwesPdfFileName(acct, acad) :
                (serviceKey === "swep" ? "SWEP-Report" : "Project-Collaboration-Report") +
                (acad.matricId ? "-" + pdfSafe(acad.matricId).replace(/[^a-zA-Z0-9]+/g, "-") : "") +
                ".pdf";
            const blob = doc.output("blob");
            const blobUrl = URL.createObjectURL(blob);
            return { doc: doc, blob: blob, blobUrl: blobUrl, fileName: fileName, totalPages: totalPages };
        }

        function openSiwesPdfExportModal() {
            const acct = state.account || {};
            const acad = state.academic || {};
            const setup = state.serviceSetup.siwes || {};
            const siwes = ensureSiwesMeta();
            const weeks = (siwes.logbook || []).slice().sort(function(a, b) {
                return (Number(a.week) || 0) - (Number(b.week) || 0);
            });
            const diagWeeks = weeks.filter(function(w) { return Boolean(w.diagram && w.diagram.enabled && getSavedDiagramSvg(w.diagram)); });
            const cloudDiagList = (Array.isArray(siwes.savedDiagrams) ? siwes.savedDiagrams : []).filter(function(d) {
                return d && d.spec && Array.isArray(d.spec.nodes) && d.spec.nodes.length;
            });
            const evList = siwes.evidence || [];
            const voiceList = siwes.voiceNotes || [];
            const chapters = siwes.reportChapters || [];
            const dur = computeTrainingDuration(setup.startDate, setup.endDate);

            let step = 1;
            let previewResult = null;
            let activePolishAbort = null;
            const polishState = {}; // wkKey -> { loading, text, error, approved }

            const selDiag = new Set(diagWeeks.filter(function(w) { return w.diagram.includeInPdf !== false; }).map(function(w) { return w.id || ("w" + w.week); }));
            const selCloudDiag = new Set(cloudDiagList.filter(function(d) { return d.include_in_pdf !== false; }).map(function(d) { return d.id; }));
            const selEv = new Set(evList.map(function(ev) { return ev.id; }));
            const selVoice = new Set();
            const selTranscript = new Set();
            const selChapters = new Set(chapters.filter(function(c) { return c.content && c.content.trim(); }).map(function(c) { return c.id; }));
            let includeSigs = true;
            let includeInstStamp = true;

            const wrap = document.createElement("div");
            const modal = openModal({
                title: "Export SIWES Logbook PDF",
                content: wrap,
                wide: true,
                onClose: function() {
                    if (activePolishAbort) { try { activePolishAbort.abort(); } catch (_e) { /* ignore */ } }
                    if (previewResult && previewResult.blobUrl) {
                        try { URL.revokeObjectURL(previewResult.blobUrl); } catch (_e) { /* ignore */ }
                    }
                },
            });

            function renderStepBar() {
                const labels = ["1. Review info", "2. Select content", "3. AI wording review", "4. Preview & download"];
                return '<div class="pdf-exp-steps" role="tablist">' + labels.map(function(lbl, idx) {
                    const n = idx + 1;
                    const cls = n === step ? " is-active" : (n < step ? " is-done" : "");
                    return '<button type="button" class="pdf-exp-step' + cls + '" data-pdf-step="' + n + '">' + esc(lbl) + '</button>';
                }).join("") + '</div>';
            }

            function kvCell(label, value) {
                const missing = !value || !String(value).trim();
                return '<div><strong>' + esc(label) + '</strong><span' + (missing ? ' class="is-missing"' : '') + '>' + esc(missing ? "Not set (blank line in PDF)" : value) + '</span></div>';
            }

            function renderModal() {
                let bodyHtml = "";

                if (step === 1) {
                    bodyHtml =
                        '<p class="field-hint" style="margin:0 0 0.85rem;">Confirm your student, academic, and host organisation details before preparing the PDF cover page. Missing optional fields are left clean or blank—nothing is invented.</p>' +
                        '<div class="pdf-exp-kv">' +
                        kvCell("Student Name", acct.fullName) +
                        kvCell("Matriculation / Student ID", acad.matricId) +
                        kvCell("Institution", acad.institution) +
                        kvCell("Academic Department", acad.department) +
                        kvCell("Academic Level", acad.level) +
                        kvCell("Host Organisation", setup.orgName) +
                        kvCell("Assigned Dept. / Unit", setup.unit) +
                        kvCell("Workplace Supervisor", setup.supervisor) +
                        kvCell("Training Period", dur.rangeLabel) +
                        kvCell("Computed Duration", dur.valid ? dur.label : "") +
                        '</div>' +
                        '<div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.85rem;">' +
                        '<button type="button" class="btn btn-secondary btn-sm" id="pdf-fix-academic">Edit academic setup</button>' +
                        '<button type="button" class="btn btn-secondary btn-sm" id="pdf-fix-placement">Edit placement details</button>' +
                        '</div>';
                } else if (step === 2) {
                    const totalSavedDiags = diagWeeks.length + cloudDiagList.length;
                    const totalSelDiags = selDiag.size + selCloudDiag.size;
                    const diagHtml = totalSavedDiags ?
                        '<div class="pdf-exp-list">' +
                        diagWeeks.map(function(w) {
                            const wkKey = w.id || ("w" + w.week);
                            const isCustom = Boolean(w.diagram && w.diagram.customSpec && Array.isArray(w.diagram.customSpec.nodes) && w.diagram.customSpec.nodes.length);
                            const title = (w.diagram && (w.diagram.title || (w.diagram.customSpec && w.diagram.customSpec.title))) || ("Week " + w.week + " Technical Diagram");
                            return '<label class="pdf-exp-check"><input type="checkbox" data-pdf-diag="' + esc(wkKey) + '"' + (selDiag.has(wkKey) ? " checked" : "") + ' /><span><strong>Week ' + esc(w.week) + ': ' + esc(title) + '</strong> <span class="field-hint">(' + (isCustom ? "Saved custom diagram" : "Saved template diagram") + ')</span></span></label>';
                        }).join("") +
                        cloudDiagList.map(function(d) {
                            return '<label class="pdf-exp-check"><input type="checkbox" data-pdf-cdiag="' + esc(d.id) + '"' + (selCloudDiag.has(d.id) ? " checked" : "") + ' /><span><strong>' + (d.week_number ? "Week " + esc(d.week_number) + ": " : "") + esc(d.title || "Saved diagram") + '</strong> <span class="field-hint">(Saved diagram)</span></span></label>';
                        }).join("") +
                        '</div>' :
                        '<p class="field-hint">No saved technical diagrams found. Unsaved AI suggestions are never included in PDF exports.</p>';

                    const evHtml = evList.length ?
                        '<div class="pdf-exp-list">' + evList.map(function(ev) {
                            const isImg = Boolean((ev.previewUrl && /^data:image\/(png|jpeg|jpg);base64,/i.test(ev.previewUrl)) || (ev.fileType === "image" && (ev.signedUrl || ev.fileId)));
                            return '<label class="pdf-exp-check"><input type="checkbox" data-pdf-ev="' + esc(ev.id) + '"' + (selEv.has(ev.id) ? " checked" : "") + ' /><span><strong>' + esc(ev.title || ev.fileName || "Evidence") + '</strong> <span class="field-hint">(' + (isImg ? "Image embedded" : "Listed as reference") + (ev.date ? " · " + esc(formatAcademicDate(ev.date) || ev.date) : "") + ')</span></span></label>';
                        }).join("") + '</div>' :
                        '<p class="field-hint">No supporting evidence files uploaded yet.</p>';

                    const voiceHtml = voiceList.length ?
                        '<div class="pdf-exp-list">' + voiceList.map(function(v) {
                            const hasTx = Boolean(v.transcript && String(v.transcript).trim());
                            return '<div class="pdf-exp-check" style="flex-direction:column;gap:0.35rem;">' +
                                '<label style="display:flex;align-items:flex-start;gap:0.6rem;cursor:pointer;"><input type="checkbox" data-pdf-voice="' + esc(v.id) + '"' + (selVoice.has(v.id) ? " checked" : "") + ' /><span><strong>' + esc(v.title || "Voice Note") + '</strong> <span class="field-hint">(Reference only — raw audio excluded)</span></span></label>' +
                                (hasTx && selVoice.has(v.id) ? '<label style="display:flex;align-items:center;gap:0.5rem;margin-left:1.5rem;font-size:0.79rem;cursor:pointer;"><input type="checkbox" data-pdf-tx="' + esc(v.id) + '"' + (selTranscript.has(v.id) ? " checked" : "") + ' /><span>Include saved transcript text</span></label>' : "") +
                                '</div>';
                        }).join("") + '</div>' :
                        '<p class="field-hint">No voice notes recorded.</p>';

                    const chapHtml = chapters.length ?
                        '<div class="pdf-exp-list">' + chapters.map(function(c) {
                            const wc = c.content && c.content.trim() ? c.content.trim().split(/\s+/).length : 0;
                            return '<label class="pdf-exp-check"><input type="checkbox" data-pdf-ch="' + esc(c.id) + '"' + (selChapters.has(c.id) ? " checked" : "") + ' /><span><strong>' + esc(c.title) + '</strong> <span class="field-hint">(' + wc + ' words)</span></span></label>';
                        }).join("") + '</div>' :
                        "";

                    bodyHtml =
                        '<div style="display:grid;gap:1rem;">' +
                        '<div><p class="field-label" style="margin-bottom:0.35rem;">Saved technical diagrams (' + totalSelDiags + '/' + totalSavedDiags + ')</p>' + diagHtml + '</div>' +
                        '<div><p class="field-label" style="margin-bottom:0.35rem;">Supporting evidence (' + selEv.size + '/' + evList.length + ')</p>' + evHtml + '</div>' +
                        '<div><p class="field-label" style="margin-bottom:0.35rem;">Voice-note references (' + selVoice.size + '/' + voiceList.length + ')</p>' + voiceHtml + '</div>' +
                        (chapHtml ? '<div><p class="field-label" style="margin-bottom:0.35rem;">Report chapters (' + selChapters.size + '/' + chapters.length + ')</p>' + chapHtml + '</div>' : "") +
                        '<div style="display:grid;gap:0.4rem;padding-top:0.4rem;border-top:1px solid var(--border-hairline);">' +
                        '<label class="pdf-exp-check"><input type="checkbox" id="pdf-inc-sigs"' + (includeSigs ? " checked" : "") + ' /><span>Include blank Student, Workplace Supervisor &amp; Institutional signature table</span></label>' +
                        '<label class="pdf-exp-check"><input type="checkbox" id="pdf-inc-stamp"' + (includeInstStamp ? " checked" : "") + ' /><span>Include Workplace Remarks &amp; Official Institutional Stamp boxes</span></label>' +
                        '</div></div>';
                } else if (step === 3) {
                    const polishable = weeks.filter(function(w) { return Boolean(w.summary && w.summary.trim()); });
                    bodyHtml =
                        '<p class="field-hint" style="margin:0 0 0.85rem;">Optionally polish grammar, clarity, and technical tone of your weekly overviews for this PDF only. Your saved logbook entries are never overwritten, and improved wording is used only if you explicitly approve it.</p>' +
                        (!polishable.length ?
                            '<div class="notice notice--info">No saved weekly summaries to polish yet. You can continue straight to PDF preview.</div>' :
                            '<div style="display:grid;gap:0.75rem;">' + polishable.map(function(w) {
                                const wkKey = w.id || ("w" + w.week);
                                const ps = polishState[wkKey] || {};
                                return (
                                    '<div class="pdf-polish-card">' +
                                    '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;">' +
                                    '<strong style="font-size:0.88rem;color:var(--ink-indigo);">Week ' + esc(w.week) + (w.dateRange ? ' · ' + esc(w.dateRange) : '') + '</strong>' +
                                    '<button type="button" class="btn btn-ai-subtle btn-sm" data-pdf-polish="' + esc(wkKey) + '"' + (ps.loading ? " disabled" : "") + '>' + (ps.loading ? "Polishing..." : (ps.text ? "Re-run polish" : "Improve wording with AI")) + '</button>' +
                                    '</div>' +
                                    '<div class="pdf-polish-grid">' +
                                    '<div><span class="field-label" style="font-size:0.74rem;margin-bottom:0.25rem;display:block;">Original saved summary</span><div class="pdf-polish-box">' + esc(w.summary) + '</div></div>' +
                                    '<div><span class="field-label" style="font-size:0.74rem;margin-bottom:0.25rem;display:block;">AI-suggested wording (PDF only)</span><div class="pdf-polish-box">' + (ps.loading ? '<span class="ai-stream-status"><span class="save-status-dot"></span><span>Refining wording...</span></span>' : (ps.error ? '<span style="color:var(--status-error);">' + esc(ps.error) + '</span>' : (ps.text ? esc(ps.text) : '<span style="color:var(--ink-muted);font-style:italic;">Click “Improve wording with AI” to review a polished version.</span>'))) + '</div></div>' +
                                    '</div>' +
                                    (ps.text && !ps.loading ?
                                        '<label class="pdf-exp-check" style="margin:0;"><input type="checkbox" data-pdf-approve="' + esc(wkKey) + '"' + (ps.approved ? " checked" : "") + ' /><span><strong>Approve improved wording for this PDF export</strong> (keeps original saved logbook untouched)</span></label>' :
                                        "") +
                                    '</div>'
                                );
                            }).join("") + '</div>');
                } else {
                    bodyHtml = previewResult ?
                        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.65rem;">' +
                        '<span style="font-size:0.86rem;font-weight:600;color:var(--ink-indigo);">' + esc(previewResult.fileName) + ' · ' + previewResult.totalPages + ' page(s) · ' + Math.max(1, Math.round(previewResult.blob.size / 1024)) + ' KB</span>' +
                        '<button type="button" class="btn btn-secondary btn-sm" id="pdf-regen-btn">Regenerate preview</button>' +
                        '</div>' +
                        '<iframe class="pdf-preview-frame" title="SIWES PDF Preview" src="' + esc(previewResult.blobUrl) + '"></iframe>' :
                        '<div style="display:grid;gap:0.85rem;justify-items:start;">' +
                        '<p class="field-hint" style="margin:0;">Generate a live PDF preview of your formatted SIWES report &amp; logbook before downloading.</p>' +
                        '<div id="pdf-gen-err" class="field-error" hidden></div>' +
                        '<button type="button" class="btn btn-primary" id="pdf-gen-btn">Generate PDF preview</button>' +
                        '</div>';
                }

                wrap.innerHTML =
                    renderStepBar() +
                    '<div>' + bodyHtml + '</div>' +
                    '<div class="pdf-exp-footer">' +
                    '<div>' + (step > 1 ? '<button type="button" class="btn btn-secondary btn-sm" id="pdf-prev-btn">Back</button>' : '<button type="button" class="btn btn-secondary btn-sm" id="pdf-cancel-btn">Cancel</button>') + '</div>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:0.55rem;">' +
                    (step < 4 ?
                        '<button type="button" class="btn btn-primary btn-sm" id="pdf-next-btn">' + (step === 3 ? "Continue to preview" : "Next step") + '</button>' :
                        (previewResult ? '<button type="button" class="btn btn-primary btn-sm" id="pdf-download-btn">Download PDF</button>' : "")) +
                    '</div></div>';

                // Bind step pills
                wrap.querySelectorAll("[data-pdf-step]").forEach(function(btn) {
                    btn.addEventListener("click", function() {
                        step = Number(btn.getAttribute("data-pdf-step")) || 1;
                        renderModal();
                    });
                });
                const cancelBtn = document.getElementById("pdf-cancel-btn");
                if (cancelBtn) cancelBtn.addEventListener("click", function() { modal.close(); });
                const prevBtn = document.getElementById("pdf-prev-btn");
                if (prevBtn) prevBtn.addEventListener("click", function() {
                    step = Math.max(1, step - 1);
                    renderModal();
                });
                const nextBtn = document.getElementById("pdf-next-btn");
                if (nextBtn) nextBtn.addEventListener("click", function() {
                    step = Math.min(4, step + 1);
                    renderModal();
                });

                const fixAc = document.getElementById("pdf-fix-academic");
                if (fixAc) fixAc.addEventListener("click", function() {
                    modal.close();
                    navigate("academic");
                });
                const fixPl = document.getElementById("pdf-fix-placement");
                if (fixPl) fixPl.addEventListener("click", function() {
                    modal.close();
                    navigate("placement");
                });

                wrap.querySelectorAll("[data-pdf-diag]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-diag");
                        if (el.checked) selDiag.add(k);
                        else selDiag.delete(k);
                    });
                });
                wrap.querySelectorAll("[data-pdf-cdiag]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-cdiag");
                        if (el.checked) selCloudDiag.add(k);
                        else selCloudDiag.delete(k);
                    });
                });
                wrap.querySelectorAll("[data-pdf-ev]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-ev");
                        if (el.checked) selEv.add(k);
                        else selEv.delete(k);
                    });
                });
                wrap.querySelectorAll("[data-pdf-voice]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-voice");
                        if (el.checked) selVoice.add(k);
                        else {
                            selVoice.delete(k);
                            selTranscript.delete(k);
                        }
                        renderModal();
                    });
                });
                wrap.querySelectorAll("[data-pdf-tx]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-tx");
                        if (el.checked) selTranscript.add(k);
                        else selTranscript.delete(k);
                    });
                });
                wrap.querySelectorAll("[data-pdf-ch]").forEach(function(el) {
                    el.addEventListener("change", function() {
                        const k = el.getAttribute("data-pdf-ch");
                        if (el.checked) selChapters.add(k);
                        else selChapters.delete(k);
                    });
                });
                const sigCb = document.getElementById("pdf-inc-sigs");
                if (sigCb) sigCb.addEventListener("change", function() { includeSigs = sigCb.checked; });
                const stampCb = document.getElementById("pdf-inc-stamp");
                if (stampCb) stampCb.addEventListener("change", function() { includeInstStamp = stampCb.checked; });

                // AI wording polish buttons (strictly non-destructive, student approval required)
                wrap.querySelectorAll("[data-pdf-polish]").forEach(function(btn) {
                    btn.addEventListener("click", async function() {
                        const wkKey = btn.getAttribute("data-pdf-polish");
                        const wk = weeks.find(function(w) { return (w.id || ("w" + w.week)) === wkKey; });
                        if (!wk || !wk.summary) return;
                        if (activePolishAbort) { try { activePolishAbort.abort(); } catch (_e) { /* ignore */ } }
                        activePolishAbort = new AbortController();
                        polishState[wkKey] = { loading: true, text: "", error: "", approved: false };
                        renderModal();
                        try {
                            let out = "";
                            await streamKolevoAi({
                                mode: "logbook",
                                prompt: "Improve grammar, clarity, and formal technical SIWES logbook wording for the text below.\nRules: Preserve exact original meaning and facts. Do NOT invent tools, tasks, metrics, or events. Return ONLY the polished paragraph with no preamble or quotes.\n\nOriginal:\n" + wk.summary,
                                signal: activePolishAbort.signal,
                                onDelta: function(chunk) { out += chunk; },
                                onDone: function() {
                                    polishState[wkKey] = { loading: false, text: out.trim(), error: out.trim() ? "" : "No improved wording was returned.", approved: false };
                                    renderModal();
                                },
                                onError: function(msg) {
                                    polishState[wkKey] = { loading: false, text: "", error: msg || "Could not polish wording. Try again.", approved: false };
                                    renderModal();
                                },
                            });
                        } finally {
                            activePolishAbort = null;
                        }
                    });
                });
                wrap.querySelectorAll("[data-pdf-approve]").forEach(function(cb) {
                    cb.addEventListener("change", function() {
                        const wkKey = cb.getAttribute("data-pdf-approve");
                        if (polishState[wkKey]) polishState[wkKey].approved = cb.checked;
                    });
                });

                async function runPreviewBuild(trigger) {
                    const errBox = document.getElementById("pdf-gen-err");
                    if (errBox) errBox.hidden = true;
                    if (trigger) window.KOLEVO_UI.setButtonLoading(trigger, true);
                    try {
                        if (previewResult && previewResult.blobUrl) {
                            try { URL.revokeObjectURL(previewResult.blobUrl); } catch (_e) { /* ignore */ }
                            previewResult = null;
                        }
                        previewResult = await generateServicePdfResult("siwes", {
                            diagramWeekIds: Array.from(selDiag),
                            cloudDiagramIds: Array.from(selCloudDiag),
                            evidenceIds: Array.from(selEv),
                            voiceIds: Array.from(selVoice),
                            transcriptIds: Array.from(selTranscript),
                            chapterIds: Array.from(selChapters),
                            includeSignatures: includeSigs,
                            includeInstitutionalStamp: includeInstStamp,
                            polishedSummaries: polishState,
                        });
                        renderModal();
                    } catch (err) {
                        if (errBox) {
                            errBox.textContent = err && err.message ? err.message : "Could not generate PDF preview.";
                            errBox.hidden = false;
                        } else {
                            toast("Could not generate PDF preview: " + (err && err.message ? err.message : "unexpected error"), "error");
                        }
                    } finally {
                        if (trigger) window.KOLEVO_UI.setButtonLoading(trigger, false);
                    }
                }

                const genBtn = document.getElementById("pdf-gen-btn");
                if (genBtn) genBtn.addEventListener("click", function() { runPreviewBuild(genBtn); });
                const regenBtn = document.getElementById("pdf-regen-btn");
                if (regenBtn) regenBtn.addEventListener("click", function() { runPreviewBuild(regenBtn); });
                const dlBtn = document.getElementById("pdf-download-btn");
                if (dlBtn) {
                    dlBtn.addEventListener("click", function() {
                        if (!previewResult || !previewResult.doc) return;
                        previewResult.doc.save(previewResult.fileName);
                        toast("PDF downloaded (" + previewResult.totalPages + " pages).", "success");
                    });
                }
            }

            renderModal();
        }

        function exportServicePdf(serviceKey, triggerBtn, directOptions) {
            if (serviceKey === "siwes" && !directOptions) {
                openSiwesPdfExportModal();
                return;
            }
            if (triggerBtn) window.KOLEVO_UI.setButtonLoading(triggerBtn, true);
            window.setTimeout(async function() {
                try {
                    const result = await generateServicePdfResult(serviceKey, directOptions || {});
                    result.doc.save(result.fileName);
                    toast("PDF downloaded (" + result.totalPages + " pages).", "success");
                    if (result.blobUrl) {
                        try { URL.revokeObjectURL(result.blobUrl); } catch (_e) { /* ignore */ }
                    }
                } catch (err) {
                    toast("Could not generate PDF: " + (err && err.message ? err.message : "unexpected error"), "error");
                } finally {
                    if (triggerBtn) window.KOLEVO_UI.setButtonLoading(triggerBtn, false);
                }
            }, 40);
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
                '<div class="field"><label class="field-label" for="ac-type">Institution type</label>' +
                '<select class="select" id="ac-type" required>' +
                '<option value="">Select type</option>' + ["University", "Polytechnic", "College of Education", "Monotechnic / Technical Institute", "Other"].map(function(t) {
                    return '<option value="' + esc(t) + '"' + (a.institutionType === t ? " selected" : "") + ">" + esc(t) + "</option>";
                }).join("") +
                "</select></div></div>" +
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
            mountInstitutionCombobox(
                document.getElementById("ac-inst"),
                document.getElementById("ac-type")
            );

            document.getElementById("ac-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const btn = document.getElementById("ac-save-btn");
                const status = document.getElementById("ac-save-status");
                const nextInst = document.getElementById("ac-inst").value.trim();
                const nextType = document.getElementById("ac-type").value.trim();
                const nextDept = document.getElementById("ac-dept").value.trim();
                const nextLevel = document.getElementById("ac-level").value.trim();
                const nextMatric = document.getElementById("ac-matric").value.trim();
                if (!nextInst || !nextType || !nextDept || !nextLevel || !nextMatric) {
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
                    state.academic.institutionType = nextType;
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
                            '<div class="field"><label class="field-label" for="pl-' + k + '-start">Placement start date</label><input class="input" id="pl-' + k + '-start" type="date" value="' + esc(s.startDate || "") + '" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-end">Expected completion date</label><input class="input" id="pl-' + k + '-end" type="date" value="' + esc(s.endDate || "") + '" /></div>' +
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
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Settings</h1><p class="view-subtitle">Manage your account details, profile photo, and password.</p></div></div>' +
                '<div class="notice notice--info" style="margin-bottom: 1.25rem; max-width: 760px;">' + (authUser ? "Your profile, logbook records, saved diagrams, evidence files, voice notes, and profile photo sync securely to your private account storage." : "Local preview mode: changes are saved in this browser only.") + "</div>" +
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
                '<div class="field"><label class="field-label" for="set-pw-new">New password</label><input class="input" id="set-pw-new" type="password" autocomplete="new-password" placeholder="At least 8 characters" required /><div class="strength-meter" id="set-pw-strength" data-score="0" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>' +
                '<div class="field"><label class="field-label" for="set-pw-confirm">Confirm new password</label><input class="input" id="set-pw-confirm" type="password" autocomplete="new-password" placeholder="Re-enter new password" required /></div>' +
                "</div>" +
                '<div id="set-pw-err" class="field-error" hidden></div>' +
                '<p class="field-hint">' + (authUser ? "Password updates are saved directly to your account." : "Passwords are never stored in browser storage. Sign in to update credentials.") + "</p>" +
                '<div><button class="btn btn-secondary btn-sm" type="submit" id="set-pw-save">' + (authUser ? "Update password" : "Validate password change") + "</button></div>" +
                "</form></div></section>" +
                // 3. App Install, Account Deletion & Sign out
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">App &amp; account</h2></div><div class="panel-body" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">' +
                '<div><p class="field-label" style="margin-bottom: 0.25rem;">Install KOLEVO, request account deletion, or sign out</p><p class="field-hint">Submitting a deletion request pauses access on your account while KOLEVO support reviews it. Emails and WhatsApp messages are not sent automatically.</p></div>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="pwa-install-btn"' + (window.KOLEVO_PWA && window.KOLEVO_PWA.isStandalone && window.KOLEVO_PWA.isStandalone() ? " hidden" : "") + '>Install KOLEVO app</button>' +
                (authUser ? '<button class="btn btn-secondary btn-sm" type="button" id="delete-account-btn" style="color: var(--coral-700);">Request account deletion</button>' : "") +
                '<button class="btn btn-secondary btn-sm" type="button" id="set-signout-btn">Sign out</button>' +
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
                            showInlineUploadProgress(fb, 100, "Browser storage could not hold this image. Sign in to save it to your account.", "is-error");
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
                if (np.length < 8) {
                    err.textContent = "New password must be at least 8 characters.";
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

            document.getElementById("set-signout-btn").addEventListener("click", async function() {
                cleanupMedia();
                setSessionActive(false);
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
            const deleteAcctBtn = document.getElementById("delete-account-btn");
            if (deleteAcctBtn && auth && authUser) {
                deleteAcctBtn.addEventListener("click", function() {
                    const supportEmail = (auth.config && auth.config.SUPPORT_EMAIL) || "poakinosho@gmail.com";
                    const whatsappNum = (auth.config && auth.config.SUPPORT_WHATSAPP_NUMBER) || "2348155887584";
                    const waDisplay = whatsappNum === "2348155887584" ? "08155887584" : ("+" + whatsappNum);
                    const wrap = document.createElement("div");
                    wrap.className = "del-req-modal";
                    wrap.innerHTML =
                        '<p class="del-req-lead">Your account will <strong>not</strong> be deleted immediately. Submitting this request records a pending deletion ticket, pauses sign-in across your devices, and gives you a reference code to confirm with KOLEVO support.</p>' +
                        '<form class="modal-form" id="del-req-form" novalidate>' +
                        '<div class="field"><span class="field-label">Preferred confirmation channel</span>' +
                        '<div class="del-req-channels">' +
                        '<label class="del-req-channel"><input type="radio" name="del-channel" value="email" checked /><span><strong>Email</strong><small>' + esc(supportEmail) + '</small></span></label>' +
                        '<label class="del-req-channel"><input type="radio" name="del-channel" value="whatsapp" /><span><strong>WhatsApp</strong><small>' + esc(waDisplay) + '</small></span></label>' +
                        '</div></div>' +
                        '<div class="field"><label class="field-label" for="del-req-reason">Reason (optional)</label><textarea class="textarea" id="del-req-reason" rows="3" maxlength="600" placeholder="Let us know why you are leaving or anything we should note..."></textarea></div>' +
                        '<div class="field-error" id="del-req-err" hidden></div>' +
                        '<div class="modal-footer"><button class="btn btn-secondary btn-sm" type="button" id="del-req-cancel">Cancel</button><button class="btn btn-primary btn-sm" type="submit" id="del-req-submit" style="background: var(--coral-600); border-color: var(--coral-600);">Submit deletion request</button></div>' +
                        '</form>' +
                        '<div id="del-req-result" hidden></div>';
                    const modal = openModal({ title: "Request account deletion", content: wrap });
                    wrap.querySelector("#del-req-cancel").addEventListener("click", function() { modal.close(); });
                    wrap.querySelector("#del-req-form").addEventListener("submit", async function(e) {
                        e.preventDefault();
                        const errEl = wrap.querySelector("#del-req-err");
                        const submitBtn = wrap.querySelector("#del-req-submit");
                        errEl.hidden = true;
                        const channelInput = wrap.querySelector('input[name="del-channel"]:checked');
                        const channel = channelInput ? channelInput.value : "email";
                        const reason = wrap.querySelector("#del-req-reason").value.trim();
                        window.KOLEVO_UI.setButtonLoading(submitBtn, true);
                        try {
                            const res = await auth.requestAccountDeletion({ channel: channel, reason: reason });
                            const formEl = wrap.querySelector("#del-req-form");
                            const resultEl = wrap.querySelector("#del-req-result");
                            formEl.hidden = true;
                            resultEl.hidden = false;
                            const refCode = esc(res.referenceCode || "");
                            const mailLink = res.mailtoUrl || ("mailto:" + supportEmail);
                            const waLink = res.whatsappUrl || "";
                            const msgText = res.messageText || ("Reference code: " + (res.referenceCode || ""));
                            resultEl.innerHTML =
                                '<div class="del-req-done">' +
                                '<p><strong>Your account deletion request has been recorded.</strong></p>' +
                                '<p class="field-hint">Reference code: <code class="del-req-code">' + refCode + '</code></p>' +
                                '<p class="field-hint">No email or WhatsApp message was sent automatically. Use the button below to open your prepared message and send it to KOLEVO support to confirm your request.</p>' +
                                '<div class="del-req-actions">' +
                                '<a class="btn btn-primary btn-sm" href="' + esc(mailLink) + '" target="_blank" rel="noopener noreferrer">Open Email request</a>' +
                                (waLink ? '<a class="btn btn-secondary btn-sm" href="' + esc(waLink) + '" target="_blank" rel="noopener noreferrer">Open WhatsApp request</a>' : '') +
                                '<button class="btn btn-secondary btn-sm" type="button" id="del-req-copy">Copy message</button>' +
                                '</div>' +
                                '<button class="btn btn-secondary btn-sm" type="button" id="del-req-finish" style="margin-top:0.5rem;">Sign out now</button>' +
                                '</div>';
                            resultEl.querySelector("#del-req-copy").addEventListener("click", function() {
                                if (navigator.clipboard && navigator.clipboard.writeText) {
                                    navigator.clipboard.writeText(msgText).then(function() {
                                        toast("Request message copied.", "success");
                                    }).catch(function() {
                                        toast("Could not copy automatically.", "error");
                                    });
                                }
                            });
                            resultEl.querySelector("#del-req-finish").addEventListener("click", async function() {
                                cleanupMedia();
                                setSessionActive(false, true);
                                try {
                                    await auth.signOut({ redirectUrl: "./login.html?deletion=pending" });
                                } catch (_err) {
                                    window.location.replace("./login.html?deletion=pending");
                                }
                            });
                        } catch (err) {
                            errEl.textContent = auth.formatAuthError(err);
                            errEl.hidden = false;
                        } finally {
                            window.KOLEVO_UI.setButtonLoading(submitBtn, false);
                        }
                    });
                });
            }
        }

        function renderSettingsNavBindings() {
            const a = document.getElementById("set-go-academic");
            const p = document.getElementById("set-go-placement");
            if (a) a.addEventListener("click", function() { navigate("academic"); });
            if (p) p.addEventListener("click", function() { navigate("placement"); });
        }

        function renderView() {
            document.body.setAttribute("data-active-service", getPrimaryServiceKey(state.services) || "siwes");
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
                    return renderDashboard();
                case "siwes-reminders":
                    return renderDashboard();
                case "swep-overview":
                    return renderDashboard();
                case "swep-records":
                    return renderSwepRecords();
                case "swep-attendance":
                    return renderSwepAttendance();
                case "swep-equipment":
                    return renderEvidence("swep");
                case "swep-ai":
                    return renderKolevoAI();
                case "swep-activities":
                    return renderSwepActivities();
                case "swep-voice":
                    return renderSwepActivities();
                case "swep-evidence":
                    return renderEvidence("swep");
                case "swep-reports":
                    return renderDashboard();
                case "swep-reminders":
                    return renderDashboard();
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