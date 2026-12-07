/* Aasana.lk - bus seat booking demo (front-end only, sample data) */
(function () {
  "use strict";

  const L = window.AASANA_I18N;

  /* ---------------- Data ---------------- */
  const CITIES = {
    "Colombo": [6.9271, 79.8612, "Western"],
    "Kandy": [7.2906, 80.6337, "Central"],
    "Galle": [6.0535, 80.2210, "Southern"],
    "Matara": [5.9549, 80.5550, "Southern"],
    "Jaffna": [9.6615, 80.0255, "Northern"],
    "Trincomalee": [8.5874, 81.2152, "Eastern"],
    "Batticaloa": [7.7310, 81.6747, "Eastern"],
    "Badulla": [6.9934, 81.0550, "Uva"],
    "Ella": [6.8667, 81.0466, "Uva"],
    "Nuwara Eliya": [6.9497, 80.7891, "Central"],
    "Kurunegala": [7.4863, 80.3647, "North Western"],
    "Anuradhapura": [8.3114, 80.4037, "North Central"],
    "Polonnaruwa": [7.9403, 81.0188, "North Central"],
    "Dambulla": [7.8731, 80.6511, "Central"],
    "Vavuniya": [8.7514, 80.4971, "Northern"],
    "Negombo": [7.2008, 79.8737, "Western"],
    "Ratnapura": [6.6828, 80.3992, "Sabaragamuwa"],
    "Hambantota": [6.1241, 81.1185, "Southern"],
    "Kataragama": [6.4134, 81.3346, "Uva"],
    "Kalmunai": [7.4167, 81.8167, "Eastern"]
  };

  const OPERATORS = [
    { name: "Ruhunu Express", color: "#0d7a63" },
    { name: "Hill Country Travels", color: "#3c6e2f" },
    { name: "Lanka Star Lines", color: "#5865f2" },
    { name: "Northern Pearl", color: "#b2367a" },
    { name: "Kandyan Comfort", color: "#9a5b13" },
    { name: "Southern Breeze", color: "#0b7fab" },
    { name: "Island Link Coaches", color: "#d0532a" },
    { name: "Sapphire Line", color: "#274b9f" },
    { name: "Ceylon Royal", color: "#7a3fb3" }
  ];

  const TYPES = {
    normal: { label: "Normal", cls: "normal", rate: 3.6, speed: 34, left: 2, right: 3, rows: 10, back: 6, amen: [] },
    semi: { label: "Semi Luxury", cls: "semi", rate: 5.8, speed: 38, left: 2, right: 3, rows: 9, back: 6, amen: ["usb"] },
    lux: { label: "A/C Luxury", cls: "lux", rate: 9.4, speed: 44, left: 2, right: 2, rows: 10, back: 5, amen: ["ac", "usb", "recline", "water"] },
    super: { label: "Super Luxury", cls: "super", rate: 12.5, speed: 48, left: 2, right: 1, rows: 12, back: 4, amen: ["ac", "wifi", "usb", "recline", "tv", "water"] }
  };

  const AMEN = {
    ac: ["i-snow", "A/C"], wifi: ["i-wifi", "Wi-Fi"], usb: ["i-plug", "USB"],
    recline: ["i-recline", "Recliner"], tv: ["i-tv", "TV"], water: ["i-water", "Water"]
  };

  const POPULAR = [
    { from: "Colombo", to: "Kandy", img: "kandy.jpg", note: "Temple of the Tooth · 3 hrs", tag: "Most booked", size: "big" },
    { from: "Colombo", to: "Galle", img: "galle.jpg", note: "Southern Expressway · 2 hrs" },
    { from: "Colombo", to: "Badulla", img: "ella-bridge.jpg", note: "Via Ella & Bandarawela" },
    { from: "Colombo", to: "Trincomalee", img: "trinco.jpg", note: "Night coaches available", size: "wide", tag: "Beach season" },
    { from: "Colombo", to: "Nuwara Eliya", img: "tea-roads.jpg", note: "Little England · tea country" },
    { from: "Colombo", to: "Matara", img: "matara.jpg", note: "Via Mirissa & Weligama" },
    { from: "Colombo", to: "Dambulla", img: "sigiriya.jpg", note: "Gateway to Sigiriya", size: "wide" },
    { from: "Kandy", to: "Colombo", img: "colombo.jpg", note: "Every 20 minutes", size: "wide" }
  ];

  const BOOKING_FEE = 75;
  const MAX_SEATS = 6;

  /* ---------------- Helpers ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const icon = (id, extra = "") => `<svg class="icon" ${extra}><use href="#${id}"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null"); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  /* ---------------- Motion ---------------- */
  // Animations are on for everyone. A device that asks for less motion (or a phone in battery saver) gets a one-tap switch to turn them off.
  const asksCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, calm = store("aasana-calm") === "yes";
  document.documentElement.dataset.motion = calm ? "off" : "on";

  /* ---------------- Language ---------------- */
  let lang = store("aasana-lang") === "si" ? "si" : "en";
  const SI = () => lang === "si";
  /** Dynamic string: t("busesFound", {n: 3}) */
  function t(key, vars) {
    const pair = L.DYN[key];
    let s = pair ? pair[SI() ? 1 : 0] : key;
    if (vars && typeof s === "string") s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ""));
    return s;
  }
  const city = (c) => (SI() && L.CITY[c] ? L.CITY[c][0] : c);
  const province = (c) => (SI() && L.CITY[c] ? L.CITY[c][1] : CITIES[c][2]);
  const typeLabel = (k) => (SI() ? L.TYPES[k] : TYPES[k].label);
  const amenLabel = (k) => (SI() ? L.AMEN[k] : AMEN[k][1]);
  const lkr = (n) => (SI() ? "රු. " : "LKR ") + Math.round(n).toLocaleString("en-LK");
  const routeLabel = (f, to) => `${city(f)} → ${city(to)}`;
  function places(c) {
    const list = L.PLACES[c] || L.GENERIC_PLACES.map(([en, si]) => [en.replace("{c}", c), si.replace("{c}", L.CITY[c] ? L.CITY[c][0] : c)]);
    return list.map((p) => p[SI() ? 1 : 0]);
  }

  // English text for static elements is read from the HTML once, so switching back is exact.
  const EN = {};
  $$("[data-i18n]").forEach((el) => (EN[el.dataset.i18n] = el.textContent));
  $$("[data-i18n-html]").forEach((el) => (EN[el.dataset.i18nHtml] = el.innerHTML));
  $$("[data-i18n-ph]").forEach((el) => (EN[el.dataset.i18nPh] = el.placeholder));
  $$("[data-i18n-toast]").forEach((el) => (EN[el.dataset.i18nToast] = el.dataset.toast));
  $$("[data-i18n-label]").forEach((el) => (EN[el.dataset.i18nLabel] = el.getAttribute("aria-label")));
  const st = (k) => (SI() && L.SI[k] ? L.SI[k] : EN[k]);

  function applyStatic() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = st(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = st(el.dataset.i18nHtml)));
    $$("[data-i18n-ph]").forEach((el) => (el.placeholder = st(el.dataset.i18nPh)));
    $$("[data-i18n-toast]").forEach((el) => (el.dataset.toast = st(el.dataset.i18nToast)));
    $$("[data-i18n-label]").forEach((el) => el.setAttribute("aria-label", st(el.dataset.i18nLabel)));
    $$(".rlabel").forEach((el) => { const [f, to] = el.dataset.route.split("|"); el.textContent = routeLabel(f, to); });
    $("#langBtnText").textContent = t("langBtn");
    $("#langHint").textContent = t("langHint");
    $("#motionAsk span").textContent = t(calm ? "motionOff" : "motionAsk"); $("#motionOn").textContent = t(calm ? "motionOn" : "motionStop");
    document.title = SI() ? "Aasana.lk - බස් ආසන ඔන්ලයින් වෙන් කරගන්න" : "Aasana.lk - Book Bus Seats Online in Sri Lanka";
    ["#fromInput", "#toInput"].forEach((s) => { const c = cityOf($(s).value); if (c) $(s).value = city(c); });
    renderSteppers();
    renderRoutesGrid();
    renderBoard();
    renderMap();
  }

  function setLang(l) {
    lang = l; store("aasana-lang", l);
    applyStatic();
    if (S.view && S.view !== "home") render(S.view, true);
    toast(t("langToast"));
  }

  /* ---------------- Dates & times ---------------- */
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  function km(a, b) {
    const [la1, lo1] = CITIES[a], [la2, lo2] = CITIES[b];
    const R = 6371, r = Math.PI / 180;
    const d = Math.acos(Math.min(1, Math.sin(la1 * r) * Math.sin(la2 * r) + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r))) * R;
    return Math.max(25, Math.round(d * 1.32));
  }
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());

  const SI_DAYS = ["ඉරිදා", "සඳුදා", "අඟහරුවාදා", "බදාදා", "බ්‍රහස්පතින්දා", "සිකුරාදා", "සෙනසුරාදා"];
  const SI_DAYS_SHORT = ["ඉරිදා", "සඳුදා", "අඟහ", "බදාදා", "බ්‍රහස්", "සිකු", "සෙන"];
  const SI_MONTHS = ["ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්"];
  /** style: "long" (Monday 30 November), "day" (Mon 30), "full" (30 Nov 2026) */
  function fmtDate(s, style = "long") {
    const d = parseISO(s);
    if (SI()) {
      const m = SI_MONTHS[d.getMonth()], wd = SI_DAYS[d.getDay()];
      if (style === "day") return `${SI_DAYS_SHORT[d.getDay()]} ${d.getDate()}`;
      if (style === "full") return `${d.getFullYear()} ${m} ${d.getDate()}`;
      return `${m} ${d.getDate()}, ${wd}`;
    }
    const opt = { long: { weekday: "long", day: "numeric", month: "long" }, day: { weekday: "short", day: "numeric" }, full: { day: "numeric", month: "short", year: "numeric" } }[style];
    return d.toLocaleDateString("en-GB", opt);
  }
  function fmtTime(min) {
    min = ((min % 1440) + 1440) % 1440;
    const h = Math.floor(min / 60), m = min % 60, h12 = ((h + 11) % 12) + 1;
    return SI() ? `${h < 12 ? "පෙ.ව." : "ප.ව."} ${h12}:${pad(m)}` : `${h12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
  }
  const fmtDur = (min) => (SI() ? `පැය ${Math.floor(min / 60)} මි. ${pad(min % 60)}` : `${Math.floor(min / 60)}h ${pad(min % 60)}m`);

  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 2800);
  }

  /* ---------------- Bus generator ---------------- */
  function seatLayout(type) {
    const ty = TYPES[type], cols = ty.left + ty.right; const grid = []; let n = 1;
    for (let r = 0; r < ty.rows; r++) {
      const row = [];
      for (let c = 0; c < ty.left; c++) row.push(n++);
      row.push(null);
      for (let c = 0; c < ty.right; c++) row.push(n++);
      grid.push(row);
    }
    const back = []; for (let c = 0; c < ty.back; c++) back.push(n++);
    grid.push(back);
    return { grid, total: n - 1, cols: cols + 1 };
  }

  function genBuses(from, to, date) {
    const rand = rng(hashStr(from + "|" + to + "|" + date));
    const dist = km(from, to);
    const count = 7 + Math.floor(rand() * 5);
    const long = dist > 220;
    const list = [];
    const typeKeys = ["normal", "semi", "lux", "lux", "super", "semi", "lux"];
    for (let i = 0; i < count; i++) {
      const type = typeKeys[Math.floor(rand() * typeKeys.length)];
      const ty = TYPES[type];
      const op = OPERATORS[Math.floor(rand() * OPERATORS.length)];
      let dep = long && rand() < .45 ? 18 * 60 + Math.floor(rand() * 5.5 * 60) : 4 * 60 + Math.floor(rand() * 15 * 60);
      dep = Math.round(dep / 15) * 15;
      const dur = Math.round((dist / ty.speed) * 60 * (0.92 + rand() * 0.18) / 5) * 5;
      const price = Math.max(type === "normal" ? 180 : 350, Math.round((dist * ty.rate) / 10) * 10);
      const lay = seatLayout(type);
      const fill = 0.25 + rand() * 0.6;
      const booked = {};
      for (let s = 1; s <= lay.total; s++) if (rand() < fill) booked[s] = rand() < 0.3 ? "f" : "m";
      const amen = ty.amen.slice();
      if (type === "lux" && rand() < .5) amen.splice(1, 0, "wifi");
      if (type === "semi" && rand() < .4) amen.push("recline");
      list.push({
        id: `${hashStr(from + to + date + i).toString(36).slice(0, 5).toUpperCase()}`,
        op, type, dep, dur, price, booked, amen,
        total: lay.total,
        rating: (3.8 + rand() * 1.1).toFixed(1),
        busNo: `N${["A", "B", "C", "D"][Math.floor(rand() * 4)]}-${1000 + Math.floor(rand() * 8999)}`,
        dist
      });
    }
    const seen = new Set();
    return list.filter((b) => { const k = b.dep + b.op.name; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const seatsLeft = (b) => b.total - Object.keys(b.booked).length;
  const initials = (name) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  /* ---------------- State ---------------- */
  const S = {
    from: "Colombo", to: "", date: today(), buses: [], bus: null, seats: [],
    board: 0, drop: 0, pax: [], contact: {}, pay: "card", booking: null,
    f: { types: new Set(), slots: new Set(), amen: new Set(), sort: "dep" }
  };

  /* ---------------- Router ---------------- */
  const VIEWS = ["home", "results", "seats", "details", "pay", "ticket"];
  function go(view) { if (location.hash.slice(1) === view) render(view); else location.hash = view; }
  function render(view, keepScroll) {
    if (!VIEWS.includes(view)) view = "home";
    const need = { results: () => S.to, seats: () => S.bus, details: () => S.seats.length, pay: () => S.pax.length, ticket: () => S.booking };
    if (need[view] && !need[view]()) { view = "home"; history.replaceState(null, "", "#home"); }
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
    document.body.classList.toggle("has-bar", view === "seats");
    S.view = view;
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "instant" });
    ({ results: renderResults, seats: renderSeats, details: renderDetails, pay: renderPay, ticket: renderTicket }[view] || (() => {}))();
    fillShared();
    updateHeader();
  }
  window.addEventListener("hashchange", () => render(location.hash.slice(1)));

  function updateHeader() { document.body.classList.toggle("is-home", S.view === "home"); $("#header").classList.toggle("on-hero", S.view === "home" && window.scrollY < 40); }
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------------- Stepper ---------------- */
  function renderSteppers() {
    const names = t("steps");
    $$(".stepper").forEach((el) => {
      const cur = +el.dataset.step;
      el.innerHTML = names.map((s, i) => {
        const n = i + 1, cls = n < cur ? "done" : n === cur ? "now" : "";
        return `<div class="${cls}"><i>${n < cur ? icon("i-check") : n}</i><span>${s}</span></div>`;
      }).join("");
    });
  }

  /* ---------------- Home ---------------- */
  function minPrice(from, to) { return Math.max(350, Math.round((km(from, to) * TYPES.semi.rate) / 10) * 10); }

  function renderRoutesGrid() {
    $("#routesGrid").innerHTML = POPULAR.map((r) => {
      const si = L.POPULAR[`${r.from}|${r.to}`] || [];
      const note = SI() && si[0] ? si[0] : r.note;
      const tag = r.tag ? (SI() && si[1] ? si[1] : r.tag) : "";
      return `<button class="route-card" data-route="${r.from}|${r.to}">
        <img src="assets/img/${r.img}" alt="${r.to}, Sri Lanka" loading="lazy">
        <span class="route-info">
          <b>${city(r.from)} - ${city(r.to)}</b>
          <small>${note}</small>
          <span class="route-price">${t("from")} <b>${lkr(minPrice(r.from, r.to))}</b></span>
        </span>
      </button>`;
    }).join("");
  }

  // City lookup: accepts English or Sinhala names
  function cityOf(v) {
    const raw = (v || "").trim(), q = raw.toLowerCase(); if (!q) return undefined;
    return Object.keys(CITIES).find((c) => c.toLowerCase() === q || (L.CITY[c] && L.CITY[c][0] === raw));
  }

  $$("[data-combo]").forEach((field) => {
    const input = $("input", field), box = $(".suggest", field);
    let hl = -1;
    const list = () => {
      const raw = input.value.trim(), q = raw.toLowerCase();
      const other = cityOf((field.dataset.combo === "from" ? $("#toInput") : $("#fromInput")).value);
      const items = Object.keys(CITIES).filter((c) => {
        if (c === other) return false;
        if (!q || cityOf(raw) === c) return true;
        const si = L.CITY[c] || ["", ""];
        return c.toLowerCase().includes(q) || CITIES[c][2].toLowerCase().startsWith(q) || si[0].includes(raw) || si[1].startsWith(raw);
      });
      hl = items.length ? 0 : -1;
      box.innerHTML = items.length
        ? items.map((c, i) => `<button type="button" data-city="${c}" class="${i === hl ? "hl" : ""}"><span class="pin">${icon("i-pin")}</span>${city(c)}${SI() ? ` <span class="en-sub">${c}</span>` : ""}<small>${province(c)}</small></button>`).join("")
        : `<div style="padding:.8rem;color:var(--muted);font-size:.9rem">${t("noCity")}</div>`;
      $$(".suggest.open").forEach((x) => x !== box && x.classList.remove("open"));
      box.classList.add("open");
      field.classList.add("is-open");
    };
    const shut = () => { box.classList.remove("open"); field.classList.remove("is-open"); };
    input.addEventListener("focus", () => { input.select(); list(); });
    input.addEventListener("input", list);
    input.addEventListener("keydown", (e) => {
      const btns = $$("button", box);
      if (!btns.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); hl = (hl + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length;
        btns.forEach((b, i) => b.classList.toggle("hl", i === hl)); btns[hl].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && box.classList.contains("open") && hl >= 0) { e.preventDefault(); pick(btns[hl].dataset.city); }
      else if (e.key === "Escape") shut();
    });
    box.addEventListener("mousedown", (e) => { const b = e.target.closest("[data-city]"); if (b) { e.preventDefault(); pick(b.dataset.city); } });
    input.addEventListener("blur", () => {
      shut();
      const match = cityOf(input.value);
      if (match) input.value = city(match);
    });
    function pick(c) {
      input.value = city(c); shut();
      if (field.dataset.combo === "from") $("#toInput").focus(); else $("#dateInput").focus();
    }
  });

  /* a tap anywhere else closes the city lists */
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest("[data-combo]")) $$("[data-combo]").forEach((f) => { $(".suggest", f).classList.remove("open"); f.classList.remove("is-open"); }); });

  $("#swapBtn").addEventListener("click", () => { const a = $("#fromInput"), b = $("#toInput"); [a.value, b.value] = [b.value, a.value]; });

  const dateInput = $("#dateInput");
  dateInput.min = today(); dateInput.max = addDays(today(), 60); dateInput.value = today();
  function nextSat() { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return iso(d); }
  function syncChips() {
    $$(".chip[data-day]").forEach((c) => c.classList.toggle("active", (c.dataset.day === "5" ? nextSat() : addDays(today(), +c.dataset.day)) === dateInput.value));
  }
  $$(".chip[data-day]").forEach((c) => c.addEventListener("click", () => { dateInput.value = c.dataset.day === "5" ? nextSat() : addDays(today(), +c.dataset.day); syncChips(); }));
  dateInput.addEventListener("change", syncChips);
  syncChips();

  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const from = cityOf($("#fromInput").value), to = cityOf($("#toInput").value);
    if (!from) { toast(t("errFrom")); $("#fromInput").focus(); return; }
    if (!to) { toast(t("errTo")); $("#toInput").focus(); return; }
    if (from === to) { toast(t("errSame")); return; }
    search(from, to, dateInput.value || today());
  });

  function search(from, to, date) {
    if (date < today()) date = today();
    Object.assign(S, { from, to, date, bus: null, seats: [] });
    S.buses = genBuses(from, to, date);
    if (date === today()) { const now = new Date(), cut = now.getHours() * 60 + now.getMinutes() + 30; S.buses = S.buses.filter((b) => b.dep >= cut); }
    $("#fromInput").value = city(from); $("#toInput").value = city(to); dateInput.value = date; syncChips();
    go("results");
  }

  /* ---------------- Results ---------------- */
  const slotOf = (dep) => Math.floor((dep % 1440) / 360);

  function renderResults() {
    $("#resRoute").innerHTML = `${city(S.from)} ${icon("i-right")} ${city(S.to)}`;
    $("#resMeta").textContent = `${fmtDate(S.date, "long")} · ${t("approxKm", { km: km(S.from, S.to) })}`;
    const days = [-1, 0, 1, 2].map((n) => addDays(S.date, n)).filter((d) => d >= today());
    $("#dayNav").innerHTML = days.map((d) => `<button data-date="${d}" class="${d === S.date ? "on" : ""}">${d === today() ? t("today") : fmtDate(d, "day")}</button>`).join("");
    const counts = {};
    S.buses.forEach((b) => (counts[b.type] = (counts[b.type] || 0) + 1));
    $("#typeFilters").innerHTML = Object.keys(TYPES).filter((k) => counts[k]).map((k) =>
      `<label class="check"><input type="checkbox" data-type="${k}" ${S.f.types.has(k) ? "checked" : ""}> ${typeLabel(k)}<small>${counts[k]}</small></label>`).join("");
    $$("#timeFilters .time-btn").forEach((b) => b.classList.toggle("on", S.f.slots.has(+b.dataset.slot)));
    $$("[data-amen]").forEach((c) => (c.checked = S.f.amen.has(c.dataset.amen)));
    $$("#sortTabs button").forEach((b) => b.classList.toggle("on", b.dataset.sort === S.f.sort));
    renderBusList();
  }

  function emptyBox(emoji, title, text, btnAttr, btnText) {
    return `<div class="panel empty"><div style="font-size:2.5rem">${emoji}</div><h3 style="color:var(--ink);margin:.5rem 0 .3rem">${title}</h3><p style="margin:0 0 1rem">${text}</p><button class="btn btn-brand btn-sm" ${btnAttr}>${btnText}</button></div>`;
  }

  function renderBusList() {
    if (!S.buses.length) {
      $("#resCount").textContent = t("busesFound", { n: 0 });
      $("#busList").innerHTML = emptyBox("🌙", t("noMoreT"), t("noMoreP"), "data-date-next", t("seeTomorrow"));
      return;
    }
    const list = S.buses.filter((b) =>
      (!S.f.types.size || S.f.types.has(b.type)) &&
      (!S.f.slots.size || S.f.slots.has(slotOf(b.dep))) &&
      [...S.f.amen].every((a) => b.amen.includes(a)));
    const sorters = { dep: (a, b) => a.dep - b.dep, price: (a, b) => a.price - b.price, dur: (a, b) => a.dur - b.dur, rating: (a, b) => b.rating - a.rating };
    list.sort(sorters[S.f.sort]);
    $("#resCount").textContent = list.length === 1 ? t("busFound") : t("busesFound", { n: list.length });
    if (!list.length) { $("#busList").innerHTML = emptyBox("🚌", t("noMatchT"), t("noMatchP"), "data-clear", t("clearFilters")); return; }
    $("#busList").innerHTML = list.map((b, i) => {
      const ty = TYPES[b.type], left = seatsLeft(b);
      const arr = b.dep + b.dur, nextDay = arr >= 1440;
      return `<article class="bus-card" style="animation-delay:${i * 40}ms">
        <div>
          <div class="op">
            <div class="op-logo" style="background:${b.op.color}">${initials(b.op.name)}</div>
            <div><h4>${b.op.name}</h4><small>${b.busNo} · ${t("seating", { l: ty.left, r: ty.right })}</small><br>
              <span class="type-pill ${ty.cls}">${typeLabel(b.type)}</span><span class="rating">★ ${b.rating}</span></div>
          </div>
        </div>
        <div>
          <div class="timeline">
            <div class="t"><b>${fmtTime(b.dep)}</b><small>${city(S.from)}</small></div>
            <div class="dur"><span>${fmtDur(b.dur)}</span></div>
            <div class="t end"><b>${fmtTime(arr)}</b><small>${city(S.to)}${nextDay ? t("nextDay") : ""}</small></div>
          </div>
          <div class="amen">${b.amen.length ? b.amen.map((a) => `<span>${icon(AMEN[a][0])}${amenLabel(a)}</span>`).join("") : `<span>${t("standardSeats")}</span>`}</div>
        </div>
        <div class="price-col">
          <div><div class="from">${t("perSeat")}</div><div class="price">${lkr(b.price)}</div></div>
          <div class="seats-left ${left < 8 ? "low" : ""}">${left === 0 ? t("soldOut") : left < 8 ? t("fewLeft", { n: left }) : t("seatsAvail", { n: left })}</div>
          <button class="btn btn-primary btn-sm" data-bus="${b.id}" ${left === 0 ? "disabled" : ""}>${t("selectSeats")}</button>
        </div>
      </article>`;
    }).join("");
  }

  $("#dayNav").addEventListener("click", (e) => { const b = e.target.closest("[data-date]"); if (b) search(S.from, S.to, b.dataset.date); });
  $("#typeFilters").addEventListener("change", (e) => { const k = e.target.dataset.type; e.target.checked ? S.f.types.add(k) : S.f.types.delete(k); renderBusList(); });
  $("#timeFilters").addEventListener("click", (e) => { const b = e.target.closest("[data-slot]"); if (!b) return; const s = +b.dataset.slot; S.f.slots.has(s) ? S.f.slots.delete(s) : S.f.slots.add(s); b.classList.toggle("on"); renderBusList(); });
  $$("[data-amen]").forEach((c) => c.addEventListener("change", () => { c.checked ? S.f.amen.add(c.dataset.amen) : S.f.amen.delete(c.dataset.amen); renderBusList(); }));
  $("#sortTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-sort]"); if (!b) return; S.f.sort = b.dataset.sort; $$("#sortTabs button").forEach((x) => x.classList.toggle("on", x === b)); renderBusList(); });
  function clearFilters() { S.f.types.clear(); S.f.slots.clear(); S.f.amen.clear(); renderResults(); }
  $("#clearFilters").addEventListener("click", clearFilters);
  $("#filterToggle").addEventListener("click", () => $("#filters").classList.toggle("open"));
  $("#busList").addEventListener("click", (e) => {
    if (e.target.closest("[data-clear]")) return clearFilters();
    if (e.target.closest("[data-date-next]")) return search(S.from, S.to, addDays(S.date, 1));
    const b = e.target.closest("[data-bus]"); if (!b) return;
    S.bus = S.buses.find((x) => x.id === b.dataset.bus); S.seats = [];
    S.board = 0; S.drop = 0;
    go("seats");
  });

  /* ---------------- Seats ---------------- */
  function renderSeats() {
    const b = S.bus, ty = TYPES[b.type], lay = seatLayout(b.type);
    $("#seatOp").innerHTML = `<div class="op-logo" style="background:${b.op.color}">${initials(b.op.name)}</div>
      <div><h4>${b.op.name} <span class="rating">★ ${b.rating}</span></h4><small>${typeLabel(b.type)} · ${b.busNo} · ${t("seatsFree", { n: seatsLeft(b), t: b.total })}</small></div>`;
    const cols = lay.cols;
    let html = `<div class="deck-front"><span>${t("door")}</span><span>${t("front")}</span><div class="wheel" title="${t("driver")}"></div></div>
      <div class="seat-grid" style="grid-template-columns:${Array.from({ length: cols }, (_, i) => (i === ty.left ? "18px" : "auto")).join(" ")}">`;
    lay.grid.forEach((row, ri) => {
      if (ri === lay.grid.length - 1) {
        html += `<div class="back-row">${row.map(seatBtn).join("")}</div>`;
      } else {
        row.forEach((s) => { html += s ? seatBtn(s) : `<span class="aisle"></span>`; });
      }
    });
    html += `</div>`;
    $("#deck").innerHTML = html;
    $("#boardSel").innerHTML = places(S.from).map((p, i) => `<option value="${i}" ${i === S.board ? "selected" : ""}>${p}</option>`).join("");
    $("#dropSel").innerHTML = places(S.to).map((p, i) => `<option value="${i}" ${i === S.drop ? "selected" : ""}>${p}</option>`).join("");
    updateSeatSummary();
  }
  function seatBtn(n) {
    const bk = S.bus.booked[n];
    const sel = S.seats.includes(n);
    const title = bk ? t(bk === "f" ? "seatLady" : "seatBooked", { n }) : t("seatN", { n });
    return `<button class="seat ${sel ? "sel" : ""} ${bk === "f" ? "ladies" : ""}" data-seat="${n}" ${bk ? "disabled" : ""} title="${title}" aria-label="${title}" aria-pressed="${sel}">${n}</button>`;
  }
  $("#deck").addEventListener("click", (e) => {
    const b = e.target.closest("[data-seat]"); if (!b || b.disabled) return;
    const n = +b.dataset.seat, i = S.seats.indexOf(n);
    if (i >= 0) S.seats.splice(i, 1);
    else { if (S.seats.length >= MAX_SEATS) return toast(t("maxSeats", { n: MAX_SEATS })); S.seats.push(n); }
    b.classList.toggle("sel", i < 0); b.setAttribute("aria-pressed", i < 0);
    updateSeatSummary();
  });
  $("#boardSel").addEventListener("change", (e) => (S.board = +e.target.value));
  $("#dropSel").addEventListener("change", (e) => (S.drop = +e.target.value));

  function totals() { const fare = S.bus ? S.bus.price * S.seats.length : 0; const fee = S.seats.length ? BOOKING_FEE : 0; return { fare, fee, total: fare + fee }; }
  function updateSeatSummary() {
    const tt = totals();
    const sorted = S.seats.slice().sort((a, b) => a - b);
    $("#seatTags").innerHTML = sorted.length ? sorted.map((s) => `<i>${s}</i>`).join("") : "<b>-</b>";
    $$('[data-fill="fare"]').forEach((e) => (e.textContent = `${lkr(tt.fare)}${S.seats.length ? ` (${S.seats.length} x ${Math.round(S.bus.price).toLocaleString("en-LK")})` : ""}`));
    $$('[data-fill="fee"]').forEach((e) => (e.textContent = lkr(tt.fee)));
    $$('[data-fill="total"]').forEach((e) => (e.textContent = lkr(tt.total)));
    $$('[data-fill="seatcount"]').forEach((e) => (e.textContent = !sorted.length ? t("noSeats") : sorted.length === 1 ? t("oneSeat", { list: sorted[0] }) : t("nSeats", { n: sorted.length, list: sorted.join(", ") })));
    $$("#view-seats [data-next]").forEach((b) => (b.disabled = !S.seats.length));
    $$("[data-view3d]").forEach((b) => (b.hidden = !S.seats.length));
  }

  /* ---------------- 3D seat view ---------------- */
  const v3 = { view: null, opener: null };
  function v3Paint(mode, seat, moving) {
    const s = v3.view ? v3.view.info(seat) : null;
    $("#v3Title").textContent = t("v3Title", { n: seat });
    if (s) $("#v3Sub").textContent = [t({ window: "v3Window", aisle: "v3Aisle", middle: "v3Middle", back: "v3Back" }[s.kind]), t("v3Row", { n: s.row }), t(s.side === "left" ? "v3Left" : "v3Right")].join(" · ");
    $$("#v3Steps button").forEach((b) => { b.classList.toggle("on", b.dataset.v3 === mode); b.setAttribute("aria-pressed", b.dataset.v3 === mode); b.disabled = moving; });
    $("#v3Chips").innerHTML = S.seats.length > 1 ? S.seats.slice().sort((a, b) => a - b).map((n) => `<button type="button" data-v3seat="${n}" class="${n === seat ? "on" : ""}" aria-label="${t("seatN", { n })}" ${moving ? "disabled" : ""}>${n}</button>`).join("") : "";
    $("#v3Hint").textContent = t(moving ? (mode === "seat" ? "v3HintFly" : "v3HintMove") : { out: "v3HintOut", top: "v3HintTop", seat: "v3HintSeat" }[mode]);
    $("#v3Legend").classList.toggle("on", mode === "top");
    $("#v3Go").innerHTML = `${t(mode === "seat" ? "v3Continue" : "v3GoIn")} ${icon("i-right")}`;
    $("#v3Go").disabled = moving;
  }
  function openView3d() {
    if (!S.bus || !S.seats.length) return;
    const box = $("#view3d"), seat = S.seats[S.seats.length - 1];
    v3.opener = document.activeElement; v3.view = null;
    box.hidden = false; box.classList.remove("ready"); document.body.classList.add("v3-open");
    v3Paint("out", seat, true); $("#v3Hint").textContent = ""; $("#v3Sub").textContent = `${S.bus.op.name} · ${typeLabel(S.bus.type)}`;
    $("#v3Close").focus();
    const opts = { bus: S.bus, ty: TYPES[S.bus.type], layout: seatLayout(S.bus.type), seats: S.seats.slice(), seat, route: routeLabel(S.from, S.to), onMode: v3Paint };
    AasanaBus3D.open($("#v3Stage"), opts).then((view) => {
      if (!view) return;
      v3.view = view; v3Paint(view.mode, seat, false); box.classList.add("ready");
    }).catch((err) => { console.error(err); closeView3d(); toast(t("v3Fail")); });
  }
  function closeView3d() {
    if ($("#view3d").hidden) return;
    AasanaBus3D.close(); v3.view = null;
    $("#v3Stage").textContent = "";
    $("#view3d").hidden = true; document.body.classList.remove("v3-open");
    if (v3.opener) v3.opener.focus();
  }
  $$("[data-view3d]").forEach((b) => b.addEventListener("click", openView3d));
  $("#v3Close").addEventListener("click", closeView3d);
  $("#v3Steps").addEventListener("click", (e) => { const b = e.target.closest("[data-v3]"); if (b && v3.view) v3.view.go(b.dataset.v3); });
  $("#v3Chips").addEventListener("click", (e) => { const b = e.target.closest("[data-v3seat]"); if (b && v3.view) v3.view.go("seat", +b.dataset.v3seat); });
  $("#v3Go").addEventListener("click", () => { if (!v3.view) return; if (v3.view.mode === "seat") { closeView3d(); go("details"); } else v3.view.go("seat"); });
  window.addEventListener("hashchange", closeView3d);
  document.addEventListener("keydown", (e) => {
    if ($("#view3d").hidden) return;
    if (e.key === "Escape") return closeView3d();
    if (e.key !== "Tab") return;
    const f = $$("#view3d button:not(:disabled), #view3d canvas"), first = f[0], end = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  });

  /* ---------------- Shared fills ---------------- */
  function tripHTML() {
    const b = S.bus; if (!b) return "";
    return `<div class="tl"><span>${fmtTime(b.dep)}</span><span style="color:var(--muted);font-size:.8rem">${fmtDur(b.dur)}</span><span>${fmtTime(b.dep + b.dur)}</span></div>
      <div class="tl" style="font-weight:600;font-size:.88rem"><small>${city(S.from)}</small><small>${city(S.to)}</small></div>
      <small style="display:block;margin-top:.4rem">${fmtDate(S.date, "long")} · ${b.op.name}</small>`;
  }
  function fillShared() {
    if (S.to) $$('[data-fill="route"]').forEach((e) => (e.innerHTML = `${city(S.from)} ${icon("i-right")} ${city(S.to)}`));
    if (!S.bus) return;
    $$('[data-fill="meta"]').forEach((e) => (e.textContent = `${fmtDate(S.date, "long")} · ${fmtTime(S.bus.dep)} · ${S.bus.op.name} (${typeLabel(S.bus.type)})`));
    $$('[data-fill="trip"]').forEach((e) => (e.innerHTML = tripHTML()));
    const tt = totals();
    const sorted = S.seats.slice().sort((a, b) => a - b);
    $$('[data-fill="summary"]').forEach((e) => (e.innerHTML = `<h3>${t("summary")}</h3><div class="sum-trip">${tripHTML()}</div>
      <div class="sum-row"><span>${t("boarding")}</span><b>${esc(places(S.from)[S.board])}</b></div>
      <div class="sum-row"><span>${t("dropoff")}</span><b>${esc(places(S.to)[S.drop])}</b></div>
      <div class="sum-row"><span>${t("seats")}</span><div class="seat-tags">${sorted.map((s) => `<i>${s}</i>`).join("")}</div></div>
      <div class="sum-row"><span>${t("fare")}</span><b>${lkr(tt.fare)}</b></div>
      <div class="sum-row"><span>${t("fee")}</span><b>${lkr(tt.fee)}</b></div>
      <div class="sum-total"><span>${t("total")}</span><b>${lkr(tt.total)}</b></div>
      <div class="note">${icon("i-refund")} ${t("freeCancel")}</div>`));
    updateSeatSummary();
  }

  /* ---------------- Details ---------------- */
  function readPax() {
    // keep what was already typed (used when the language changes mid-form)
    $$(".pax-card").forEach((c) => {
      const seat = +c.dataset.seat, p = S.pax.find((x) => x.seat === seat);
      const data = { seat, name: $('input[name="name"]', c).value, gender: $("input[type=radio]:checked", c).value };
      if (p) Object.assign(p, data); else S.pax.push(data);
    });
  }
  function renderDetails() {
    if ($("#paxList").children.length) readPax();
    const sorted = S.seats.slice().sort((a, b) => a - b);
    const prev = {}; S.pax.forEach((p) => (prev[p.seat] = p));
    $("#paxList").innerHTML = sorted.map((s, i) => {
      const p = prev[s] || { name: "", gender: "m" };
      return `<div class="pax-card" data-seat="${s}">
        <h4>${t("passengerN", { n: i + 1 })} <i>${t("seatTag", { n: s })}</i></h4>
        <div class="form-grid">
          <div class="input"><label>${t("fullName")}</label><input name="name" value="${esc(p.name)}" placeholder="${t("namePh")}"><span class="msg">${t("nameErr")}</span></div>
          <div class="input"><label>${t("gender")}</label>
            <div class="seg">
              <label><input type="radio" name="g${s}" value="m" ${p.gender !== "f" ? "checked" : ""}><span>${t("male")}</span></label>
              <label><input type="radio" name="g${s}" value="f" ${p.gender === "f" ? "checked" : ""}><span>${t("female")}</span></label>
            </div>
          </div>
        </div>
      </div>`;
    }).join("");
    if (S.contact.mobile && !$("#mobile").value) { $("#mobile").value = S.contact.mobile; $("#email").value = S.contact.email || ""; $("#nic").value = S.contact.nic || ""; }
  }
  $("#mobile").addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "")));
  $("#detailsForm").addEventListener("input", (e) => { const f = e.target.closest(".input"); if (f) f.classList.remove("err"); });
  $("#detailsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true, first = null;
    const flag = (el, bad) => { el.classList.toggle("err", bad); if (bad) { ok = false; first = first || $("input", el); } };
    const pax = $$(".pax-card").map((c) => {
      const name = $('input[name="name"]', c).value.trim();
      flag($('input[name="name"]', c).closest(".input"), name.length < 2);
      return { seat: +c.dataset.seat, name, gender: $("input[type=radio]:checked", c).value };
    });
    let mob = $("#mobile").value.replace(/\D/g, ""); if (mob.startsWith("0")) mob = mob.slice(1);
    flag($("#f-mobile"), !/^7\d{8}$/.test(mob));
    const email = $("#email").value.trim(); flag($("#f-email"), !!email && !/^\S+@\S+\.\S+$/.test(email));
    const nic = $("#nic").value.trim(); flag($("#f-nic"), !!nic && !/^(\d{12}|\d{9}[vVxX])$/.test(nic));
    if (!ok) { first.focus(); toast(t("errFields")); return; }
    S.pax = pax; S.contact = { mobile: mob, email, nic };
    go("pay");
  });

  /* ---------------- Payment ---------------- */
  function renderPay() {
    $$(".pay-opt").forEach((b) => b.classList.toggle("on", b.dataset.pay === S.pay));
    const name = (S.pax[0] && S.pax[0].name) || t("holder");
    const panes = {
      card: `<div class="card-visual"><div style="display:flex;justify-content:space-between;align-items:center"><span class="chip-gold"></span><b style="font-style:italic">VISA</b></div>
          <div class="num" id="cvNum">4242 4242 4242 4242</div>
          <div class="row"><span>${esc(name).toUpperCase()}</span><span id="cvExp">12/28</span></div></div>
        <div class="form-grid">
          <div class="input full"><label>${t("cardNo")}</label><input id="cNum" inputmode="numeric" value="4242 4242 4242 4242" maxlength="19"></div>
          <div class="input"><label>${t("expiry")}</label><input id="cExp" value="12/28" maxlength="5"></div>
          <div class="input"><label>${t("cvv")}</label><input id="cCvv" inputmode="numeric" value="123" maxlength="4" type="password"></div>
        </div>`,
      wallet: `<div class="form-grid">
          <div class="input full"><label>${t("wallet")}</label><select><option>eZ Cash</option><option>mCash</option><option>Genie</option></select></div>
          <div class="input full"><label>${t("walletMob")}</label><div class="prefix"><span>+94</span><input value="${S.contact.mobile || ""}" inputmode="numeric"></div></div>
        </div><div class="note">${icon("i-phone")} ${t("walletNote")}</div>`,
      bank: `<div class="form-grid"><div class="input full"><label>${t("selectBank")}</label><select>${t("banks").map((b) => `<option>${b}</option>`).join("")}</select></div></div>
        <div class="note">${icon("i-bank")} ${t("bankNote")}</div>`
    };
    $("#payPane").innerHTML = panes[S.pay];
    $("#payBtn").innerHTML = `${icon("i-lock")} ${t("payN", { amt: lkr(totals().total) })}`;
    if (S.pay === "card") {
      $("#cNum").addEventListener("input", (e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 16); e.target.value = v.replace(/(.{4})/g, "$1 ").trim(); $("#cvNum").textContent = e.target.value || "•••• •••• •••• ••••"; });
      $("#cExp").addEventListener("input", (e) => { let v = e.target.value.replace(/\D/g, "").slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2); e.target.value = v; $("#cvExp").textContent = v || "MM/YY"; });
    }
  }
  $("#payMethods").addEventListener("click", (e) => { const b = e.target.closest("[data-pay]"); if (!b) return; S.pay = b.dataset.pay; renderPay(); });
  $("#payBtn").addEventListener("click", () => {
    if (S.pay === "card" && $("#cNum").value.replace(/\D/g, "").length < 15) return toast(t("errCard"));
    const LD = $("#loader"); $("#loaderText").textContent = t("processing"); LD.classList.add("open");
    setTimeout(() => ($("#loaderText").textContent = t("reserving")), 900);
    setTimeout(() => {
      LD.classList.remove("open");
      const ref = "AS-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      S.booking = {
        ref, from: S.from, to: S.to, date: S.date, bus: { op: S.bus.op, type: S.bus.type, dep: S.bus.dep, dur: S.bus.dur, busNo: S.bus.busNo },
        seats: S.seats.slice().sort((a, b) => a - b), pax: S.pax, board: S.board, drop: S.drop, contact: S.contact, total: totals().total, pay: S.pay
      };
      S.pax.forEach((p) => (S.bus.booked[p.seat] = p.gender));
      const all = store("aasana-bookings") || {}; all[ref] = S.booking; store("aasana-bookings", all);
      go("ticket");
    }, 1900);
  });

  /* ---------------- Ticket ---------------- */
  function qrSVG(text, size = 150) {
    const n = 25, r = rng(hashStr(text)), c = size / n;
    let rects = "";
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="#0f1d2b"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#0f1d2b"/>`;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && r() < 0.5) rects += `<rect x="${x * c}" y="${y * c}" width="${c + .3}" height="${c + .3}"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="#0f1d2b" aria-label="QR code">${rects}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }
  const placeName = (c, v) => (typeof v === "number" ? places(c)[v] : v);
  function ticketHTML(bk) {
    return `<div class="ticket">
      <div class="ticket-main">
        <div class="ticket-top">
          <div class="op"><div class="op-logo" style="background:${bk.bus.op.color}">${initials(bk.bus.op.name)}</div><div><h4>${bk.bus.op.name}</h4><small>${typeLabel(bk.bus.type)} · ${bk.bus.busNo}</small></div></div>
          <div class="ticket-ref">${t("tkRef")}<b>${bk.ref}</b></div>
        </div>
        <div class="ticket-route">
          <div class="c"><b>${fmtTime(bk.bus.dep)}</b><small>${city(bk.from)}</small></div>
          <div class="mid">${icon("i-bus")}</div>
          <div class="c end"><b>${fmtTime(bk.bus.dep + bk.bus.dur)}</b><small>${city(bk.to)}</small></div>
        </div>
        <div class="ticket-info">
          <div><small>${t("tkDate")}</small><b>${fmtDate(bk.date, "full")}</b></div>
          <div><small>${t("tkSeats")}</small><b>${bk.seats.join(", ")}</b></div>
          <div><small>${t("tkPaid")}</small><b>${lkr(bk.total)}</b></div>
          <div><small>${t("tkPax")}</small><b>${esc(bk.pax[0].name)}${bk.pax.length > 1 ? ` +${bk.pax.length - 1}` : ""}</b></div>
          <div><small>${t("boarding")}</small><b>${esc(placeName(bk.from, bk.board))}</b></div>
          <div><small>${t("dropoff")}</small><b>${esc(placeName(bk.to, bk.drop))}</b></div>
        </div>
      </div>
      <div class="ticket-stub">
        <div class="qr">${qrSVG(bk.ref)}</div>
        <small>${t("tkShow")}</small>
      </div>
    </div>`;
  }
  function renderTicket() {
    const bk = S.booking;
    $("#ticketSub").textContent = t("tkSub", { ref: bk.ref, n: bk.seats.length, date: fmtDate(bk.date, "long") });
    $("#ticketBox").innerHTML = ticketHTML(bk);
    const mob = "+94 " + bk.contact.mobile.replace(/(\d{2})(\d{3})(\d{4})/, "$1 $2 $3");
    $("#smsNote").innerHTML = `${icon("i-msg")} ${t("tkSms", { mob })}${bk.contact.email ? esc(t("tkEmail", { email: bk.contact.email })) : ""}`;
  }

  /* ---------------- Manage booking ---------------- */
  const modal = $("#manageModal");
  function openManage() { modal.classList.add("open"); setTimeout(() => $("#mRef").focus(), 50); }
  $("#manageBtn").addEventListener("click", openManage);
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) modal.classList.remove("open"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("open"); });
  $("#mFind").addEventListener("click", () => {
    const ref = $("#mRef").value.trim().toUpperCase();
    let mob = $("#mMob").value.replace(/\D/g, ""); if (mob.startsWith("0")) mob = mob.slice(1);
    const bk = (store("aasana-bookings") || {})[ref];
    if (!bk || bk.contact.mobile !== mob) return toast(t("notFound"));
    modal.classList.remove("open"); S.booking = bk; go("ticket");
  });

  /* ---------------- Global clicks ---------------- */
  $("#langBtn").addEventListener("click", () => setLang(SI() ? "en" : "si"));
  $("#langHint").addEventListener("click", () => setLang(SI() ? "en" : "si"));

  document.addEventListener("click", (e) => {
    const r = e.target.closest("[data-route]");
    if (r) { e.preventDefault(); const [f, to] = r.dataset.route.split("|"); search(f, to, dateInput.value >= today() ? dateInput.value : today()); return; }
    const g = e.target.closest("[data-go]");
    if (g) { e.preventDefault(); if (g.dataset.go === "home" && S.view === "ticket") S.booking = null; go(g.dataset.go); return; }
    const back = e.target.closest("[data-back]"); if (back) { go(back.dataset.back); return; }
    const nx = e.target.closest("[data-next]"); if (nx && !nx.disabled) { go(nx.dataset.next); return; }
    const sc = e.target.closest("[data-scroll]");
    if (sc) { e.preventDefault(); const id = sc.dataset.scroll; if (S.view !== "home") go("home"); setTimeout(() => document.getElementById(id).scrollIntoView({ behavior: "smooth" }), 60); return; }
    const ts = e.target.closest("[data-toast]"); if (ts) { e.preventDefault(); toast(ts.dataset.toast); return; }
    if (e.target.closest("[data-manage]")) { e.preventDefault(); openManage(); }
  });

  /* ---------------- Landing page ---------------- */
  (function () {
    /* seat view showcase */
    const tabs = $$("#expTabs button"), pics = $$("#expStage img");
    let cur = 0, timer;
    const show = (n) => {
      cur = n % tabs.length;
      tabs.forEach((b, i) => { b.classList.toggle("on", i === cur); b.setAttribute("aria-pressed", i === cur); });
      pics.forEach((p, i) => p.classList.toggle("on", i === cur));
    };
    if (!calm) timer = setInterval(() => show(cur + 1), 5000);
    tabs.forEach((b, i) => b.addEventListener("click", () => { clearInterval(timer); show(i); }));
    const bar = $("#motionAsk");
    bar.hidden = !calm && (!asksCalm || store("aasana-calm") === "no");
    $("#motionOn").addEventListener("click", () => { store("aasana-calm", calm ? "no" : "yes"); location.reload(); });
    $("#motionNo").addEventListener("click", () => { if (!calm) store("aasana-calm", "no"); bar.hidden = true; });
    if (calm || !("IntersectionObserver" in window)) return;
    /* sections come in gently as they reach the screen */
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    ["#view-home .section-head", "#view-home .route-card", "#view-home .board", "#view-home .exp-grid > *", "#view-home .step", "#view-home .banner", "#view-home .faq-grid > *", "#view-home .map-side", "#view-home .map-wrap"].forEach((sel) => $$(sel).forEach((el, i) => { el.classList.add("rv"); el.style.setProperty("--i", i % 4); io.observe(el); }));
  })();

  /* ---------------- Light and dark mode ---------------- */
  $("#themeBtn").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light"; store("aasana-theme", dark ? "dark" : "light");
    $('meta[name="theme-color"]').content = dark ? "#0b1120" : "#0a3fd6";
    toast(t(dark ? "themeDark" : "themeLight"));
  });

  /* ---------------- Route map ---------------- */
  // Rough outline of the island, as [longitude, latitude]
  const COAST = [[80.06, 9.82], [80.3, 9.8], [80.6, 9.45], [80.85, 9.1], [81.08, 8.78], [81.24, 8.55], [81.36, 8.25], [81.55, 7.95], [81.7, 7.6], [81.84, 7.25], [81.88, 6.95], [81.8, 6.62],
    [81.64, 6.4], [81.36, 6.2], [81.05, 6.1], [80.72, 5.97], [80.45, 5.93], [80.2, 6.02], [80.05, 6.25], [79.96, 6.6], [79.86, 6.95], [79.83, 7.3], [79.81, 7.62], [79.82, 8.0],
    [79.76, 8.3], [79.88, 8.58], [79.94, 8.9], [80.06, 9.2], [79.96, 9.45], [79.92, 9.68]];
  const MAP_W = 360, MAP_H = 590, P = ([lon, lat]) => [((lon - 79.55) / 2.5) * MAP_W, ((9.95 - lat) / 4.1) * MAP_H];
  const MAP_TO = ["Jaffna", "Vavuniya", "Anuradhapura", "Trincomalee", "Batticaloa", "Kurunegala", "Dambulla", "Kandy", "Nuwara Eliya", "Badulla", "Ella", "Ratnapura", "Galle", "Matara", "Hambantota", "Kataragama"];
  let mapPick = "Kandy";
  // label positions for towns that sit close together
  const LABEL = { "Nuwara Eliya": [-9, 4, "end"], Badulla: [9, -2, "start"], Ella: [9, 10, "start"], Kandy: [9, 2, "start"], Dambulla: [9, 4, "start"], Kataragama: [-9, 4, "end"] };
  const smooth = (pts) => { let d = `M${pts[0]}`; for (let i = 0; i < pts.length; i++) { const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length]; d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; } return d + "Z"; };
  function arc(to) {
    const [x1, y1] = P([CITIES.Colombo[1], CITIES.Colombo[0]]), [x2, y2] = P([CITIES[to][1], CITIES[to][0]]), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, k = .18;
    return `M${x1},${y1} Q${mx - (y2 - y1) * k},${my + (x2 - x1) * k} ${x2},${y2}`;
  }
  function renderMap() {
    const svg = $("#lkMap"), home = P([CITIES.Colombo[1], CITIES.Colombo[0]]);
    svg.innerHTML = `<defs><pattern id="mapDots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" class="map-dot"/></pattern></defs>
      <path class="map-sea-ring" d="${smooth(COAST.map(P))}"/>
      <path class="map-land" d="${smooth(COAST.map(P))}"/>
      <path class="map-grain" d="${smooth(COAST.map(P))}"/>
      ${MAP_TO.map((c) => `<path class="map-route" data-city="${c}" d="${arc(c)}" pathLength="1"/>`).join("")}
      ${MAP_TO.map((c) => { const [x, y] = P([CITIES[c][1], CITIES[c][0]]), [dx, dy, an] = LABEL[c] || (x > 250 ? [-9, 4, "end"] : [9, 4, "start"]); return `<g class="map-town" data-city="${c}" tabindex="0" role="button" aria-label="${city(c)}"><circle class="map-hit" cx="${x}" cy="${y}" r="13"/><circle class="map-pin" cx="${x}" cy="${y}" r="4.5"/><text x="${x + dx}" y="${y + dy}" text-anchor="${an}">${city(c)}</text></g>`; }).join("")}
      <g class="map-home"><circle cx="${home[0]}" cy="${home[1]}" r="14" class="map-pulse"/><circle cx="${home[0]}" cy="${home[1]}" r="7"/><text x="${home[0] - 12}" y="${home[1] + 5}" text-anchor="end">${city("Colombo")}</text></g>`;
    $("#mapList").innerHTML = MAP_TO.map((c) => `<button type="button" data-city="${c}">${city(c)}</button>`).join("");
    pickTown(mapPick, true);
  }
  function pickTown(c, quiet) {
    mapPick = c;
    $$("#lkMap [data-city], #mapList [data-city]").forEach((el) => el.classList.toggle("on", el.dataset.city === c));
    const route = $(`#lkMap .map-route[data-city="${c}"]`); route.parentNode.appendChild(route);
    const d = km("Colombo", c), buses = genBuses("Colombo", c, today()).length, mins = Math.round((d / TYPES.semi.speed) * 60 / 5) * 5;
    $("#mapCard").innerHTML = `<div class="mc-top"><b>${city("Colombo")} - ${city(c)}</b><small>${province(c)}</small></div>
      <div class="mc-facts"><span><small>km</small><b>${Math.round(d)}</b></span><span><small>${t("mapTime", { d: "" }).trim() || "~"}</small><b>${fmtDur(mins)}</b></span><span><small>${t("from")}</small><b>${lkr(minPrice("Colombo", c))}</b></span></div>
      <div class="mc-foot"><span>${t("mapBuses", { n: buses })}</span><button type="button" class="btn btn-primary btn-sm" data-route="Colombo|${c}">${t("mapGo", { c: city(c) })}</button></div>`;
    if (!quiet) $("#mapCard").classList.remove("flash"), void $("#mapCard").offsetWidth, $("#mapCard").classList.add("flash");
  }
  ["#lkMap", "#mapList"].forEach((sel) => {
    const el = $(sel);
    el.addEventListener("pointerover", (e) => { const g = e.target.closest("[data-city]"); if (g && g.dataset.city !== mapPick && e.pointerType === "mouse") pickTown(g.dataset.city); });
    el.addEventListener("click", (e) => { const g = e.target.closest("[data-city]"); if (g) pickTown(g.dataset.city); });
    el.addEventListener("keydown", (e) => { const g = e.target.closest("[data-city]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickTown(g.dataset.city); } });
  });

  /* ---------------- Today's departures from Colombo ---------------- */
  const BOARD_TO = ["Kandy", "Galle", "Jaffna", "Badulla", "Trincomalee", "Matara", "Nuwara Eliya", "Kurunegala", "Anuradhapura"];
  let boardList = [];
  function renderBoard() {
    const now = new Date(), cut = now.getHours() * 60 + now.getMinutes() + 30, day = today();
    boardList = BOARD_TO.flatMap((to) => genBuses("Colombo", to, day).filter((b) => b.dep >= cut && seatsLeft(b) > 0).map((b) => ({ to, b })))
      .sort((x, y) => x.b.dep - y.b.dep).slice(0, 7);
    $("#departures").innerHTML = boardList.length ? boardList.map(({ to, b }, i) => `<button type="button" class="dep" data-dep="${i}">
        <b class="dep-time">${fmtTime(b.dep)}</b>
        <span class="dep-to"><b>${city(to)}</b><small>${b.op.name} · ${typeLabel(b.type)}</small></span>
        <span class="dep-left ${seatsLeft(b) < 8 ? "low" : ""}">${t("boardSeats", { n: seatsLeft(b) })}</span>
        <b class="dep-price">${lkr(b.price)}</b>
        <span class="dep-go">${t("boardBook")}</span>
      </button>`).join("")
      : `<button type="button" class="dep dep-none" data-route="Colombo|Kandy">${t("boardNone")}</button>`;
  }
  $("#departures").addEventListener("click", (e) => {
    const r = e.target.closest("[data-dep]"); if (!r) return;
    const { to, b } = boardList[+r.dataset.dep];
    search("Colombo", to, today());
    const bus = S.buses.find((x) => x.id === b.id); if (!bus) return;
    S.bus = bus; S.seats = []; S.board = 0; S.drop = 0; go("seats");
  });

  /* ---------------- Opening animation ---------------- */
  (function () {
    const box = $("#intro");
    if (!box || document.documentElement.classList.contains("no-intro")) { if (box) box.remove(); return; }
    try { sessionStorage.setItem("aasana-intro", "1"); } catch (e) { /* private mode */ }
    document.body.classList.add("intro-on");
    const logo = $("#introLogo"), target = $(".site-header .logo img");
    let done = false;
    const finish = () => { if (done) return; done = true; document.body.classList.remove("intro-on"); box.remove(); };
    /* after the logo has formed, it flies into the header while the page shows through */
    const fly = () => {
      if (done) return;
      const a = logo.getBoundingClientRect(), b = target.getBoundingClientRect();
      box.classList.add("open");
      if (!b.width) { logo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" }).onfinish = finish; return; }
      logo.animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` }],
        { duration: 560, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" }).onfinish = finish;
    };
    const timer = setTimeout(fly, 1000);
    box.addEventListener("click", () => { clearTimeout(timer); fly(); });
    document.addEventListener("keydown", () => { clearTimeout(timer); fly(); }, { once: true });
  })();

  /* ---------------- Boot ---------------- */
  $("#fromInput").value = "Colombo";
  applyStatic();
  render(location.hash.slice(1) || "home");
})();
