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
        const rememberInput = document.getElementById("login-remember");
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
                onSuccess: function() {
                    setSessionActive(false, true);
                    window.location.replace("./app.html");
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
                        setSessionActive(false, true);
                        window.location.replace("./app.html");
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
                    setSessionActive(false, true);
                    window.location.replace("./app.html");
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
                    setSessionActive(false, rememberInput && rememberInput.checked);
                    window.location.replace("./app.html");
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
                            toast("Password updated. Redirecting to your workspace.", "success");
                            setSessionActive(false, true);
                            window.location.replace("./app.html");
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
        let registeredEmail = "";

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
                        institution: (draft && draft.academic && draft.academic.institution) || "",
                        institution_type: (draft && draft.academic && draft.academic.institutionType) || "",
                        department: (draft && draft.academic && draft.academic.department) || "",
                        level: (draft && draft.academic && draft.academic.level) || "",
                        matric_id: (draft && draft.academic && draft.academic.matricId) || "",
                        services: draft && Array.isArray(draft.services) ? draft.services.slice() : [],
                        service_setup: draft && draft.serviceSetup ? draft.serviceSetup : null,
                    };
                },
                onPending: function(busy) {
                    googleSignupSlot.classList.toggle("is-busy", Boolean(busy));
                },
                onSuccess: function() {
                    setSessionActive(false, true);
                    window.location.replace("./app.html");
                },
                onError: function(err) {
                    if (regAlertBox) {
                        regAlertBox.textContent = auth.formatAuthError(err);
                        regAlertBox.hidden = false;
                    }
                },
                onCancel: function() {
                    if (regAlertBox) {
                        regAlertBox.textContent = "Google sign-in was cancelled. Click the button again to continue.";
                        regAlertBox.hidden = false;
                    }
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
                    if (regAlertBox) {
                        regAlertBox.textContent = status.error || "Could not initialize Supabase Auth.";
                        regAlertBox.hidden = false;
                    }
                    return;
                }
                try {
                    const cb = await auth.handleRedirectCallbackIfPresent();
                    if (cb.handled && cb.authenticated) {
                        setSessionActive(false, true);
                        window.location.replace("./app.html");
                        return;
                    }
                } catch (err) {
                    if (regAlertBox) {
                        regAlertBox.textContent = auth.formatAuthError(err);
                        regAlertBox.hidden = false;
                    }
                    return;
                }
                if (auth.isAuthenticated()) {
                    setSessionActive(false, true);
                    window.location.replace("./app.html");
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
                    if (regAlertBox) {
                        regAlertBox.textContent = "Your browser loaded an outdated authentication script. Please hard-refresh the page and try again.";
                        regAlertBox.hidden = false;
                    }
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(googleSignupBtn, true);
                try {
                    await auth.init();
                    const result = await mountRegisterGoogleButton();
                    if (result && result.rendered) {
                        return;
                    }
                    if (regAlertBox) {
                        if (result && result.reason === "missing_supabase") {
                            regAlertBox.textContent = "Google sign-in requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to be configured.";
                        } else if (result && result.reason === "supabase_error") {
                            regAlertBox.textContent = result.error || "Could not initialize Supabase Auth.";
                        } else if (result && result.reason === "missing_google_client_id") {
                            regAlertBox.textContent = "Google sign-in is unavailable because /api/config did not return a valid googleClientId.";
                        } else if (result && result.error && !/Could not load script|Timed out loading script/i.test(result.error)) {
                            regAlertBox.textContent = result.error;
                        } else {
                            regAlertBox.textContent = "Google Sign-In could not load. Check your connection or disable script blockers, then refresh the page.";
                        }
                        regAlertBox.hidden = false;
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
                        const localState = readState();
                        if (localState) {
                            try {
                                await auth.syncProfile({
                                    full_name: localState.account && localState.account.fullName,
                                    username: localState.account && localState.account.username,
                                    institution: localState.academic && localState.academic.institution,
                                    institution_type: localState.academic && localState.academic.institutionType,
                                    department: localState.academic && localState.academic.department,
                                    level: localState.academic && localState.academic.level,
                                    matric_id: localState.academic && localState.academic.matricId,
                                    services: localState.services,
                                    service_setup: localState.serviceSetup,
                                    settings: localState.settings,
                                });
                            } catch (_syncErr) {
                                // Dashboard bootstrap retries profile sync if server is momentarily unavailable.
                            }
                        }
                        setSessionActive(false, true);
                        toast("Email verified. Opening your workspace.", "success");
                        window.location.replace("./app.html");
                        return;
                    }
                    toast("Email verified. Please sign in to open your workspace.", "success");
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

        const params = new URLSearchParams(window.location.search);
        const preselect = params.get("service");

        const draft = {
            step: 1,
            maxReached: 1,
            account: { fullName: "", email: "", username: "", password: "", confirmPassword: "" },
            academic: { institution: "", institutionType: "", department: "", level: "", matricId: "" },
            services: preselect && SERVICE_META[preselect] ? [preselect] : [],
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
        const serviceButtons = Array.from(document.querySelectorAll(".service-option[data-service]"));
        const pwInput = document.getElementById("reg-password");
        const strengthMeter = document.getElementById("password-strength");

        const STEP_COPY = {
            1: { label: "Step 1 of 4 · Account information", title: "Create your account", sub: "Fill in your details below to get started." },
            2: { label: "Step 2 of 4 · Academic information", title: "Your academic profile", sub: "Select your institution or type it manually if not listed." },
            3: { label: "Step 3 of 4 · Service selection", title: "Choose your active services", sub: "Select one or more workflows for your workspace." },
            4: { label: "Step 4 of 4 · Service-specific setup", title: "Set up placement & working days", sub: "Choose the exact weekdays and hours you actually attend." },
            5: { label: "Final review", title: "Review your details", sub: "Edit any section before submitting your registration." },
            6: { label: "Complete", title: "Registration complete", sub: "Your demo account is ready. Please sign in to continue." },
        };

        function clearErrors() {
            alertBox.hidden = true;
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

        mountInstitutionCombobox(
            document.getElementById("reg-institution"),
            document.getElementById("reg-inst-type")
        );

        function syncServiceButtons() {
            serviceButtons.forEach(function(btn) {
                const sel = draft.services.includes(btn.getAttribute("data-service"));
                btn.classList.toggle("is-selected", sel);
                btn.setAttribute("aria-pressed", String(sel));
            });
        }

        serviceButtons.forEach(function(btn) {
            btn.addEventListener("click", function() {
                const key = btn.getAttribute("data-service");
                if (draft.services.includes(key)) {
                    draft.services = draft.services.filter(function(s) { return s !== key; });
                } else {
                    draft.services.push(key);
                }
                syncServiceButtons();
                const sErr = document.getElementById("services-error");
                if (sErr && draft.services.length) sErr.hidden = true;
            });
        });
        syncServiceButtons();

        function buildWorkplaceForm(key) {
            const d = draft.serviceSetup[key];
            const title = key === "siwes" ? "SIWES / Industrial Training Schedule" : "SWEP Programme Schedule";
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
                '<div class="field"><label class="field-label" for="' + key + '-org">Organization name</label><input class="input" id="' + key + '-org" type="text" value="' + esc(d.orgName) + '" placeholder="e.g. Lagos Power Services" required /><span class="field-error" data-error-for="' + key + '-org" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-unit">Assigned department or unit</label><input class="input" id="' + key + '-unit" type="text" value="' + esc(d.unit) + '" placeholder="e.g. Maintenance & Operations" required /><span class="field-error" data-error-for="' + key + '-unit" hidden></span></div>' +
                "</div>" +
                '<div class="field"><label class="field-label" for="' + key + '-addr">Organization address</label><input class="input" id="' + key + '-addr" type="text" value="' + esc(d.orgAddress) + '" placeholder="Street, city, state" required /><span class="field-error" data-error-for="' + key + '-addr" hidden></span></div>' +
                '<div class="field"><label class="field-label" for="' + key + '-sup">Workplace supervisor <span class="field-hint">(optional)</span></label><input class="input" id="' + key + '-sup" type="text" value="' + esc(d.supervisor) + '" placeholder="Name if assigned" /></div>' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="' + key + '-start">Resumption date</label><input class="input" id="' + key + '-start" type="date" value="' + esc(d.startDate) + '" required /><span class="field-error" data-error-for="' + key + '-start" hidden></span></div>' +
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
            let html = "";
            if (draft.services.includes("siwes")) html += buildWorkplaceForm("siwes");
            if (draft.services.includes("swep")) html += buildWorkplaceForm("swep");
            if (draft.services.includes("projects")) {
                html +=
                    '<div class="setup-block">' +
                    '<div class="setup-block-head"><span class="setup-block-title">Project Collaboration</span><span class="field-hint">No workplace info needed</span></div>' +
                    '<p style="font-size: 0.9rem; color: var(--ink-body);">After creating your account and signing in, you can immediately create projects, invite teammates, and track shared tasks.</p></div>';
            }
            setupContainer.innerHTML = html;

            setupContainer.querySelectorAll("[data-day-toggle]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const parts = btn.getAttribute("data-day-toggle").split(":");
                    const svc = parts[0];
                    const day = parts[1];
                    const arr = draft.serviceSetup[svc].workingDays;
                    const idx = arr.indexOf(day);
                    if (idx >= 0) arr.splice(idx, 1);
                    else arr.push(day);
                    // Keep chronological Monday–Sunday order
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
            ["siwes", "swep"].forEach(function(key) {
                if (!draft.services.includes(key)) return;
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
            });
        }

        function renderSummary() {
            let html =
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Account</span><button class="auth-link-btn" type="button" data-edit-step="1">Edit</button></div>' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Full name</span><span class="summary-value">' + esc(draft.account.fullName) + "</span></div>" +
                '<div><span class="summary-label">Email</span><span class="summary-value">' + esc(draft.account.email) + "</span></div>" +
                '<div><span class="summary-label">Username</span><span class="summary-value">' + esc(draft.account.username) + "</span></div>" +
                "</div></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Academic profile</span><button class="auth-link-btn" type="button" data-edit-step="2">Edit</button></div>' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Institution</span><span class="summary-value">' + esc(draft.academic.institution) + "</span></div>" +
                '<div><span class="summary-label">Type</span><span class="summary-value">' + esc(draft.academic.institutionType) + "</span></div>" +
                '<div><span class="summary-label">Department</span><span class="summary-value">' + esc(draft.academic.department) + "</span></div>" +
                '<div><span class="summary-label">Level</span><span class="summary-value">' + esc(draft.academic.level) + "</span></div>" +
                '<div><span class="summary-label">Student ID</span><span class="summary-value mono">' + esc(draft.academic.matricId) + "</span></div>" +
                "</div></div>" +
                '<div class="summary-section">' +
                '<div class="summary-section-head"><span class="summary-section-title">Selected services</span><button class="auth-link-btn" type="button" data-edit-step="3">Edit</button></div>' +
                '<p class="summary-value">' + esc(draft.services.map(function(s) { return SERVICE_META[s].label; }).join(" · ")) + "</p></div>";

            ["siwes", "swep"].forEach(function(key) {
                if (!draft.services.includes(key)) return;
                const s = draft.serviceSetup[key];
                html +=
                    '<div class="summary-section">' +
                    '<div class="summary-section-head"><span class="summary-section-title">' + esc(SERVICE_META[key].short) + ' placement & schedule</span><button class="auth-link-btn" type="button" data-edit-step="4">Edit</button></div>' +
                    '<div class="summary-rows">' +
                    '<div><span class="summary-label">Organization</span><span class="summary-value">' + esc(s.orgName) + "</span></div>" +
                    '<div><span class="summary-label">Department / unit</span><span class="summary-value">' + esc(s.unit) + "</span></div>" +
                    '<div><span class="summary-label">Working days</span><span class="summary-value">' + esc(s.workingDays.join(", ")) + "</span></div>" +
                    '<div><span class="summary-label">Daily hours</span><span class="summary-value">' + esc(s.startTime) + " – " + esc(s.endTime) + "</span></div>" +
                    '<div><span class="summary-label">Dates</span><span class="summary-value">' + esc(formatDate(s.startDate)) + " – " + esc(formatDate(s.endDate)) + "</span></div>" +
                    "</div></div>";
            });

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
            if (target > draft.maxReached && target <= 4) draft.maxReached = target;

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
                    // Trigger horizontal slide reflow
                    void sec.offsetWidth;
                    sec.classList.add(direction === "next" ? "slide-in-next" : "slide-in-prev");
                } else {
                    sec.hidden = true;
                }
            });

            stepButtons.forEach(function(btn) {
                const idx = Number(btn.getAttribute("data-step-nav"));
                btn.classList.toggle("is-active", idx === target);
                btn.classList.toggle("is-complete", idx < target || target >= 5);
                btn.disabled = idx > draft.maxReached || target === 6;
                if (idx === target) btn.setAttribute("aria-current", "step");
                else btn.removeAttribute("aria-current");
            });

            if (target === 6) {
                stepper.hidden = true;
                actionsBar.hidden = true;
                footerNote.hidden = true;
            } else {
                stepper.hidden = false;
                actionsBar.hidden = false;
                footerNote.hidden = false;
                backBtn.hidden = target === 1;
                nextBtn.hidden = target === 5;
                finishBtn.hidden = target !== 5;
                nextBtn.textContent = target === 4 ? "Review details" : "Continue";
            }
        }

        function validate(step) {
            clearErrors();
            let ok = true;
            if (step === 1) {
                draft.account.fullName = document.getElementById("reg-fullname").value.trim();
                draft.account.email = document.getElementById("reg-email").value.trim();
                draft.account.username = document.getElementById("reg-username").value.trim();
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
                if (!/^[a-zA-Z0-9._-]{3,24}$/.test(draft.account.username)) {
                    setError("reg-username", "Use 3–24 letters, numbers, dots, or underscores.");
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
                draft.academic.institution = document.getElementById("reg-institution").value.trim();
                draft.academic.institutionType = document.getElementById("reg-inst-type").value;
                draft.academic.department = document.getElementById("reg-department").value.trim();
                draft.academic.level = document.getElementById("reg-level").value;
                draft.academic.matricId = document.getElementById("reg-matric").value.trim();

                if (!draft.academic.institution) {
                    setError("reg-institution", "Please select or type your institution.");
                    ok = false;
                }
                if (!draft.academic.institutionType) {
                    setError("reg-inst-type", "Choose your institution type.");
                    ok = false;
                }
                if (!draft.academic.department) {
                    setError("reg-department", "Enter your department.");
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
            if (step === 3 && !draft.services.length) {
                const sErr = document.getElementById("services-error");
                sErr.textContent = "Please select at least one service to continue.";
                sErr.hidden = false;
                ok = false;
            }
            if (step === 4) {
                captureSetup();
                ["siwes", "swep"].forEach(function(k) {
                    if (!draft.services.includes(k)) return;
                    const s = draft.serviceSetup[k];
                    if (!s.orgName) {
                        setError(k + "-org", "Organization name is required.");
                        ok = false;
                    }
                    if (!s.unit) {
                        setError(k + "-unit", "Assigned department or unit is required.");
                        ok = false;
                    }
                    if (!s.orgAddress) {
                        setError(k + "-addr", "Organization address is required.");
                        ok = false;
                    }
                    if (!s.startDate) {
                        setError(k + "-start", "Select a resumption date.");
                        ok = false;
                    }
                    if (!s.endDate) {
                        setError(k + "-end", "Select an expected completion date.");
                        ok = false;
                    } else if (s.startDate && s.endDate < s.startDate) {
                        setError(k + "-end", "Completion date must be after resumption date.");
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
                });
            }
            if (!ok) {
                alertBox.textContent = "Please complete the highlighted fields before continuing.";
                alertBox.hidden = false;
            }
            return ok;
        }

        stepButtons.forEach(function(btn) {
            btn.addEventListener("click", function() {
                if (draft.step === 4) captureSetup();
                const target = Number(btn.getAttribute("data-step-nav"));
                if (target <= draft.maxReached && draft.step !== 6) goToStep(target);
            });
        });

        backBtn.addEventListener("click", function() {
            if (draft.step === 4) captureSetup();
            if (draft.step > 1) goToStep(draft.step - 1);
        });

        nextBtn.addEventListener("click", function() {
            if (!validate(draft.step)) return;
            goToStep(draft.step + 1);
        });

        finishBtn.addEventListener("click", async function() {
            if (regAlertBox) regAlertBox.hidden = true;
            if (!draft.services.length) {
                goToStep(3);
                const sErr = document.getElementById("services-error");
                if (sErr) {
                    sErr.textContent = "Please select at least one service before creating your account.";
                    sErr.hidden = false;
                }
                return;
            }

            if (!auth || !auth.isSupabaseConfigured()) {
                if (regAlertBox) {
                    regAlertBox.textContent =
                        "Supabase Auth is not configured yet. Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to create real accounts.";
                    regAlertBox.hidden = false;
                }
                toast("Configure Supabase Auth first.", "error");
                return;
            }

            window.KOLEVO_UI.setButtonLoading(finishBtn, true);

            const savedLocalProfile = {
                account: {
                    fullName: draft.account.fullName,
                    email: draft.account.email,
                    username: draft.account.username,
                    createdAt: todayIso(),
                },
                academic: Object.assign({}, draft.academic),
                services: draft.services.slice(),
                serviceSetup: {
                    siwes: Object.assign({}, draft.serviceSetup.siwes, { workingDays: draft.serviceSetup.siwes.workingDays.slice() }),
                    swep: Object.assign({}, draft.serviceSetup.swep, { workingDays: draft.serviceSetup.swep.workingDays.slice() }),
                },
                settings: {
                    reminderDigest: true,
                    reminderLeadDays: "2",
                    notifyEmail: true,
                    notifyWeeklySummary: true,
                    notifyProjectUpdates: true,
                },
                isSample: false,
                data: createEmptyWorkspaceData(),
            };

            try {
                const res = await auth.signUp({
                    fullName: draft.account.fullName,
                    email: draft.account.email,
                    username: draft.account.username,
                    password: draft.account.password,
                    metadata: {
                        academic: savedLocalProfile.academic,
                        services: savedLocalProfile.services,
                        serviceSetup: savedLocalProfile.serviceSetup,
                    },
                });

                registeredEmail = draft.account.email;
                // Save non-sensitive academic/service onboarding preferences locally (NO password stored!)
                writeState(savedLocalProfile);

                const msg = document.getElementById("account-created-msg");
                if (res.requiresVerification) {
                    setSessionActive(false, true);
                    if (createdHeading) createdHeading.textContent = "Verify your email";
                    if (msg) {
                        msg.textContent =
                            "We sent a verification email to " +
                            draft.account.email +
                            ". Click the link in that email—or enter the 6-digit code below if included—to activate your account.";
                    }
                    if (verifyWrap) verifyWrap.hidden = false;
                    if (continueLoginBtn) continueLoginBtn.hidden = false;
                    goToStep(6);
                } else if (res.status === "complete") {
                    try {
                        await auth.syncProfile({
                            full_name: savedLocalProfile.account.fullName,
                            username: savedLocalProfile.account.username,
                            institution: savedLocalProfile.academic.institution,
                            institution_type: savedLocalProfile.academic.institutionType,
                            department: savedLocalProfile.academic.department,
                            level: savedLocalProfile.academic.level,
                            matric_id: savedLocalProfile.academic.matricId,
                            services: savedLocalProfile.services,
                            service_setup: savedLocalProfile.serviceSetup,
                            settings: savedLocalProfile.settings,
                        });
                    } catch (_syncErr) {
                        // Dashboard bootstrap retries profile sync if server is momentarily unavailable.
                    }
                    setSessionActive(false, true);
                    if (createdHeading) createdHeading.textContent = "Account created";
                    if (msg) {
                        msg.textContent =
                            "Account created for " +
                            draft.account.email +
                            ". Opening your workspace.";
                    }
                    if (verifyWrap) verifyWrap.hidden = true;
                    if (continueLoginBtn) {
                        continueLoginBtn.href = "./app.html";
                        continueLoginBtn.textContent = "Open workspace";
                        continueLoginBtn.hidden = false;
                    }
                    goToStep(6);
                } else {
                    if (regAlertBox) {
                        regAlertBox.textContent =
                            "Registration needs additional details (" +
                            res.status +
                            "). Check your Supabase Auth configuration.";
                        regAlertBox.hidden = false;
                    }
                }
            } catch (err) {
                if (regAlertBox) {
                    regAlertBox.textContent = auth.formatAuthError(err);
                    regAlertBox.hidden = false;
                }
            } finally {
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
            return {
                full_name: curState.account && curState.account.fullName ? curState.account.fullName : "",
                username: curState.account && curState.account.username ? curState.account.username : "",
                institution: curState.academic && curState.academic.institution ? curState.academic.institution : "",
                institution_type: curState.academic && curState.academic.institutionType ? curState.academic.institutionType : "",
                department: curState.academic && curState.academic.department ? curState.academic.department : "",
                level: curState.academic && curState.academic.level ? curState.academic.level : "",
                matric_id: curState.academic && curState.academic.matricId ? curState.academic.matricId : "",
                services: Array.isArray(curState.services) && curState.services.length ? curState.services.slice() : ["siwes"],
                service_setup: curState.serviceSetup && typeof curState.serviceSetup === "object" ? curState.serviceSetup : {},
                settings: curState.settings && typeof curState.settings === "object" ? curState.settings : {},
            };
        }

        async function syncProfileToServer(silent) {
            if (!auth || !authUser || !state || state.isSample) return null;
            try {
                return await auth.syncProfile(buildProfileSyncPayload(state));
            } catch (err) {
                if (!silent) toast(auth.formatAuthError(err), "error");
                return null;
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
                if (!localMatchesUser) {
                    const meta = authUser.metadata || {};
                    state = {
                        account: {
                            userId: authUser.id,
                            fullName: authUser.fullName,
                            email: authUser.email,
                            username: authUser.username,
                            avatarDataUrl: "",
                            createdAt: authUser.createdAt ? String(authUser.createdAt).slice(0, 10) : todayIso(),
                        },
                        academic: meta.academic && typeof meta.academic === "object" ?
                            meta.academic : { institution: "", institutionType: "", department: "", level: "", matricId: "" },
                        services: Array.isArray(meta.services) && meta.services.length ? meta.services.slice() : ["siwes"],
                        serviceSetup: meta.serviceSetup && typeof meta.serviceSetup === "object" ?
                            meta.serviceSetup : { siwes: { workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] }, swep: { workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] } },
                        settings: {
                            reminderDigest: true,
                            reminderLeadDays: "2",
                            notifyEmail: true,
                            notifyWeeklySummary: true,
                            notifyProjectUpdates: true,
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
                    });
                }

                // Load authoritative profile from Supabase (preserves existing records & settings)
                try {
                    const serverProfile = await auth.fetchProfile();
                    if (serverProfile && typeof serverProfile === "object") {
                        state.account = Object.assign({}, state.account, {
                            userId: serverProfile.user_id || authUser.id,
                            fullName: serverProfile.full_name || state.account.fullName || authUser.fullName,
                            email: serverProfile.email || authUser.email || state.account.email || "",
                            username: serverProfile.username || state.account.username || authUser.username || "",
                            createdAt: serverProfile.created_at ?
                                String(serverProfile.created_at).slice(0, 10) : state.account.createdAt || todayIso(),
                        });
                        state.academic = Object.assign({}, state.academic, {
                            institution: serverProfile.institution || state.academic.institution || "",
                            institutionType: serverProfile.institution_type || state.academic.institutionType || "",
                            department: serverProfile.department || state.academic.department || "",
                            level: serverProfile.level || state.academic.level || "",
                            matricId: serverProfile.matric_id || state.academic.matricId || "",
                        });
                        if (Array.isArray(serverProfile.services) && serverProfile.services.length) {
                            state.services = serverProfile.services.slice();
                        }
                        if (serverProfile.service_setup && typeof serverProfile.service_setup === "object" && Object.keys(serverProfile.service_setup).length) {
                            state.serviceSetup = serverProfile.service_setup;
                        }
                        if (serverProfile.settings && typeof serverProfile.settings === "object" && Object.keys(serverProfile.settings).length) {
                            state.settings = Object.assign({}, state.settings, serverProfile.settings);
                        }
                        // If onboarding captured academic details before email verification, sync them up once
                        if (!serverProfile.institution && state.academic && state.academic.institution) {
                            await syncProfileToServer(true);
                        }
                    } else {
                        await syncProfileToServer(true);
                    }
                } catch (_profileErr) {
                    // Keep workspace accessible even if server profile endpoint is temporarily unreachable.
                }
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
            const safeAuthPhoto = authUser && authUser.imageUrl && auth ? auth.sanitizeImageUrl(authUser.imageUrl) : "";
            const photoUrl = state.account.avatarDataUrl || safeAuthPhoto;
            if (photoUrl) {
                avatarEl.textContent = "";
                const img = document.createElement("img");
                img.src = photoUrl;
                img.alt = name + " avatar";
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
            const services = Array.isArray(state.services) ? state.services : [];
            const activeGroups = [];

            if (services.includes("siwes")) {
                activeGroups.push({
                    id: "siwes",
                    label: "SIWES",
                    accent: "siwes",
                    items: [
                        { view: "siwes-overview", label: "SIWES Overview", icon: ICONS.grid, accent: "siwes" },
                        { view: "siwes-logbook", label: "Logbook", icon: ICONS.book, accent: "siwes" },
                        { view: "siwes-daily", label: "Quick Daily Record", icon: ICONS.calendar, accent: "siwes" },
                        { view: "siwes-evidence", label: "Evidence", icon: ICONS.image, accent: "siwes" },
                        { view: "siwes-reports", label: "Reports", icon: ICONS.file, accent: "siwes" },
                        { view: "siwes-reminders", label: "Reminders", icon: ICONS.bell, accent: "siwes" },
                    ],
                });
            }

            if (services.includes("swep")) {
                activeGroups.push({
                    id: "swep",
                    label: "SWEP",
                    accent: "swep",
                    items: [
                        { view: "swep-overview", label: "SWEP Overview", icon: ICONS.grid, accent: "swep" },
                        { view: "swep-records", label: "Programme Records", icon: ICONS.wrench, accent: "swep" },
                        { view: "swep-activities", label: "Activities", icon: ICONS.calendar, accent: "swep" },
                        { view: "swep-evidence", label: "Evidence", icon: ICONS.image, accent: "swep" },
                        { view: "swep-reports", label: "Reports", icon: ICONS.file, accent: "swep" },
                        { view: "swep-reminders", label: "Reminders", icon: ICONS.bell, accent: "swep" },
                    ],
                });
            }

            if (services.includes("projects")) {
                const unreadTotal = getTotalUnreadRooms();
                activeGroups.push({
                    id: "projects",
                    label: "Project Collaboration",
                    accent: "projects",
                    items: [
                        { view: "projects-overview", label: "Project Overview", icon: ICONS.grid, accent: "projects" },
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
            const dashActive = currentView === "dashboard";
            let html =
                '<div class="sidebar-group">' +
                '<p class="sidebar-section-heading">General</p>' +
                '<button class="sidebar-link' + (dashActive ? " is-active" : "") + '" type="button" data-view="dashboard" data-accent=""' + (dashActive ? ' aria-current="page"' : "") + ">" +
                ICONS.home + "<span>Dashboard</span></button></div>";

            const activeGroups = buildNavGroups();
            if (activeGroups.length) {
                html += '<div class="sidebar-group"><p class="sidebar-section-heading">Active Services</p>';
                activeGroups.forEach(function(g) {
                    const containsCurrent = g.items.some(function(it) { return it.view === currentView; });
                    if (containsCurrent) expandedNavGroups.add(g.id);
                    const isOpen = expandedNavGroups.has(g.id);
                    html +=
                        '<div class="sidebar-service-group' + (isOpen ? " is-expanded" : "") + '" data-svc-group="' + g.id + '">' +
                        '<button class="sidebar-service-toggle" type="button" data-toggle-group="' + g.id + '" aria-expanded="' + String(isOpen) + '" aria-controls="svc-nav-' + g.id + '">' +
                        '<span class="sidebar-service-toggle-left"><span class="sidebar-service-dot sidebar-service-dot--' + g.accent + '" aria-hidden="true"></span><span>' + esc(g.label) + "</span></span>" +
                        ICONS.chevronRight +
                        "</button>" +
                        '<div class="sidebar-service-items-wrap" id="svc-nav-' + g.id + '"><div class="sidebar-service-items">';
                    g.items.forEach(function(it) {
                        const active = it.view === currentView;
                        html +=
                            '<button class="sidebar-link' + (active ? " is-active" : "") + '" type="button" data-view="' + it.view + '" data-accent="' + it.accent + '"' + (active ? ' aria-current="page"' : "") + ">" +
                            it.icon + "<span>" + esc(it.label) + "</span>" +
                            (it.badge ? '<span class="sidebar-link-badge" aria-label="' + it.badge + ' unread">' + it.badge + "</span>" : "") +
                            "</button>";
                    });
                    html += "</div></div></div>";
                });
                html += "</div>";
            }

            sidebarNav.innerHTML = html;
            sidebarNav.querySelectorAll("[data-toggle-group]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const gid = btn.getAttribute("data-toggle-group");
                    const wrap = sidebarNav.querySelector('[data-svc-group="' + gid + '"]');
                    const willOpen = !expandedNavGroups.has(gid);
                    if (willOpen) expandedNavGroups.add(gid);
                    else expandedNavGroups.delete(gid);
                    if (wrap) wrap.classList.toggle("is-expanded", willOpen);
                    btn.setAttribute("aria-expanded", String(willOpen));
                });
            });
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
            currentView = isViewAllowed(view) ? view : "dashboard";
            searchFilter = "";
            if (currentView !== "siwes-daily") {
                showDailyForm = false;
                editingDailyId = null;
            }
            if (currentView !== "siwes-logbook") {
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
           Real Browser Voice Recorder Component (MediaRecorder + IndexedDB)
           ---------------------------------------------------------------------- */
        function mountVoiceRecorder(container, serviceKey, options) {
            const opts = options || {};
            const supported = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

            container.innerHTML =
                '<div class="recorder-bar">' +
                '<div class="recorder-info">' +
                '<span class="recorder-title">Record audio voice note</span>' +
                '<span class="recorder-status" data-rec-status>' +
                (supported ?
                    "Ready · Recorded audio is stored locally in this browser." :
                    "Microphone recording is unavailable in this browser.") +
                "</span>" +
                "</div>" +
                '<div class="recorder-controls">' +
                '<span class="recorder-timer" data-rec-timer>00:00</span>' +
                '<button class="btn btn-primary btn-sm" type="button" data-rec-start' + (supported ? "" : " disabled") + ">Record</button>" +
                '<button class="btn btn-secondary btn-sm" type="button" data-rec-pause hidden>Pause</button>' +
                '<button class="btn btn-coral btn-sm" type="button" data-rec-stop hidden>Save draft</button>' +
                "</div></div>";

            const statusEl = container.querySelector("[data-rec-status]");
            const timerEl = container.querySelector("[data-rec-timer]");
            const startBtn = container.querySelector("[data-rec-start]");
            const pauseBtn = container.querySelector("[data-rec-pause]");
            const stopBtn = container.querySelector("[data-rec-stop]");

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
                timerEl.textContent = "00:00";
                startBtn.hidden = false;
                pauseBtn.hidden = true;
                stopBtn.hidden = true;
                pauseBtn.textContent = "Pause";
                if (msg) statusEl.textContent = msg;
                activeRecorder = null;
            }

            startBtn.addEventListener("click", function() {
                if (!supported) {
                    statusEl.textContent = "Audio recording is not supported in this browser.";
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
                            const blob = new Blob(chunks, { type: mediaRecorder && mediaRecorder.mimeType ? mediaRecorder.mimeType : "audio/webm" });
                            resetUi("Saving recording locally...");

                            if (!blob.size) {
                                statusEl.textContent = "Recording contained no audio data and was not saved.";
                                return;
                            }

                            const id = uid("vn");
                            AudioStore.saveBlob(id, blob)
                                .then(function() {
                                    const defaultTitle = (opts.defaultPrefix || "Voice note") + " · " + formatDate(todayIso());
                                    const entry = {
                                        id: id,
                                        title: defaultTitle,
                                        durationSec: durationSec,
                                        date: todayIso(),
                                        status: "Draft",
                                        hasAudioBlob: true,
                                        notes: "",
                                    };
                                    state.data[serviceKey].voiceNotes.unshift(entry);
                                    writeState(state);
                                    statusEl.textContent = "Saved draft (" + formatDuration(durationSec) + ") locally.";
                                    toast("Voice note saved as draft.", "success");
                                    if (typeof opts.onSaved === "function") opts.onSaved(entry);
                                })
                                .catch(function(err) {
                                    statusEl.textContent = "Could not store recording: " + (err.message || "browser storage limit reached.");
                                    toast("Recording could not be saved locally.", "error");
                                });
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
                        const msg = err && err.name === "NotAllowedError" ?
                            "Microphone permission was denied. Allow microphone access in your browser settings to record audio." :
                            "Microphone is unavailable right now. Check your device permissions and try again.";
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
            return (
                '<div class="audio-card" data-audio-card="' + vn.id + '">' +
                '<button class="audio-play-btn" type="button" data-play-vn="' + vn.id + '" aria-label="Play ' + esc(vn.title) + '"' + (vn.hasAudioBlob ? "" : " disabled") + ">" +
                ICONS.play +
                "</button>" +
                '<div class="audio-body">' +
                '<div class="audio-head">' +
                '<span class="audio-title">' + esc(vn.title) + "</span>" +
                '<span class="meta-line"><span>' + esc(vn.status || "Draft") + '</span><span class="meta-sep">·</span><span>' + esc(formatDate(vn.date)) + "</span></span>" +
                "</div>" +
                (vn.hasAudioBlob ?
                    '<div class="audio-scrubber-row">' +
                    '<input class="audio-seek" type="range" min="0" max="' + Math.max(1, vn.durationSec || 1) + '" value="0" step="0.1" data-seek-vn="' + vn.id + '" aria-label="Seek audio position" />' +
                    '<span class="audio-time" data-time-vn="' + vn.id + '">00:00 / ' + formatDuration(vn.durationSec) + "</span>" +
                    "</div>" :
                    '<p class="field-hint">' + esc(vn.notes || "Sample note — no local audio recorded yet.") + "</p>") +
                '<div class="audio-actions">' +
                '<button class="inline-action" type="button" data-rename-vn="' + vn.id + '">Rename</button>' +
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

                    AudioStore.getBlob(id).then(function(blob) {
                        if (!blob) {
                            toast("Audio file is no longer available in local browser storage.", "error");
                            return;
                        }
                        const url = URL.createObjectURL(blob);
                        activeObjectUrls.push(url);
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
                        toast("Could not load recording from browser storage.", "error");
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
                    wrap.querySelector("#rn-form").addEventListener("submit", function(e) {
                        e.preventDefault();
                        vn.title = wrap.querySelector("#rn-input").value.trim() || vn.title;
                        modal.close();
                        writeState(state);
                        if (typeof options.onChanged === "function") options.onChanged();
                        else renderView();
                        toast("Recording renamed.", "success");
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
                    confirmAction("Delete voice note?", 'This will permanently delete "' + vn.title + '" from this browser and detach it from linked entries.', "Delete", function() {
                        if (activeAudioEl && activeAudioEl.dataset && activeAudioEl.dataset.vnId === id) {
                            try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                            activeAudioEl = null;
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
                        if (typeof options.onChanged === "function") options.onChanged();
                        else renderView();
                        toast("Voice note deleted.");
                    });
                });
            });
        }

        /* ----------------------------------------------------------------------
           1. General DASHBOARD (Distinct from individual service overviews!)
           ---------------------------------------------------------------------- */
        function renderDashboard() {
            setCrumb(null, "Dashboard");
            const hasSiwes = state.services.includes("siwes");
            setQuickAction(hasSiwes ? "Quick Daily Record" : null, hasSiwes ? function() {
                editingDailyId = null;
                draftAttachments = [];
                draftVoiceIds = [];
                showDailyForm = false;
                navigate("siwes-daily");
            } : null);

            const firstName = (state.account.fullName || "Student").trim().split(/\s+/)[0];
            const showReminders = !state.settings || state.settings.reminderDigest !== false;
            const upcomingReminders = [];
            if (state.services.includes("siwes")) {
                state.data.siwes.reminders.filter(function(r) { return !r.done; }).forEach(function(r) {
                    upcomingReminders.push({ service: "SIWES", title: r.title, due: r.due, go: "siwes-reminders" });
                });
            }
            if (state.services.includes("swep")) {
                state.data.swep.reminders.filter(function(r) { return !r.done; }).forEach(function(r) {
                    upcomingReminders.push({ service: "SWEP", title: r.title, due: r.due, go: "swep-reminders" });
                });
            }
            upcomingReminders.sort(function(a, b) { return String(a.due).localeCompare(String(b.due)); });

            // Calculate overall completion progress across active services
            let totalItems = 0;
            let doneItems = 0;
            if (state.services.includes("siwes")) {
                totalItems += state.data.siwes.logbook.length + state.data.siwes.dailyRecords.length;
                doneItems += state.data.siwes.logbook.filter(function(x) { return x.status === "Completed"; }).length +
                    state.data.siwes.dailyRecords.filter(function(x) { return x.status === "Completed"; }).length;
            }
            if (state.services.includes("swep")) {
                totalItems += state.data.swep.programmeRecords.length + state.data.swep.activities.length;
                doneItems += state.data.swep.programmeRecords.filter(function(x) { return x.status === "Completed"; }).length +
                    state.data.swep.activities.filter(function(x) { return x.status === "Completed"; }).length;
            }
            if (state.services.includes("projects")) {
                totalItems += state.data.projects.tasks.length;
                doneItems += state.data.projects.tasks.filter(function(t) { return t.status === "Done"; }).length;
            }
            const overallPct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

            const recentActivity = [];
            if (state.services.includes("siwes")) {
                state.data.siwes.dailyRecords.slice(0, 2).forEach(function(r) {
                    recentActivity.push({ service: "SIWES", title: r.title, meta: formatDate(r.date) + " · " + (r.entryType === "quick" ? "Quick record" : "Daily record"), go: "siwes-daily" });
                });
            }
            if (state.services.includes("swep")) {
                state.data.swep.activities.slice(0, 2).forEach(function(a) {
                    recentActivity.push({ service: "SWEP", title: a.title, meta: formatDate(a.date) + " · Activity", go: "swep-activities" });
                });
            }
            if (state.services.includes("projects")) {
                state.data.projects.tasks.slice(0, 2).forEach(function(t) {
                    recentActivity.push({ service: "Project Collaboration", title: t.title, meta: t.status + " · Task", go: "projects-tasks" });
                });
            }

            let serviceCardsHtml = "";
            if (state.services.includes("siwes")) {
                const wCount = state.data.siwes.logbook.length;
                const dCount = state.data.siwes.dailyRecords.length;
                serviceCardsHtml +=
                    '<div class="workflow-banner workflow-banner--blue">' +
                    '<div style="display: flex; align-items: center; gap: 0.6rem;"><span class="panel-icon panel-icon--blue">' + ICONS.book + '</span><span style="font-size: 0.78rem; font-weight: 700; color: var(--blue-700);">SIWES</span></div>' +
                    '<h3 style="font-size: 1.15rem;">' + wCount + " weekly " + (wCount === 1 ? "log" : "logs") + " · " + dCount + " daily " + (dCount === 1 ? "record" : "records") + "</h3>" +
                    '<p style="font-size: 0.85rem; color: var(--ink-body);">Track your industrial training progress, daily activity records, and weekly logbook entries.</p>' +
                    '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;"><button class="btn btn-accent btn-sm" type="button" data-go="siwes-daily">Quick Daily Record</button><button class="btn btn-secondary btn-sm" type="button" data-go="siwes-overview">SIWES Overview</button></div>' +
                    "</div>";
            }
            if (state.services.includes("swep")) {
                serviceCardsHtml +=
                    '<div class="workflow-banner workflow-banner--mint">' +
                    '<div style="display: flex; align-items: center; gap: 0.6rem;"><span class="panel-icon panel-icon--mint">' + ICONS.wrench + '</span><span style="font-size: 0.78rem; font-weight: 700; color: var(--mint-700);">SWEP</span></div>' +
                    '<h3 style="font-size: 1.15rem;">' + state.data.swep.programmeRecords.length + " stations · " + state.data.swep.activities.length + " activities</h3>" +
                    '<p style="font-size: 0.85rem; color: var(--ink-body);">Track workshop rotations, schedules, practical entries, and supporting notes.</p>' +
                    '<div><button class="btn btn-primary btn-sm" style="background: var(--mint-600);" type="button" data-go="swep-overview">SWEP Overview</button></div>' +
                    "</div>";
            }
            if (state.services.includes("projects")) {
                const openTasks = state.data.projects.tasks.filter(function(t) { return t.status !== "Done"; }).length;
                serviceCardsHtml +=
                    '<div class="workflow-banner workflow-banner--coral">' +
                    '<div style="display: flex; align-items: center; gap: 0.6rem;"><span class="panel-icon panel-icon--coral">' + ICONS.users + '</span><span style="font-size: 0.78rem; font-weight: 700; color: var(--coral-700);">Project Collaboration</span></div>' +
                    '<h3 style="font-size: 1.15rem;">' + state.data.projects.items.length + " projects · " + openTasks + " open tasks</h3>" +
                    '<p style="font-size: 0.85rem; color: var(--ink-body);">Coordinate deliverables, documents, meeting notes, and team updates.</p>' +
                    '<div><button class="btn btn-coral btn-sm" type="button" data-go="projects-overview">Project Overview</button></div>' +
                    "</div>";
            }

            const emptyWorkspace = !recentActivity.length && !upcomingReminders.length;

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--indigo"><div>' +
                '<span class="module-eyebrow">Student Workspace</span>' +
                '<h1 class="view-title">Welcome back, ' + esc(firstName) + ".</h1>" +
                '<p class="view-subtitle">' + esc(state.academic.institution || "Institution not set") + (state.academic.department ? " · " + esc(state.academic.department) : "") + (state.academic.level ? " · " + esc(state.academic.level) : "") + "</p>" +
                "</div>" +
                (emptyWorkspace ? '<div class="module-actions"><button class="btn btn-secondary btn-sm" type="button" id="dash-load-sample">Load sample entries</button></div>' : "") +
                "</div>" +
                '<div class="panel" style="margin-bottom: 1.25rem;"><div class="panel-body progress-summary-card">' +
                '<div class="progress-summary-top"><div><p class="field-label">Overall workspace progress</p><p class="field-hint">' + (totalItems ? doneItems + " of " + totalItems + " tracked items marked complete across your active services." : "Start adding daily records, logbook entries, or tasks to track your progress.") + '</p></div><span class="progress-summary-pct tabular">' + overallPct + '%</span></div>' +
                '<div class="progress-track"><div class="progress-fill progress-fill--blue" style="--progress:' + (overallPct / 100).toFixed(2) + '"></div></div>' +
                "</div></div>" +
                '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">' +
                serviceCardsHtml +
                "</div>" +
                '<div class="app-grid-2 app-grid-2--even">' +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Recent activity</h2></div>' +
                (recentActivity.length ?
                    '<div class="entry-list">' + recentActivity.map(function(a) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(a.title) + '</p><p class="field-hint">' + esc(a.service) + " · " + esc(a.meta) + '</p></div><button class="inline-action" type="button" data-go="' + a.go + '">Open</button></div>';
                    }).join("") + "</div>" :
                    '<div class="panel-body"><p class="field-hint">No activity recorded yet. Open any selected service above to add your first entry.</p></div>') +
                "</div>" +
                '<div class="panel"><div class="panel-head"><h2 class="panel-title">Upcoming reminders</h2>' + (showReminders ? "" : '<button class="inline-action" type="button" data-go="settings">Enable in Settings</button>') + "</div>" +
                (!showReminders ?
                    '<div class="panel-body"><p class="field-hint">Reminders on Dashboard are currently turned off in Settings.</p></div>' :
                    upcomingReminders.length ?
                    '<div class="entry-list">' + upcomingReminders.slice(0, 5).map(function(r) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(r.title) + '</p><p class="field-hint">' + esc(r.service) + " · Due " + esc(formatDate(r.due)) + '</p></div><button class="inline-action" type="button" data-go="' + r.go + '">View</button></div>';
                    }).join("") + "</div>" :
                    '<div class="panel-body"><p class="field-hint">No pending reminders across your active services.</p></div>') +
                "</div></div></div>";

            main.querySelectorAll("[data-go]").forEach(function(b) {
                b.addEventListener("click", function() { navigate(b.getAttribute("data-go")); });
            });
            const sampleBtn = document.getElementById("dash-load-sample");
            if (sampleBtn) {
                sampleBtn.addEventListener("click", function() {
                    state.data = createSampleWorkspaceData();
                    state.isSample = true;
                    saveAndRefresh();
                    toast("Sample entries loaded.", "success");
                });
            }
        }

        /* ----------------------------------------------------------------------
           2. Dedicated Service Overviews (SIWES / SWEP)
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

            const primaryCount = isSiwes ? state.data.siwes.logbook.length : state.data.swep.programmeRecords.length;
            const donePrimary = isSiwes ?
                state.data.siwes.logbook.filter(function(x) { return x.status === "Completed"; }).length :
                state.data.swep.programmeRecords.filter(function(x) { return x.status === "Completed"; }).length;
            const draftPrimary = primaryCount - donePrimary;
            const secondaryCount = isSiwes ? state.data.siwes.dailyRecords.length : state.data.swep.activities.length;
            const evidenceCount = state.data[key].evidence.length;
            const voiceCount = (state.data[key].voiceNotes || []).length;
            const openReminders = state.data[key].reminders.filter(function(r) { return !r.done; }).length;
            const pct = primaryCount ? Math.round((donePrimary / primaryCount) * 100) : 0;

            const recentRecords = isSiwes ?
                state.data.siwes.dailyRecords.slice().sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4) :
                state.data.swep.activities.slice().sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4);

            const recentWeeks = isSiwes ?
                state.data.siwes.logbook.slice().sort(function(a, b) { return (Number(b.week) || 0) - (Number(a.week) || 0); }).slice(0, 3) :
                state.data.swep.programmeRecords.slice(0, 3);

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header ' + (isSiwes ? "module-header--blue" : "module-header--mint") + '"><div>' +
                '<span class="module-eyebrow">' + esc(SERVICE_META[key].label) + '</span>' +
                '<h1 class="view-title">' + esc(label) + ' Overview</h1>' +
                '<p class="view-subtitle">' + (isSiwes ? "Track logbook progress, daily activity records, evidence, and upcoming SIWES actions." : "Track workshop progress, station records, practical activities, and SWEP report readiness.") + "</p>" +
                '</div><div class="module-actions">' +
                '<button class="btn btn-pdf btn-sm" type="button" id="ov-download-pdf">Download PDF</button>' +
                "</div></div>" +
                '<div class="kpi-grid">' +
                '<div class="kpi-card ' + (isSiwes ? "kpi-card--blue" : "kpi-card--mint") + '"><span class="kpi-label">' + (isSiwes ? "Logged weeks" : "Programme records") + '</span><span class="kpi-value tabular">' + primaryCount + '</span><span class="kpi-meta">' + donePrimary + " completed (" + pct + "%)</span></div>" +
                '<div class="kpi-card"><span class="kpi-label">' + (isSiwes ? "Daily records" : "Activities") + '</span><span class="kpi-value tabular">' + secondaryCount + '</span><span class="kpi-meta">Saved entries</span></div>' +
                '<div class="kpi-card"><span class="kpi-label">Evidence items</span><span class="kpi-value tabular">' + evidenceCount + '</span><span class="kpi-meta">Files &amp; photos</span></div>' +
                '<div class="kpi-card"><span class="kpi-label">Open reminders</span><span class="kpi-value tabular">' + openReminders + '</span><span class="kpi-meta">Upcoming tasks</span></div>' +
                "</div>" +
                '<div class="overview-focus-grid" style="margin-bottom: 1.25rem;">' +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + (isSiwes ? "Logbook activity &amp; progress" : "Programme progress") + '</h2><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open logbook" : "View records") + "</button></div>" +
                '<div class="panel-body" style="display: grid; gap: 1rem;">' +
                '<div><div class="preview-progress-top"><span>' + (isSiwes ? "Weekly completion" : "Station completion") + '</span><span class="tabular">' + pct + '%</span></div><div class="progress-track"><div class="progress-fill ' + (isSiwes ? "progress-fill--blue" : "progress-fill--mint") + '" style="--progress:' + (pct / 100).toFixed(2) + '"></div></div></div>' +
                '<div class="overview-status-list">' +
                '<div class="overview-status-item"><div><strong>' + donePrimary + " completed · " + draftPrimary + ' in draft</strong><br/><span>' + (isSiwes ? "Weekly logbook status" : "Workshop station status") + '</span></div><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">Open</button></div>' +
                '<div class="overview-status-item"><div><strong>' + voiceCount + ' voice recording' + (voiceCount === 1 ? "" : "s") + '</strong><br/><span>Saved locally with your entries</span></div><button class="inline-action" type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-activities") + '">Manage</button></div>' +
                (isSiwes ? (function() {
                    const aiStatus = getSiwesAiStatus();
                    return '<div class="overview-status-item"><div><strong>' + (aiStatus.active ? ("Free AI access · " + aiStatus.daysRemaining + " day" + (aiStatus.daysRemaining === 1 ? "" : "s") + " left") : "Free AI access ended") + '</strong><br/><span>' + (aiStatus.active ? "Planner, note expander, voice-to-log, diagrams &amp; report drafts" : "Manual logging, voice recording &amp; PDF export stay free") + '</span></div><button class="inline-action" type="button" data-go="siwes-logbook">Open</button></div>';
                })() : "") +
                "</div>" +
                (recentWeeks.length ?
                    '<div class="entry-list" style="border: 1px solid var(--border-hairline); border-radius: var(--radius-sm);">' + recentWeeks.map(function(w) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + (isSiwes ? ("Week " + w.week + " · " + esc(w.dateRange)) : esc(w.station || w.week || "Station record")) + '</p><p class="field-hint">' + esc(w.status || "Draft") + '</p></div></div>';
                    }).join("") + "</div>" :
                    '<p class="field-hint">' + (isSiwes ? "No weekly logbook entries yet. Start your first week from Logbook." : "No workshop station records yet. Add one above to track your rotation.") + "</p>") +
                "</div></div>" +
                '<div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + esc(label) + ' actions</h2></div>' +
                '<div class="panel-body" style="display: grid; gap: 0.65rem;">' +
                '<button class="btn ' + (isSiwes ? "btn-accent" : "btn-primary") + '" ' + (isSiwes ? "" : 'style="background: var(--mint-600);" ') + 'type="button" data-go="' + (isSiwes ? "siwes-daily" : "swep-activities") + '">' + (isSiwes ? "Add Quick Daily Record" : "Add Practical Activity") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + (isSiwes ? "siwes-logbook" : "swep-records") + '">' + (isSiwes ? "Open Weekly Logbook" : "Open Programme Records") + "</button>" +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-evidence">Manage Evidence</button>' +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-reports">Open Report Builder</button>' +
                '<button class="btn btn-secondary" type="button" data-go="' + key + '-reminders">View Reminders</button>' +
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
            const siwes = ensureSiwesMeta();
            const meta = siwes.aiMeta;
            const startParts = String(meta.trialStartedAt || todayIso()).split("-").map(Number);
            const todayParts = todayIso().split("-").map(Number);
            let elapsedDays = 0;
            if (startParts.length === 3 && todayParts.length === 3 && !startParts.some(isNaN)) {
                const startMs = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
                const todayMs = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]);
                elapsedDays = Math.max(0, Math.floor((todayMs - startMs) / 86400000));
            }
            const daysRemaining = Math.max(0, SIWES_TRIAL_DAYS - elapsedDays);
            const active = !meta.previewExpired && daysRemaining > 0;
            return {
                active: active,
                trialStartedAt: meta.trialStartedAt,
                elapsedDays: elapsedDays,
                daysRemaining: daysRemaining,
                previewExpired: Boolean(meta.previewExpired),
            };
        }

        function renderSiwesAiAccessBanner(idPrefix) {
            const st = getSiwesAiStatus();
            const pfx = idPrefix || "siwes-ai";
            if (st.active) {
                return (
                    '<div class="siwes-ai-bar" role="region" aria-label="SIWES AI free access status">' +
                    '<div class="siwes-ai-bar-main">' +
                    '<span class="siwes-ai-pill">Free AI Access</span>' +
                    '<span><strong>' + st.daysRemaining + ' of ' + SIWES_TRIAL_DAYS + ' days remaining</strong> · Preview state only (backend enforcement comes later). All planned SIWES AI assistants are unlocked during your first two weeks.</span>' +
                    '</div>' +
                    '<div class="siwes-ai-bar-actions">' +
                    '<button class="btn btn-secondary btn-sm" type="button" id="' + esc(pfx) + '-toggle-trial">Preview post-trial view</button>' +
                    '</div></div>'
                );
            }
            return (
                '<div class="siwes-ai-bar siwes-ai-bar--expired" role="region" aria-label="SIWES AI access status">' +
                '<div class="siwes-ai-bar-main">' +
                '<span class="siwes-ai-pill siwes-ai-pill--muted">Free AI Period Ended</span>' +
                '<span>SIWES AI assistance requires a package after the 2-week free period. Manual logbook entries, voice recordings, attachments, diagrams, and PDF exports remain fully free.</span>' +
                '</div>' +
                '<div class="siwes-ai-bar-actions">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="' + esc(pfx) + '-toggle-trial">Return to trial preview</button>' +
                '</div></div>'
            );
        }

        function bindSiwesAiAccessBanner(idPrefix, onChange) {
            const btn = document.getElementById((idPrefix || "siwes-ai") + "-toggle-trial");
            if (!btn) return;
            btn.addEventListener("click", function() {
                const siwes = ensureSiwesMeta();
                siwes.aiMeta.previewExpired = !siwes.aiMeta.previewExpired;
                writeState(state);
                if (typeof onChange === "function") onChange();
            });
        }

        function renderSiwesPackageAccessCard(featureName) {
            return (
                '<div class="siwes-package-gate" role="note">' +
                '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;">' +
                '<h3>SIWES AI Access Package</h3>' +
                '<span class="siwes-ai-pill siwes-ai-pill--warn">2-week free period ended</span>' +
                '</div>' +
                '<p>' + esc(featureName || "This AI-assisted tool") + ' is part of KOLEVO’s optional SIWES AI package after your first two weeks. Payment checkout and live access activation will be connected securely through the backend—no charges happen here.</p>' +
                '<ul class="siwes-package-list">' +
                '<li><strong>Always free without AI:</strong> manual daily records, weekly logbook entries, voice recording, file attachments, B&amp;W diagram templates, and PDF export.</li>' +
                '<li><strong>No credit system:</strong> simple time-based access with no credit balances, wallets, or per-prompt deductions.</li>' +
                '</ul>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">' +
                '<button class="btn btn-secondary btn-sm" type="button" data-siwes-trial-restore>Preview active 2-week access</button>' +
                '</div></div>'
            );
        }

        function bindSiwesTrialRestoreButtons(root, onChange) {
            root.querySelectorAll("[data-siwes-trial-restore]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const siwes = ensureSiwesMeta();
                    siwes.aiMeta.previewExpired = false;
                    writeState(state);
                    if (typeof onChange === "function") onChange();
                });
            });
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
                '<span class="siwes-ai-summary-left"><span>Voice-to-Log Assistance</span><span class="siwes-ai-pill ' + (st.active ? "siwes-ai-pill--draft" : "siwes-ai-pill--warn") + '">' + (st.active ? "Optional AI preview" : "Package required") + '</span></span>' +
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

        function renderSiwesLogbook() {
            setCrumb("SIWES", "Logbook");
            const setup = state.serviceSetup.siwes || {};
            const configuredDays = normalizeDays(setup.workingDays);

            setQuickAction(showLogbookForm ? "Back to logbook" : "New weekly entry", function() {
                if (showLogbookForm) {
                    showLogbookForm = false;
                    editingLogbookId = null;
                    renderSiwesLogbook();
                } else {
                    editingLogbookId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    showLogbookForm = true;
                    renderSiwesLogbook();
                }
            });

            if (showLogbookForm) {
                const existing = editingLogbookId ?
                    state.data.siwes.logbook.find(function(x) { return x.id === editingLogbookId; }) :
                    null;

                const nextWeekNum = existing ? existing.week : (state.data.siwes.logbook.reduce(function(m, x) { return Math.max(m, Number(x.week) || 0); }, 0) + 1);
                let weekStartIso = existing && existing.weekStart ?
                    existing.weekStart :
                    (setup.startDate ? getMondayIso(addDaysIso(setup.startDate, (nextWeekNum - 1) * 7)) : getMondayIso(todayIso()));

                // Seed per-day drafts from existing.dayEntries OR matching saved daily records by date
                const draftDayEntries = {};
                const draftDayVoices = {};
                configuredDays.forEach(function(dayName) {
                    const prev = existing && existing.dayEntries && existing.dayEntries[dayName];
                    draftDayEntries[dayName] = prev ? String(prev.text || "") : "";
                    draftDayVoices[dayName] = prev && Array.isArray(prev.voiceNoteIds) ? prev.voiceNoteIds.slice() : [];
                });

                // Helper to auto-fill missing day text from dailyRecords matching that week's exact dates
                function mergeMatchingDailyRecords(slots) {
                    slots.forEach(function(sl) {
                        if (!draftDayEntries[sl.day]) {
                            const dr = state.data.siwes.dailyRecords.find(function(d) { return d.date === sl.date; });
                            if (dr) {
                                draftDayEntries[sl.day] = [dr.title, dr.description].filter(Boolean).join(" — ");
                                if (Array.isArray(dr.voiceNoteIds) && dr.voiceNoteIds.length && !draftDayVoices[sl.day].length) {
                                    draftDayVoices[sl.day] = dr.voiceNoteIds.slice();
                                }
                            }
                        }
                    });
                }

                let currentSlots = computeWeekWorkingSlots(weekStartIso, configuredDays);
                if (!existing) mergeMatchingDailyRecords(currentSlots);

                const aiStatus = getSiwesAiStatus();
                const siwesMeta = ensureSiwesMeta();
                let draftDiagram = existing && existing.diagram && typeof existing.diagram === "object" ?
                    Object.assign({}, existing.diagram, { labels: Array.isArray(existing.diagram.labels) ? existing.diagram.labels.slice() : SIWES_DIAGRAM_TEMPLATES[existing.diagram.type || "flowchart"].defaultLabels.slice() }) : { enabled: false, includeInPdf: true, type: "flowchart", title: SIWES_DIAGRAM_TEMPLATES.flowchart.defaultTitle, caption: "", labels: SIWES_DIAGRAM_TEMPLATES.flowchart.defaultLabels.slice() };
                const linkedVoices = state.data.siwes.voiceNotes.filter(function(v) { return draftVoiceIds.includes(v.id); });

                main.innerHTML =
                    '<div class="view-stage">' +
                    '<div class="module-header module-header--blue"><div><span class="module-eyebrow">SIWES Logbook</span><h1 class="view-title">' + (existing ? "Edit Week " + existing.week : "New weekly logbook entry") + '</h1><p class="view-subtitle">Record activities for each of your configured working days, attach voice notes, and prepare your weekly summary.</p></div></div>' +
                    renderSiwesAiAccessBanner("lb-edit-ai") +
                    (!configuredDays.length ?
                        '<div class="notice notice--info" style="margin-bottom: 1.25rem;"><span>No working days are selected in Placement yet. Choose your actual working days so this weekly logbook shows the exact days you work.</span><button class="btn btn-secondary btn-sm" type="button" id="lb-go-placement" style="margin-left: auto;">Open Placement</button></div>' :
                        "") +
                    '<form class="editor-card" id="lb-full-form">' +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">1. Week schedule &amp; status</p>' +
                    '<div class="form-grid-3">' +
                    '<div class="field"><label class="field-label" for="lb-week">Week number</label><input class="input tabular" id="lb-week" type="number" min="1" value="' + esc(nextWeekNum) + '" required /></div>' +
                    '<div class="field"><label class="field-label" for="lb-week-start">Week start date (Monday)</label><input class="input" id="lb-week-start" type="date" value="' + esc(weekStartIso) + '" required /></div>' +
                    '<div class="field"><label class="field-label" for="lb-status">Status</label><select class="select" id="lb-status"><option value="Draft"' + (existing && existing.status === "Draft" ? " selected" : "") + '>Draft</option><option value="Completed"' + (existing && existing.status === "Completed" ? " selected" : "") + ">Completed</option></select></div>" +
                    "</div>" +
                    '<div class="field"><label class="field-label" for="lb-range">Calculated date range</label><input class="input" id="lb-range" type="text" value="' + esc(existing && existing.dateRange && !currentSlots.length ? existing.dateRange : formatWeekRangeLabel(currentSlots)) + '" placeholder="e.g. Mon 16 Mar – Thu 19 Mar 2026" required />' +
                    '<span class="field-hint">Showing ' + (configuredDays.length ? configuredDays.length + " configured working day(s): " + esc(configuredDays.join(", ")) : "no working days configured") + '.</span></div>' +
                    "</div>" +
                    '<div class="editor-section">' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;">' +
                    '<p class="editor-section-title">2. Daily working-day entries</p>' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem;">' +
                    '<label class="siwes-switch"><input type="checkbox" id="lb-edit-hw-toggle"' + (siwesMeta.handwritingFit ? " checked" : "") + ' /><span>Handwriting-fit (40–55 words)</span></label>' +
                    '<button class="btn btn-secondary btn-sm" type="button" id="lb-sync-days-btn">Pull matching Daily Records</button>' +
                    '</div></div>' +
                    '<div class="week-days-list" id="lb-days-container"></div>' +
                    '<div id="lb-missing-assistant" style="margin-top: 0.85rem;"></div>' +
                    "</div>" +
                    '<div class="editor-section">' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;">' +
                    '<p class="editor-section-title">3. Weekly summary &amp; notes</p>' +
                    '<button class="btn btn-secondary btn-sm" type="button" id="lb-gen-summary-btn">Generate summary from daily entries</button>' +
                    "</div>" +
                    '<details class="siwes-ai-details" style="margin-top: 0.4rem;">' +
                    '<summary class="siwes-ai-summary"><span class="siwes-ai-summary-left"><span>AI Weekly Note Expander</span><span class="siwes-ai-pill ' + (aiStatus.active ? "siwes-ai-pill--draft" : "siwes-ai-pill--warn") + '">' + (aiStatus.active ? "Optional AI preview" : "Package required") + '</span></span><span class="siwes-ai-summary-right">Toggle</span></summary>' +
                    '<div class="siwes-ai-panel-body">' +
                    (aiStatus.active ?
                        '<p class="siwes-ai-note">Paste rough notes or bullet points below. This frontend preview organises <strong>your exact points</strong> into formal past-tense logbook sections without adding invented tasks. Live AI refinement connects via the backend later.</p>' +
                        '<div class="field"><label class="field-label" for="lb-exp-raw">Rough notes or bullet points</label><textarea class="textarea" id="lb-exp-raw" style="min-height: 84px;" placeholder="- Observed substation panel checks&#10;- Recorded feeder load readings every 2 hours"></textarea></div>' +
                        '<div class="form-grid-2">' +
                        '<div class="field"><label class="field-label" for="lb-exp-tools">Tools / technologies (optional)</label><input class="input" id="lb-exp-tools" type="text" placeholder="e.g. Digital multimeter, Excel log sheet" /></div>' +
                        '<div class="field"><label class="field-label" for="lb-exp-skills">Skills applied (optional)</label><input class="input" id="lb-exp-skills" type="text" placeholder="e.g. Load monitoring, HSE compliance" /></div>' +
                        '</div>' +
                        '<div class="field"><label class="field-label" for="lb-exp-chal">Challenges / lessons (optional)</label><input class="input" id="lb-exp-chal" type="text" placeholder="e.g. Faded cable tags resolved with supervisor" /></div>' +
                        '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;">' +
                        '<button class="btn btn-secondary btn-sm" type="button" id="lb-exp-btn">Prepare structured draft</button>' +
                        '<span class="siwes-ai-loading" id="lb-exp-loading" hidden>Organising draft...</span>' +
                        '</div>' +
                        '<div class="siwes-ai-output" id="lb-exp-out" hidden>' +
                        '<div class="siwes-ai-output-head"><span class="siwes-ai-pill siwes-ai-pill--draft">Draft · Edit before saving</span></div>' +
                        '<textarea class="textarea" id="lb-exp-preview" style="min-height: 120px;"></textarea>' +
                        '<div style="display: flex; justify-content: flex-end; gap: 0.5rem;"><button class="btn btn-primary btn-sm" type="button" id="lb-exp-apply">Copy into Weekly Summary</button></div>' +
                        '</div>' :
                        renderSiwesPackageAccessCard("AI Weekly Note Expander")) +
                    '</div></details>' +
                    '<div class="field"><label class="field-label" for="lb-sum">Summary of weekly activities</label><textarea class="textarea" id="lb-sum" placeholder="Click Generate summary above, or write a concise overview of the week">' + esc(existing ? existing.summary : "") + "</textarea></div>" +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="lb-tools">Tools &amp; equipment used</label><input class="input" id="lb-tools" type="text" value="' + esc(existing ? (existing.tools || "") : "") + '" /></div>' +
                    '<div class="field"><label class="field-label" for="lb-chal">Challenges and lessons</label><input class="input" id="lb-chal" type="text" value="' + esc(existing ? (existing.challenges || "") : "") + '" placeholder="Key obstacles faced and how they were resolved" /></div>' +
                    "</div></div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">4. Weekly voice notes</p>' +
                    '<p class="field-hint">Record or attach voice memos for this week. Audio stays in this browser and is excluded from PDF exports.</p>' +
                    '<div id="lb-voice-recorder"></div>' +
                    '<div id="lb-voice-list" class="audio-list">' +
                    linkedVoices.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("") +
                    "</div>" +
                    '<div id="lb-voice-picker"></div>' +
                    renderSiwesVoiceToLogDrawer("lb", "lb-sum", renderSiwesLogbook) +
                    "</div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">5. Supporting images &amp; documents</p>' +
                    '<input class="input" id="lb-file-input" type="file" multiple /><div class="upload-feedback" id="lb-upload-feedback" hidden></div>' +
                    '<div class="attach-list" id="lb-attach-list">' +
                    draftAttachments.map(function(a, i) {
                        return '<div class="attach-item"><span>' + esc(a.name) + " · " + esc(a.size) + '</span><button class="inline-action inline-action--danger" type="button" data-lb-rm-att="' + i + '">Remove</button></div>';
                    }).join("") +
                    "</div></div>" +
                    '<div class="editor-section">' +
                    '<p class="editor-section-title">6. Technical Diagram (Black &amp; White ITF Logbook Style)</p>' +
                    '<p class="field-hint">Optional clean monochrome schematic you can copy into your physical ITF logbook and include in PDF exports.</p>' +
                    '<label class="siwes-switch" style="margin-bottom: 0.75rem;"><input type="checkbox" id="lb-diag-enabled"' + (draftDiagram.enabled ? " checked" : "") + ' /><span>Attach a black-and-white technical diagram to Week ' + esc(nextWeekNum) + '</span></label>' +
                    '<div id="lb-diag-editor"' + (draftDiagram.enabled ? "" : " hidden") + ' style="display: grid; gap: 0.75rem;">' +
                    '<div class="form-grid-2">' +
                    '<div class="field"><label class="field-label" for="lb-diag-type">Diagram template</label><select class="select" id="lb-diag-type">' +
                    Object.keys(SIWES_DIAGRAM_TEMPLATES).map(function(k) {
                        return '<option value="' + esc(k) + '"' + (draftDiagram.type === k ? " selected" : "") + '>' + esc(SIWES_DIAGRAM_TEMPLATES[k].name) + '</option>';
                    }).join("") +
                    '</select></div>' +
                    '<div class="field"><label class="field-label" for="lb-diag-title">Diagram title</label><input class="input" id="lb-diag-title" type="text" value="' + esc(draftDiagram.title || "") + '" placeholder="e.g. Feeder Inspection Flowchart" /></div>' +
                    '</div>' +
                    '<div class="field"><label class="field-label" for="lb-diag-caption">Figure caption (shown under diagram &amp; in PDF)</label><input class="input" id="lb-diag-caption" type="text" value="' + esc(draftDiagram.caption || "") + '" placeholder="e.g. Workflow followed during preventive maintenance checks" /></div>' +
                    '<div class="form-grid-3" id="lb-diag-labels-wrap"></div>' +
                    '<label class="siwes-switch"><input type="checkbox" id="lb-diag-pdf"' + (draftDiagram.includeInPdf !== false ? " checked" : "") + ' /><span>Include this diagram in SIWES PDF export</span></label>' +
                    '<details class="siwes-ai-details" style="margin-bottom: 0;">' +
                    '<summary class="siwes-ai-summary"><span class="siwes-ai-summary-left"><span>AI Diagram Suggestions</span><span class="siwes-ai-pill ' + (aiStatus.active ? "siwes-ai-pill--draft" : "siwes-ai-pill--warn") + '">' + (aiStatus.active ? "Optional AI preview" : "Package required") + '</span></span><span class="siwes-ai-summary-right">Toggle</span></summary>' +
                    '<div class="siwes-ai-panel-body">' +
                    (aiStatus.active ?
                        '<p class="siwes-ai-note">Describe your week’s process below to match a recommended monochrome template (rule-based preview until live AI diagram generation connects).</p>' +
                        '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;"><input class="input" id="lb-diag-prompt" type="text" placeholder="e.g. server API database request flow" style="flex: 1 1 240px;" /><button class="btn btn-secondary btn-sm" type="button" id="lb-diag-suggest-btn">Suggest template</button></div>' :
                        renderSiwesPackageAccessCard("AI diagram suggestions")) +
                    '</div></details>' +
                    '<div class="siwes-diagram-card">' +
                    '<div class="siwes-diagram-canvas" id="lb-diag-preview"></div>' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;">' +
                    '<span class="siwes-diagram-caption" id="lb-diag-caption-preview"></span>' +
                    '<button class="btn btn-secondary btn-sm" type="button" id="lb-diag-download-svg">Download SVG</button>' +
                    '</div></div></div></div>' +
                    '<div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 1rem;">' +
                    '<button class="btn btn-secondary" type="button" id="lb-cancel-btn">Cancel</button>' +
                    '<button class="btn btn-primary" type="submit" id="lb-save-btn">Save weekly entry</button>' +
                    "</div></form></div>";

                const goPlace = document.getElementById("lb-go-placement");
                if (goPlace) goPlace.addEventListener("click", function() { navigate("placement"); });

                function renderMissingDayAssistant() {
                    const box = document.getElementById("lb-missing-assistant");
                    if (!box) return;
                    const missing = currentSlots.filter(function(sl) {
                        const hasText = String(draftDayEntries[sl.day] || "").trim().length > 0;
                        const hasExc = Boolean(getSiwesDayException(sl.date));
                        return !hasText && !hasExc;
                    });
                    if (!missing.length) {
                        box.innerHTML = "";
                        return;
                    }
                    const stNow = getSiwesAiStatus();
                    box.innerHTML =
                        '<details class="siwes-ai-details" style="margin-bottom: 0;">' +
                        '<summary class="siwes-ai-summary"><span class="siwes-ai-summary-left"><span>Missing-Day Assistance (' + missing.length + ' day' + (missing.length === 1 ? "" : "s") + ' empty)</span><span class="siwes-ai-pill ' + (stNow.active ? "siwes-ai-pill--warn" : "siwes-ai-pill--muted") + '">' + (stNow.active ? "Optional" : "Package required") + '</span></span><span class="siwes-ai-summary-right">Toggle</span></summary>' +
                        '<div class="siwes-ai-panel-body">' +
                        (stNow.active ?
                            '<p class="siwes-ai-note"><strong>No invented entries:</strong> KOLEVO will never make up workplace activities or mark unperformed tasks as completed. Provide what actually happened (or select a legitimate exception) and confirm accuracy before creating drafts.</p>' +
                            '<div class="siwes-missing-list">' +
                            missing.map(function(sl) {
                                const hol = getNigerianHoliday(sl.date);
                                return '<div class="siwes-missing-row" data-md-row="' + esc(sl.day) + '">' +
                                    '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem;">' +
                                    '<strong>' + esc(sl.day) + ' · ' + esc(formatDate(sl.date)) + '</strong>' +
                                    (hol ? '<span class="siwes-ai-pill siwes-ai-pill--warn">NG Holiday: ' + esc(hol.name) + '</span>' : "") +
                                    '</div>' +
                                    '<input class="input" type="text" data-md-fact="' + esc(sl.day) + '" placeholder="Briefly state what actually occurred on ' + esc(sl.day) + '..." />' +
                                    '<select class="select" data-md-exc="' + esc(sl.day) + '">' +
                                    SIWES_EXCEPTION_TYPES.map(function(et) {
                                        const sel = hol && et.value === "Public holiday" ? " selected" : "";
                                        return '<option value="' + esc(et.value) + '"' + sel + '>' + esc(et.label) + '</option>';
                                    }).join("") +
                                    '</select></div>';
                            }).join("") +
                            '</div>' +
                            '<label class="siwes-ev-check"><input type="checkbox" id="lb-md-confirm" /><span>I confirm these details accurately reflect what occurred on the listed date(s).</span></label>' +
                            '<div style="display: flex; justify-content: flex-end; gap: 0.5rem;"><button class="btn btn-primary btn-sm" type="button" id="lb-md-generate" disabled>Create drafts for review</button></div>' :
                            renderSiwesPackageAccessCard("Missing-day draft assistance")) +
                        '</div></details>';

                    bindSiwesTrialRestoreButtons(box, renderSiwesLogbook);
                    const chk = document.getElementById("lb-md-confirm");
                    const genBtn = document.getElementById("lb-md-generate");
                    if (chk && genBtn) {
                        chk.addEventListener("change", function() { genBtn.disabled = !chk.checked; });
                        genBtn.addEventListener("click", function() {
                            let applied = 0;
                            missing.forEach(function(sl) {
                                const factEl = box.querySelector('[data-md-fact="' + sl.day + '"]');
                                const excEl = box.querySelector('[data-md-exc="' + sl.day + '"]');
                                const fact = factEl ? factEl.value.trim() : "";
                                const excVal = excEl ? excEl.value : "";
                                if (excVal) {
                                    setSiwesDayException(sl.date, excVal, fact);
                                    applied++;
                                } else if (fact) {
                                    draftDayEntries[sl.day] = "[Draft · Requires student review] " + formatNotesIntoPastTenseDraft({ notes: fact }).replace(/^Activities Performed:\n/, "");
                                    applied++;
                                }
                            });
                            if (!applied) {
                                toast("Enter actual details or choose a valid exception for at least one day.", "error");
                                return;
                            }
                            renderDayEntryRows();
                            toast(applied + " item(s) updated. Review carefully before saving.", "success");
                        });
                    }
                }

                function renderDayEntryRows() {
                    const container = document.getElementById("lb-days-container");
                    if (!container) return;
                    if (!currentSlots.length) {
                        container.innerHTML = '<p class="field-hint">Configure your working days in Placement to unlock individual daily slots for this week.</p>';
                        renderMissingDayAssistant();
                        return;
                    }
                    const allVoices = state.data.siwes.voiceNotes;
                    const hwOn = Boolean(ensureSiwesMeta().handwritingFit);
                    container.innerHTML = currentSlots.map(function(sl) {
                        const val = draftDayEntries[sl.day] || "";
                        const hasSaved = val.trim().length > 0;
                        const vIds = draftDayVoices[sl.day] || [];
                        const dayVoiceLabel = vIds.length ? vIds.length + " voice note(s) attached" : "No voice note attached";
                        const holBadge = renderHolidayBadgeHtml(sl.date);
                        const exc = getSiwesDayException(sl.date);
                        const wcMeta = getHandwritingFitMeta(countWords(val));
                        return (
                            '<div class="week-day-row' + (hasSaved ? " is-saved" : "") + '" data-day-row="' + esc(sl.day) + '">' +
                            '<div class="week-day-head">' +
                            '<span class="week-day-title">' + esc(sl.day) + ' <span class="week-day-date">' + esc(formatDate(sl.date)) + "</span></span>" +
                            '<span class="week-day-state ' + (hasSaved ? "week-day-state--saved" : "week-day-state--empty") + '" data-day-badge="' + esc(sl.day) + '">' + (hasSaved ? "Saved" : (exc ? esc(exc.type) : "No record yet")) + "</span>" +
                            "</div>" +
                            (holBadge ? '<div class="siwes-holiday-row" data-day-hol="' + esc(sl.day) + '">' + holBadge + "</div>" : '<div class="siwes-holiday-row" data-day-hol="' + esc(sl.day) + '"></div>') +
                            '<textarea class="textarea' + (hwOn && wcMeta.over ? " siwes-hw-over" : "") + '" data-day-text="' + esc(sl.day) + '" style="min-height: 72px;" placeholder="Describe what you worked on ' + esc(sl.day) + ' (' + esc(formatDate(sl.date)) + ')">' + esc(val) + "</textarea>" +
                            '<div class="siwes-wc-row ' + (hwOn ? wcMeta.cls : "") + '" data-day-wc="' + esc(sl.day) + '"' + (hwOn ? "" : " hidden") + '>' + esc(wcMeta.label) + '</div>' +
                            '<div class="siwes-exception-grid">' +
                            '<select class="select" data-day-exc="' + esc(sl.day) + '" style="min-height: 36px; font-size: 0.8rem;">' +
                            SIWES_EXCEPTION_TYPES.map(function(et) {
                                return '<option value="' + esc(et.value) + '"' + (exc && exc.type === et.value ? " selected" : "") + '>' + esc(et.label) + '</option>';
                            }).join("") +
                            '</select>' +
                            '<input class="input" type="text" data-day-exc-note="' + esc(sl.day) + '" value="' + esc(exc ? (exc.note || "") : "") + '" placeholder="Optional exception note (holiday, downtime, sick leave...)" style="min-height: 36px; font-size: 0.8rem;" />' +
                            '</div>' +
                            '<div class="week-day-tools">' +
                            '<span data-day-vn-count="' + esc(sl.day) + '">' + esc(dayVoiceLabel) + "</span>" +
                            (allVoices.length ?
                                '<div style="display: flex; align-items: center; gap: 0.4rem;">' +
                                '<select class="select" data-day-vn-sel="' + esc(sl.day) + '" style="min-height: 34px; padding: 0.25rem 0.55rem; font-size: 0.78rem; width: auto; max-width: 210px;">' +
                                '<option value="">Attach voice note...</option>' +
                                allVoices.map(function(v) { return '<option value="' + v.id + '">' + esc(v.title) + "</option>"; }).join("") +
                                "</select>" +
                                '<button class="inline-action" type="button" data-day-vn-add="' + esc(sl.day) + '">Attach</button>' +
                                (vIds.length ? '<button class="inline-action inline-action--danger" type="button" data-day-vn-clr="' + esc(sl.day) + '">Clear</button>' : "") +
                                "</div>" :
                                '<span>Record a voice note below to attach to ' + esc(sl.day) + ".</span>") +
                            "</div></div>"
                        );
                    }).join("");

                    container.querySelectorAll("[data-day-text]").forEach(function(ta) {
                        ta.addEventListener("input", function() {
                            const d = ta.getAttribute("data-day-text");
                            draftDayEntries[d] = ta.value;
                            const filled = ta.value.trim().length > 0;
                            const row = container.querySelector('[data-day-row="' + d + '"]');
                            const badge = container.querySelector('[data-day-badge="' + d + '"]');
                            const wcEl = container.querySelector('[data-day-wc="' + d + '"]');
                            if (row) row.classList.toggle("is-saved", filled);
                            if (badge) {
                                badge.textContent = filled ? "Saved" : "No record yet";
                                badge.className = "week-day-state " + (filled ? "week-day-state--saved" : "week-day-state--empty");
                            }
                            if (wcEl && ensureSiwesMeta().handwritingFit) {
                                const m = getHandwritingFitMeta(countWords(ta.value));
                                wcEl.hidden = false;
                                wcEl.className = "siwes-wc-row " + m.cls;
                                wcEl.textContent = m.label;
                                ta.classList.toggle("siwes-hw-over", m.over);
                            }
                        });
                    });
                    container.querySelectorAll("[data-day-exc]").forEach(function(sel) {
                        sel.addEventListener("change", function() {
                            const d = sel.getAttribute("data-day-exc");
                            const slot = currentSlots.find(function(s) { return s.day === d; });
                            const noteEl = container.querySelector('[data-day-exc-note="' + d + '"]');
                            if (!slot) return;
                            setSiwesDayException(slot.date, sel.value, noteEl ? noteEl.value : "");
                            const holWrap = container.querySelector('[data-day-hol="' + d + '"]');
                            if (holWrap) holWrap.innerHTML = renderHolidayBadgeHtml(slot.date);
                            renderMissingDayAssistant();
                        });
                    });
                    container.querySelectorAll("[data-day-exc-note]").forEach(function(inp) {
                        inp.addEventListener("change", function() {
                            const d = inp.getAttribute("data-day-exc-note");
                            const slot = currentSlots.find(function(s) { return s.day === d; });
                            const sel = container.querySelector('[data-day-exc="' + d + '"]');
                            if (!slot || !sel) return;
                            setSiwesDayException(slot.date, sel.value, inp.value);
                        });
                    });
                    container.querySelectorAll("[data-day-vn-add]").forEach(function(btn) {
                        btn.addEventListener("click", function() {
                            const d = btn.getAttribute("data-day-vn-add");
                            const sel = container.querySelector('[data-day-vn-sel="' + d + '"]');
                            if (!sel || !sel.value) return;
                            if (!draftDayVoices[d].includes(sel.value)) draftDayVoices[d].push(sel.value);
                            if (!draftVoiceIds.includes(sel.value)) draftVoiceIds.push(sel.value);
                            renderDayEntryRows();
                            refreshLbVoiceUI();
                        });
                    });
                    container.querySelectorAll("[data-day-vn-clr]").forEach(function(btn) {
                        btn.addEventListener("click", function() {
                            const d = btn.getAttribute("data-day-vn-clr");
                            draftDayVoices[d] = [];
                            renderDayEntryRows();
                        });
                    });
                    renderMissingDayAssistant();
                }

                function refreshLbVoiceUI() {
                    if (activeAudioEl) {
                        try { activeAudioEl.pause(); } catch (_e) { /* ignore */ }
                        activeAudioEl = null;
                        activeAudioBtn = null;
                    }
                    const vList = document.getElementById("lb-voice-list");
                    const vPicker = document.getElementById("lb-voice-picker");
                    const linked = state.data.siwes.voiceNotes.filter(function(v) { return draftVoiceIds.includes(v.id); });
                    const unlinked = state.data.siwes.voiceNotes.filter(function(v) { return !draftVoiceIds.includes(v.id); });
                    if (vList) {
                        vList.innerHTML = linked.map(function(v) { return renderAudioCardMarkup(v, { onDetach: true }); }).join("");
                        bindAudioCards(vList, "siwes", {
                            onDetach: function(id) {
                                draftVoiceIds = draftVoiceIds.filter(function(x) { return x !== id; });
                                refreshLbVoiceUI();
                            },
                            onChanged: function() {
                                refreshLbVoiceUI();
                                renderDayEntryRows();
                            },
                        });
                    }
                    if (vPicker) {
                        vPicker.innerHTML = unlinked.length ?
                            '<details class="recording-history-details"><summary class="recording-history-summary"><span>Previous recordings history (' + unlinked.length + ' available to play or attach)</span><span>Toggle</span></summary>' +
                            '<div class="recording-history-body"><div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem;">' +
                            '<select class="select" id="lb-attach-vn-select" style="max-width: 300px;"><option value="">Attach an existing voice note...</option>' +
                            unlinked.map(function(v) { return '<option value="' + v.id + '">' + esc(v.title) + "</option>"; }).join("") +
                            '</select><button class="btn btn-secondary btn-sm" type="button" id="lb-attach-vn-btn">Attach</button></div>' +
                            '<div class="audio-list" id="lb-history-list">' + unlinked.map(function(v) { return renderAudioCardMarkup(v); }).join("") + "</div></div></details>" :
                            "";
                        const attachBtn = document.getElementById("lb-attach-vn-btn");
                        if (attachBtn) {
                            attachBtn.addEventListener("click", function() {
                                const sel = document.getElementById("lb-attach-vn-select").value;
                                if (sel && !draftVoiceIds.includes(sel)) draftVoiceIds.push(sel);
                                refreshLbVoiceUI();
                            });
                        }
                        const hList = document.getElementById("lb-history-list");
                        if (hList) bindAudioCards(hList, "siwes", {
                            onChanged: function() {
                                refreshLbVoiceUI();
                                renderDayEntryRows();
                            }
                        });
                    }
                }

                function refreshLbAttachUI() {
                    const aList = document.getElementById("lb-attach-list");
                    if (!aList) return;
                    aList.innerHTML = draftAttachments.map(function(a, i) {
                        return '<div class="attach-item"><span>' + esc(a.name) + " · " + esc(a.size) + '</span><button class="inline-action inline-action--danger" type="button" data-lb-rm-att="' + i + '">Remove</button></div>';
                    }).join("");
                    aList.querySelectorAll("[data-lb-rm-att]").forEach(function(b) {
                        b.addEventListener("click", function() {
                            draftAttachments.splice(Number(b.getAttribute("data-lb-rm-att")), 1);
                            refreshLbAttachUI();
                        });
                    });
                }

                renderDayEntryRows();
                bindSiwesAiAccessBanner("lb-edit-ai", renderSiwesLogbook);
                bindSiwesTrialRestoreButtons(main, renderSiwesLogbook);
                bindSiwesVoiceToLogDrawer("lb", "lb-sum", renderSiwesLogbook);

                const editHwToggle = document.getElementById("lb-edit-hw-toggle");
                if (editHwToggle) {
                    editHwToggle.addEventListener("change", function() {
                        ensureSiwesMeta().handwritingFit = editHwToggle.checked;
                        writeState(state);
                        renderDayEntryRows();
                    });
                }

                // Weekly Note Expander binding
                const expBtn = document.getElementById("lb-exp-btn");
                if (expBtn) {
                    expBtn.addEventListener("click", function() {
                        const rawEl = document.getElementById("lb-exp-raw");
                        const notesVal = rawEl ? rawEl.value.trim() : "";
                        const toolsVal = (document.getElementById("lb-exp-tools") || {}).value || "";
                        const skillsVal = (document.getElementById("lb-exp-skills") || {}).value || "";
                        const chalVal = (document.getElementById("lb-exp-chal") || {}).value || "";
                        if (!notesVal && !toolsVal.trim() && !skillsVal.trim() && !chalVal.trim()) {
                            toast("Enter rough notes or bullet points first.", "error");
                            if (rawEl) rawEl.focus();
                            return;
                        }
                        const loadingEl = document.getElementById("lb-exp-loading");
                        const outEl = document.getElementById("lb-exp-out");
                        const previewEl = document.getElementById("lb-exp-preview");
                        if (loadingEl) loadingEl.hidden = false;
                        window.setTimeout(function() {
                            if (loadingEl) loadingEl.hidden = true;
                            if (previewEl) {
                                previewEl.value = formatNotesIntoPastTenseDraft({
                                    notes: notesVal,
                                    tools: toolsVal.trim(),
                                    skills: skillsVal.trim(),
                                    challenges: chalVal.trim(),
                                });
                            }
                            if (outEl) outEl.hidden = false;
                            toast("Structured draft ready for review.", "success");
                        }, 180);
                    });
                }
                const expApply = document.getElementById("lb-exp-apply");
                if (expApply) {
                    expApply.addEventListener("click", function() {
                        const previewEl = document.getElementById("lb-exp-preview");
                        const sumEl = document.getElementById("lb-sum");
                        if (!previewEl || !sumEl || !previewEl.value.trim()) return;
                        sumEl.value = previewEl.value.trim();
                        toast("Copied into Weekly Summary. Edit freely before saving.", "success");
                    });
                }

                // Black-and-white ITF Diagram editor bindings
                function renderDiagramLabelsAndPreview() {
                    const wrap = document.getElementById("lb-diag-labels-wrap");
                    const prev = document.getElementById("lb-diag-preview");
                    const capPrev = document.getElementById("lb-diag-caption-preview");
                    if (wrap) {
                        wrap.innerHTML = draftDiagram.labels.map(function(lv, idx) {
                            return '<div class="field"><label class="field-label" for="lb-diag-lbl-' + idx + '">Label ' + (idx + 1) + '</label><input class="input" id="lb-diag-lbl-' + idx + '" type="text" data-diag-lbl="' + idx + '" value="' + esc(lv) + '" /></div>';
                        }).join("");
                        wrap.querySelectorAll("[data-diag-lbl]").forEach(function(inp) {
                            inp.addEventListener("input", function() {
                                draftDiagram.labels[Number(inp.getAttribute("data-diag-lbl"))] = inp.value;
                                if (prev) prev.innerHTML = buildBwDiagramSvg(draftDiagram);
                            });
                        });
                    }
                    if (prev) prev.innerHTML = buildBwDiagramSvg(draftDiagram);
                    if (capPrev) capPrev.textContent = draftDiagram.caption ? ("Caption: " + draftDiagram.caption) : "Figure caption optional (recommended for PDF).";
                }
                const diagEnabledEl = document.getElementById("lb-diag-enabled");
                const diagEditorEl = document.getElementById("lb-diag-editor");
                const diagTypeEl = document.getElementById("lb-diag-type");
                const diagTitleEl = document.getElementById("lb-diag-title");
                const diagCapEl = document.getElementById("lb-diag-caption");
                const diagPdfEl = document.getElementById("lb-diag-pdf");
                const diagSuggestBtn = document.getElementById("lb-diag-suggest-btn");
                const diagDlSvgBtn = document.getElementById("lb-diag-download-svg");
                if (diagEnabledEl && diagEditorEl) {
                    diagEnabledEl.addEventListener("change", function() {
                        draftDiagram.enabled = diagEnabledEl.checked;
                        diagEditorEl.hidden = !draftDiagram.enabled;
                        if (draftDiagram.enabled) renderDiagramLabelsAndPreview();
                    });
                }
                if (diagTypeEl) {
                    diagTypeEl.addEventListener("change", function() {
                        const tplKey = diagTypeEl.value;
                        draftDiagram.type = tplKey;
                        draftDiagram.title = SIWES_DIAGRAM_TEMPLATES[tplKey].defaultTitle;
                        draftDiagram.labels = SIWES_DIAGRAM_TEMPLATES[tplKey].defaultLabels.slice();
                        if (diagTitleEl) diagTitleEl.value = draftDiagram.title;
                        renderDiagramLabelsAndPreview();
                    });
                }
                if (diagTitleEl) {
                    diagTitleEl.addEventListener("input", function() {
                        draftDiagram.title = diagTitleEl.value;
                        const prev = document.getElementById("lb-diag-preview");
                        if (prev) prev.innerHTML = buildBwDiagramSvg(draftDiagram);
                    });
                }
                if (diagCapEl) {
                    diagCapEl.addEventListener("input", function() {
                        draftDiagram.caption = diagCapEl.value;
                        const capPrev = document.getElementById("lb-diag-caption-preview");
                        if (capPrev) capPrev.textContent = draftDiagram.caption ? ("Caption: " + draftDiagram.caption) : "Figure caption optional (recommended for PDF).";
                    });
                }
                if (diagPdfEl) {
                    diagPdfEl.addEventListener("change", function() { draftDiagram.includeInPdf = diagPdfEl.checked; });
                }
                if (diagSuggestBtn) {
                    diagSuggestBtn.addEventListener("click", function() {
                        const p = ((document.getElementById("lb-diag-prompt") || {}).value || "").toLowerCase();
                        let pick = "flowchart";
                        if (/network|api|server|database|cloud|router|socket|web|data flow/.test(p)) pick = "network";
                        else if (/block|sensor|control|feedback|microcontroller|circuit|signal|power/.test(p)) pick = "block";
                        else if (/workshop|machine|lathe|weld|fabricat|assembly|safety|ppe/.test(p)) pick = "workshop";
                        draftDiagram.type = pick;
                        draftDiagram.title = SIWES_DIAGRAM_TEMPLATES[pick].defaultTitle;
                        draftDiagram.labels = SIWES_DIAGRAM_TEMPLATES[pick].defaultLabels.slice();
                        if (diagTypeEl) diagTypeEl.value = pick;
                        if (diagTitleEl) diagTitleEl.value = draftDiagram.title;
                        renderDiagramLabelsAndPreview();
                        toast("Suggested template: " + SIWES_DIAGRAM_TEMPLATES[pick].name + ".", "success");
                    });
                }
                if (diagDlSvgBtn) {
                    diagDlSvgBtn.addEventListener("click", function() {
                        const svgStr = buildBwDiagramSvg(draftDiagram);
                        const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "siwes-week-" + (document.getElementById("lb-week").value || "1") + "-diagram.svg";
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
                    });
                }
                if (draftDiagram.enabled) renderDiagramLabelsAndPreview();

                mountVoiceRecorder(document.getElementById("lb-voice-recorder"), "siwes", {
                    defaultPrefix: "Logbook week note",
                    onSaved: function(entry) {
                        draftVoiceIds.push(entry.id);
                        refreshLbVoiceUI();
                        renderDayEntryRows();
                    },
                });
                refreshLbVoiceUI();
                refreshLbAttachUI();

                document.getElementById("lb-week-start").addEventListener("change", function(e) {
                    weekStartIso = e.target.value || todayIso();
                    currentSlots = computeWeekWorkingSlots(weekStartIso, configuredDays);
                    if (currentSlots.length) {
                        document.getElementById("lb-range").value = formatWeekRangeLabel(currentSlots);
                    }
                    renderDayEntryRows();
                });
                document.getElementById("lb-week").addEventListener("change", function(e) {
                    if (!existing && setup.startDate) {
                        const wn = Math.max(1, Number(e.target.value) || 1);
                        weekStartIso = getMondayIso(addDaysIso(setup.startDate, (wn - 1) * 7));
                        document.getElementById("lb-week-start").value = weekStartIso;
                        currentSlots = computeWeekWorkingSlots(weekStartIso, configuredDays);
                        if (currentSlots.length) document.getElementById("lb-range").value = formatWeekRangeLabel(currentSlots);
                        renderDayEntryRows();
                    }
                });
                document.getElementById("lb-sync-days-btn").addEventListener("click", function() {
                    mergeMatchingDailyRecords(currentSlots);
                    renderDayEntryRows();
                    toast("Matching daily records pulled into this week.", "success");
                });
                document.getElementById("lb-gen-summary-btn").addEventListener("click", function() {
                    const obj = {};
                    currentSlots.forEach(function(sl) { obj[sl.day] = { text: draftDayEntries[sl.day] || "" }; });
                    const gen = buildSummaryFromDayEntries(obj, currentSlots);
                    if (!gen) {
                        toast("Add at least one daily activity entry first.", "error");
                        return;
                    }
                    document.getElementById("lb-sum").value = gen;
                    toast("Summary generated from your daily entries.", "success");
                });
                document.getElementById("lb-file-input").addEventListener("change", function(e) {
                    const files = Array.from(e.target.files || []);
                    const fb = document.getElementById("lb-upload-feedback");
                    if (!files.length) return;
                    files.forEach(function(file, idx) {
                        showInlineUploadProgress(fb, Math.round(((idx + 0.5) / files.length) * 100), "Adding " + file.name + "...");
                        draftAttachments.push({
                            id: uid("att"),
                            name: file.name,
                            size: formatFileSize(file.size),
                            type: (file.type || "").indexOf("image/") === 0 ? "image" : "document",
                        });
                    });
                    showInlineUploadProgress(fb, 100, files.length + " file(s) attached to this week.", "is-success");
                    e.target.value = "";
                    refreshLbAttachUI();
                });
                document.getElementById("lb-cancel-btn").addEventListener("click", function() {
                    showLogbookForm = false;
                    editingLogbookId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    renderSiwesLogbook();
                });
                document.getElementById("lb-full-form").addEventListener("submit", function(e) {
                    e.preventDefault();
                    const dayEntriesPayload = {};
                    currentSlots.forEach(function(sl) {
                        dayEntriesPayload[sl.day] = {
                            date: sl.date,
                            text: String(draftDayEntries[sl.day] || "").trim(),
                            voiceNoteIds: (draftDayVoices[sl.day] || []).slice(),
                        };
                    });
                    let summaryVal = document.getElementById("lb-sum").value.trim();
                    if (!summaryVal) summaryVal = buildSummaryFromDayEntries(dayEntriesPayload, currentSlots);
                    if (!summaryVal) {
                        toast("Enter at least one daily activity or write a weekly summary.", "error");
                        return;
                    }
                    const payload = {
                        id: existing ? existing.id : uid("lb"),
                        week: Number(document.getElementById("lb-week").value) || 1,
                        weekStart: weekStartIso,
                        dateRange: document.getElementById("lb-range").value.trim(),
                        status: document.getElementById("lb-status").value,
                        summary: summaryVal,
                        tools: document.getElementById("lb-tools").value.trim(),
                        // Preserve existing underlying skills & dailyRecordIds silently without exposing them in the form
                        skills: existing ? (existing.skills || "") : "",
                        dailyRecordIds: existing && Array.isArray(existing.dailyRecordIds) ? existing.dailyRecordIds.slice() : [],
                        challenges: document.getElementById("lb-chal").value.trim(),
                        dayEntries: dayEntriesPayload,
                        voiceNoteIds: draftVoiceIds.slice(),
                        attachments: draftAttachments.slice(),
                        diagram: draftDiagram.enabled ? {
                            enabled: true,
                            includeInPdf: draftDiagram.includeInPdf !== false,
                            type: draftDiagram.type,
                            title: String(draftDiagram.title || "").trim() || SIWES_DIAGRAM_TEMPLATES[draftDiagram.type].defaultTitle,
                            caption: String(draftDiagram.caption || "").trim(),
                            labels: draftDiagram.labels.slice(),
                        } : null,
                    };
                    if (existing) Object.assign(existing, payload);
                    else state.data.siwes.logbook.push(payload);
                    showLogbookForm = false;
                    editingLogbookId = null;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    saveAndRefresh();
                    toast("Weekly logbook entry saved.", "success");
                });
                return;
            }

            const q = searchFilter.toLowerCase();
            const siwesState = ensureSiwesMeta();
            const aiListStatus = getSiwesAiStatus();
            const inferredWeeks = inferPlacementDurationWeeks(setup);
            const selectedPlanDuration = [12, 16, 24].indexOf(Number(siwesState.curriculumPlan.durationWeeks)) !== -1 ?
                Number(siwesState.curriculumPlan.durationWeeks) :
                inferredWeeks;
            const planWeeks = Array.isArray(siwesState.curriculumPlan.weeks) ? siwesState.curriculumPlan.weeks : [];
            const rows = state.data.siwes.logbook
                .filter(function(x) { return !q || (x.summary + " " + x.dateRange + " " + (x.tools || "")).toLowerCase().includes(q); })
                .sort(function(a, b) { return a.week - b.week; });

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">SIWES / Industrial Training</span><h1 class="view-title">SIWES Logbook</h1><p class="view-subtitle">Expand any week to inspect your configured working days' + (configuredDays.length ? " (" + esc(configuredDays.map(function(d) { return DAY_SHORT_MAP[d]; }).join(", ")) + ")" : "") + ', exceptions, diagrams, attachments, and voice notes.</p></div>' +
                '<div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="lb-download-pdf">Download PDF</button></div></div>' +
                renderSiwesAiAccessBanner("lb-list-ai") +
                '<details class="siwes-ai-details">' +
                '<summary class="siwes-ai-summary"><span class="siwes-ai-summary-left"><span>Placement-Aware Weekly Planner</span><span class="siwes-ai-pill ' + (aiListStatus.active ? "siwes-ai-pill--draft" : "siwes-ai-pill--warn") + '">' + (aiListStatus.active ? (planWeeks.length ? planWeeks.length + "-week outline" : "12 / 16 / 24 weeks") : "Package required") + '</span></span><span class="siwes-ai-summary-right">Toggle</span></summary>' +
                '<div class="siwes-ai-panel-body">' +
                (aiListStatus.active ?
                    '<p class="siwes-ai-note">Builds an editable weekly curriculum outline from your actual placement dates and configured working days (never assuming Monday–Friday). Daily entries are prepared <strong>one week at a time</strong> when you choose a week below. Live AI tailoring connects via the backend later.</p>' +
                    '<div class="form-grid-3">' +
                    '<div class="field"><label class="field-label" for="pl-plan-duration">Placement duration</label><select class="select" id="pl-plan-duration">' + [12, 16, 24].map(function(dw) { return '<option value="' + dw + '"' + (dw === selectedPlanDuration ? " selected" : "") + '>' + dw + ' weeks</option>'; }).join("") +
                    '</select></div>' +
                    '<div class="field"><span class="field-label">Configured dates</span><p class="field-hint" style="padding-top: 0.45rem;">' + (setup.startDate ? esc(formatDate(setup.startDate) + " – " + (setup.endDate ? formatDate(setup.endDate) : "End date unset")) : "Not set yet in Placement") + '</p></div>' +
                    '<div class="field"><span class="field-label">Configured working days</span><p class="field-hint" style="padding-top: 0.45rem;">' + (configuredDays.length ? esc(configuredDays.join(", ")) : "Not configured yet") + '</p></div>' +
                    '</div>' +
                    '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;">' +
                    '<button class="btn btn-primary btn-sm" type="button" id="lb-build-plan-btn">' + (planWeeks.length ? "Rebuild weekly outline" : "Generate weekly outline") + '</button>' +
                    (!setup.startDate || !configuredDays.length ? '<button class="btn btn-secondary btn-sm" type="button" id="lb-plan-go-placement">Complete Placement setup</button>' : "") +
                    '</div>' +
                    (planWeeks.length ?
                        '<div class="siwes-plan-list">' +
                        planWeeks.map(function(pw) {
                            const existsWeek = state.data.siwes.logbook.some(function(lw) { return Number(lw.week) === Number(pw.week); });
                            return '<div class="siwes-plan-item">' +
                                '<div class="siwes-plan-head">' +
                                '<div><span class="siwes-plan-title">Week ' + esc(pw.week) + ' · ' + esc(pw.dateRange) + '</span>' +
                                (pw.beyondEnd ? ' <span class="siwes-ai-pill siwes-ai-pill--warn">Past end date</span>' : "") +
                                (existsWeek ? ' <span class="siwes-ai-pill siwes-ai-pill--ok">In logbook</span>' : "") +
                                '<div class="siwes-plan-meta">' + esc(pw.focus) + '</div>' +
                                (pw.holidayNotes && pw.holidayNotes.length ? '<div class="siwes-plan-meta" style="color: var(--status-warning);">NG Holiday: ' + esc(pw.holidayNotes.join(", ")) + '</div>' : "") +
                                '</div>' +
                                '<button class="btn btn-secondary btn-sm" type="button" data-prep-plan-week="' + esc(pw.week) + '">' + (existsWeek ? "Open week" : "Prepare Week " + esc(pw.week) + " draft") + '</button>' +
                                '</div></div>';
                        }).join("") +
                        '</div>' :
                        "") :
                    renderSiwesPackageAccessCard("Placement-Aware Weekly AI Planning")) +
                '</div></details>' +
                '<div class="siwes-hw-toolbar">' +
                '<input class="input toolbar-search" id="view-search" type="search" placeholder="Search weeks, tools, or summaries..." value="' + esc(searchFilter) + '" />' +
                '<label class="siwes-switch"><input type="checkbox" id="lb-hw-toggle"' + (siwesState.handwritingFit ? " checked" : "") + ' /><span>Handwriting-fit mode (40–55 words/day)</span></label>' +
                '</div>' +
                (rows.length ?
                    '<div class="lb-accordion-list">' +
                    rows.map(function(r) {
                        const relatedVn = state.data.siwes.voiceNotes.filter(function(v) { return (r.voiceNoteIds || []).includes(v.id); });
                        const wStart = r.weekStart || (setup.startDate ? getMondayIso(addDaysIso(setup.startDate, ((Number(r.week) || 1) - 1) * 7)) : "");
                        const slots = configuredDays.length && wStart ? computeWeekWorkingSlots(wStart, configuredDays) : [];
                        const savedDayCount = slots.filter(function(sl) {
                            const de = r.dayEntries && r.dayEntries[sl.day];
                            if (de && de.text && de.text.trim()) return true;
                            return state.data.siwes.dailyRecords.some(function(d) { return d.date === sl.date; });
                        }).length;
                        const excCount = slots.filter(function(sl) { return Boolean(getSiwesDayException(sl.date)); }).length;
                        const isOpen = expandedLogbookWeeks.has(r.id);
                        const dayBadgeText = slots.length ? (savedDayCount + " / " + slots.length + " days recorded" + (excCount ? " · " + excCount + " exception" + (excCount === 1 ? "" : "s") : "")) : "No working days set";
                        return (
                            '<article class="lb-acc-card' + (isOpen ? " is-open" : "") + '" data-lb-card="' + r.id + '">' +
                            '<div class="lb-acc-head">' +
                            '<button class="lb-acc-trigger" type="button" data-toggle-lb="' + r.id + '" aria-expanded="' + String(isOpen) + '" aria-controls="lb-panel-' + r.id + '">' +
                            '<span class="lb-acc-title-group">' +
                            '<span class="lb-acc-title">Week ' + r.week + ' · ' + esc(r.dateRange) + '</span>' +
                            '<span class="lb-acc-meta">' +
                            '<span class="status-text ' + (r.status === "Completed" ? "status-text--done" : "status-text--draft") + '">' + esc(r.status) + '</span>' +
                            '<span>·</span><span>' + esc(dayBadgeText) + '</span>' +
                            (r.diagram && r.diagram.enabled ? '<span>·</span><span>B&amp;W Diagram</span>' : "") +
                            '</span></span>' +
                            '<span class="lb-acc-toggle-label"><span data-lb-tlabel="' + r.id + '">' + (isOpen ? "Collapse" : "Expand") + '</span>' + ICONS.chevronDown + '</span>' +
                            '</button></div>' +
                            '<div class="lb-acc-body-wrap" id="lb-panel-' + r.id + '"><div class="lb-acc-body-inner"><div class="lb-acc-body">' +
                            '<div><span class="summary-label" style="margin-bottom: 0.3rem;">Weekly summary</span><p style="font-size: 0.92rem; color: var(--ink-body); line-height: 1.58; white-space: pre-line;">' + esc(r.summary) + "</p></div>" +
                            (slots.length ?
                                '<div><span class="summary-label" style="margin-bottom: 0.45rem;">Working days &amp; daily activity</span><div class="week-days-list">' + slots.map(function(sl) {
                                    const de = r.dayEntries && r.dayEntries[sl.day];
                                    const matchedDr = (!de || !de.text) ? state.data.siwes.dailyRecords.find(function(d) { return d.date === sl.date; }) : null;
                                    const txt = (de && de.text && de.text.trim()) ? de.text.trim() : (matchedDr ? [matchedDr.title, matchedDr.description].filter(Boolean).join(" — ") : "");
                                    const vCount = (de && Array.isArray(de.voiceNoteIds) ? de.voiceNoteIds.length : 0) + (matchedDr && Array.isArray(matchedDr.voiceNoteIds) ? matchedDr.voiceNoteIds.length : 0);
                                    const exc = getSiwesDayException(sl.date);
                                    const holBadge = renderHolidayBadgeHtml(sl.date);
                                    const hwMeta = siwesState.handwritingFit && txt ? getHandwritingFitMeta(countWords(txt)) : null;
                                    return '<div class="week-day-row' + (txt ? " is-saved" : "") + '">' +
                                        '<div class="week-day-head"><span class="week-day-title">' + esc(sl.day) + ' <span class="week-day-date">' + esc(formatDate(sl.date)) + "</span></span>" +
                                        '<span class="week-day-state ' + (txt ? "week-day-state--saved" : "week-day-state--empty") + '">' + (txt ? "Saved" : (exc ? esc(exc.type) : "No record")) + "</span></div>" +
                                        (holBadge ? '<div class="siwes-holiday-row">' + holBadge + "</div>" : "") +
                                        (txt ? '<p class="week-day-note-display">' + esc(txt) + "</p>" : '<p class="field-hint">' + (exc && exc.note ? esc(exc.note) : "No activity logged for this day yet.") + "</p>") +
                                        (hwMeta ? '<div class="siwes-wc-row ' + hwMeta.cls + '">' + esc(hwMeta.label) + "</div>" : "") +
                                        (vCount ? '<p class="field-hint">' + vCount + ' voice note(s) attached</p>' : "") +
                                        "</div>";
                                }).join("") + "</div></div>" :
                                "") +
                            (r.diagram && r.diagram.enabled ?
                                '<div class="siwes-diagram-card">' +
                                '<div class="siwes-diagram-canvas">' + buildBwDiagramSvg(r.diagram) + '</div>' +
                                '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;">' +
                                '<span class="siwes-diagram-caption">' + esc(r.diagram.caption || r.diagram.title || "ITF Logbook Technical Diagram") + (r.diagram.includeInPdf === false ? " (excluded from PDF)" : " (included in PDF)") + '</span>' +
                                '<button class="btn btn-secondary btn-sm" type="button" data-dl-wk-svg="' + esc(r.id) + '">Download SVG</button>' +
                                '</div></div>' :
                                "") +
                            ((r.tools || r.challenges) ?
                                '<div class="daily-detail-grid" style="margin-top: 0;">' +
                                (r.tools ? '<div><span class="summary-label">Tools &amp; equipment</span><p style="font-size: 0.85rem;">' + esc(r.tools) + "</p></div>" : "") +
                                (r.challenges ? '<div><span class="summary-label">Challenges &amp; lessons</span><p style="font-size: 0.85rem;">' + esc(r.challenges) + "</p></div>" : "") +
                                "</div>" :
                                "") +
                            (relatedVn.length ?
                                '<div><span class="summary-label" style="margin-bottom: 0.45rem;">Associated voice recordings</span><div class="audio-list" data-lb-audio="' + r.id + '">' +
                                relatedVn.map(function(v) { return renderAudioCardMarkup(v); }).join("") +
                                "</div></div>" :
                                "") +
                            ((r.attachments || []).length ?
                                '<div><span class="summary-label" style="margin-bottom: 0.35rem;">Supporting attachments</span><div class="attach-list">' +
                                r.attachments.map(function(a) { return '<div class="attach-item"><span>' + esc(a.name) + " · " + esc(a.size) + "</span></div>"; }).join("") +
                                "</div></div>" :
                                "") +
                            '<div class="lb-acc-footer-actions">' +
                            '<button class="btn btn-secondary btn-sm" type="button" data-edit-lb="' + r.id + '">Edit week</button>' +
                            '<button class="btn btn-secondary btn-sm" type="button" style="color: var(--coral-700);" data-del-lb="' + r.id + '">Delete</button>' +
                            "</div></div></div></div></article>"
                        );
                    }).join("") +
                    "</div>" :
                    renderEmpty("No weekly logbook entries yet", "Create your first weekly entry with slots matching your selected working days.", "Create first week", "empty-lb-btn")) +
                "</div>";

            document.getElementById("lb-download-pdf").addEventListener("click", function() { exportServicePdf("siwes", this); });
            bindSiwesAiAccessBanner("lb-list-ai", renderSiwesLogbook);
            bindSiwesTrialRestoreButtons(main, renderSiwesLogbook);

            const hwToggle = document.getElementById("lb-hw-toggle");
            if (hwToggle) {
                hwToggle.addEventListener("change", function() {
                    ensureSiwesMeta().handwritingFit = hwToggle.checked;
                    writeState(state);
                    renderSiwesLogbook();
                });
            }
            const planGoPlace = document.getElementById("lb-plan-go-placement");
            if (planGoPlace) planGoPlace.addEventListener("click", function() { navigate("placement"); });
            const buildPlanBtn = document.getElementById("lb-build-plan-btn");
            if (buildPlanBtn) {
                buildPlanBtn.addEventListener("click", function() {
                    const durEl = document.getElementById("pl-plan-duration");
                    const dur = durEl ? Number(durEl.value) : 24;
                    const siwesObj = ensureSiwesMeta();
                    siwesObj.curriculumPlan = {
                        durationWeeks: dur,
                        generatedAt: todayIso(),
                        weeks: buildCurriculumTemplate(dur, setup),
                    };
                    writeState(state);
                    renderSiwesLogbook();
                    toast(dur + "-week outline prepared from your placement schedule.", "success");
                });
            }
            main.querySelectorAll("[data-prep-plan-week]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const wNum = Number(btn.getAttribute("data-prep-plan-week"));
                    const existingWk = state.data.siwes.logbook.find(function(lw) { return Number(lw.week) === wNum; });
                    if (existingWk) {
                        editingLogbookId = existingWk.id;
                        draftAttachments = existingWk.attachments ? existingWk.attachments.slice() : [];
                        draftVoiceIds = existingWk.voiceNoteIds ? existingWk.voiceNoteIds.slice() : [];
                        showLogbookForm = true;
                        renderSiwesLogbook();
                        return;
                    }
                    const planItem = (ensureSiwesMeta().curriculumPlan.weeks || []).find(function(pw) { return Number(pw.week) === wNum; });
                    const wStart = planItem && planItem.weekStart ? planItem.weekStart : (setup.startDate ? getMondayIso(addDaysIso(setup.startDate, (wNum - 1) * 7)) : getMondayIso(todayIso()));
                    const slots = configuredDays.length ? computeWeekWorkingSlots(wStart, configuredDays) : [];
                    const newWk = {
                        id: uid("lb"),
                        week: wNum,
                        weekStart: wStart,
                        dateRange: slots.length ? formatWeekRangeLabel(slots) : (planItem ? planItem.dateRange : "Week " + wNum),
                        status: "Draft",
                        summary: planItem ? ("Planned focus (draft — update with actual work performed): " + planItem.focus) : "",
                        tools: "",
                        skills: "",
                        dailyRecordIds: [],
                        challenges: "",
                        dayEntries: {},
                        voiceNoteIds: [],
                        attachments: [],
                    };
                    state.data.siwes.logbook.push(newWk);
                    writeState(state);
                    editingLogbookId = newWk.id;
                    draftAttachments = [];
                    draftVoiceIds = [];
                    showLogbookForm = true;
                    renderSiwesLogbook();
                    toast("Week " + wNum + " draft opened with your configured working days.", "success");
                });
            });
            main.querySelectorAll("[data-dl-wk-svg]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const rec = state.data.siwes.logbook.find(function(x) { return x.id === btn.getAttribute("data-dl-wk-svg"); });
                    if (!rec || !rec.diagram) return;
                    const svgStr = buildBwDiagramSvg(rec.diagram);
                    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "siwes-week-" + rec.week + "-diagram.svg";
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
                });
            });
            const sEl = document.getElementById("view-search");
            if (sEl) {
                sEl.addEventListener("input", function() {
                    const pos = sEl.selectionStart || 0;
                    searchFilter = sEl.value;
                    renderSiwesLogbook();
                    const next = document.getElementById("view-search");
                    if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_e) { /* ignore */ } }
                });
            }
            main.querySelectorAll("[data-toggle-lb]").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    const id = btn.getAttribute("data-toggle-lb");
                    const card = main.querySelector('[data-lb-card="' + id + '"]');
                    const lbl = main.querySelector('[data-lb-tlabel="' + id + '"]');
                    const willOpen = !expandedLogbookWeeks.has(id);
                    if (willOpen) expandedLogbookWeeks.add(id);
                    else expandedLogbookWeeks.delete(id);
                    if (card) card.classList.toggle("is-open", willOpen);
                    if (lbl) lbl.textContent = willOpen ? "Collapse" : "Expand";
                    btn.setAttribute("aria-expanded", String(willOpen));
                });
            });
            const eb = document.getElementById("empty-lb-btn");
            if (eb) eb.addEventListener("click", function() {
                editingLogbookId = null;
                draftAttachments = [];
                draftVoiceIds = [];
                showLogbookForm = true;
                renderSiwesLogbook();
            });
            main.querySelectorAll("[data-lb-audio]").forEach(function(el) { bindAudioCards(el, "siwes", { onChanged: renderSiwesLogbook }); });
            main.querySelectorAll("[data-edit-lb]").forEach(function(b) {
                b.addEventListener("click", function() {
                    editingLogbookId = b.getAttribute("data-edit-lb");
                    const rec = state.data.siwes.logbook.find(function(x) { return x.id === editingLogbookId; });
                    draftAttachments = rec && rec.attachments ? rec.attachments.slice() : [];
                    draftVoiceIds = rec && rec.voiceNoteIds ? rec.voiceNoteIds.slice() : [];
                    showLogbookForm = true;
                    renderSiwesLogbook();
                });
            });
            main.querySelectorAll("[data-del-lb]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-lb");
                    confirmAction("Delete weekly entry?", "Remove this week from your local logbook?", "Delete", function() {
                        expandedLogbookWeeks.delete(id);
                        state.data.siwes.logbook = state.data.siwes.logbook.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                    });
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
        function openSwepRecordModal(existing) {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="sp-form">' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="sp-station">Workshop station</label><input class="input" id="sp-station" type="text" value="' + esc(existing ? existing.station : "") + '" required /></div><div class="field"><label class="field-label" for="sp-week">Week</label><input class="input" id="sp-week" type="text" value="' + esc(existing ? existing.week : "Week 1") + '" required /></div></div>' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="sp-sup">Instructor</label><input class="input" id="sp-sup" type="text" value="' + esc(existing ? existing.supervisor : "") + '" /></div><div class="field"><label class="field-label" for="sp-status">Status</label><select class="select" id="sp-status"><option value="In progress"' + (existing && existing.status === "In progress" ? " selected" : "") + '>In progress</option><option value="Completed"' + (existing && existing.status === "Completed" ? " selected" : "") + ">Completed</option></select></div></div>" +
                '<div class="field"><label class="field-label" for="sp-sum">Practical summary</label><textarea class="textarea" id="sp-sum" required>' + esc(existing ? existing.summary : "") + "</textarea></div>" +
                '<div class="modal-footer"><button class="btn btn-primary" type="submit">Save record</button></div></form>';
            const modal = openModal({ title: existing ? "Edit programme record" : "Add programme record", content: wrap });
            wrap.querySelector("#sp-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const payload = { id: existing ? existing.id : uid("sp"), station: wrap.querySelector("#sp-station").value.trim(), week: wrap.querySelector("#sp-week").value.trim(), supervisor: wrap.querySelector("#sp-sup").value.trim(), status: wrap.querySelector("#sp-status").value, summary: wrap.querySelector("#sp-sum").value.trim() };
                if (existing) Object.assign(existing, payload);
                else state.data.swep.programmeRecords.push(payload);
                modal.close();
                saveAndRefresh();
            });
        }

        function renderSwepRecords() {
            setCrumb("SWEP", "Programme Records");
            setQuickAction("Add record", function() { openSwepRecordModal(); });
            const rows = state.data.swep.programmeRecords;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--mint"><div><span class="module-eyebrow">SWEP</span><h1 class="view-title">Programme Records</h1><p class="view-subtitle">Workshop units and rotations recorded during SWEP.</p></div></div>' +
                (rows.length ?
                    '<div class="panel"><div class="entry-list">' + rows.map(function(r) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(r.station) + " · " + esc(r.week) + '</p><p class="entry-desc">' + esc(r.summary) + '</p><div class="meta-line"><span class="status-text ' + (r.status === "Completed" ? "status-text--done" : "status-text--active") + '">' + esc(r.status) + "</span>" + (r.supervisor ? '<span class="meta-sep">·</span><span>' + esc(r.supervisor) + "</span>" : "") + '</div></div><div class="entry-actions"><button class="inline-action" type="button" data-edit-sp="' + r.id + '">Edit</button><button class="inline-action inline-action--danger" type="button" data-del-sp="' + r.id + '">Delete</button></div></div>';
                    }).join("") + "</div></div>" :
                    renderEmpty("No workshop rotations yet", "Add your first station to begin tracking SWEP.", "Add rotation", "empty-sp-btn")) +
                "</div>";
            const eb = document.getElementById("empty-sp-btn");
            if (eb) eb.addEventListener("click", function() { openSwepRecordModal(); });
            main.querySelectorAll("[data-edit-sp]").forEach(function(b) { b.addEventListener("click", function() { const item = rows.find(function(x) { return x.id === b.getAttribute("data-edit-sp"); }); if (item) openSwepRecordModal(item); }); });
            main.querySelectorAll("[data-del-sp]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-sp");
                    confirmAction("Delete programme record?", "Remove this workshop rotation permanently from local storage?", "Delete", function() {
                        state.data.swep.programmeRecords = state.data.swep.programmeRecords.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Programme record deleted.");
                    });
                });
            });
        }

        function openSwepActivityModal() {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="sa-form">' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="sa-date">Date</label><input class="input" id="sa-date" type="date" value="' + todayIso() + '" required /></div><div class="field"><label class="field-label" for="sa-type">Frequency</label><select class="select" id="sa-type"><option value="Daily">Daily</option><option value="Weekly">Weekly</option></select></div></div>' +
                '<div class="field"><label class="field-label" for="sa-title">Activity</label><input class="input" id="sa-title" type="text" required /></div>' +
                '<div class="field"><label class="field-label" for="sa-notes">Notes</label><textarea class="textarea" id="sa-notes" required></textarea></div>' +
                '<div class="modal-footer"><button class="btn btn-primary" type="submit">Save</button></div></form>';
            const modal = openModal({ title: "Log SWEP activity", content: wrap });
            wrap.querySelector("#sa-form").addEventListener("submit", function(e) {
                e.preventDefault();
                state.data.swep.activities.unshift({ id: uid("sa"), date: wrap.querySelector("#sa-date").value, type: wrap.querySelector("#sa-type").value, title: wrap.querySelector("#sa-title").value.trim(), notes: wrap.querySelector("#sa-notes").value.trim(), status: "Completed" });
                modal.close();
                saveAndRefresh();
                toast("Activity logged.", "success");
            });
        }

        function renderSwepActivities() {
            setCrumb("SWEP", "Activities");
            setQuickAction("Add activity", openSwepActivityModal);
            const rows = state.data.swep.activities;
            const voices = state.data.swep.voiceNotes;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header module-header--mint"><div><span class="module-eyebrow">SWEP</span><h1 class="view-title">Activities</h1><p class="view-subtitle">Daily and weekly practical workshop entries with integrated voice reflections.</p></div></div>' +
                (rows.length ?
                    '<div class="panel"><div class="entry-list">' + rows.map(function(r) {
                        return '<div class="entry-row"><div class="entry-main"><p class="entry-title">' + esc(r.title) + '</p><p class="entry-desc">' + esc(r.notes) + '</p><div class="meta-line"><span>' + esc(r.type) + '</span><span class="meta-sep">·</span><span>' + esc(formatDate(r.date)) + '</span></div></div><button class="inline-action inline-action--danger" type="button" data-del-sa="' + r.id + '">Delete</button></div>';
                    }).join("") + "</div></div>" :
                    renderEmpty("No activities logged", "Record bench work and lab observations here.", "Add activity", "empty-sa-btn")) +
                '<div class="panel" style="margin-top: 1.5rem;"><div class="panel-head"><h2 class="panel-title">Workshop voice notes</h2><span class="field-hint">' + voices.length + ' saved locally</span></div><div class="panel-body" style="display: grid; gap: 1rem;">' +
                '<div id="swep-act-recorder"></div>' +
                (voices.length ?
                    '<div class="audio-list" id="swep-act-audio-list">' + voices.map(function(v) { return renderAudioCardMarkup(v); }).join("") + "</div>" :
                    '<p class="field-hint">No SWEP voice notes recorded yet.</p>') +
                "</div></div></div>";
            const eb = document.getElementById("empty-sa-btn");
            if (eb) eb.addEventListener("click", openSwepActivityModal);
            mountVoiceRecorder(document.getElementById("swep-act-recorder"), "swep", {
                defaultPrefix: "SWEP workshop note",
                onSaved: function() { renderSwepActivities(); },
            });
            const vList = document.getElementById("swep-act-audio-list");
            if (vList) bindAudioCards(vList, "swep", { onChanged: renderSwepActivities });
            main.querySelectorAll("[data-del-sa]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-sa");
                    confirmAction("Delete activity?", "Remove this SWEP activity permanently from local storage?", "Delete", function() {
                        state.data.swep.activities = state.data.swep.activities.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Activity deleted.");
                    });
                });
            });
        }

        function openEvidenceModal(key) {
            const wrap = document.createElement("div");
            wrap.innerHTML =
                '<form class="modal-form" id="ev-form">' +
                '<div class="field"><label class="field-label" for="ev-title">Evidence title</label><input class="input" id="ev-title" type="text" required /></div>' +
                '<div class="field"><label class="field-label" for="ev-file">Choose file</label><input class="input" id="ev-file" type="file" /><div class="upload-feedback" id="ev-upload-feedback" hidden></div></div>' +
                '<div class="field"><label class="field-label" for="ev-note">Description</label><input class="input" id="ev-note" type="text" /></div>' +
                '<div class="modal-footer"><button class="btn btn-primary" type="submit" id="ev-save-btn">Save evidence</button></div></form>';
            const modal = openModal({ title: "Attach evidence", content: wrap });
            const fb = wrap.querySelector("#ev-upload-feedback");
            wrap.querySelector("#ev-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const file = wrap.querySelector("#ev-file").files[0];
                const saveBtn = wrap.querySelector("#ev-save-btn");
                const commit = function(url, fallbackNote) {
                    const entry = {
                        id: uid("ev"),
                        title: wrap.querySelector("#ev-title").value.trim(),
                        fileName: file ? file.name : "manual-record.txt",
                        fileSize: file ? formatFileSize(file.size) : "",
                        note: wrap.querySelector("#ev-note").value.trim() || fallbackNote || "Supporting record",
                        date: todayIso(),
                        previewUrl: url || "",
                    };
                    state.data[key].evidence.unshift(entry);
                    if (!writeState(state) && entry.previewUrl) {
                        entry.previewUrl = "";
                        entry.note = entry.note + " (Preview omitted: browser storage limit reached; full file storage requires backend integration.)";
                        writeState(state);
                        toast("Evidence saved without inline preview due to browser storage limit.", "info");
                    } else {
                        toast("Evidence saved.", "success");
                    }
                    modal.close();
                    renderView();
                };
                if (file) {
                    if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, true);
                    showInlineUploadProgress(fb, 15, "Reading " + file.name + "...");
                    const isImg = (file.type || "").indexOf("image/") === 0;
                    if (isImg) {
                        readFileWithProgress(file, {
                            onProgress: function(p) { showInlineUploadProgress(fb, p, p < 100 ? "Reading image (" + p + "%)..." : "Saving evidence...", p === 100 ? "is-success" : ""); },
                            onDone: function(dataUrl) { commit(dataUrl); },
                            onError: function() {
                                showInlineUploadProgress(fb, 100, "Could not preview image; saving file details instead.", "is-error");
                                if (saveBtn) window.KOLEVO_UI.setButtonLoading(saveBtn, false);
                                commit("", "File reference saved (preview unavailable in browser).");
                            },
                        });
                    } else {
                        showInlineUploadProgress(fb, 100, "File attached locally (" + formatFileSize(file.size) + ").", "is-success");
                        commit("");
                    }
                } else {
                    commit("");
                }
            });
        }

        function renderEvidence(key) {
            setCrumb(SERVICE_META[key].short, "Evidence");
            setQuickAction("Attach evidence", function() { openEvidenceModal(key); });
            const items = state.data[key].evidence;
            main.innerHTML =
                '<div class="view-stage"><div class="module-header ' + (key === "siwes" ? "module-header--blue" : "module-header--mint") + '"><div><span class="module-eyebrow">' + esc(SERVICE_META[key].short) + '</span><h1 class="view-title">Evidence</h1><p class="view-subtitle">Supporting photos and documents stored locally in this browser.</p></div></div>' +
                (items.length ?
                    '<div class="evidence-grid">' + items.map(function(it) {
                        return '<article class="evidence-card"><div class="evidence-preview">' + (it.previewUrl ? '<img src="' + esc(it.previewUrl) + '" alt="' + esc(it.title) + '" referrerpolicy="no-referrer" />' : ICONS.image) + '</div><div><p class="entry-title">' + esc(it.title) + '</p><p class="field-hint">' + esc(it.note) + '</p><p class="field-hint" style="margin-top: 0.3rem;">' + esc(it.fileName) + ' · ' + esc(formatDate(it.date)) + '</p></div><div style="display: flex; justify-content: flex-end;"><button class="inline-action inline-action--danger" type="button" data-del-ev="' + it.id + '">Remove</button></div></article>';
                    }).join("") + "</div>" :
                    renderEmpty("No evidence attached", "Attach sketches, signed sheets, or reference photos here.", "Attach first item", "empty-ev-btn")) +
                "</div>";
            const eb = document.getElementById("empty-ev-btn");
            if (eb) eb.addEventListener("click", function() { openEvidenceModal(key); });
            main.querySelectorAll("[data-del-ev]").forEach(function(b) {
                b.addEventListener("click", function() {
                    const id = b.getAttribute("data-del-ev");
                    confirmAction("Remove evidence?", "Delete this evidence item permanently from local browser storage?", "Remove", function() {
                        state.data[key].evidence = state.data[key].evidence.filter(function(x) { return x.id !== id; });
                        saveAndRefresh();
                        toast("Evidence removed.");
                    });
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
            const durationWeeks = inferPlacementDurationWeeks(setup.startDate, setup.endDate);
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
                        '<p class="siwes-ai-note">Uses only your saved academic profile, placement details, logbook entries, and evidence items you tick below—it never invents achievements, metrics, or unverified facts. Frontend draft preview awaiting live backend AI drafting.</p>' +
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
                        '<button class="btn btn-primary btn-sm" type="button" id="rep-ai-draft-btn">Prepare editable chapter draft</button>' +
                        '<span class="muted" style="font-size: 0.78rem;">Review and edit the draft before adding it to your chapter.</span>' +
                        '</div>' +
                        '<div id="rep-ai-output-wrap"></div>';
                }

                siwesBuilderHtml =
                    '<details class="siwes-ai-details" id="rep-ai-details" style="margin-bottom: 1rem;">' +
                    '<summary class="siwes-ai-summary">' +
                    '<span>AI-Assisted Chapter Drafting</span>' +
                    '<span class="siwes-ai-pill' + (aiStatus.active ? "" : " siwes-ai-pill--warn") + '">' + (aiStatus.active ? "Free Trial · Preview" : "Package required") + '</span>' +
                    '</summary>' +
                    '<div class="siwes-ai-panel-body">' + builderBody + '</div>' +
                    '</details>';
            }

            main.innerHTML =
                '<div class="view-stage"><div class="module-header ' + (isSiwesReport ? "module-header--blue" : "module-header--mint") + '"><div><span class="module-eyebrow">' + esc(SERVICE_META[key].short) + '</span><h1 class="view-title">' + esc(SERVICE_META[key].short) + ' Report Builder</h1><p class="view-subtitle">Draft each chapter locally and export a formatted academic PDF containing your saved records (voice audio excluded).</p></div><div class="module-actions"><button class="btn btn-pdf btn-sm" type="button" id="report-download-pdf">Download PDF</button></div></div>' +
                (isSiwesReport ? renderSiwesAiAccessBanner("rep-ai") : "") +
                '<div class="report-layout"><div class="chapter-nav">' + chapters.map(function(c) {
                    const wc = c.content.trim() ? c.content.trim().split(/\s+/).length : 0;
                    return '<button class="chapter-btn' + (c.id === sel.id ? " is-active" : "") + '" type="button" data-ch="' + c.id + '"><span>' + esc(c.title) + '</span><span class="mono" style="font-size: 0.72rem;">' + wc + "w</span></button>";
                }).join("") + '</div><div class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">' + esc(sel.title) + '</h2><span class="meta-line"><span id="report-wc">' + words + ' words</span>' + (sel.updatedAt ? '<span class="meta-sep">·</span><span>Saved ' + esc(formatDate(sel.updatedAt)) + "</span>" : "") + '</span></div><div class="panel-body">' + siwesBuilderHtml + '<textarea class="textarea" id="report-editor" style="min-height: 280px;" placeholder="Start writing...">' + esc(sel.content) + '</textarea><div style="display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.65rem; margin-top: 1rem;"><button class="btn btn-secondary" type="button" id="report-save-btn">Save draft</button><button class="btn btn-pdf" type="button" id="report-export-footer">Download PDF</button></div></div></div></div></div>';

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
                const outWrap = document.getElementById("rep-ai-output-wrap");
                if (draftBtn && outWrap) {
                    draftBtn.addEventListener("click", function() {
                        const chosenEvIds = Array.from(main.querySelectorAll("[data-rep-ev-id]:checked")).map(function(el) {
                            return el.getAttribute("data-rep-ev-id");
                        });
                        const generated = buildSiwesChapterDraft(sel.id, chosenEvIds);
                        outWrap.innerHTML =
                            '<div class="siwes-ai-output">' +
                            '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.5rem;">' +
                            '<span class="siwes-ai-pill">Draft · Requires student review</span>' +
                            '<span class="muted" style="font-size: 0.76rem;">Frontend template preview (no external AI call made)</span>' +
                            '</div>' +
                            '<textarea class="textarea" id="rep-ai-preview-text" rows="10" style="min-height: 200px;">' + esc(generated) + '</textarea>' +
                            '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.65rem;">' +
                            '<button class="btn btn-primary btn-sm" type="button" id="rep-ai-append-btn">Append to chapter draft</button>' +
                            '<button class="btn btn-secondary btn-sm" type="button" id="rep-ai-replace-btn">Replace chapter editor</button>' +
                            '<span class="muted" style="font-size: 0.76rem;">Click “Save draft” below after reviewing to persist changes.</span>' +
                            '</div></div>';

                        const prevArea = document.getElementById("rep-ai-preview-text");
                        const appendBtn = document.getElementById("rep-ai-append-btn");
                        const replaceBtn = document.getElementById("rep-ai-replace-btn");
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
                                ed.value = prevArea.value;
                                syncReportWc();
                                toast("Chapter editor updated with draft. Click Save draft once reviewed.");
                            });
                        }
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
                '<div class="notice notice--info" style="margin-bottom: 1rem;">Local demonstration mode: messages and attachments are stored in this browser only. Real-time delivery, shared history, membership permissions, and cloud storage require backend integration.</div>' +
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
                        const avatarHtml = mine && state.account.avatarDataUrl ?
                            '<img src="' + esc(state.account.avatarDataUrl) + '" alt="' + esc(m.author) + '" />' :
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
                    const avatarHtml = isMe && state.account.avatarDataUrl ?
                        '<img src="' + esc(state.account.avatarDataUrl) + '" alt="' + esc(name) + '" />' :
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
                '<div class="panel" style="max-width: 640px;"><div class="panel-body"><form class="auth-form" id="pf-form">' +
                '<div class="field"><label class="field-label" for="pf-name">Full name</label><input class="input" id="pf-name" type="text" value="' + esc(state.account.fullName) + '" required /></div>' +
                '<div class="form-grid-2"><div class="field"><label class="field-label" for="pf-email">Email</label><input class="input" id="pf-email" type="email" value="' + esc(state.account.email) + '" required /></div><div class="field"><label class="field-label" for="pf-user">Username</label><input class="input" id="pf-user" type="text" value="' + esc(state.account.username) + '" required /></div></div>' +
                '<div><button class="btn btn-primary" type="submit">Save profile</button></div></form></div></div></div>';
            document.getElementById("pf-form").addEventListener("submit", function(e) {
                e.preventDefault();
                state.account.fullName = document.getElementById("pf-name").value.trim();
                state.account.email = document.getElementById("pf-email").value.trim();
                state.account.username = document.getElementById("pf-user").value.trim();
                writeState(state);
                syncIdentity();
                toast("Profile saved.", "success");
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

        function exportServicePdf(serviceKey, triggerBtn) {
            const jspdfNS = window.jspdf;
            if (!jspdfNS || !jspdfNS.jsPDF) {
                toast("PDF library could not load. Check your internet connection and try again.", "error");
                return;
            }
            if (triggerBtn) window.KOLEVO_UI.setButtonLoading(triggerBtn, true);

            window.setTimeout(async function() {
                try {
                    const siwesDiagramPngs = {};
                    if (serviceKey === "siwes") {
                        const dWeeks = (state.data.siwes.logbook || []).slice().sort(function(a, b) {
                            return (Number(a.week) || 0) - (Number(b.week) || 0);
                        });
                        for (let di = 0; di < dWeeks.length; di += 1) {
                            const dw = dWeeks[di];
                            if (dw && dw.diagram && dw.diagram.enabled && dw.diagram.includeInPdf !== false) {
                                try {
                                    const svgStr = buildBwDiagramSvg(dw.diagram);
                                    const pngUrl = await svgStringToPngDataUrl(svgStr, 640, 240);
                                    if (pngUrl && /^data:image\/png;base64,/i.test(pngUrl)) {
                                        siwesDiagramPngs[dw.id || ("w" + dw.week)] = pngUrl;
                                    }
                                } catch (_diagErr) {
                                    // Gracefully skip diagram if browser cannot rasterise SVG
                                }
                            }
                        }
                    }

                    const jsPDF = jspdfNS.jsPDF;
                    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
                    const hasAutoTable = typeof doc.autoTable === "function";

                    const W = doc.internal.pageSize.getWidth();
                    const H = doc.internal.pageSize.getHeight();
                    const ML = 18;
                    const MR = 18;
                    const CW = W - ML - MR;
                    const NAVY = [24, 27, 58];
                    const ACCENT = serviceKey === "swep" ? [14, 159, 110] : serviceKey === "projects" ? [229, 83, 61] : [36, 87, 245];
                    const MUTED = [93, 99, 130];
                    const BODY = [52, 57, 86];
                    const BORDER = [214, 218, 232];
                    const TINT = [246, 247, 251];

                    const acct = state.account || {};
                    const acad = state.academic || {};
                    const setup = (serviceKey === "siwes" || serviceKey === "swep") ? (state.serviceSetup[serviceKey] || {}) : {};
                    const exportDate = formatDate(todayIso());
                    const prj = serviceKey === "projects" ? getActiveProject() : null;

                    const docLabel = serviceKey === "siwes" ?
                        "SIWES Industrial Training Report & Logbook" :
                        serviceKey === "swep" ?
                        "SWEP Practical Training Report & Log" :
                        (prj ? pdfSafe(prj.title) + " - Collaboration Record" : "Project Collaboration Report");

                    const tocEntries = [];
                    let y = 26;

                    function newContentPage() {
                        doc.addPage();
                        y = 26;
                    }

                    function ensureSpace(mm) {
                        if (y + mm > H - 22) newContentPage();
                    }

                    function addSection(num, title) {
                        ensureSpace(22);
                        const fullTitle = num ? num + ". " + title : title;
                        tocEntries.push({ title: fullTitle, page: doc.internal.getNumberOfPages() });
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(12.5);
                        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.text(pdfSafe(fullTitle), ML, y);
                        y += 2.2;
                        doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                        doc.setLineWidth(0.6);
                        doc.line(ML, y, ML + 26, y);
                        doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                        doc.setLineWidth(0.25);
                        doc.line(ML + 26, y, W - MR, y);
                        y += 6.5;
                    }

                    function addSubheading(text) {
                        ensureSpace(12);
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(10);
                        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.text(pdfSafe(text), ML, y);
                        y += 5;
                    }

                    function addParagraph(text, opts) {
                        const safe = pdfSafe(text || "");
                        if (!safe) return;
                        const size = (opts && opts.size) || 9.5;
                        const color = (opts && opts.color) || BODY;
                        const italic = Boolean(opts && opts.italic);
                        doc.setFont("helvetica", italic ? "italic" : "normal");
                        doc.setFontSize(size);
                        doc.setTextColor(color[0], color[1], color[2]);
                        const lines = doc.splitTextToSize(safe, CW);
                        const lineH = size * 0.48;
                        lines.forEach(function(ln) {
                            ensureSpace(lineH + 2);
                            doc.text(ln, ML, y);
                            y += lineH;
                        });
                        y += (opts && opts.after != null) ? opts.after : 3.2;
                    }

                    function addTable(head, bodyRows, colWidths) {
                        if (!hasAutoTable) {
                            bodyRows.forEach(function(row) { addParagraph(row.join(" | "), { size: 8.5, after: 1.5 }); });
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
                            rowPageBreak: "avoid",
                            margin: { top: 24, right: MR, bottom: 20, left: ML },
                            styles: {
                                font: "helvetica",
                                fontSize: 8.5,
                                cellPadding: 2.8,
                                textColor: BODY,
                                lineColor: BORDER,
                                lineWidth: 0.2,
                                overflow: "linebreak",
                                valign: "top",
                            },
                            headStyles: {
                                fillColor: NAVY,
                                textColor: [255, 255, 255],
                                fontStyle: "bold",
                                fontSize: 8.3,
                            },
                            alternateRowStyles: {
                                fillColor: TINT,
                            },
                            columnStyles: colStyles,
                        });
                        y = doc.lastAutoTable.finalY + 6;
                    }

                    // ---------- PAGE 1: FORMAL ACADEMIC COVER PAGE ----------
                    doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
                    doc.setLineWidth(0.75);
                    doc.rect(12, 12, W - 24, H - 24);
                    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                    doc.setLineWidth(0.25);
                    doc.rect(14.5, 14.5, W - 29, H - 29);

                    // Subtle top accent bar
                    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
                    doc.rect(14.5, 14.5, W - 29, 3.5, "F");
                    doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                    doc.rect(14.5, 18, W - 29, 1.2, "F");

                    // Subtle KOLEVO mark at top right inside cover
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8);
                    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                    doc.text("KOLEVO", W - 22, 27, { align: "right" });

                    // Institution & Department header block (Centered Formal Academic Style)
                    let cy = 48;
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(15);
                    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                    const instTitle = pdfSafe(acad.institution || "Institution Not Specified").toUpperCase();
                    doc.splitTextToSize(instTitle, W - 54).forEach(function(ln) {
                        doc.text(ln, W / 2, cy, { align: "center" });
                        cy += 6.5;
                    });
                    if (acad.faculty) {
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(10.5);
                        doc.setTextColor(BODY[0], BODY[1], BODY[2]);
                        doc.text(pdfSafe(acad.faculty), W / 2, cy + 2, { align: "center" });
                        cy += 7;
                    }
                    if (acad.department) {
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(10.5);
                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                        doc.text(pdfSafe("Department of " + acad.department.replace(/^Department\s+of\s+/i, "")), W / 2, cy + 2, { align: "center" });
                        cy += 7;
                    }
                    if (acad.programme) {
                        doc.setFont("helvetica", "italic");
                        doc.setFontSize(9.5);
                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                        doc.text(pdfSafe(acad.programme), W / 2, cy + 1, { align: "center" });
                        cy += 6;
                    }

                    // Divider
                    cy += 10;
                    doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                    doc.setLineWidth(0.8);
                    doc.line(W / 2 - 22, cy, W / 2 + 22, cy);
                    cy += 14;

                    // Formal Report Title
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8.5);
                    doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
                    const eyebrow = serviceKey === "siwes" ?
                        "STUDENTS' INDUSTRIAL WORK EXPERIENCE SCHEME" :
                        serviceKey === "swep" ?
                        "STUDENTS' WORK EXPERIENCE PROGRAMME" :
                        "ACADEMIC PROJECT COLLABORATION RECORD";
                    doc.text(eyebrow, W / 2, cy, { align: "center" });
                    cy += 9;

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(20);
                    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                    const coverTitle = serviceKey === "siwes" ?
                        "SIWES TECHNICAL REPORT & LOGBOOK" :
                        serviceKey === "swep" ?
                        "SWEP PRACTICAL TRAINING REPORT" :
                        pdfSafe((prj && prj.title) || "PROJECT COLLABORATION REPORT").toUpperCase();
                    doc.splitTextToSize(coverTitle, W - 56).forEach(function(ln) {
                        doc.text(ln, W / 2, cy, { align: "center" });
                        cy += 9;
                    });

                    // Formal Metadata Summary Table on Cover Page
                    const coverRows = [
                        ["Student Name", acct.fullName || "Not provided"],
                        ["Matriculation / Student ID", acad.matricId || "Not provided"],
                        ["Academic Level", acad.level || "Not provided"],
                        ["Email Address", acct.email || "Not provided"],
                    ];
                    if (serviceKey === "siwes" || serviceKey === "swep") {
                        coverRows.push(["Host Organisation", setup.orgName || "Not configured"]);
                        if (setup.orgAddress) coverRows.push(["Organisation Address", setup.orgAddress]);
                        coverRows.push(["Assigned Department / Unit", setup.unit || "Not specified"]);
                        coverRows.push([
                            "Workplace Supervisor", [setup.supervisor, setup.supervisorContact].filter(Boolean).join(" | ") || "Not assigned",
                        ]);
                        coverRows.push([
                            "Programme Period",
                            (setup.startDate || setup.endDate) ?
                            (formatDate(setup.startDate) + " to " + formatDate(setup.endDate)) :
                            "Not configured",
                        ]);
                    } else if (prj) {
                        coverRows.push(["Course / Category", prj.course || "Not specified"]);
                        coverRows.push(["Target Deadline", formatDate(prj.deadline)]);
                        coverRows.push(["Team Members", (prj.members || []).length ? prj.members.join(", ") : "None listed"]);
                    }
                    coverRows.push(["Date Prepared", exportDate]);

                    y = Math.max(cy + 14, 152);
                    if (hasAutoTable) {
                        doc.autoTable({
                            startY: y,
                            body: coverRows.map(function(r) { return [pdfSafe(r[0]), pdfSafe(r[1])]; }),
                            theme: "plain",
                            margin: { left: 28, right: 28 },
                            styles: {
                                font: "helvetica",
                                fontSize: 9.2,
                                cellPadding: { top: 3.4, bottom: 3.4, left: 4, right: 4 },
                                textColor: NAVY,
                                lineColor: BORDER,
                                lineWidth: { bottom: 0.2 },
                                overflow: "linebreak",
                            },
                            columnStyles: {
                                0: { fontStyle: "bold", textColor: MUTED, cellWidth: 56 },
                                1: { fontStyle: "normal", textColor: NAVY },
                            },
                        });
                    }

                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7.8);
                    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                    doc.text("Prepared with KOLEVO Academic Workspace | Exported from saved student records", W / 2, H - 21, { align: "center" });

                    // ---------- PAGE 2: RESERVED FOR TABLE OF CONTENTS ----------
                    doc.addPage();
                    const tocPageNum = 2;

                    // ---------- CONTENT PAGES START ON PAGE 3 ----------
                    newContentPage();

                    if (serviceKey === "siwes" || serviceKey === "swep") {
                        const isSiwes = serviceKey === "siwes";
                        const cfgDays = normalizeDays(setup.workingDays);
                        let figureCount = 0;

                        addSection("1", isSiwes ? "Student & Placement Profile" : "Student & Programme Profile");
                        addTable(
                            ["Field", "Details"], [
                                ["Full Name", acct.fullName || "Not provided"],
                                ["Email Address", acct.email || "Not provided"],
                                ["Institution", acad.institution || "Not provided"],
                                ["Institution Type", acad.institutionType || "Not provided"],
                                ["Faculty / School", acad.faculty || "Not provided"],
                                ["Academic Department", acad.department || "Not provided"],
                                ["Programme of Study", acad.programme || "Not provided"],
                                ["Matriculation / Student ID", acad.matricId || "Not provided"],
                                ["Academic Level", acad.level || "Not provided"],
                                ["Host Organisation", setup.orgName || "Not configured"],
                                ["Organisation Address", setup.orgAddress || "Not configured"],
                                ["Assigned Dept. / Unit", setup.unit || "Not specified"],
                                ["Workplace Supervisor", [setup.supervisor, setup.supervisorContact].filter(Boolean).join(" | ") || "Not assigned"],
                                ["Start Date", setup.startDate ? formatDate(setup.startDate) : "Not set"],
                                ["Expected Completion Date", setup.endDate ? formatDate(setup.endDate) : "Not set"],
                                ["Working Days", cfgDays.length ? cfgDays.join(", ") : "Not configured"],
                                ["Daily Hours", (setup.startTime || setup.endTime) ? ((setup.startTime || "--:--") + " - " + (setup.endTime || "--:--")) : "Not configured"],
                            ], [56, CW - 56]
                        );

                        if (isSiwes) {
                            // 2. Weekly Logbook Records
                            addSection("2", "Weekly Logbook Records");
                            const weeks = state.data.siwes.logbook.slice().sort(function(a, b) { return (Number(a.week) || 0) - (Number(b.week) || 0); });
                            if (!weeks.length) {
                                addParagraph("No weekly logbook entries have been recorded yet.", { italic: true, color: MUTED });
                            } else {
                                weeks.forEach(function(wk) {
                                    ensureSpace(28);
                                    addSubheading("Week " + wk.week + " | " + (wk.dateRange || "Date range not specified") + " [" + (wk.status || "Draft") + "]");
                                    addParagraph(wk.summary || "No weekly summary saved.", { after: 2.5 });
                                    const metaPairs = [];
                                    if (wk.tools) metaPairs.push("Tools & Equipment: " + wk.tools);
                                    if (wk.challenges) metaPairs.push("Challenges & Lessons: " + wk.challenges);
                                    if ((wk.voiceNoteIds || []).length) metaPairs.push("Voice Note: " + wk.voiceNoteIds.length + " attached (audio excluded from PDF export)");
                                    if ((wk.attachments || []).length) metaPairs.push("Attached Files: " + wk.attachments.map(function(a) { return a.name; }).join(", "));
                                    if (metaPairs.length) addParagraph(metaPairs.join("\n"), { size: 8.6, color: MUTED, after: 3 });

                                    const wStart = wk.weekStart || (setup.startDate ? getMondayIso(addDaysIso(setup.startDate, ((Number(wk.week) || 1) - 1) * 7)) : "");
                                    if (cfgDays.length && wStart) {
                                        const slots = computeWeekWorkingSlots(wStart, cfgDays);
                                        const slotRows = slots.map(function(sl) {
                                            const de = wk.dayEntries && wk.dayEntries[sl.day];
                                            const matchedDr = (!de || !de.text) ? state.data.siwes.dailyRecords.find(function(d) { return d.date === sl.date; }) : null;
                                            let desc = (de && de.text && de.text.trim()) ? de.text.trim() : (matchedDr ? [matchedDr.title, matchedDr.description].filter(Boolean).join(" - ") : "No entry recorded.");
                                            const hol = getNigerianHoliday(sl.date);
                                            const exc = getSiwesDayException(sl.date);
                                            if (hol) desc += "\n[Public Holiday: " + hol.name + "]";
                                            if (exc) desc += "\n[Exception: " + exc.type + (exc.note ? " - " + exc.note : "") + "]";
                                            const vCount = (de && Array.isArray(de.voiceNoteIds) ? de.voiceNoteIds.length : 0) + (matchedDr && Array.isArray(matchedDr.voiceNoteIds) ? matchedDr.voiceNoteIds.length : 0);
                                            if (vCount) desc += "\n[Voice note attached - audio excluded from PDF export]";
                                            return [sl.day + "\n" + formatDate(sl.date), desc];
                                        });
                                        addTable(["Working Day", "Activity Recorded"], slotRows, [38, CW - 38]);
                                    }

                                    const diagPng = siwesDiagramPngs[wk.id || ("w" + wk.week)];
                                    if (diagPng) {
                                        figureCount += 1;
                                        ensureSpace(64);
                                        try {
                                            doc.setDrawColor(40, 44, 62);
                                            doc.setLineWidth(0.35);
                                            doc.rect(ML, y, 136, 51);
                                            doc.addImage(diagPng, "PNG", ML + 1, y + 1, 134, 49, undefined, "FAST");
                                            doc.setFont("helvetica", "italic");
                                            doc.setFontSize(8.2);
                                            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                                            const diagLabel = "Figure " + figureCount + ": " + (wk.diagram.title || ("Week " + wk.week + " Technical Diagram")) + (wk.diagram.caption ? " - " + wk.diagram.caption : "");
                                            doc.text(pdfSafe(diagLabel), ML, y + 55.5);
                                            y += 61;
                                        } catch (_dImgErr) {
                                            addParagraph("[Technical diagram omitted - could not render for Week " + wk.week + "]", { size: 8, italic: true, color: MUTED });
                                        }
                                    }
                                });
                            }

                            // 3. Daily Activity Records
                            addSection("3", "Daily Activity Records");
                            const dailies = state.data.siwes.dailyRecords.slice().sort(function(a, b) { return String(a.date).localeCompare(String(b.date)); });
                            if (!dailies.length) {
                                addParagraph("No daily activity records have been saved yet.", { italic: true, color: MUTED });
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
                                    if ((d.voiceNoteIds || []).length) parts.push("[Voice note attached - audio excluded from PDF export]");
                                    return [formatDate(d.date) + "\n" + (d.dayOfWeek || getWeekdayName(d.date)), parts.join("\n") || "-", d.status || "Saved"];
                                });
                                addTable(["Date", "Activities & Observations", "Status"], dRows, [34, CW - 58, 24]);
                            }
                        } else {
                            // SWEP: Programme / Workshop Records
                            addSection("2", "Programme & Workshop Records");
                            const precs = state.data.swep.programmeRecords || [];
                            if (!precs.length) {
                                addParagraph("No workshop station records have been saved yet.", { italic: true, color: MUTED });
                            } else {
                                addTable(
                                    ["Station / Unit", "Week", "Supervisor", "Summary", "Status"],
                                    precs.map(function(r) { return [r.station || "-", r.week || "-", r.supervisor || "-", r.summary || "-", r.status || "-"]; }), [34, 18, 28, CW - 102, 22]
                                );
                            }

                            addSection("3", "Practical Activities");
                            const acts = state.data.swep.activities || [];
                            const swepVoices = state.data.swep.voiceNotes || [];
                            if (!acts.length) {
                                addParagraph("No practical activities have been recorded yet.", { italic: true, color: MUTED });
                            } else {
                                addTable(
                                    ["Date", "Type", "Activity & Notes", "Status"],
                                    acts.map(function(a) { return [formatDate(a.date), a.type || "-", [a.title, a.notes].filter(Boolean).join("\n"), a.status || "Saved"]; }), [28, 18, CW - 68, 22]
                                );
                            }
                            if (swepVoices.length) {
                                addParagraph("Note: " + swepVoices.length + " SWEP voice note(s) are stored locally in the browser. Audio files are excluded from PDF exports.", { size: 8.6, italic: true, color: MUTED });
                            }
                        }

                        // 4. Supporting Evidence References (+ optional image appendix)
                        addSection("4", "Supporting Evidence References");
                        const evList = state.data[serviceKey].evidence || [];
                        if (!evList.length) {
                            addParagraph("No supporting evidence items have been attached yet.", { italic: true, color: MUTED });
                        } else {
                            addTable(
                                ["Title", "File Name", "Date", "Description"],
                                evList.map(function(ev) { return [ev.title || "-", ev.fileName || "-", formatDate(ev.date), ev.note || "-"]; }), [42, 42, 26, CW - 110]
                            );
                            // Embed safe image evidence only (never corrupt/huge/audio)
                            const imgEvs = evList.filter(function(ev) {
                                return ev.previewUrl && /^data:image\/(png|jpeg|jpg);base64,/i.test(ev.previewUrl) && ev.previewUrl.length < 600000;
                            });
                            if (imgEvs.length) {
                                addSubheading("Evidence Image Appendix");
                                imgEvs.forEach(function(ev) {
                                    ensureSpace(68);
                                    try {
                                        const fmt = /^data:image\/png/i.test(ev.previewUrl) ? "PNG" : "JPEG";
                                        doc.addImage(ev.previewUrl, fmt, ML, y, 76, 52, undefined, "FAST");
                                        doc.setFont("helvetica", isSiwes ? "italic" : "normal");
                                        doc.setFontSize(8.2);
                                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                                        if (isSiwes) {
                                            figureCount += 1;
                                            const cap = "Figure " + figureCount + ": " + (ev.title || "Supporting Evidence") + (ev.note ? " - " + ev.note : "") + " (" + (ev.fileName || "image") + ")";
                                            doc.text(pdfSafe(cap), ML, y + 56.5);
                                        } else {
                                            doc.text(pdfSafe(ev.title + " (" + ev.fileName + ")"), ML, y + 56.5);
                                        }
                                        y += 63;
                                    } catch (_e) {
                                        addParagraph("[Image omitted - could not format " + ev.fileName + "]", { size: 8, italic: true, color: MUTED });
                                    }
                                });
                            }
                        }

                        // 5. Written Report Chapters / Sections
                        addSection("5", isSiwes ? "Technical Report Chapters" : "Report Sections");
                        const chapters = state.data[serviceKey].reportChapters || [];
                        chapters.forEach(function(ch) {
                            ensureSpace(18);
                            addSubheading(ch.title + (ch.updatedAt ? " (Saved " + formatDate(ch.updatedAt) + ")" : ""));
                            if (ch.content && ch.content.trim()) {
                                addParagraph(ch.content.trim(), { after: 5 });
                            } else {
                                addParagraph("Not completed yet.", { italic: true, color: MUTED, after: 4 });
                            }
                        });

                        // 6. Supervisor Sign-Off Block
                        ensureSpace(isSiwes ? 82 : 44);
                        addSection("6", "Supervisor Review & Sign-off");
                        addTable(
                            ["Role", "Name", "Signature", "Date"], [
                                [isSiwes ? "Workplace Supervisor" : "Workshop Supervisor", setup.supervisor || "", "\n\n", ""],
                                ["Academic / Departmental Supervisor", "", "\n\n", ""],
                                ["Student", acct.fullName || "", "\n\n", exportDate],
                            ], [52, 48, 46, CW - 146]
                        );
                        if (isSiwes) {
                            if (setup.supervisorContact) {
                                addParagraph("Workplace Supervisor Contact: " + setup.supervisorContact, { size: 8.6, color: MUTED, after: 3 });
                            }
                            ensureSpace(40);
                            const boxTop = y + 2;
                            const stampW = 66;
                            const stampH = 32;
                            const stampX = W - MR - stampW;
                            const commentW = CW - stampW - 8;

                            doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
                            doc.setLineWidth(0.35);
                            doc.rect(ML, boxTop, commentW, stampH);
                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(8.2);
                            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                            doc.text("Workplace Supervisor Remarks & Endorsement", ML + 3, boxTop + 5.5);
                            doc.setFont("helvetica", "normal");
                            doc.setFontSize(7.6);
                            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                            doc.text("Name: " + pdfSafe(setup.supervisor || "____________________________"), ML + 3, boxTop + stampH - 8);
                            doc.text("Signature / Date: _____________________________", ML + 3, boxTop + stampH - 3.2);

                            doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
                            doc.setLineWidth(0.4);
                            if (typeof doc.setLineDashPattern === "function") {
                                doc.setLineDashPattern([2, 1.5], 0);
                            }
                            doc.rect(stampX, boxTop, stampW, stampH);
                            if (typeof doc.setLineDashPattern === "function") {
                                doc.setLineDashPattern([], 0);
                            }
                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(7.8);
                            doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                            doc.text("OFFICIAL WORKPLACE STAMP", stampX + stampW / 2, boxTop + 6, { align: "center" });
                            doc.setFont("helvetica", "normal");
                            doc.setFontSize(7.1);
                            doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                            doc.text("Affix company / organisation stamp", stampX + stampW / 2, boxTop + stampH - 3.5, { align: "center" });
                            y = boxTop + stampH + 6;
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
                                    ["Target Deadline", formatDate(prj.deadline)],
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
                            addParagraph("Note: Task listings and status values record project coordination and are not a measure of academic quality.", { size: 8.3, italic: true, color: MUTED, after: 3 });
                            const tasks = state.data.projects.tasks.filter(function(t) { return t.projectId === prj.id; });
                            if (!tasks.length) {
                                addParagraph("No tasks have been recorded for this project yet.", { italic: true, color: MUTED });
                            } else {
                                addTable(
                                    ["Task / Deliverable", "Owner", "Due Date", "Status"],
                                    tasks.map(function(t) { return [t.title || "-", t.owner || "-", t.due ? formatDate(t.due) : "-", t.status || "-"]; }), [CW - 80, 32, 26, 22]
                                );
                            }

                            addSection("4", "Project Documentation");
                            const docs = state.data.projects.documents.filter(function(d) { return d.projectId === prj.id; });
                            if (!docs.length) {
                                addParagraph("No project documents logged yet.", { italic: true, color: MUTED });
                            } else {
                                addTable(
                                    ["Document Title", "Owner", "Updated", "Notes"],
                                    docs.map(function(d) { return [d.title || "-", d.owner || "-", formatDate(d.updated), d.note || "-"]; }), [48, 30, 26, CW - 104]
                                );
                            }

                            addSection("5", "Meeting Notes & Contribution Updates");
                            const meetings = state.data.projects.meetings.filter(function(m) { return m.projectId === prj.id; });
                            const discs = state.data.projects.discussions.filter(function(d) { return d.projectId === prj.id; });
                            if (!meetings.length && !discs.length) {
                                addParagraph("No meeting notes or discussion updates recorded yet.", { italic: true, color: MUTED });
                            } else {
                                if (meetings.length) {
                                    addSubheading("Meeting Notes");
                                    addTable(
                                        ["Date", "Meeting Title", "Notes"],
                                        meetings.map(function(m) { return [formatDate(m.date), m.title || "-", m.notes || "-"]; }), [28, 48, CW - 76]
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

                            addSection("6", "Announcements");
                            const anns = state.data.projects.announcements.filter(function(a) { return a.projectId === prj.id; });
                            if (!anns.length) {
                                addParagraph("No announcements recorded yet.", { italic: true, color: MUTED });
                            } else {
                                addTable(
                                    ["Date", "Announcement", "Details"],
                                    anns.map(function(a) { return [formatDate(a.date), a.title || "-", a.body || "-"]; }), [28, 46, CW - 74]
                                );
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
                    doc.setLineWidth(0.7);
                    doc.line(ML, ty, ML + 28, ty);
                    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                    doc.setLineWidth(0.25);
                    doc.line(ML + 28, ty, W - MR, ty);
                    ty += 11;

                    tocEntries.forEach(function(item) {
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(10.2);
                        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
                        doc.text(pdfSafe(item.title), ML, ty);
                        doc.setFont("helvetica", "bold");
                        doc.text(String(item.page), W - MR, ty, { align: "right" });
                        doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                        doc.setLineDashPattern([0.7, 1.4], 0);
                        const titleW = doc.getTextWidth(pdfSafe(item.title));
                        if (ML + titleW + 4 < W - MR - 8) {
                            doc.line(ML + titleW + 4, ty - 0.8, W - MR - 8, ty - 0.8);
                        }
                        doc.setLineDashPattern([], 0);
                        ty += 9;
                    });

                    ty += 8;
                    doc.setFont("helvetica", "italic");
                    doc.setFontSize(8.5);
                    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                    doc.text("All entries reflect records saved by the student at the time of export. Voice recordings are excluded.", ML, ty);

                    // ---------- RUNNING HEADERS & FOOTERS (PAGES 2..N) ----------
                    const totalPages = doc.internal.getNumberOfPages();
                    for (let p = 2; p <= totalPages; p++) {
                        doc.setPage(p);
                        // Header
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(7.8);
                        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
                        doc.text(pdfSafe(docLabel).slice(0, 74), ML, 13.5);
                        doc.setFont("helvetica", "bold");
                        doc.text("KOLEVO", W - MR, 13.5, { align: "right" });
                        doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
                        doc.setLineWidth(0.25);
                        doc.line(ML, 16, W - MR, 16);

                        // Footer
                        doc.line(ML, H - 14.5, W - MR, H - 14.5);
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(7.8);
                        doc.text(pdfSafe((acct.fullName || "Student") + (acad.matricId ? " | " + acad.matricId : "")), ML, H - 10);
                        doc.text("Page " + p + " of " + totalPages, W - MR, H - 10, { align: "right" });
                    }

                    const slug = pdfSafe(acad.matricId || acct.fullName || "student").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
                    const prefix = serviceKey === "siwes" ? "SIWES-Report" : serviceKey === "swep" ? "SWEP-Report" : "Project-Collaboration-Report";
                    doc.save(prefix + (slug ? "-" + slug : "") + ".pdf");
                    toast("PDF downloaded (" + totalPages + " pages).", "success");
                } catch (err) {
                    toast("Could not generate PDF: " + (err && err.message ? err.message : "unexpected error"), "error");
                } finally {
                    if (triggerBtn) window.KOLEVO_UI.setButtonLoading(triggerBtn, false);
                }
            }, 60);
        }

        function renderAcademicSetup() {
            setCrumb("Account", "Academic Setup");
            setQuickAction(null, null);
            const a = state.academic;

            const serviceCardMeta = [
                { key: "siwes", title: "SIWES / Industrial Training", desc: "Daily records, working-day weekly logbooks, evidence, and technical report export.", icon: ICONS.book, linkLabel: "Placement", linkView: "placement" },
                { key: "swep", title: "SWEP", desc: "Workshop stations, practical activities, voice reflections, and training report export.", icon: ICONS.wrench, linkLabel: "Placement", linkView: "placement" },
                { key: "projects", title: "Project Collaboration", desc: "Shared tasks, Brainstorming Room, documentation, meeting notes, and PDF export.", icon: ICONS.users, linkLabel: "My Projects", linkView: "projects-list" },
            ];

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--indigo"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Academic Setup</h1><p class="view-subtitle">Manage your institution details and choose which services appear in your workspace.</p></div>' +
                '<div class="module-actions"><button class="btn btn-secondary btn-sm" type="button" id="ac-open-placement">Placement</button></div></div>' +
                '<form id="ac-form" style="display: grid; gap: 1.25rem; max-width: 920px;">' +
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
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="ac-faculty">Faculty / school (optional)</label><input class="input" id="ac-faculty" type="text" value="' + esc(a.faculty || "") + '" placeholder="e.g. Faculty of Engineering" /></div>' +
                '<div class="field"><label class="field-label" for="ac-prog">Programme of study (optional)</label><input class="input" id="ac-prog" type="text" value="' + esc(a.programme || "") + '" placeholder="e.g. B.Eng. Electrical & Electronics" /></div>' +
                "</div>" +
                '<div class="form-grid-3">' +
                '<div class="field"><label class="field-label" for="ac-dept">Academic department</label><input class="input" id="ac-dept" type="text" value="' + esc(a.department) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="ac-level">Academic level</label><input class="input" id="ac-level" type="text" value="' + esc(a.level) + '" required /></div>' +
                '<div class="field"><label class="field-label" for="ac-matric">Matriculation / student ID</label><input class="input mono" id="ac-matric" type="text" value="' + esc(a.matricId) + '" required /></div>' +
                "</div></div></section>" +
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Active services</h2><span class="field-hint">Only selected modules show in your sidebar</span></div><div class="panel-body">' +
                '<div class="active-services-grid">' +
                serviceCardMeta.map(function(sc) {
                    const active = state.services.includes(sc.key);
                    return (
                        '<div class="ac-service-card' + (active ? " is-active" : "") + '" data-svc="' + sc.key + '" data-svc-card="' + sc.key + '">' +
                        '<div class="ac-service-top">' +
                        '<span class="ac-service-icon">' + sc.icon + "</span>" +
                        '<label class="ac-service-toggle"><input type="checkbox" data-ac-svc="' + sc.key + '"' + (active ? " checked" : "") + " /><span class=\"ac-service-status\" data-svc-status=\"" + sc.key + "\">" + (active ? "Active" : "Off") + "</span></label>" +
                        "</div>" +
                        '<h3 class="ac-service-title">' + esc(sc.title) + "</h3>" +
                        '<p class="ac-service-desc">' + esc(sc.desc) + "</p>" +
                        '<div class="ac-service-foot">' +
                        '<span class="field-hint" data-svc-hint="' + sc.key + '">' + (active ? "Enabled in sidebar" : "Hidden") + "</span>" +
                        '<button class="inline-action" type="button" data-ac-jump="' + sc.linkView + '">' + esc(sc.linkLabel) + " &rarr;</button>" +
                        "</div></div>"
                    );
                }).join("") +
                "</div></div></section>" +
                '<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem;">' +
                '<span class="field-hint">Looking for organisation name, assigned unit, supervisor, or working days? Open <strong>Placement</strong>.</span>' +
                '<button class="btn btn-primary" type="submit" id="ac-save-btn">Save academic setup</button>' +
                "</div></form></div>";

            document.getElementById("ac-open-placement").addEventListener("click", function() { navigate("placement"); });
            mountInstitutionCombobox(
                document.getElementById("ac-inst"),
                document.getElementById("ac-type")
            );

            main.querySelectorAll("[data-ac-svc]").forEach(function(chk) {
                chk.addEventListener("change", function() {
                    const k = chk.getAttribute("data-ac-svc");
                    const card = main.querySelector('[data-svc-card="' + k + '"]');
                    const stat = main.querySelector('[data-svc-status="' + k + '"]');
                    const hint = main.querySelector('[data-svc-hint="' + k + '"]');
                    if (card) card.classList.toggle("is-active", chk.checked);
                    if (stat) stat.textContent = chk.checked ? "Active" : "Off";
                    if (hint) hint.textContent = chk.checked ? "Enabled in sidebar" : "Hidden";
                });
            });

            main.querySelectorAll("[data-ac-jump]").forEach(function(btn) {
                btn.addEventListener("click", function(e) {
                    e.stopPropagation();
                    navigate(btn.getAttribute("data-ac-jump"));
                });
            });

            function serviceHasRecords(svcKey) {
                if (svcKey === "siwes") {
                    return state.data.siwes.logbook.length > 0 || state.data.siwes.dailyRecords.length > 0 || state.data.siwes.evidence.length > 0;
                }
                if (svcKey === "swep") {
                    return state.data.swep.programmeRecords.length > 0 || state.data.swep.activities.length > 0 || state.data.swep.evidence.length > 0;
                }
                if (svcKey === "projects") {
                    return (state.data.projects.items || []).length > 0 || (state.data.projects.tasks || []).length > 0;
                }
                return false;
            }

            document.getElementById("ac-form").addEventListener("submit", function(e) {
                e.preventDefault();
                const selected = [];
                main.querySelectorAll("[data-ac-svc]:checked").forEach(function(c) { selected.push(c.getAttribute("data-ac-svc")); });
                if (!selected.length) { toast("Keep at least one active service selected.", "error"); return; }

                const removedWithData = state.services.filter(function(k) {
                    return !selected.includes(k) && serviceHasRecords(k);
                });

                const commitSave = function() {
                    const btn = document.getElementById("ac-save-btn");
                    window.KOLEVO_UI.setButtonLoading(btn, true);
                    window.setTimeout(async function() {
                        state.academic.institution = document.getElementById("ac-inst").value.trim();
                        state.academic.institutionType = document.getElementById("ac-type").value.trim();
                        state.academic.faculty = document.getElementById("ac-faculty").value.trim();
                        state.academic.programme = document.getElementById("ac-prog").value.trim();
                        state.academic.department = document.getElementById("ac-dept").value.trim();
                        state.academic.level = document.getElementById("ac-level").value.trim();
                        state.academic.matricId = document.getElementById("ac-matric").value.trim();
                        state.services = selected;
                        writeState(state);
                        syncIdentity();
                        renderSidebar();
                        if (authUser) {
                            await syncProfileToServer(false);
                        }
                        window.KOLEVO_UI.setButtonLoading(btn, false);
                        toast("Academic setup updated.", "success");
                    }, 160);
                };

                if (removedWithData.length) {
                    const names = removedWithData.map(function(k) { return SERVICE_META[k] ? SERVICE_META[k].short : k; }).join(", ");
                    confirmAction(
                        "Disable active service?",
                        names + " already has saved records. Disabling hides it from your sidebar so you won't see it until you re-enable it. Your records remain safely stored locally.",
                        "Disable service",
                        commitSave
                    );
                } else {
                    commitSave();
                }
            });
        }

        function renderPlacementSetup() {
            setCrumb("Account", "Placement");
            setQuickAction(null, null);
            const activePlacements = ["siwes", "swep"].filter(function(k) { return state.services.includes(k); });

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--blue"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Placement</h1><p class="view-subtitle">Configure your host organisation, assigned workplace department, supervisor, dates, and actual working days.</p></div>' +
                '<div class="module-actions"><button class="btn btn-secondary btn-sm" type="button" id="pl-open-academic">Academic Setup</button></div></div>' +
                (!activePlacements.length ?
                    renderEmpty("No placement service active", "Enable SIWES or SWEP inside Academic Setup to configure workplace placement details and working days.", "Open Academic Setup", "pl-empty-btn") :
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
                            '<div class="form-grid-2">' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-sup">Workplace supervisor</label><input class="input" id="pl-' + k + '-sup" type="text" value="' + esc(s.supervisor || "") + '" placeholder="Full name / title" /></div>' +
                            '<div class="field"><label class="field-label" for="pl-' + k + '-supc">Supervisor email or phone (optional)</label><input class="input" id="pl-' + k + '-supc" type="text" value="' + esc(s.supervisorContact || "") + '" placeholder="Optional contact for PDF report" /></div>' +
                            "</div>" +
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
                    '<div style="display: flex; justify-content: flex-end;"><button class="btn btn-primary" type="submit" id="pl-save-btn">Save placement</button></div>' +
                    "</form>") +
                "</div>";

            document.getElementById("pl-open-academic").addEventListener("click", function() { navigate("academic"); });
            const eb = document.getElementById("pl-empty-btn");
            if (eb) eb.addEventListener("click", function() { navigate("academic"); });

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
                form.addEventListener("submit", function(e) {
                    e.preventDefault();
                    const btn = document.getElementById("pl-save-btn");
                    window.KOLEVO_UI.setButtonLoading(btn, true);
                    window.setTimeout(function() {
                        activePlacements.forEach(function(k) {
                            state.serviceSetup[k] = state.serviceSetup[k] || {};
                            state.serviceSetup[k].orgName = document.getElementById("pl-" + k + "-org").value.trim();
                            state.serviceSetup[k].orgAddress = document.getElementById("pl-" + k + "-addr").value.trim();
                            state.serviceSetup[k].unit = document.getElementById("pl-" + k + "-unit").value.trim();
                            state.serviceSetup[k].supervisor = document.getElementById("pl-" + k + "-sup").value.trim();
                            state.serviceSetup[k].supervisorContact = document.getElementById("pl-" + k + "-supc").value.trim();
                            state.serviceSetup[k].startDate = document.getElementById("pl-" + k + "-start").value;
                            state.serviceSetup[k].endDate = document.getElementById("pl-" + k + "-end").value;
                            state.serviceSetup[k].startTime = document.getElementById("pl-" + k + "-rtime").value;
                            state.serviceSetup[k].endTime = document.getElementById("pl-" + k + "-ctime").value;
                            state.serviceSetup[k].workingDays = normalizeDays(state.serviceSetup[k].workingDays);
                        });
                        writeState(state);
                        if (authUser) {
                            syncProfileToServer(false);
                        }
                        window.KOLEVO_UI.setButtonLoading(btn, false);
                        toast("Placement saved.", "success");
                    }, 160);
                });
            }
        }

        function renderSettings() {
            setCrumb("Account", "Settings");
            setQuickAction(null, null);
            const s = state.settings || {};
            const acctName = state.account.fullName || "Student";
            const avatarMarkup = state.account.avatarDataUrl ?
                '<img src="' + esc(state.account.avatarDataUrl) + '" alt="' + esc(acctName) + ' profile photo" />' :
                esc(getInitials(acctName));

            main.innerHTML =
                '<div class="view-stage">' +
                '<div class="module-header module-header--violet"><div><span class="module-eyebrow">Account</span><h1 class="view-title">Settings</h1><p class="view-subtitle">Manage your account details, profile photo, password preview, and preferences.</p></div></div>' +
                '<div class="notice notice--info" style="margin-bottom: 1.25rem; max-width: 760px;">' + (authUser ? "Signed in with Supabase Auth. Profile, academic setup, and preferences sync securely to your KOLEVO account." : "Local preview mode: changes are saved in this browser only. Configure Supabase Auth to sync profiles and manage credentials.") + "</div>" +
                '<div style="display: grid; gap: 1.25rem; max-width: 760px;">' +
                // 1. Personal Info & Profile Photo
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Personal information &amp; profile photo</h2></div><div class="panel-body">' +
                '<div class="settings-photo-row">' +
                '<div class="settings-avatar-lg" id="set-avatar-preview">' + avatarMarkup + "</div>" +
                '<div style="display: grid; gap: 0.45rem;">' +
                '<p class="field-label">Profile photo</p>' +
                '<p class="field-hint">Choose an image to display beside your name and messages.</p>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">' +
                '<label class="btn btn-secondary btn-sm" style="cursor: pointer;">Upload photo<input id="set-photo-input" type="file" hidden /></label>' +
                (state.account.avatarDataUrl ? '<button class="btn btn-secondary btn-sm" type="button" id="set-photo-remove" style="color: var(--coral-700);">Remove photo</button>' : "") +
                "</div>" +
                '<div class="upload-feedback" id="set-photo-feedback" hidden></div></div></div>' +
                '<form class="auth-form" id="set-profile-form" novalidate>' +
                '<div class="field"><label class="field-label" for="set-name">Full name</label><input class="input" id="set-name" type="text" value="' + esc(state.account.fullName || "") + '" required /></div>' +
                '<div class="form-grid-2">' +
                '<div class="field"><label class="field-label" for="set-email">Email address</label><input class="input" id="set-email" type="email" value="' + esc(state.account.email || "") + '"' + (authUser ? " readonly" : " required") + " /></div>" +
                '<div class="field"><label class="field-label" for="set-user">Username</label><input class="input" id="set-user" type="text" value="' + esc(state.account.username || "") + '" required /></div>' +
                "</div>" +
                '<div id="set-profile-err" class="field-error" hidden></div>' +
                '<div><button class="btn btn-primary btn-sm" type="submit" id="set-profile-save">Save personal info</button></div>' +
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
                '<p class="field-hint">' + (authUser ? "Password updates are handled directly through Supabase Auth." : "Passwords are never stored in browser storage. Sign in with Supabase Auth to update credentials.") + "</p>" +
                '<div><button class="btn btn-secondary btn-sm" type="submit" id="set-pw-save">' + (authUser ? "Update password" : "Validate password change") + "</button></div>" +
                "</form></div></section>" +
                // 3. Notifications & Reminder Preferences
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Notifications &amp; reminders</h2></div><div class="panel-body" style="display: grid; gap: 0.25rem;">' +
                '<label class="toggle-row"><span><strong class="field-label" style="display: block;">Show open reminders on Dashboard</strong><span class="field-hint">Displays pending SIWES and SWEP deadlines on your main Dashboard.</span></span><input type="checkbox" id="set-digest"' + (s.reminderDigest !== false ? " checked" : "") + " /></label>" +
                '<label class="toggle-row"><span><strong class="field-label" style="display: block;">Email notification preference</strong><span class="field-hint">Saved preference for future email alerts once backend delivery is connected.</span></span><input type="checkbox" id="set-notify-email"' + (s.notifyEmail !== false ? " checked" : "") + " /></label>" +
                '<label class="toggle-row"><span><strong class="field-label" style="display: block;">Weekly logbook summary reminder</strong><span class="field-hint">Prompt preference to finish weekly log summaries before week close.</span></span><input type="checkbox" id="set-notify-weekly"' + (s.notifyWeeklySummary !== false ? " checked" : "") + " /></label>" +
                '<label class="toggle-row"><span><strong class="field-label" style="display: block;">Project Collaboration updates</strong><span class="field-hint">Preference for task and announcement alerts across collaborative projects.</span></span><input type="checkbox" id="set-notify-projects"' + (s.notifyProjectUpdates !== false ? " checked" : "") + " /></label>" +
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
                // 4. Account Information Summary
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Account summary</h2></div><div class="panel-body">' +
                '<div class="summary-rows">' +
                '<div><span class="summary-label">Account mode</span><span class="summary-value">' + (authUser ? "Supabase Auth account" : (state.isSample ? "Sample preview workspace" : "Local preview account")) + "</span></div>" +
                '<div><span class="summary-label">Institution</span><span class="summary-value">' + esc(state.academic.institution || "Not set") + "</span></div>" +
                '<div><span class="summary-label">Active services</span><span class="summary-value">' + esc(state.services.map(function(k) { return SERVICE_META[k] ? SERVICE_META[k].label : k; }).join(" · ")) + "</span></div>" +
                '<div><span class="summary-label">Created</span><span class="summary-value">' + esc(formatDate(state.account.createdAt || todayIso())) + "</span></div>" +
                "</div></div></section>" +
                // 5. Session, Data & Account Management
                '<section class="panel" style="margin-bottom: 0;"><div class="panel-head"><h2 class="panel-title">Session &amp; account</h2></div><div class="panel-body" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">' +
                '<div><p class="field-label" style="margin-bottom: 0.25rem;">Sign out or manage your stored data</p><p class="field-hint">Resetting removes local browser records. Deleting your account removes your KOLEVO profile and authentication account permanently.</p></div>' +
                '<div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">' +
                '<button class="btn btn-secondary btn-sm" type="button" id="set-signout-btn">Sign out</button>' +
                '<button class="btn btn-secondary btn-sm" type="button" id="reset-btn">Reset local data</button>' +
                (authUser ? '<button class="btn btn-secondary btn-sm" type="button" id="delete-account-btn" style="color: var(--coral-700);">Delete account</button>' : "") +
                "</div></div></section>" +
                "</div></div>";

            // Profile photo handlers (no arbitrary format/size blocks; graceful storage handling + progress feedback)
            document.getElementById("set-photo-input").addEventListener("change", function(e) {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const fb = document.getElementById("set-photo-feedback");
                if (file.type && file.type.indexOf("image/") !== 0) {
                    showInlineUploadProgress(fb, 100, "Selected file is not a supported browser image format.", "is-error");
                    toast("Choose an image file that your browser can display.", "error");
                    e.target.value = "";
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
                            showInlineUploadProgress(fb, 100, "Browser storage could not hold this image. Cloud storage will support larger uploads.", "is-error");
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
                rmPhotoBtn.addEventListener("click", function() {
                    delete state.account.avatarDataUrl;
                    writeState(state);
                    syncIdentity();
                    renderSettings();
                    toast("Profile photo removed.");
                });
            }

            // Personal info submit
            document.getElementById("set-profile-form").addEventListener("submit", async function(e) {
                e.preventDefault();
                const err = document.getElementById("set-profile-err");
                err.hidden = true;
                const name = document.getElementById("set-name").value.trim();
                const email = document.getElementById("set-email").value.trim();
                const user = document.getElementById("set-user").value.trim();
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
                if (!/^[a-zA-Z0-9._-]{3,24}$/.test(user)) {
                    err.textContent = "Username must be 3–24 letters, numbers, dots, or underscores.";
                    err.hidden = false;
                    return;
                }
                const btn = document.getElementById("set-profile-save");
                window.KOLEVO_UI.setButtonLoading(btn, true);
                state.account.fullName = name;
                if (!authUser) state.account.email = email;
                state.account.username = user;
                writeState(state);
                syncIdentity();
                if (authUser) {
                    const synced = await syncProfileToServer(false);
                    window.KOLEVO_UI.setButtonLoading(btn, false);
                    if (synced) toast("Personal information saved to your account.", "success");
                    return;
                }
                window.KOLEVO_UI.setButtonLoading(btn, false);
                toast("Personal information saved.", "success");
            });

            // Change password (updates directly via Supabase Auth when signed in)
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
                window.setTimeout(function() {
                    document.getElementById("set-pw-form").reset();
                    pwStrength.setAttribute("data-score", "0");
                    window.KOLEVO_UI.setButtonLoading(btn, false);
                    toast("Password format validated. Sign in with Supabase Auth to update credentials.", "success");
                }, 180);
            });

            // Preference toggles
            state.settings = state.settings || {};
            const persistSetting = function(msg) {
                writeState(state);
                if (authUser) syncProfileToServer(true);
                toast(msg, "success");
            };
            document.getElementById("set-digest").addEventListener("change", function(e) {
                state.settings.reminderDigest = e.target.checked;
                persistSetting("Reminder display preference saved.");
            });
            document.getElementById("set-notify-email").addEventListener("change", function(e) {
                state.settings.notifyEmail = e.target.checked;
                persistSetting("Preference saved.");
            });
            document.getElementById("set-notify-weekly").addEventListener("change", function(e) {
                state.settings.notifyWeeklySummary = e.target.checked;
                persistSetting("Preference saved.");
            });
            document.getElementById("set-notify-projects").addEventListener("change", function(e) {
                state.settings.notifyProjectUpdates = e.target.checked;
                persistSetting("Preference saved.");
            });
            document.getElementById("set-lead-days").addEventListener("change", function(e) {
                state.settings.reminderLeadDays = e.target.value;
                persistSetting("Lead time preference saved.");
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
            document.getElementById("reset-btn").addEventListener("click", function() {
                confirmAction("Reset local data?", "This clears your locally stored records, photos, and voice notes.", "Reset", async function() {
                    localStorage.removeItem(STORAGE_KEY);
                    if (window.indexedDB) window.indexedDB.deleteDatabase(AUDIO_DB_NAME);
                    setSessionActive(false, true);
                    if (auth && auth.isAuthenticated()) {
                        await auth.signOut({ redirectUrl: "./register.html" });
                        return;
                    }
                    window.location.replace("./register.html");
                });
            });
            const deleteAcctBtn = document.getElementById("delete-account-btn");
            if (deleteAcctBtn && auth && authUser) {
                deleteAcctBtn.addEventListener("click", function() {
                    confirmAction(
                        "Delete your KOLEVO account?",
                        "This permanently removes your KOLEVO profile and authentication account. This action cannot be undone.",
                        "Delete account",
                        async function() {
                            try {
                                await auth.deleteAccount();
                                localStorage.removeItem(STORAGE_KEY);
                                if (window.indexedDB) window.indexedDB.deleteDatabase(AUDIO_DB_NAME);
                                setSessionActive(false, true);
                                window.location.replace("./index.html");
                            } catch (err) {
                                toast(auth.formatAuthError(err), "error");
                            }
                        }
                    );
                });
            }
        }

        function renderView() {
            switch (currentView) {
                case "dashboard":
                    return renderDashboard();
                case "siwes-overview":
                    return renderServiceOverview("siwes");
                case "siwes-logbook":
                    return renderSiwesLogbook();
                case "siwes-daily":
                    return renderSiwesDaily();
                case "siwes-voice":
                    return renderSiwesDaily();
                case "siwes-evidence":
                    return renderEvidence("siwes");
                case "siwes-reports":
                    return renderReports("siwes");
                case "siwes-reminders":
                    return renderReminders("siwes");
                case "swep-overview":
                    return renderServiceOverview("swep");
                case "swep-records":
                    return renderSwepRecords();
                case "swep-activities":
                    return renderSwepActivities();
                case "swep-voice":
                    return renderSwepActivities();
                case "swep-evidence":
                    return renderEvidence("swep");
                case "swep-reports":
                    return renderReports("swep");
                case "swep-reminders":
                    return renderReminders("swep");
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