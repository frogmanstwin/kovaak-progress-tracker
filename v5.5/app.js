(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const DAY = 86400000;
  const ROLL = 10;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------------- settings ---------------- */
  const DEFAULTS = { theme: "system", accent: "blue", density: "comfortable", fs: "1", font: "condensed", motion: "auto", layout: "left", dots: true, win: 10, weekStart: "mon" };
  const APPEARANCE_KEYS = ["theme", "accent", "density", "fs", "font", "motion", "layout"];
  const ACCENTS = {
    blue:    { name: "Blue",    light: { accent: "#1f6fd6", soft: "#e2edfb", s1: "#257de0", strong: "#0f4a96", on: "#ffffff" }, dark: { accent: "#4f9df0", soft: "#15273d", s1: "#338ced", strong: "#a9d0fa", on: "#0b1118" } },
    violet:  { name: "Violet",  light: { accent: "#6a4ce2", soft: "#ece8fb", s1: "#7a5cea", strong: "#4a2fb5", on: "#ffffff" }, dark: { accent: "#9887ef", soft: "#221d3f", s1: "#9887ef", strong: "#c9bff7", on: "#0b1118" } },
    teal:    { name: "Teal",    light: { accent: "#0a8f78", soft: "#def4ef", s1: "#00a383", strong: "#066a58", on: "#ffffff" }, dark: { accent: "#2cc0a3", soft: "#10302b", s1: "#00a888", strong: "#7fe0cc", on: "#0b1118" } },
    magenta: { name: "Magenta", light: { accent: "#d6337f", soft: "#fbe3ee", s1: "#e24d8b", strong: "#a01a5b", on: "#ffffff" }, dark: { accent: "#ee7fac", soft: "#3a1a2a", s1: "#e24d8b", strong: "#f6b3cf", on: "#0b1118" } }
  };
  const SET = Object.assign({}, DEFAULTS, store.get("kvk-settings", {}));
  const oneOf = (v, list, d) => list.includes(String(v)) ? v : d;
  SET.theme = oneOf(SET.theme, ["system", "light", "dark"], DEFAULTS.theme);
  SET.density = oneOf(SET.density, ["compact", "comfortable", "spacious"], DEFAULTS.density);
  SET.fs = String(oneOf(SET.fs, ["0.92", "1", "1.12", "1.25"], "1"));
  SET.font = oneOf(SET.font, ["condensed", "standard"], DEFAULTS.font);
  SET.motion = oneOf(SET.motion, ["auto", "reduce"], DEFAULTS.motion);
  SET.layout = oneOf(SET.layout, ["left", "right", "top", "hidden"], DEFAULTS.layout);
  if (!ACCENTS[SET.accent]) SET.accent = "blue";
  SET.weekStart = oneOf(SET.weekStart, ["mon", "sun"], "mon");
  SET.dots = SET.dots !== false;
  SET.win = [5, 10, 20, 50].includes(+SET.win) ? +SET.win : 10;

  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => SET.theme === "dark" || (SET.theme === "system" && mq.matches);
  let swatchRefresh = null;
  function applySettings() {
    const r = document.documentElement, dark = isDark(), a = ACCENTS[SET.accent][dark ? "dark" : "light"];
    r.setAttribute("data-theme", dark ? "dark" : "light");
    r.dataset.density = SET.density; r.dataset.font = SET.font; r.dataset.layout = SET.layout; r.dataset.motion = SET.motion;
    r.style.setProperty("--fs", SET.fs);
    r.style.setProperty("--accent", a.accent); r.style.setProperty("--accent-soft", a.soft);
    r.style.setProperty("--s1", a.s1); r.style.setProperty("--s1-strong", a.strong); r.style.setProperty("--on-accent", a.on);
  }
  const saveSettings = () => store.set("kvk-settings", SET);
  function change(key, value) { SET[key] = value; applySettings(); saveSettings(); if (swatchRefresh) swatchRefresh(); }
  applySettings();
  const onSystemTheme = () => { if (SET.theme === "system") { applySettings(); if (swatchRefresh) swatchRefresh(); } };
  if (mq.addEventListener) mq.addEventListener("change", onSystemTheme); else if (mq.addListener) mq.addListener(onSystemTheme);

  // controls shared by the settings page and the chart options row
  function segment(label, options, get, set) {
    const seg = el("div", "seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", label);
    const btns = options.map(([v, l]) => { const b = el("button", null, l); b.type = "button"; b.dataset.fid = label + ":" + v; b.addEventListener("click", () => { set(v); sync(); }); return [v, b]; });
    function sync() { for (const [v, b] of btns) b.setAttribute("aria-pressed", String(String(get()) === String(v))); }
    sync(); seg.append(...btns.map(x => x[1])); return seg;
  }
  function swatches() {
    const wrap = el("div", "swatches"); wrap.setAttribute("role", "group"); wrap.setAttribute("aria-label", "Accent color");
    const btns = Object.entries(ACCENTS).map(([k, a]) => { const b = el("button", "swatch"); b.type = "button"; b.title = a.name; b.setAttribute("aria-label", a.name); b.addEventListener("click", () => change("accent", k)); return [k, b, a]; });
    swatchRefresh = () => { for (const [k, b, a] of btns) { b.style.background = a[isDark() ? "dark" : "light"].accent; b.setAttribute("aria-pressed", String(SET.accent === k)); } };
    swatchRefresh(); wrap.append(...btns.map(x => x[1])); return wrap;
  }
  function toggle(label, get, set) {
    const b = el("button", "switch"); b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-label", label);
    const sync = () => b.setAttribute("aria-checked", String(get()));
    b.addEventListener("click", () => { set(!get()); sync(); });
    b.appendChild(el("span", "knob")); sync(); return b;
  }
  function settingRow(title, desc, control) {
    const r = el("div", "setting"), t = el("div", "setting-text");
    t.appendChild(el("div", "setting-title", title)); if (desc) t.appendChild(el("div", "setting-desc", desc));
    r.append(t, control); return r;
  }

  function renderSettings(main) {
    swatchRefresh = null;
    const back = el("a", "back", "← Overview"); back.href = "#overview"; main.appendChild(back);
    const title = el("div", "page-title"); title.appendChild(el("h2", null, "Settings")); main.appendChild(title);
    const meta = el("div", "meta-line"); meta.appendChild(el("span", null, "Changes apply right away and are saved in this browser.")); main.appendChild(meta);

    const card = el("div", "card");
    const ch = el("div", "card-head"); ch.appendChild(el("h3", null, "Appearance")); card.appendChild(ch);
    const list = el("div", "settings-list");
    const pick = key => [() => SET[key], v => change(key, v)];
    list.append(
      settingRow("Theme", "System follows your device setting.", segment("Theme", [["system", "System"], ["light", "Light"], ["dark", "Dark"]], ...pick("theme"))),
      settingRow("Accent color", "Used for highlights, buttons and the chart lines.", swatches()),
      settingRow("Density", "How much space sits around cards and table rows.", segment("Density", [["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]], ...pick("density"))),
      settingRow("Text size", null, segment("Text size", [["0.92", "Small"], ["1", "Default"], ["1.12", "Large"], ["1.25", "Extra large"]], ...pick("fs"))),
      settingRow("Heading font", "Condensed is the sporty default. Standard uses the same font as the body text.", segment("Heading font", [["condensed", "Condensed"], ["standard", "Standard"]], ...pick("font"))),
      settingRow("Scenario list", "When hidden, open scenarios from the overview table or tracked cards.", segment("Scenario list position", [["left", "Left"], ["right", "Right"], ["top", "Top"], ["hidden", "Hidden"]], ...pick("layout"))),
      settingRow("Reduce motion", "Turns off hover and fade transitions.", toggle("Reduce motion", () => SET.motion === "reduce", on => change("motion", on ? "reduce" : "auto")))
    );
    card.appendChild(list); main.appendChild(card);

    const pv = el("div", "card");
    const ph = el("div", "card-head"); ph.append(el("h3", null, "Preview"), el("span", "hint", "Updates as you change the options above")); pv.appendChild(ph);
    const demo = el("div", "tcard demo");
    const fake = Array.from({ length: 40 }, (_, i) => ({ score: 900 + i * 3 + Math.sin(i * 1.7) * 18 }));
    const top = el("div", "row"); top.appendChild(el("div", "name", "Sample scenario"));
    const mid = el("div", "row");
    const left = el("div"); left.append(el("div", "small", "10-run avg"), el("div", "big", "1,011"));
    const right = el("div"); right.style.textAlign = "right"; right.append(el("div", "small", "Best 1,087"), changePill(0.124));
    mid.append(left, right);
    const foot = el("div", "row"); foot.append(el("span", "small", "40 runs · 40m"), el("span", "small", "Last today"));
    demo.append(top, mid, sparkline(fake), foot);
    pv.appendChild(demo); main.appendChild(pv);

    const actions = el("div", "settings-actions");
    const reset = el("button", "btn", "Reset appearance to defaults"); reset.type = "button";
    reset.addEventListener("click", () => { for (const k of APPEARANCE_KEYS) SET[k] = DEFAULTS[k]; applySettings(); saveSettings(); render(); toast("Appearance reset to defaults."); });
    const dates = el("div", "card");
    const dhd = el("div", "card-head"); dhd.appendChild(el("h3", null, "Dates")); dates.appendChild(dhd);
    const dl = el("div", "settings-list");
    dl.appendChild(settingRow("Week starts on", "Used by the week view and the weekly bars.", segment("Week starts on", [["mon", "Monday"], ["sun", "Sunday"]], () => SET.weekStart, v => { SET.weekStart = v; WEEK = null; DAYSEL = null; saveSettings(); })));
    dates.appendChild(dl); main.appendChild(dates);
    actions.appendChild(reset); main.appendChild(actions);
  }

  /* ---------------- state ---------------- */
  let RUNS = [];
  let IS_SAMPLE = true;
  let TRACKED = new Set();
  let RANGE = store.get("kvk-range", "all");
  let SORT = store.get("kvk-sort", "runs");
  let XMODE = store.get("kvk-xmode", "date");
  let QUERY = "";
  let SLUGS = new Map();
  let VIEW = store.get("kvk-view", "range");        // scenario charts: "range" or "week"
  if (VIEW !== "week") VIEW = "range";
  let BUCKET = store.get("kvk-bucket", "auto");     // overview bars: auto, day, week, month
  if (!["auto", "day", "week", "month"].includes(BUCKET)) BUCKET = "auto";
  let WEEK = null;      // start of the week being viewed; null means the latest week
  let DAYSEL = null;    // selected day (0-6) inside the week
  let SCROLL_TO = null;

  /* ---------------- performance file storage ---------------- */
  const PERF_KEYS = new Set();   // keys of runs that have a .perf file
  const PERF_MEM = new Map();    // perf records loaded this session
  const SAMPLE_PERF = new Map();
  const idb = {
    db: null,
    open() {
      return new Promise(res => {
        try {
          const rq = indexedDB.open("kvk-perf", 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore("perf", { keyPath: "key" });
          rq.onsuccess = () => { idb.db = rq.result; res(true); };
          rq.onerror = () => res(false);
          rq.onblocked = () => res(false);
        } catch (e) { res(false); }
      });
    },
    store(mode) { return idb.db.transaction("perf", mode).objectStore("perf"); },
    req(fn, dflt) {
      return new Promise(res => {
        if (!idb.db) return res(dflt);
        try { const r = fn(); r.onsuccess = () => res(r.result); r.onerror = () => res(dflt); } catch (e) { res(dflt); }
      });
    },
    keys() { return idb.req(() => idb.store("readonly").getAllKeys(), []); },
    get(key) { return idb.req(() => idb.store("readonly").get(key), null); },
    clear() { return idb.req(() => idb.store("readwrite").clear(), null); },
    putMany(recs) {
      return new Promise(res => {
        if (!idb.db) return res(false);
        try {
          const tx = idb.db.transaction("perf", "readwrite"), s = tx.objectStore("perf");
          for (const r of recs) s.put(r);
          tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false);
        } catch (e) { res(false); }
      });
    }
  };
  const idbReady = idb.open();

  /* ---------------- formatting ---------------- */
  const nf0 = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtScore = v => v == null || !isFinite(v) ? "—" : (Math.abs(v) >= 1000 ? nf0.format(v) : nf1.format(v));
  const fmtPct = v => v == null || !isFinite(v) ? "—" : nf1.format(v * 100) + "%";
  const fmtDur = s => { if (!s) return "0m"; const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h}h ${m}m` : `${m}m`; };
  const thisYear = new Date().getFullYear();
  const fmtDate = t => { const d = new Date(t); return d.toLocaleDateString(undefined, d.getFullYear() === thisYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" }); };
  const fmtDateTime = t => fmtDate(t) + ", " + new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const slugify = s => "s-" + s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

  /* ---------------- parsing ---------------- */
  // Filename: "<Scenario> - <Mode> - YYYY.MM.DD-HH.MM.SS Stats.csv"
  const FN = /^(.*) - (.+?) - (\d{4})\.(\d{2})\.(\d{2})-(\d{2})\.(\d{2})\.(\d{2})(?: Stats)?\.csv$/i;

  const normName = s => s.toLowerCase().replace(/[_\s]+/g, " ").trim();
  const runKey = (sc, mode, parts) => normName(sc) + "|" + normName(mode) + "|" + parts.join("");

  function parseStats(name, text, lastModified) {
    const base = name.split(/[\\/]/).pop();
    const lines = text.split(/\r?\n/);
    const kv = {};
    for (const l of lines) {
      const m = /^([^,]+?):,(.*)$/.exec(l);
      if (m) kv[m[1].trim()] = m[2].replace(/,+$/, "").trim();
    }
    const score = parseFloat(kv["Score"]);
    if (!isFinite(score)) return null;
    const fm = FN.exec(base) || FN.exec(base.replace(/_/g, " "));
    const scenario = (kv["Scenario"] || (fm ? fm[1] : base.replace(/( Stats)?\.csv$/i, ""))).trim();
    const t = fm ? new Date(+fm[3], +fm[4] - 1, +fm[5], +fm[6], +fm[7], +fm[8]).getTime() : (lastModified || Date.now());

    let shots = 0, hits = 0;
    const wi = lines.findIndex(l => /^Weapon,Shots,Hits/i.test(l));
    if (wi >= 0) {
      for (let j = wi + 1; j < lines.length && lines[j].trim() && !/:,/.test(lines[j]); j++) {
        const c = lines[j].split(",");
        shots += +c[1] || 0; hits += +c[2] || 0;
      }
    }
    if (!shots) {
      const ki = lines.findIndex(l => /^Kill #,/i.test(l));
      if (ki >= 0) {
        const h = lines[ki].split(",").map(s => s.trim());
        const si = h.indexOf("Shots"), hi = h.indexOf("Hits");
        if (si >= 0 && hi >= 0) {
          for (let j = ki + 1; j < lines.length && lines[j].trim(); j++) {
            const c = lines[j].split(",");
            shots += +c[si] || 0; hits += +c[hi] || 0;
          }
        }
      }
    }
    const num = k => { const v = parseFloat(kv[k]); return isFinite(v) ? v : null; };
    const sensVal = kv["Horiz Sens"];
    return {
      id: scenario + "|" + t + "|" + score,
      sc: scenario,
      key: fm ? runKey(fm[1], fm[2], fm.slice(3, 9)) : null,
      mode: fm ? fm[2] : "",
      t, score,
      acc: shots > 0 ? Math.min(1, hits / shots) : null,
      shots, hits,
      kills: num("Kills"),
      ttk: num("Avg TTK"),
      dur: num("Fight Time"),
      sens: sensVal ? (sensVal + " " + (kv["Sens Scale"] || "")).trim() : "",
      fov: kv["FOV"] || ""
    };
  }

  /* ---------------- sample data ---------------- */
  function makeSample() {
    let seed = 1337;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const defs = [
      { sc: "1wall 6targets small", base: 690, gain: 330, sd: 38, acc: [0.78, 0.9], dur: 60, p: 0.55 },
      { sc: "Close Long Strafes Invincible", base: 2650, gain: 780, sd: 140, acc: [0.6, 0.72], dur: 60, p: 0.5 },
      { sc: "Pasu Voltaic Easy", base: 610, gain: 260, sd: 34, acc: [0.55, 0.66], dur: 60, p: 0.45 },
      { sc: "Tile Frenzy", base: 92, gain: 26, sd: 4.5, acc: [0.86, 0.94], dur: 60, p: 0.35 },
      { sc: "Air Angelic 4 Voltaic Easy", base: 2300, gain: 600, sd: 160, acc: [0.48, 0.58], dur: 60, p: 0.25 },
      { sc: "Popcorn Goated TI Easy", base: 1500, gain: 420, sd: 110, acc: [0.5, 0.6], dur: 60, p: 0.18 }
    ];
    const days = 140;
    const end = new Date(); end.setHours(0, 0, 0, 0);
    const out = [];
    for (let d = days; d >= 0; d--) {
      if (rnd() > 0.62) continue;
      const day = end.getTime() - d * DAY;
      let clock = day + (18 + Math.floor(rnd() * 4)) * 3600000;
      const progress = (days - d) / days;
      for (const s of defs) {
        if (rnd() > s.p) continue;
        const n = 3 + Math.floor(rnd() * 6);
        for (let i = 0; i < n; i++) {
          const warm = Math.min(1, i / 3) * 0.04 * s.base;
          const skill = s.gain * (1 - Math.exp(-progress * 2.6));
          const score = Math.max(0, s.base + skill + warm + gauss() * s.sd);
          const acc = Math.min(0.99, s.acc[0] + (s.acc[1] - s.acc[0]) * progress + gauss() * 0.02);
          const shots = 80 + Math.floor(rnd() * 40);
          const sens = progress < 0.45 ? "34 cm/360" : "38 cm/360";
          clock += (s.dur + 25 + rnd() * 30) * 1000;
          out.push({ id: s.sc + "|" + clock, sc: s.sc, mode: "Challenge", t: clock, score: Math.round(score * 10) / 10, acc, shots, hits: Math.round(shots * acc), kills: null, ttk: null, dur: s.dur, sens, fov: "103" });
        }
      }
    }
    return out;
  }

  /* ---------------- data helpers ---------------- */
  // Ranges count back from the most recent run in the data, not from today.
  function anchorT() { return RUNS.length ? RUNS[RUNS.length - 1].t : Date.now(); }
  function cutoff() { return RANGE === "all" ? -Infinity : anchorT() - (+RANGE) * DAY; }
  function addDays(t, n) { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
  function dayStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStartOf(t) {
    const d = new Date(t); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (SET.weekStart === "sun" ? d.getDay() : (d.getDay() + 6) % 7));
    return d.getTime();
  }
  function curWeek() { return weekStartOf(WEEK == null ? anchorT() : WEEK); }
  const fmtWeekday = t => new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
  const fmtDayLong = t => new Date(t).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  /* ---------------- performance files ---------------- */
  // .perf files are protocol-buffer encoded: a header, then one record per field per second.
  function pbRead(u8, s, e) {
    const out = [], dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let i = s;
    try {
      const varint = () => { let r = 0, mul = 1, b; do { if (i >= e) throw 0; b = u8[i++]; r += (b & 0x7f) * mul; mul *= 128; } while (b & 0x80); return r; };
      while (i < e) {
        const k = varint(), f = Math.floor(k / 8), w = k % 8;
        if (w === 0) out.push({ f, w, v: varint() });
        else if (w === 1) { if (i + 8 > e) throw 0; out.push({ f, w, v: dv.getFloat64(i, true) }); i += 8; }
        else if (w === 5) { if (i + 4 > e) throw 0; out.push({ f, w, v: dv.getFloat32(i, true) }); i += 4; }
        else if (w === 2) { const l = varint(); if (i + l > e) throw 0; out.push({ f, w, s: i, e: i + l }); i += l; }
        else throw 0;
      }
    } catch (err) { return null; }
    return out;
  }
  const FNP = /^(.*) - (.+?) - (\d{4})\.(\d{2})\.(\d{2})-(\d{2})\.(\d{2})\.(\d{2})(?: Performance)?\.perf$/i;
  function parsePerf(name, buf) {
    const base = name.split(/[\\/]/).pop();
    const fm = FNP.exec(base) || FNP.exec(base.replace(/_/g, " "));
    if (!fm) return null;
    const u8 = new Uint8Array(buf);
    const top = pbRead(u8, 0, u8.length);
    if (!top) return null;
    const hdrF = top.find(x => x.f === 1 && x.w === 2);
    const hdr = hdrF && pbRead(u8, hdrF.s, hdrF.e);
    if (!hdr) return null;
    const meta = hdr.find(x => x.f === 5 && x.w === 2);
    const mi = meta && pbRead(u8, meta.s, meta.e);
    const dur = mi && mi.find(x => x.f === 1 && x.w === 5);
    const n = Math.min(3600, Math.max(1, Math.round(dur ? dur.v : 60)));
    const shots = new Array(n).fill(0), hits = new Array(n).fill(0), score = new Array(n).fill(0), kills = new Array(n).fill(0);
    const target = { 2: shots, 3: hits, 7: score, 8: kills };
    let found = 0;
    for (const rec of top) {
      if (rec.f !== 2 || rec.w !== 2) continue;
      const items = pbRead(u8, rec.s, rec.e);
      if (!items || !items.length) continue;
      const tItem = items.find(x => x.f === 1 && x.w === 5);
      if (!tItem) continue;
      const idx = Math.min(n - 1, Math.max(0, Math.round(tItem.v) - 1));
      for (const it of items) {
        if (it.w !== 2 || !target[it.f]) continue;
        const inner = pbRead(u8, it.s, it.e);
        if (inner && inner.length && typeof inner[0].v === "number") { target[it.f][idx] = Math.round(inner[0].v * 100) / 100; found++; }
      }
    }
    if (!found) return null;
    return { key: runKey(fm[1], fm[2], fm.slice(3, 9)), n, shots, hits, score, kills };
  }

  function makeSamplePerf(r) {
    if (SAMPLE_PERF.has(r.id)) return SAMPLE_PERF.get(r.id);
    let seed = ((Math.floor(r.t / 1000) ^ Math.round(r.score * 10)) >>> 0) || 1;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const n = 60, w = [];
    for (let i = 0; i < n; i++) w.push((i < 3 ? 0.7 + i * 0.1 : 1) * (1.02 - 0.14 * i / n) * (0.82 + 0.36 * rnd()));
    const ws = w.reduce((a, b) => a + b, 0);
    const shots = w.map(x => Math.max(0, Math.round((r.shots || 100) * 6 * x / ws)));
    const acc = r.acc != null ? r.acc : 0.6;
    const hits = shots.map(s => { let h = 0; const p = Math.min(0.98, acc * (0.85 + 0.3 * rnd())); for (let i = 0; i < s; i++) if (rnd() < p) h++; return h; });
    const score = w.map(x => Math.round(r.score * x / ws * 10) / 10);
    const rec = { key: "sample|" + r.id, n, shots, hits, score, kills: null };
    SAMPLE_PERF.set(r.id, rec);
    return rec;
  }
  const hasPerf = r => IS_SAMPLE ? true : !!(r.key && PERF_KEYS.has(r.key));
  async function getPerf(r) {
    if (IS_SAMPLE) return makeSamplePerf(r);
    if (!r.key) return null;
    if (PERF_MEM.has(r.key)) return PERF_MEM.get(r.key);
    const rec = await idb.get(r.key);
    if (rec) PERF_MEM.set(r.key, rec);
    return rec || null;
  }

  function filtered() { const c = cutoff(); return RUNS.filter(r => r.t >= c); }
  function groupByScenario(runs) {
    const m = new Map();
    for (const r of runs) { if (!m.has(r.sc)) m.set(r.sc, []); m.get(r.sc).push(r); }
    for (const a of m.values()) a.sort((x, y) => x.t - y.t);
    return m;
  }
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  function rolling(vals, w) { const out = []; let sum = 0; for (let i = 0; i < vals.length; i++) { sum += vals[i]; if (i >= w) sum -= vals[i - w]; out.push(sum / Math.min(i + 1, w)); } return out; }
  function rollingNullable(vals, w) { const out = []; for (let i = 0; i < vals.length; i++) { const s = vals.slice(Math.max(0, i - w + 1), i + 1).filter(v => v != null); out.push(s.length ? mean(s) : null); } return out; }
  function pbLine(vals) { const out = []; let m = -Infinity; for (const v of vals) { m = Math.max(m, v); out.push(m); } return out; }
  function summarize(runs) {
    const n = runs.length;
    const scores = runs.map(r => r.score);
    let pb = runs[0];
    for (const r of runs) if (r.score > pb.score) pb = r;
    const k = Math.min(ROLL, Math.floor(n / 2));
    const first = k >= 3 ? mean(scores.slice(0, k)) : null;
    const last = k >= 3 ? mean(scores.slice(-k)) : null;
    const lastAvg = mean(scores.slice(-ROLL));
    const accs = runs.map(r => r.acc).filter(v => v != null);
    return {
      n, pb, first, last, lastAvg, k,
      change: first && last ? (last - first) / first : null,
      acc: accs.length ? mean(accs) : null,
      time: runs.reduce((s, r) => s + (r.dur || 0), 0),
      lastT: runs[n - 1].t
    };
  }
  function changePill(ch) {
    const p = el("span", "pill " + (ch == null ? "flat" : ch > 0.005 ? "up" : ch < -0.005 ? "down" : "flat"));
    p.textContent = ch == null ? "Not enough runs" : (ch > 0 ? "▲ " : ch < 0 ? "▼ " : "") + nf1.format(Math.abs(ch * 100)) + "%";
    return p;
  }

  /* ---------------- scales ---------------- */
  function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min, step0 = span / Math.max(1, count);
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
    return { lo, hi, ticks, step };
  }
  function dateTicks(t0, t1, maxTicks) {
    const span = t1 - t0;
    const out = [];
    if (span <= 0) return [t0];
    if (span / DAY <= maxTicks * 1.5) {
      const stepDays = Math.max(1, Math.ceil(span / DAY / maxTicks));
      const d = new Date(t0); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
      for (let t = d.getTime(); t <= t1; t += stepDays * DAY) out.push(t);
    } else {
      const months = span / (30 * DAY);
      const stepM = [1, 2, 3, 6, 12, 24].find(s => months / s <= maxTicks) || 24;
      const d = new Date(t0); d.setDate(1); d.setHours(0, 0, 0, 0);
      d.setMonth(d.getMonth() + 1);
      while (d.getMonth() % stepM !== 0 && stepM <= 12) d.setMonth(d.getMonth() + 1);
      for (; d.getTime() <= t1; d.setMonth(d.getMonth() + stepM)) out.push(d.getTime());
    }
    return out;
  }
  const fmtTickDate = (t, span) => { const d = new Date(t); return span > 300 * DAY && d.getMonth() === 0 ? String(d.getFullYear()) : d.toLocaleDateString(undefined, span > 60 * DAY ? { month: "short" } : { month: "short", day: "numeric" }); };

  /* ---------------- line chart ---------------- */
  // pts: [{x, y}] sorted by x (one dot each); lines: [{data:[y|null], color, width, dash, step}] aligned to pts.
  // Optional: bands [{lo, hi, color, opacity}], hlines [{x1,x2,y,color,width}], vlines [x], xTicks [{x,label}],
  // xDomain [a,b], dots (false hides run dots), marker (draw a movable playhead), onPick(i) on click.
  // Returns { marker(x) }.
  function lineChart(host, opt) {
    host.textContent = "";
    const { pts, yFmt, xMode, tip } = opt;
    const lines = opt.lines || [], bands = opt.bands || [], hlines = opt.hlines || [];
    const showDots = opt.dots !== false;
    const api = { marker() {} };
    if (!pts.length) { host.appendChild(el("div", "empty", "No data for this chart.")); return api; }
    const W = Math.max(280, host.clientWidth || 600);
    const H = opt.height || (W < 500 ? 220 : 280);
    const m = { l: 52, r: 14, t: 10, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const ys = [];
    if (showDots) for (const p of pts) if (p.y != null) ys.push(p.y);
    for (const L of lines) for (const v of L.data) if (v != null) ys.push(v);
    for (const B of bands) { for (const v of B.lo) if (v != null) ys.push(v); for (const v of B.hi) if (v != null) ys.push(v); }
    for (const h of hlines) ys.push(h.y);
    if (!ys.length) { host.appendChild(el("div", "empty", "No data for this chart.")); return api; }
    let ymin = Math.min(...ys), ymax = Math.max(...ys);
    const pad = (ymax - ymin) * 0.06 || Math.abs(ymax) * 0.05 || 1;
    if (opt.yMinZero) ymin = 0; else ymin -= pad;
    ymax += pad;
    if (opt.yMax != null) ymax = Math.min(ymax, opt.yMax);
    const yt = niceTicks(ymin, ymax, ih < 180 ? 4 : 5);
    const yLo = Math.max(yt.lo, opt.yMinZero ? 0 : -Infinity), yHi = yt.hi;
    const x0 = opt.xDomain ? opt.xDomain[0] : pts[0].x, x1 = opt.xDomain ? opt.xDomain[1] : pts[pts.length - 1].x;
    const xspan = x1 - x0 || 1;
    const sx = x => m.l + (pts.length === 1 && !opt.xDomain ? iw / 2 : ((x - x0) / xspan) * iw);
    const sy = y => m.t + ih - ((y - yLo) / (yHi - yLo)) * ih;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", opt.label || "Chart");
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

    for (const v of yt.ticks) {
      if (v < yLo - 1e-9 || v > yHi + 1e-9) continue;
      const y = sy(v);
      mk("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "gridline" });
      const tx = mk("text", { x: m.l - 8, y: y + 3.5, "text-anchor": "end" });
      tx.textContent = yFmt(v, yt.step);
    }
    mk("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: "axis" });
    for (const vx of opt.vlines || []) mk("line", { x1: sx(vx), x2: sx(vx), y1: m.t, y2: m.t + ih, class: "gridline" });

    if (opt.xTicks) {
      for (const t of opt.xTicks) { const tx = mk("text", { x: sx(t.x), y: H - 6, "text-anchor": "middle" }); tx.textContent = t.label; }
    } else if (xMode === "date") {
      for (const t of dateTicks(x0, x1, Math.max(2, Math.floor(iw / 80)))) { const tx = mk("text", { x: sx(t), y: H - 6, "text-anchor": "middle" }); tx.textContent = fmtTickDate(t, xspan); }
    } else {
      const xt = niceTicks(Math.max(1, x0), x1, Math.max(2, Math.floor(iw / 70)));
      for (const v of xt.ticks) { if (v < x0 || v > x1) continue; const tx = mk("text", { x: sx(v), y: H - 6, "text-anchor": "middle" }); tx.textContent = "#" + nf0.format(v); }
    }

    for (const B of bands) {
      let d = "";
      B.hi.forEach((v, i) => { d += (i ? "L" : "M") + sx(pts[i].x).toFixed(1) + "," + sy(v).toFixed(1); });
      for (let i = B.lo.length - 1; i >= 0; i--) d += "L" + sx(pts[i].x).toFixed(1) + "," + sy(B.lo[i]).toFixed(1);
      mk("path", { d: d + "Z", fill: B.color, "fill-opacity": B.opacity == null ? 0.18 : B.opacity, stroke: "none" });
    }

    const r = pts.length > 400 ? 2 : pts.length > 120 ? 2.6 : 3.4;
    if (showDots) {
      const dots = mk("g", { fill: opt.dotColor || "var(--s1)", "fill-opacity": pts.length > 400 ? 0.35 : 0.5 });
      for (const p of pts) if (p.y != null) mk("circle", { cx: sx(p.x).toFixed(1), cy: sy(p.y).toFixed(1), r }, dots);
    }

    for (const L of lines) {
      let d = "", started = false;
      L.data.forEach((v, i) => {
        if (v == null) { started = false; return; }
        const X = sx(pts[i].x).toFixed(1), Y = sy(v).toFixed(1);
        if (!started) { d += `M${X},${Y}`; started = true; }
        else if (L.step) d += `H${X}V${Y}`;
        else d += `L${X},${Y}`;
      });
      if (L.step && started) d += `H${(m.l + iw).toFixed(1)}`;
      mk("path", { d, fill: "none", stroke: L.color, "stroke-width": L.width || 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(L.dash ? { "stroke-dasharray": L.dash } : {}) });
    }
    for (const h of hlines) mk("line", { x1: sx(h.x1), x2: sx(h.x2), y1: sy(h.y), y2: sy(h.y), stroke: h.color, "stroke-width": h.width || 3, "stroke-linecap": "round" });

    // playhead
    const mark = opt.marker ? mk("line", { y1: m.t, y2: m.t + ih, stroke: "var(--accent)", "stroke-width": 2, visibility: "hidden" }) : null;
    api.marker = x => {
      if (!mark) return;
      const X = sx(Math.min(Math.max(x, x0), x1));
      mark.setAttribute("x1", X); mark.setAttribute("x2", X); mark.setAttribute("visibility", "visible");
    };

    // hover layer
    const hair = mk("line", { y1: m.t, y2: m.t + ih, class: "hair", visibility: "hidden" });
    const ring = mk("circle", { r: r + 2.5, fill: "var(--s1)", stroke: "var(--surface)", "stroke-width": 2, visibility: "hidden" });
    const hit = mk("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent", tabindex: 0 });
    if (opt.onPick) hit.style.cursor = "pointer";
    host.appendChild(svg);
    const tipEl = el("div", "tip"); tipEl.hidden = true; host.appendChild(tipEl);
    let cur = pts.length - 1;
    const xsPx = pts.map(p => sx(p.x));
    function nearest(px) { let lo = 0, hi = xsPx.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xsPx[mid] < px) lo = mid; else hi = mid; } return Math.abs(xsPx[lo] - px) <= Math.abs(xsPx[hi] - px) ? lo : hi; }
    function show(i) {
      cur = i;
      const p = pts[i]; const X = xsPx[i];
      hair.setAttribute("x1", X); hair.setAttribute("x2", X); hair.setAttribute("visibility", "visible");
      if (p.y != null && showDots) { ring.setAttribute("cx", X); ring.setAttribute("cy", sy(p.y)); ring.setAttribute("visibility", "visible"); } else ring.setAttribute("visibility", "hidden");
      const info = tip(i);
      tipEl.textContent = "";
      tipEl.appendChild(el("div", "t-head", info.head));
      for (const row of info.rows) {
        const rr = el("div", "t-row");
        const key = el("span", "t-key"); key.style.borderColor = row.color; if (row.dot) { key.style.cssText = `width:8px;height:8px;border:0;border-radius:50%;background:${row.color};margin-left:2px`; }
        rr.append(key, el("b", null, row.value), el("span", null, row.label));
        tipEl.appendChild(rr);
      }
      tipEl.hidden = false;
      const scale = host.clientWidth / W;
      const tw = tipEl.offsetWidth, hostW = host.clientWidth;
      let left = X * scale + 14; if (left + tw > hostW) left = X * scale - tw - 14; if (left < 0) left = 0;
      tipEl.style.left = left + "px"; tipEl.style.top = (m.t * scale + 4) + "px";
    }
    function hide() { hair.setAttribute("visibility", "hidden"); ring.setAttribute("visibility", "hidden"); tipEl.hidden = true; }
    const idxAt = e => { const b = svg.getBoundingClientRect(); return nearest((e.clientX - b.left) * (W / b.width)); };
    hit.addEventListener("pointermove", e => show(idxAt(e)));
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("click", e => { if (opt.onPick) opt.onPick(idxAt(e)); });
    hit.addEventListener("focus", () => show(cur));
    hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { show(Math.max(0, cur - 1)); e.preventDefault(); } if (e.key === "ArrowRight") { show(Math.min(pts.length - 1, cur + 1)); e.preventDefault(); } });
    return api;
  }

  /* ---------------- bar chart ---------------- */
  // bars: [{v, label, tip, rows?, extra?}]. Optional: onPick(i), dim(i) -> bool, labelAt(i), minMax.
  // Returns { els, setDim(fn) }.
  function barChart(host, opt) {
    host.textContent = "";
    const { bars, yFmt } = opt;
    const api = { els: [], setDim() {} };
    const W = Math.max(280, host.clientWidth || 600), H = opt.height || 200;
    const m = { l: 40, r: 8, t: 10, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = Math.max(opt.minMax || 1, ...bars.map(b => b.v));
    const yt = niceTicks(0, max, 4);
    const sy = v => m.t + ih - (v / yt.hi) * ih;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", opt.label || "Bar chart");
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    for (const v of yt.ticks) { const y = sy(v); mk("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "gridline" }); const t = mk("text", { x: m.l - 8, y: y + 3.5, "text-anchor": "end" }); t.textContent = yFmt(v); }
    const n = bars.length, slot = iw / n, gap = Math.min(6, Math.max(1, slot * 0.2)), bw = Math.max(1, slot - gap);
    const every = Math.ceil(n / Math.max(1, Math.floor(iw / 64)));
    const showLabel = opt.labelAt || (i => i % every === 0);
    const tipEl = el("div", "tip"); tipEl.hidden = true;
    bars.forEach((b, i) => {
      const x = m.l + i * slot + gap / 2, y = sy(b.v), h = m.t + ih - y;
      const rad = Math.min(4, bw / 2, h);
      let path = null;
      if (b.v > 0) path = mk("path", { d: `M${x},${m.t + ih}V${y + rad}Q${x},${y} ${x + rad},${y}H${x + bw - rad}Q${x + bw},${y} ${x + bw},${y + rad}V${m.t + ih}Z`, fill: "var(--s1)", class: "bar" });
      api.els.push(path);
      if (showLabel(i)) { const t = mk("text", { x: x + bw / 2, y: H - 6, "text-anchor": "middle" }); t.textContent = b.label; }
      const hitR = mk("rect", { x: m.l + i * slot, y: m.t, width: slot, height: ih, fill: "transparent" });
      if (opt.onPick) { hitR.style.cursor = "pointer"; hitR.addEventListener("click", () => opt.onPick(i)); }
      hitR.addEventListener("pointerenter", () => {
        tipEl.textContent = "";
        tipEl.appendChild(el("div", "t-head", b.tip));
        for (const row of b.rows || [{ value: nf0.format(b.v), label: b.v === 1 ? "run" : "runs" }]) {
          const rr = el("div", "t-row"); const k = el("span", "t-key"); k.style.cssText = "width:8px;height:8px;border:0;border-radius:2px;background:var(--s1);margin-left:2px";
          rr.append(k, el("b", null, row.value), el("span", null, row.label));
          tipEl.appendChild(rr);
        }
        if (b.extra) tipEl.appendChild(el("div", "t-extra", b.extra));
        tipEl.hidden = false;
        const scale = host.clientWidth / W; let left = (x + bw / 2) * scale + 10; if (left + tipEl.offsetWidth > host.clientWidth) left = (x + bw / 2) * scale - tipEl.offsetWidth - 10;
        tipEl.style.left = Math.max(0, left) + "px"; tipEl.style.top = "4px";
      });
      hitR.addEventListener("pointerleave", () => { tipEl.hidden = true; });
    });
    mk("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: "axis" });
    host.appendChild(svg); host.appendChild(tipEl);
    api.setDim = fn => api.els.forEach((e, i) => { if (e) e.style.opacity = fn(i) ? 0.3 : 1; });
    if (opt.dim) api.setDim(opt.dim);
    return api;
  }

  function sparkline(runs) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const W = 240, H = 44;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    const roll = rolling(runs.map(r => r.score), ROLL);
    if (roll.length < 2) return svg;
    const lo = Math.min(...roll), hi = Math.max(...roll), sp = hi - lo || 1;
    const P = roll.map((v, i) => [(i / (roll.length - 1)) * (W - 6) + 3, H - 4 - ((v - lo) / sp) * (H - 8)]);
    const line = P.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
    const area = document.createElementNS(NS, "path");
    area.setAttribute("d", line + `L${P[P.length - 1][0]},${H}L${P[0][0]},${H}Z`); area.setAttribute("fill", "var(--s1)"); area.setAttribute("fill-opacity", "0.12");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", line); path.setAttribute("fill", "none"); path.setAttribute("stroke", "var(--s1)"); path.setAttribute("stroke-width", "2"); path.setAttribute("vector-effect", "non-scaling-stroke");
    const end = document.createElementNS(NS, "circle");
    end.setAttribute("cx", P[P.length - 1][0]); end.setAttribute("cy", P[P.length - 1][1]); end.setAttribute("r", "3"); end.setAttribute("fill", "var(--s1)");
    svg.append(area, path, end);
    return svg;
  }

  /* ---------------- UI pieces ---------------- */
  const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  function starBtn(sc) {
    const b = el("button", "star");
    b.type = "button"; b.innerHTML = STAR_SVG;
    const on = TRACKED.has(sc);
    b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", (on ? "Stop tracking " : "Track ") + sc); b.title = on ? "Tracked" : "Track this scenario";
    b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); if (TRACKED.has(sc)) TRACKED.delete(sc); else TRACKED.add(sc); saveTracked(); render(); });
    return b;
  }
  function saveTracked() { store.set(IS_SAMPLE ? "kvk-tracked-sample" : "kvk-tracked", [...TRACKED]); }
  function kpi(label, value, sub) {
    const k = el("div", "kpi");
    k.appendChild(el("div", "label", label));
    k.appendChild(el("div", "value", value));
    const s = el("div", "sub"); if (sub instanceof Node) s.appendChild(sub); else s.textContent = sub || " "; k.appendChild(s);
    return k;
  }
  function currentView() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === "settings") return { type: "settings" };
    const [base, sub] = h.split("/");
    if (base.startsWith("s-") && SLUGS.has(base)) return { type: "scenario", sc: SLUGS.get(base), sub: sub === "timeline" ? "timeline" : "" };
    return { type: "overview" };
  }
  function goScenario(sc) { location.hash = slugify(sc); }

  /* ---------------- rail ---------------- */
  function renderRail(groups, allGroups) {
    const list = $("#list"); list.textContent = "";
    const view = currentView();
    const ov = el("a", "overview-link" + (view.type === "overview" ? " active" : ""), "Overview");
    ov.href = "#overview"; list.appendChild(ov);
    const q = QUERY.toLowerCase();
    let names = [...allGroups.keys()].filter(n => !q || n.toLowerCase().includes(q));
    const stat = n => groups.get(n);
    const sorters = {
      runs: (a, b) => (stat(b)?.length || 0) - (stat(a)?.length || 0) || a.localeCompare(b),
      recent: (a, b) => allGroups.get(b).at(-1).t - allGroups.get(a).at(-1).t,
      improve: (a, b) => { const ca = stat(a) ? summarize(stat(a)).change : null, cb = stat(b) ? summarize(stat(b)).change : null; return (cb ?? -Infinity) - (ca ?? -Infinity); },
      name: (a, b) => a.localeCompare(b)
    };
    names.sort(sorters[SORT] || sorters.runs);
    const tracked = names.filter(n => TRACKED.has(n)), rest = names.filter(n => !TRACKED.has(n));
    const addGroup = (title, arr) => {
      if (!arr.length) return;
      list.appendChild(el("h3", null, title));
      for (const n of arr) {
        const it = el("div", "item" + (view.type === "scenario" && view.sc === n ? " active" : ""));
        const a = el("a", null, n); a.href = "#" + slugify(n); a.title = n;
        const cnt = el("span", "count", stat(n) ? String(stat(n).length) : "0");
        cnt.title = "Runs in selected range";
        it.append(a, cnt, starBtn(n));
        list.appendChild(it);
      }
    };
    addGroup(`Tracked (${tracked.length})`, tracked);
    addGroup(`All scenarios (${rest.length})`, rest);
    if (!names.length) list.appendChild(el("p", "empty", allGroups.size ? "No scenarios match your search." : "No runs loaded yet."));
  }

  /* ---------------- week navigation ---------------- */
  function weekNav(first, last) {
    const w = curWeek(), nav = el("div", "week-nav");
    const mkBtn = (txt, label, fid, disabled, fn) => { const b = el("button", "btn", txt); b.type = "button"; b.setAttribute("aria-label", label); b.dataset.fid = fid; b.disabled = disabled; b.addEventListener("click", fn); return b; };
    const go = t => { WEEK = t; DAYSEL = null; render(); };
    nav.append(
      mkBtn("‹", "Previous week", "wk-prev", w <= first, () => go(addDays(w, -7))),
      el("strong", null, `${fmtDate(w)} – ${fmtDate(addDays(w, 6))}`),
      mkBtn("›", "Next week", "wk-next", w >= last, () => go(addDays(w, 7))),
      mkBtn("Latest", "Jump to the latest week", "wk-latest", w >= last, () => go(last))
    );
    return nav;
  }

  /* ---------------- overview ---------------- */
  function pickBucket(spanDays) { return spanDays <= 35 ? "day" : spanDays <= 300 ? "week" : "month"; }
  function makeBuckets(t0, t1, kind) {
    const out = [], d = new Date(t0); d.setHours(0, 0, 0, 0);
    if (kind === "week") d.setTime(weekStartOf(t0));
    if (kind === "month") d.setDate(1);
    while (d.getTime() <= t1) {
      const s = d.getTime();
      if (kind === "day") d.setDate(d.getDate() + 1); else if (kind === "week") d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
      out.push({ s, e: d.getTime(), n: 0, time: 0, last: 0 });
    }
    return out;
  }

  function renderOverview(main, runs, groups) {
    const head = el("div", "section-head");
    const h = el("div"); h.appendChild(el("h2", null, "Overview"));
    h.appendChild(el("p", null, RANGE === "all" ? "All recorded runs" : `Last ${RANGE} days of data, through ${fmtDate(anchorT())}`));
    head.appendChild(h); main.appendChild(head);

    if (!runs.length) { main.appendChild(el("div", "empty", RUNS.length ? "No runs in this date range. Try a longer range." : "Load your stats folder to get started.")); return; }

    const days = new Set(runs.map(r => dayKey(r.t)));
    const time = runs.reduce((s, r) => s + (r.dur || 0), 0);
    const dayTs = [...new Set(runs.map(r => dayStart(r.t)))].sort((a, b) => a - b);
    let longest = 0, curStreak = 0;
    for (let i = 0; i < dayTs.length; i++) { curStreak = i && addDays(dayTs[i - 1], 1) === dayTs[i] ? curStreak + 1 : 1; longest = Math.max(longest, curStreak); }
    let improved = 0, withChange = 0;
    for (const a of groups.values()) { const s = summarize(a); if (s.change != null) { withChange++; if (s.change > 0.005) improved++; } }
    const k = el("div", "kpis");
    k.append(
      kpi("Runs", nf0.format(runs.length), `${nf1.format(runs.length / days.size)} per active day`),
      kpi("Time in scenarios", fmtDur(time), "Sum of run lengths"),
      kpi("Scenarios", nf0.format(groups.size), withChange ? `${improved} of ${withChange} trending up` : ""),
      kpi("Active days", nf0.format(days.size), `Longest streak: ${longest} ${longest === 1 ? "day" : "days"}`)
    );
    main.appendChild(k);

    // ---- activity chart, sized to the span of the loaded files ----
    const t0 = runs[0].t, t1 = runs[runs.length - 1].t;
    const spanDays = Math.round((dayStart(t1) - dayStart(t0)) / DAY) + 1;
    let kind = BUCKET === "auto" ? pickBucket(spanDays) : BUCKET;
    let buckets = makeBuckets(t0, t1, kind), shrunk = false;
    while (buckets.length > 150 && kind !== "month") { kind = kind === "day" ? "week" : "month"; buckets = makeBuckets(t0, t1, kind); shrunk = true; }
    let bi = 0;
    for (const r of runs) { while (bi < buckets.length - 1 && r.t >= buckets[bi].e) bi++; const b = buckets[bi]; b.n++; b.time += r.dur || 0; b.last = r.t; }
    const card = el("div", "card");
    const ch = el("div", "card-head");
    ch.appendChild(el("h3", null, `Runs per ${kind}`));
    ch.appendChild(segment("Bar size", [["auto", "Auto"], ["day", "Day"], ["week", "Week"], ["month", "Month"]], () => BUCKET, v => { BUCKET = v; store.set("kvk-bucket", v); render(); }));
    card.appendChild(ch);
    card.appendChild(el("p", "card-note", `${fmtDate(t0)} to ${fmtDate(t1)}. Click a bar to open that week below.` + (shrunk ? " Bars were made larger to fit." : "")));
    const chartHost = el("div", "chart"); card.appendChild(chartHost);
    main.appendChild(card);
    const monthLbl = (s, i) => new Date(s).toLocaleDateString(undefined, i === 0 || new Date(s).getMonth() === 0 ? { month: "short", year: "2-digit" } : { month: "short" });
    const bars = buckets.map((b, i) => ({
      v: b.n,
      label: kind === "month" ? monthLbl(b.s, i) : fmtDate(b.s),
      tip: kind === "month" ? new Date(b.s).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : kind === "week" ? "Week of " + fmtDate(b.s) : fmtDayLong(b.s),
      extra: b.n ? fmtDur(b.time) + " played" : ""
    }));
    queueChart(() => barChart(chartHost, {
      bars, yFmt: v => nf0.format(v), minMax: 4, label: `Runs per ${kind}`,
      onPick: i => { const b = buckets[i]; if (!b.last) return; WEEK = weekStartOf(b.last); DAYSEL = null; SCROLL_TO = "weekCard"; render(); }
    }));

    // ---- week view ----
    const wk = el("div", "card"); wk.id = "weekCard";
    const wh = el("div", "card-head");
    wh.append(el("h3", null, "Week view"), weekNav(weekStartOf(RUNS[0].t), weekStartOf(anchorT())));
    wk.appendChild(wh);
    const w = curWeek(), starts = Array.from({ length: 8 }, (_, i) => addDays(w, i));
    const wruns = RUNS.filter(r => r.t >= starts[0] && r.t < starts[7]);
    if (!wruns.length) {
      wk.appendChild(el("p", "card-note", "No runs this week. Use the arrows to find a week with runs."));
    } else {
      const perDay = Array.from({ length: 7 }, () => []);
      for (const r of wruns) { let i = 6; while (i > 0 && r.t < starts[i]) i--; perDay[i].push(r); }
      const scenCount = new Set(wruns.map(r => r.sc)).size;
      wk.appendChild(el("p", "card-note", `${nf0.format(wruns.length)} runs, ${fmtDur(wruns.reduce((s, r) => s + (r.dur || 0), 0))} played, ${scenCount} ${scenCount === 1 ? "scenario" : "scenarios"}. Shows all runs, whatever date range is selected.`));
      let sel = DAYSEL;
      if (sel == null) { sel = 6; while (sel > 0 && !perDay[sel].length) sel--; }
      const wHost = el("div", "chart"); wk.appendChild(wHost);
      const wbars = perDay.map((a, i) => ({
        v: a.length, label: fmtWeekday(starts[i]), tip: fmtDayLong(starts[i]),
        extra: a.length ? `${fmtDur(a.reduce((s, r) => s + (r.dur || 0), 0))} played, ${new Set(a.map(r => r.sc)).size} scenarios` : ""
      }));
      queueChart(() => barChart(wHost, { bars: wbars, yFmt: v => nf0.format(v), minMax: 4, height: 180, label: "Runs per day this week", dim: i => i !== sel, onPick: i => { DAYSEL = i; render(); } }));

      const dayRuns = perDay[sel];
      const dh = el("div", "section-head"); dh.style.marginTop = "var(--gap)";
      const dhl = el("div"); dhl.appendChild(el("h2", null, fmtDayLong(starts[sel])));
      dhl.appendChild(el("p", null, dayRuns.length ? `${dayRuns.length} runs, ${fmtDur(dayRuns.reduce((s, r) => s + (r.dur || 0), 0))} played` : "No runs on this day"));
      dh.appendChild(dhl); wk.appendChild(dh);
      if (dayRuns.length) {
        const byS = groupByScenario(dayRuns);
        const tw = el("div", "table-wrap"), tb = el("table");
        const hr = el("tr"); for (const [t, r] of [["Scenario"], ["Runs", 1], ["Average", 1], ["Best", 1], ["Accuracy", 1], ["Time", 1]]) hr.appendChild(el("th", r ? "r" : "", t));
        const thead = el("thead"); thead.appendChild(hr); tb.appendChild(thead);
        const tbody = el("tbody");
        for (const [n, a] of [...byS.entries()].sort((x, y) => y[1].length - x[1].length)) {
          const tr = el("tr", "click"); tr.tabIndex = 0;
          tr.addEventListener("click", () => goScenario(n));
          tr.addEventListener("keydown", e => { if (e.key === "Enter") goScenario(n); });
          const nc = el("td", "name-cell", n); nc.title = n;
          tr.append(nc, el("td", "r", String(a.length)), el("td", "r", fmtScore(mean(a.map(r => r.score)))), el("td", "r", fmtScore(Math.max(...a.map(r => r.score)))),
            el("td", "r", fmtPct(mean(a.map(r => r.acc).filter(v => v != null)))), el("td", "r", fmtDur(a.reduce((s, r) => s + (r.dur || 0), 0))));
          tbody.appendChild(tr);
        }
        tb.appendChild(tbody); tw.appendChild(tb); wk.appendChild(tw);
      }
    }
    main.appendChild(wk);

    // ---- tracked ----
    const th = el("div", "section-head");
    const thl = el("div"); thl.appendChild(el("h2", null, "Tracked scenarios"));
    const trackedNames = [...TRACKED].filter(n => groups.has(n));
    thl.appendChild(el("p", null, trackedNames.length ? "Line shows your 10-run average across the selected range" : "Star a scenario in the list to pin it here. Showing your most played for now."));
    th.appendChild(thl); main.appendChild(th);
    const names = trackedNames.length ? trackedNames : [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length).slice(0, 6);
    const grid = el("div", "tracked");
    for (const n of names) {
      const a = groups.get(n), s = summarize(a);
      const c = el("a", "tcard"); c.href = "#" + slugify(n);
      const top = el("div", "row"); top.append(el("div", "name", n)); top.lastChild.title = n;
      top.appendChild(starBtn(n));
      const mid = el("div", "row");
      const left = el("div"); left.append(el("div", "small", "10-run avg"), el("div", "big", fmtScore(s.lastAvg)));
      const right = el("div"); right.style.textAlign = "right"; right.append(el("div", "small", "Best " + fmtScore(s.pb.score)), changePill(s.change));
      mid.append(left, right);
      const foot = el("div", "row"); foot.append(el("span", "small", `${s.n} runs · ${fmtDur(s.time)}`), el("span", "small", "Last " + fmtDate(s.lastT)));
      c.append(top, mid, sparkline(a), foot);
      grid.appendChild(c);
    }
    main.appendChild(grid);

    // ---- all scenarios table ----
    const tc = el("div", "card");
    const tch = el("div", "card-head"); tch.append(el("h3", null, "All scenarios"), el("span", "hint", "Change compares your first and last 10 runs in range"));
    tc.appendChild(tch);
    const wrap = el("div", "table-wrap"); const tb = el("table");
    const hr = el("tr"); for (const [t, r] of [["Scenario"], ["Runs", 1], ["Best", 1], ["10-run avg", 1], ["Change", 1], ["Accuracy", 1], ["Last played", 1]]) hr.appendChild(el("th", r ? "r" : "", t));
    const thead = el("thead"); thead.appendChild(hr); tb.appendChild(thead);
    const tbody = el("tbody");
    for (const n of [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length)) {
      const s = summarize(groups.get(n));
      const tr = el("tr", "click"); tr.tabIndex = 0;
      tr.addEventListener("click", () => goScenario(n));
      tr.addEventListener("keydown", e => { if (e.key === "Enter") goScenario(n); });
      const nc = el("td", "name-cell", n); nc.title = n;
      const pc = el("td", "r"); pc.appendChild(changePill(s.change));
      tr.append(nc, el("td", "r", nf0.format(s.n)), el("td", "r", fmtScore(s.pb.score)), el("td", "r", fmtScore(s.lastAvg)), pc, el("td", "r", fmtPct(s.acc)), el("td", "r", fmtDate(s.lastT)));
      tbody.appendChild(tr);
    }
    tb.appendChild(tbody); wrap.appendChild(tb); tc.appendChild(wrap); main.appendChild(tc);
  }

  /* ---------------- scenario detail ---------------- */
  function renderScenario(main, sc, runs, allRuns, sub) {
    const back = el("a", "back", "← Overview"); back.href = "#overview";
    main.appendChild(back);
    const title = el("div", "page-title");
    title.append(el("h2", null, sc), starBtn(sc));
    const exb = el("button", "btn", "Export PDF"); exb.type = "button"; exb.dataset.fid = "export"; exb.addEventListener("click", () => openExport(sc)); title.appendChild(exb);
    main.appendChild(title);
    const modes = [...new Set(allRuns.map(r => r.mode).filter(Boolean))];
    const ml = el("div", "meta-line");
    ml.append(el("span", null, `${allRuns.length} runs all time`), el("span", null, `First played ${fmtDate(allRuns[0].t)}`), el("span", null, `Last played ${fmtDateTime(allRuns.at(-1).t)}`));
    if (modes.length) ml.append(el("span", null, modes.join(", ")));
    main.appendChild(ml);

    const nPerf = allRuns.filter(hasPerf).length;
    const tabs = el("nav", "subtabs"); tabs.setAttribute("aria-label", "Scenario pages");
    const tabA = el("a", sub ? "" : "active", "Overview"); tabA.href = "#" + slugify(sc);
    const tabB = el("a", sub ? "active" : "", "Timeline"); tabB.href = "#" + slugify(sc) + "/timeline";
    tabB.appendChild(el("span", "tab-count", String(nPerf)));
    tabB.title = nPerf + " runs with performance files";
    if (!sub) tabA.setAttribute("aria-current", "page"); else tabB.setAttribute("aria-current", "page");
    tabs.append(tabA, tabB); main.appendChild(tabs);
    if (sub === "timeline") { renderTimeline(main, sc, allRuns); return; }

    const inWeek = VIEW === "week";
    if (inWeek && WEEK == null) WEEK = weekStartOf(allRuns.at(-1).t);
    const wStart = inWeek ? curWeek() : 0;
    const dayStarts = inWeek ? Array.from({ length: 8 }, (_, i) => addDays(wStart, i)) : [];
    const chartRuns = inWeek ? allRuns.filter(r => r.t >= dayStarts[0] && r.t < dayStarts[7]) : runs;
    const allBest = Math.max(...allRuns.map(r => r.score));

    // chart options: apply to both charts below
    const tools = el("div", "chart-tools");
    tools.appendChild(el("span", "tool-label", "View"));
    tools.appendChild(segment("Chart view", [["range", "Date range"], ["week", "Week"]], () => VIEW, v => { VIEW = v; store.set("kvk-view", v); render(); }));
    const dotsBtn = el("button", "btn", "Run dots: " + (SET.dots ? "On" : "Off")); dotsBtn.type = "button"; dotsBtn.dataset.fid = "dots";
    dotsBtn.setAttribute("aria-pressed", String(SET.dots)); dotsBtn.title = "Show or hide the dot for each run";
    dotsBtn.addEventListener("click", () => { SET.dots = !SET.dots; saveSettings(); render(); });
    const winSeg = segment("Rolling average window in runs", [[5, "5"], [10, "10"], [20, "20"], [50, "50"]], () => SET.win, v => { SET.win = v; saveSettings(); render(); });
    tools.append(dotsBtn, el("span", "tool-hint", "Average of last"), winSeg, el("span", "tool-hint", "runs"));
    main.appendChild(tools);
    if (inWeek) {
      const nr = el("div", "chart-tools");
      nr.append(weekNav(weekStartOf(allRuns[0].t), weekStartOf(allRuns.at(-1).t)), el("span", "tool-hint", "Dots are single runs. Grey bars mark each day's average."));
      main.appendChild(nr);
    }

    if (!chartRuns.length) {
      main.appendChild(el("div", "empty", inWeek ? "No runs of this scenario in this week. Use the arrows to find another week." : "No runs of this scenario in the selected range. Try a longer range."));
      timelineTeaser(main, sc, nPerf);
      return;
    }
    const s = summarize(chartRuns);
    const scoresNow = chartRuns.map(r => r.score);

    const k = el("div", "kpis");
    if (inWeek) {
      let weekSub = `${s.n} runs`;
      const pr = allRuns.filter(r => r.t >= addDays(wStart, -7) && r.t < wStart);
      if (pr.length) { const pm = mean(pr.map(r => r.score)); if (pm) { const d = (mean(scoresNow) - pm) / pm; weekSub = `${d >= 0 ? "+" : "−"}${nf1.format(Math.abs(d * 100))}% vs last week`; } }
      k.append(
        kpi("Best this week", fmtScore(s.pb.score), `All-time ${fmtScore(allBest)}`),
        kpi("Week average", fmtScore(mean(scoresNow)), weekSub),
        kpi("Runs", nf0.format(s.n), fmtDur(s.time) + " played"),
        kpi("Days played", String(new Set(chartRuns.map(r => dayKey(r.t))).size), "Out of 7"),
        kpi("Accuracy", fmtPct(s.acc), "Average hits / shots")
      );
    } else {
      k.append(
        kpi("Personal best", fmtScore(s.pb.score), fmtDate(s.pb.t)),
        kpi("10-run average", fmtScore(s.lastAvg), `${Math.round((s.lastAvg / s.pb.score) * 100)}% of best`),
        kpi("Change", s.change == null ? "—" : (s.change > 0 ? "+" : "") + nf1.format(s.change * 100) + "%", s.change == null ? "Needs 6+ runs" : `First ${s.k} vs last ${s.k} runs`),
        kpi("Runs", nf0.format(s.n), fmtDur(s.time) + " played"),
        kpi("Accuracy", fmtPct(s.acc), "Average hits / shots")
      );
    }
    main.appendChild(k);

    // ---- shared chart data (averages use your full history, so the first runs in a window aren't skewed) ----
    const firstIdx = allRuns.indexOf(chartRuns[0]);
    const rollAll = rolling(allRuns.map(r => r.score), SET.win), pbAll = pbLine(allRuns.map(r => r.score));
    const roll = rollAll.slice(firstIdx, firstIdx + chartRuns.length), pbs = pbAll.slice(firstIdx, firstIdx + chartRuns.length);
    const xMode = inWeek ? "custom" : XMODE === "date" ? "date" : "index";
    const px = (r, i) => inWeek || XMODE === "date" ? r.t : firstIdx + i + 1;
    const axis = inWeek ? {
      xDomain: [dayStarts[0], dayStarts[7]], vlines: dayStarts.slice(1, 7),
      xTicks: dayStarts.slice(0, 7).map((d, i) => ({ x: d + (dayStarts[i + 1] - d) / 2, label: fmtWeekday(d) }))
    } : {};
    const dayAvg = (valueOf) => {
      const out = [];
      if (!inWeek) return out;
      for (let i = 0; i < 7; i++) {
        const vals = chartRuns.filter(r => r.t >= dayStarts[i] && r.t < dayStarts[i + 1]).map(valueOf).filter(v => v != null);
        if (vals.length) { const span = dayStarts[i + 1] - dayStarts[i]; out.push({ x1: dayStarts[i] + span * 0.1, x2: dayStarts[i] + span * 0.9, y: mean(vals), color: "var(--fg-2)", width: 3 }); }
      }
      return out;
    };

    // ---- score chart ----
    const card = el("div", "card");
    const ch = el("div", "card-head");
    ch.appendChild(el("h3", null, inWeek ? "Score this week" : "Score over time"));
    if (!inWeek) {
      const seg = el("div", "seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "X axis");
      for (const [v, l] of [["date", "By date"], ["run", "By run #"]]) {
        const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", XMODE === v); b.dataset.fid = "x:" + v;
        b.addEventListener("click", () => { XMODE = v; store.set("kvk-xmode", v); render(); });
        seg.appendChild(b);
      }
      ch.appendChild(seg);
    }
    card.appendChild(ch);
    const lg = el("div", "legend");
    const mkKey = (cls, color, label, dash) => { const sp = el("span"); const kk = el("span", cls); if (color) kk.style.borderColor = color; if (dash) kk.style.borderTopStyle = "dashed"; sp.append(kk, document.createTextNode(label)); return sp; };
    if (SET.dots) lg.append(mkKey("key-dot", null, "Each run"));
    lg.append(mkKey("key-line", "var(--s1-strong)", `${SET.win}-run average`), mkKey("key-line", "var(--s2)", "Personal best"));
    if (inWeek) lg.append(mkKey("key-line", "var(--fg-2)", "Day average"));
    card.appendChild(lg);
    const host = el("div", "chart"); host.style.marginTop = "8px"; card.appendChild(host);
    main.appendChild(card);
    const pts = chartRuns.map((r, i) => ({ x: px(r, i), y: r.score }));
    queueChart(() => lineChart(host, {
      pts, dots: SET.dots, xMode, ...axis, hlines: dayAvg(r => r.score), yFmt: (v, step) => step != null && step >= 1 ? nf0.format(v) : fmtScore(v), label: `${sc} score`,
      lines: [{ data: pbs, color: "var(--s2)", width: 2, step: true }, { data: roll, color: "var(--s1-strong)", width: 2.25 }],
      tip: i => ({
        head: `Run #${firstIdx + i + 1} · ${fmtDateTime(chartRuns[i].t)}`,
        rows: [
          { color: "var(--s1)", dot: true, value: fmtScore(chartRuns[i].score), label: "Score" + (i === 0 ? (chartRuns[i].score === pbs[i] && (firstIdx === 0 || chartRuns[i].score > pbAll[firstIdx - 1]) ? " · new PB" : "") : (pbs[i] > pbs[i - 1] ? " · new PB" : "")) },
          { color: "var(--s1-strong)", value: fmtScore(roll[i]), label: `${SET.win}-run avg` },
          { color: "var(--s2)", value: fmtScore(pbs[i]), label: "Best so far" }
        ]
      })
    }));
    // ---- accuracy + sessions/days ----
    const hasAcc = chartRuns.some(r => r.acc != null);
    const row = el("div", "grid-2");
    if (hasAcc) {
      const ac = el("div", "card");
      const ah = el("div", "card-head"); ah.append(el("h3", null, "Accuracy"), el("span", "hint", "Hits ÷ shots per run"));
      ac.appendChild(ah);
      const al = el("div", "legend");
      if (SET.dots) al.append(mkKey("key-dot", null, "Each run"));
      al.append(mkKey("key-line", "var(--s1-strong)", `${SET.win}-run average`));
      ac.appendChild(al);
      const ahost = el("div", "chart"); ahost.style.marginTop = "8px"; ac.appendChild(ahost);
      row.appendChild(ac);
      const accAll = allRuns.map(r => r.acc);
      const aroll = rollingNullable(accAll, SET.win).slice(firstIdx, firstIdx + chartRuns.length);
      const accs = chartRuns.map(r => r.acc);
      const apts = chartRuns.map((r, i) => ({ x: px(r, i), y: r.acc }));
      queueChart(() => lineChart(ahost, {
        pts: apts, dots: SET.dots, xMode, ...axis, yFmt: v => Math.round(v * 100) + "%", yMax: 1, height: 220, label: `${sc} accuracy`,
        lines: [{ data: aroll, color: "var(--s1-strong)", width: 2.25 }],
        tip: i => ({ head: `Run #${firstIdx + i + 1} · ${fmtDateTime(chartRuns[i].t)}`, rows: [
          { color: "var(--s1)", dot: true, value: fmtPct(accs[i]), label: chartRuns[i].shots ? `${chartRuns[i].hits}/${chartRuns[i].shots}` : "Accuracy" },
          { color: "var(--s1-strong)", value: fmtPct(aroll[i]), label: `${SET.win}-run avg` }
        ] })
      }));
    }

    const pbScore = s.pb.score;
    const sess = new Map();
    for (const r of chartRuns) { const key = dayKey(r.t); if (!sess.has(key)) sess.set(key, []); sess.get(key).push(r); }
    const sc2 = el("div", "card");
    const sh = el("div", "card-head");
    sh.append(el("h3", null, inWeek ? "Days this week" : "Sessions"), el("span", "hint", inWeek ? "Click a day to filter the runs list" : "Grouped by day, newest first"));
    sc2.appendChild(sh);
    const sw = el("div", "table-wrap"); sw.style.maxHeight = "300px"; sw.style.overflowY = "auto";
    const st = el("table");
    const shr = el("tr"); for (const [t, r] of [["Day"], ["Runs", 1], ["Average", 1], ["Best", 1], ["Accuracy", 1]]) shr.appendChild(el("th", r ? "r" : "", t));
    const sth = el("thead"); sth.appendChild(shr); st.appendChild(sth);
    const stb = el("tbody");
    if (inWeek) {
      for (let i = 0; i < 7; i++) {
        const arr = chartRuns.filter(r => r.t >= dayStarts[i] && r.t < dayStarts[i + 1]);
        const tr = el("tr", "click" + (DAYSEL === i ? " sel" : "")); tr.tabIndex = 0;
        const pick = () => { DAYSEL = DAYSEL === i ? null : i; render(); };
        tr.addEventListener("click", pick); tr.addEventListener("keydown", e => { if (e.key === "Enter") pick(); });
        if (!arr.length) { tr.append(el("td", null, fmtWeekday(dayStarts[i])), el("td", "r", "0"), el("td", "r", "—"), el("td", "r", "—"), el("td", "r", "—")); }
        else {
          const best = Math.max(...arr.map(r => r.score));
          const bc = el("td", "r", fmtScore(best)); if (best === allBest) bc.appendChild(el("span", "pb-mark", "PB"));
          tr.append(el("td", null, fmtWeekday(dayStarts[i])), el("td", "r", String(arr.length)), el("td", "r", fmtScore(mean(arr.map(r => r.score)))), bc, el("td", "r", fmtPct(mean(arr.map(r => r.acc).filter(v => v != null)))));
        }
        stb.appendChild(tr);
      }
    } else {
      for (const arr of [...sess.values()].reverse()) {
        const best = Math.max(...arr.map(r => r.score));
        const tr = el("tr");
        const bc = el("td", "r", fmtScore(best)); if (best === pbScore) bc.appendChild(el("span", "pb-mark", "PB"));
        tr.append(el("td", null, fmtDate(arr[0].t)), el("td", "r", String(arr.length)), el("td", "r", fmtScore(mean(arr.map(r => r.score)))), bc, el("td", "r", fmtPct(mean(arr.map(r => r.acc).filter(v => v != null)))));
        stb.appendChild(tr);
      }
    }
    st.appendChild(stb); sw.appendChild(st); sc2.appendChild(sw);
    row.appendChild(sc2);
    main.appendChild(row);

    // ---- setups ----
    const combos = new Map();
    for (const r of chartRuns) { const key = [r.sens || "Unknown sens", r.fov ? "FOV " + r.fov : ""].filter(Boolean).join(" · "); if (!combos.has(key)) combos.set(key, []); combos.get(key).push(r); }
    const setc = el("div", "card");
    const seh = el("div", "card-head"); seh.append(el("h3", null, "By sensitivity & FOV"), el("span", "hint", combos.size > 1 ? "Compare how each setup scores" : "All runs shown used one setup"));
    setc.appendChild(seh);
    const sew = el("div", "table-wrap"); const set = el("table");
    const sehr = el("tr"); for (const [t, r] of [["Setup"], ["Runs", 1], ["Average", 1], ["Best", 1], ["Last used", 1]]) sehr.appendChild(el("th", r ? "r" : "", t));
    const seth = el("thead"); seth.appendChild(sehr); set.appendChild(seth);
    const setb = el("tbody");
    for (const [key, arr] of [...combos.entries()].sort((a, b) => b[1].length - a[1].length)) {
      const tr = el("tr");
      tr.append(el("td", null, key), el("td", "r", String(arr.length)), el("td", "r", fmtScore(mean(arr.map(r => r.score)))), el("td", "r", fmtScore(Math.max(...arr.map(r => r.score)))), el("td", "r", fmtDate(arr.at(-1).t)));
      setb.appendChild(tr);
    }
    set.appendChild(setb); sew.appendChild(set); setc.appendChild(sew);

    // ---- run list ----
    const listRuns = inWeek ? (DAYSEL != null ? chartRuns.filter(r => r.t >= dayStarts[DAYSEL] && r.t < dayStarts[DAYSEL + 1]) : chartRuns) : chartRuns.slice(-25);
    const rc = el("div", "card");
    const rh = el("div", "card-head");
    rh.append(el("h3", null, inWeek ? (DAYSEL != null ? "Runs on " + fmtDayLong(dayStarts[DAYSEL]) : "Runs this week") : "Recent runs"), el("span", "hint", inWeek ? `${listRuns.length} runs, newest first` : "Last 25 in range"));
    rc.appendChild(rh);
    const rw = el("div", "table-wrap"); rw.style.maxHeight = "300px"; rw.style.overflowY = "auto";
    const rt = el("table");
    const rhr = el("tr"); for (const [t, r] of [["When"], ["Score", 1], ["Accuracy", 1], ["Kills", 1], ["Sens", 1]]) rhr.appendChild(el("th", r ? "r" : "", t));
    const rth = el("thead"); rth.appendChild(rhr); rt.appendChild(rth);
    const rtb = el("tbody");
    for (const r of [...listRuns].reverse()) {
      const tr = el("tr");
      const scc = el("td", "r", fmtScore(r.score)); if (r.score === allBest) scc.appendChild(el("span", "pb-mark", "PB"));
      tr.append(el("td", null, fmtDateTime(r.t)), scc, el("td", "r", fmtPct(r.acc)), el("td", "r", r.kills == null ? "—" : nf0.format(r.kills)), el("td", "r", r.sens || "—"));
      rtb.appendChild(tr);
    }
    rt.appendChild(rtb); rw.appendChild(rt); rc.appendChild(rw);
    const row2 = el("div", "grid-2"); row2.append(rc, setc);
    main.appendChild(row2);

    projectionCard(main, sc, allRuns);
    timelineTeaser(main, sc, nPerf);
  }

  function timelineTeaser(main, sc, nPerf) {
    const c = el("div", "card teaser");
    const txt = el("div", "teaser-text");
    txt.append(el("h3", null, "Run timeline"), el("p", null, nPerf
      ? `${nPerf} ${nPerf === 1 ? "run has" : "runs have"} a performance file. Replay one second by second and compare it to your best or average.`
      : "No performance files for this scenario yet. Load the stats folder again so the .perf files are included. Each one is matched to its Stats.csv."));
    const b = el("a", "btn primary", "Open timeline →"); b.href = "#" + slugify(sc) + "/timeline";
    c.append(txt, b); main.appendChild(c);
  }


  /* ---------------- projection ---------------- */
  // Fits a trend line to your daily average scores and extends it forward.
  const PROJ = Object.assign({ basis: "all", horizon: 90, model: "steady" }, store.get("kvk-proj", {}) || {});
  if (!["all", "30", "90"].includes(String(PROJ.basis))) PROJ.basis = "all";
  if (![30, 90, 180, 365].includes(+PROJ.horizon)) PROJ.horizon = 90;
  if (!["steady", "slowing"].includes(PROJ.model)) PROJ.model = "steady";
  PROJ.horizon = +PROJ.horizon;
  const saveProj = () => store.set("kvk-proj", { basis: PROJ.basis, horizon: PROJ.horizon, model: PROJ.model });
  let TARGETS = store.get("kvk-targets", {}) || {};
  function fitLine(xs, ys) {
    const n = xs.length, mx = mean(xs), my = mean(ys);
    let sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); syy += (ys[i] - my) ** 2; }
    const b = sxx ? sxy / sxx : 0, a = my - b * mx;
    let ssr = 0; for (let i = 0; i < n; i++) ssr += (ys[i] - (a + b * xs[i])) ** 2;
    return { a, b, r2: syy ? Math.max(0, 1 - ssr / syy) : 0, sd: Math.sqrt(ssr / Math.max(1, n - 2)) };
  }
  const HORIZONS = [[30, "1 month"], [90, "3 months"], [180, "6 months"], [365, "1 year"]];
  function projectionCard(main, sc, allRuns, rpt) {
    const card = el("div", rpt ? "rep-block" : "card");
    const head = el("div", rpt ? "rep-h3" : "card-head");
    if (rpt) head.textContent = `Projection \u00b7 ${PROJ.model === "slowing" ? "slowing gains" : "same pace"}, ${PROJ.horizon} days`;
    else head.append(el("h3", null, "Projection"), el("span", "hint", "What happens if you keep the same progression"));
    card.appendChild(head);
    const tools = el("div", "chart-tools");
    tools.append(
      el("span", "tool-label", "Based on"),
      segment("Projection basis", [["all", "All history"], ["90", "Last 90 days"], ["30", "Last 30 days"]], () => PROJ.basis, v => { PROJ.basis = v; saveProj(); render(); }),
      el("span", "tool-label", "Model"),
      segment("Projection model", [["steady", "Same pace"], ["slowing", "Slowing gains"]], () => PROJ.model, v => { PROJ.model = v; saveProj(); render(); }),
      el("span", "tool-label", "Look ahead"),
      segment("Projection horizon", HORIZONS, () => PROJ.horizon, v => { PROJ.horizon = +v; saveProj(); render(); })
    );
    if (!rpt) card.appendChild(tools);
    main.appendChild(card);

    const endDay = dayStart(allRuns.at(-1).t), t0 = dayStart(allRuns[0].t);
    const byDay = new Map();
    for (const r of allRuns) { const k = dayStart(r.t); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(r.score); }
    const cut = PROJ.basis === "all" ? -Infinity : endDay - (+PROJ.basis) * DAY;
    const days = [...byDay].filter(d => d[0] >= cut).sort((a, b) => a[0] - b[0]).map(([d, v]) => ({ d, y: mean(v), x: Math.round((d - t0) / DAY) }));
    const span = days.length ? days.at(-1).d - days[0].d : 0;
    if (days.length < 5 || span < 7 * DAY) {
      if (rpt) { card.remove(); return false; }
      card.appendChild(el("p", "tl-empty", PROJ.basis === "all"
        ? `A projection needs at least 5 days of play spread over a week or more. This scenario has ${days.length} ${days.length === 1 ? "day" : "days"} so far.`
        : "Not enough days of play inside that window. Try a longer one, or All history."));
      return;
    }
    const slowing = PROJ.model === "slowing";
    const tf = x => slowing ? Math.log(1 + x) : x;
    const fit = fitLine(days.map(p => tf(p.x)), days.map(p => p.y));
    const f = x => Math.max(0, fit.a + fit.b * tf(x));
    const xNow = days.at(-1).x, H = PROJ.horizon;
    // the same data under the other model, for comparison
    const other = (() => { const t2 = x => slowing ? x : Math.log(1 + x); const ft = fitLine(days.map(p => t2(p.x)), days.map(p => p.y)); return x => Math.max(0, ft.a + ft.b * t2(x)); })();
    const yNow = f(xNow), yEnd = f(xNow + H), gain = yNow ? (yEnd - yNow) / yNow : null;
    const perWeek = slowing ? fit.b * 7 / (1 + xNow) : fit.b * 7;

    // chart points: your daily averages, then the future
    const step = Math.max(1, Math.round(H / 60));
    const fut = []; for (let k = step; k < H; k += step) fut.push(k); fut.push(H);
    const pts = [...days.map(p => ({ x: p.d, y: p.y })), ...fut.map(k => ({ x: endDay + k * DAY, y: null }))];
    const nh = days.length;
    const histLine = pts.map((p, i) => i < nh ? f(days[i].x) : null);
    const futLine = pts.map((p, i) => i === nh - 1 ? f(xNow) : i >= nh ? f(xNow + fut[i - nh]) : null);
    const lo = pts.map((p, i) => Math.max(0, (i < nh ? f(days[i].x) : f(xNow + fut[i - nh])) - fit.sd));
    const hi = pts.map((p, i) => (i < nh ? f(days[i].x) : f(xNow + fut[i - nh])) + fit.sd);
    const target = TARGETS[sc] > 0 ? +TARGETS[sc] : null;

    const k = el("div", "kpis");
    const fitWord = fit.r2 >= 0.5 ? "Strong" : fit.r2 >= 0.2 ? "Moderate" : "Weak";
    k.append(
      kpi("Trend today", fmtScore(yNow), `Daily average over ${days.length} days`),
      kpi(`In ${HORIZONS.find(h => h[0] === H)[1]}`, fmtScore(yEnd), (gain == null ? "" : (gain >= 0 ? "+" : "−") + nf1.format(Math.abs(gain * 100)) + "% · ") + `${slowing ? "same pace" : "slowing gains"}: ${fmtScore(other(xNow + H))}`),
      kpi("Pace now", (perWeek >= 0 ? "+" : "−") + fmtScore(Math.abs(perWeek)) + " / wk", perWeek > 0 ? "Per week of calendar time" : "Flat or declining"),
      kpi("Trend fit", fitWord, `R² ${nf1.format(fit.r2 * 100)}%`)
    );
    if (!rpt) card.appendChild(k);

    // target
    const tr = el("div", "chart-tools");
    const inp = el("input", "num-input"); inp.type = "number"; inp.min = "0"; inp.step = "any"; inp.placeholder = "e.g. " + Math.round(Math.max(...allRuns.map(r => r.score)) * 1.1);
    inp.value = target == null ? "" : String(target); inp.dataset.fid = "target"; inp.setAttribute("aria-label", "Target score");
    inp.addEventListener("change", () => { const v = parseFloat(inp.value); if (v > 0) TARGETS[sc] = v; else delete TARGETS[sc]; store.set("kvk-targets", TARGETS); render(); });
    const pbBtn = el("button", "btn", "Use best + 10%"); pbBtn.type = "button"; pbBtn.dataset.fid = "targetpb";
    pbBtn.addEventListener("click", () => { TARGETS[sc] = Math.round(Math.max(...allRuns.map(r => r.score)) * 1.1); store.set("kvk-targets", TARGETS); render(); });
    const res = el("span", "tool-hint");
    if (target) {
      let msg;
      if (yNow >= target) msg = "Your trend is already at or above this.";
      else if (fit.b <= 0) msg = "Not reached on this trend, since it is flat or falling.";
      else {
        const xs = slowing ? Math.exp((target - fit.a) / fit.b) - 1 : (target - fit.a) / fit.b;
        const dd = xs - xNow;
        msg = dd > 1825 ? "More than 5 years out on this trend." : `Reached around ${fmtDate(endDay + Math.ceil(dd) * DAY)} (${dd < 60 ? Math.ceil(dd) + " days" : nf1.format(dd / 30.4) + " months"} from your last run).`;
      }
      res.textContent = msg;
    } else res.textContent = "Set a target score to see when your trend reaches it.";
    tr.append(el("span", "tool-label", "Target score"), inp, pbBtn, res);
    if (!rpt) card.appendChild(tr);

    const lg = el("div", "legend");
    const mkKey = (cls, color, label, dash) => { const sp = el("span"); const kk = el("span", cls); if (color) kk.style.borderColor = color; if (dash) kk.style.borderTopStyle = "dashed"; sp.append(kk, document.createTextNode(label)); return sp; };
    lg.append(mkKey("key-dot", null, "Daily average"), mkKey("key-line", "var(--s1-strong)", "Trend so far"), mkKey("key-line", "var(--s2)", "Projection", true), mkKey("key-line", "var(--s1)", "Typical day-to-day swing"));
    if (target) lg.append(mkKey("key-line", "var(--fg-2)", "Target"));
    card.appendChild(lg);
    const host = el("div", "chart"); host.style.marginTop = "8px"; card.appendChild(host);
    (rpt ? (fn => fn()) : queueChart)(() => lineChart(host, {
      pts, dots: true, xMode: "date", yMinZero: true, height: rpt ? 180 : 300, label: `${sc} projected score`,
      yFmt: (v, st) => st != null && st >= 1 ? nf0.format(v) : fmtScore(v),
      vlines: [endDay],
      hlines: target ? [{ x1: pts[0].x, x2: pts.at(-1).x, y: target, color: "var(--fg-2)", width: 1.5 }] : [],
      bands: [{ lo, hi, color: "var(--s1)", opacity: 0.14 }],
      lines: [{ data: histLine, color: "var(--s1-strong)", width: 2.25 }, { data: futLine, color: "var(--s2)", width: 2.5, dash: "6 5" }],
      tip: i => i < nh
        ? { head: fmtDate(pts[i].x), rows: [{ color: "var(--s1)", dot: true, value: fmtScore(pts[i].y), label: "Daily average" }, { color: "var(--s1-strong)", value: fmtScore(histLine[i]), label: "Trend" }] }
        : { head: fmtDate(pts[i].x) + " · projected", rows: [{ color: "var(--s2)", value: fmtScore(futLine[i]), label: `${nf0.format(fut[i - nh])} days from last run` }, { color: "var(--s1)", value: fmtScore(lo[i]) + " to " + fmtScore(hi[i]), label: "Likely range" }] }
    }));
    if (rpt) {
      card.appendChild(el("p", "rep-note", `Trend today ${fmtScore(yNow)}, about ${fmtScore(yEnd)} in ${H} days` + (gain == null ? "" : ` (${gain >= 0 ? "+" : "\u2212"}${nf1.format(Math.abs(gain * 100))}%)`) + "." + (target ? ` Target ${fmtScore(target)}: ${res.textContent}` : "") + " A what-if that assumes the same play frequency."));
      return true;
    }
    card.appendChild(el("p", "note", "This extends your own past results, so treat it as a what-if and not a forecast. It assumes you keep playing as often as you did. Gains usually slow down as you improve, which is why there are two models: Same pace is a straight line, Slowing gains bends flatter over time. The shaded band is how far a single day normally strays from the trend."));
  }

  /* ---------------- run timeline ---------------- */
  const TL = { sel: "latest", cmp: "pb", speed: 1, t: 0, playing: false, raf: 0 };
  let TL_TOKEN = 0;
  function stopPlayback() { TL.playing = false; if (TL.raf) cancelAnimationFrame(TL.raf); TL.raf = 0; }
  const prefix = a => { const c = [0]; for (const v of a) c.push(c[c.length - 1] + v); return c; };
  const cumAt = (c, t) => { const n = c.length - 1; if (t >= n) return c[n]; const i = Math.floor(t); return c[i] + (c[i + 1] - c[i]) * (t - i); };
  const sumOf = a => a.reduce((s, v) => s + v, 0);
  function quantile(sorted, q) { const p = (sorted.length - 1) * q, i = Math.floor(p); return sorted[i] + ((sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (p - i)); }

  function renderTimeline(main, sc, allRuns) {
    const cands = allRuns.filter(hasPerf);
    const card = el("div", "card tl"); card.id = "timelineCard";
    const head = el("div", "card-head");
    head.append(el("h3", null, "Run timeline"), el("span", "hint", "Second by second, from your performance files"));
    card.appendChild(head); main.appendChild(card);
    if (!cands.length) {
      card.appendChild(el("p", "tl-empty", "No performance files found for this scenario yet. They end in .perf and sit in the same stats folder as the CSV files. Load the stats folder again to add them."));
      return;
    }
    card.appendChild(el("p", "tl-empty tl-loading", "Loading runs…"));
    loadTimeline(card, sc, cands, TL_TOKEN);
  }

  async function loadTimeline(card, sc, cands, token) {
    const pbRun = cands.reduce((a, b) => (b.score > a.score ? b : a), cands[0]);
    const selRun = TL.sel === "latest" ? cands[cands.length - 1] : TL.sel === "pb" ? pbRun : (cands.find(r => r.id === TL.sel) || cands[cands.length - 1]);
    const recent = cands.slice(-50);
    const want = [...new Set([...recent, selRun, pbRun])];
    const got = await Promise.all(want.map(getPerf));
    if (token !== TL_TOKEN) return;
    const P = new Map(); want.forEach((r, i) => { if (got[i]) P.set(r.id, got[i]); });
    const ld = card.querySelector(".tl-loading"); if (ld) ld.remove();
    const selPerf = P.get(selRun.id);
    if (!selPerf) { card.appendChild(el("p", "tl-empty", "Couldn't read the performance file for this run.")); return; }

    const n = selPerf.n;
    const arr = a => Array.from({ length: n }, (_, i) => (a && a[i]) || 0);
    const shape = p => ({ sc: arr(p.score && p.score.some(v => v > 0) ? p.score : p.hits), shots: arr(p.shots), hits: arr(p.hits), kills: arr(p.kills) });
    const S = shape(selPerf);
    const others = recent.filter(r => r.id !== selRun.id && P.has(r.id));
    let C = null, cmpLabel = "";
    if (TL.cmp === "pb" && pbRun.id !== selRun.id && P.has(pbRun.id)) { C = shape(P.get(pbRun.id)); cmpLabel = "Personal best"; }
    else if (TL.cmp !== "none" && others.length) {
      const shapes = others.map(r => shape(P.get(r.id)));
      const avg = key => Array.from({ length: n }, (_, i) => mean(shapes.map(x => x[key][i])));
      C = { sc: avg("sc"), shots: avg("shots"), hits: avg("hits"), kills: avg("kills") }; cmpLabel = `Average of ${others.length} runs`;
    }
    const cS = prefix(S.sc), cSh = prefix(S.shots), cHi = prefix(S.hits), cKi = prefix(S.kills);
    const cC = C && { sc: prefix(C.sc), shots: prefix(C.shots), hits: prefix(C.hits) };
    const totalKills = cKi[n];
    const acc = S.shots.map((s, i) => s > 0 ? S.hits[i] / s : null);
    const accC = C ? C.shots.map((s, i) => s > 0 ? C.hits[i] / s : null) : null;

    // ---- controls ----
    const opt = (v, t) => { const o = el("option", null, t); o.value = v; return o; };
    const lab = (text, ctl) => { const l = el("label"); l.append(el("span", null, text), ctl); return l; };
    const runSel = el("select", "sel"); runSel.id = "tlRun"; runSel.dataset.fid = "tl-run";
    runSel.append(opt("latest", "Latest run"), opt("pb", "Personal best"));
    for (const r of cands.slice(-40).reverse()) runSel.append(opt(r.id, `${fmtDateTime(r.t)} · ${fmtScore(r.score)}`));
    runSel.value = TL.sel; if (runSel.selectedIndex < 0) runSel.value = "latest";
    runSel.addEventListener("change", () => { TL.sel = runSel.value; TL.t = 0; render(); });
    const cmpSel = el("select", "sel"); cmpSel.id = "tlCmp"; cmpSel.dataset.fid = "tl-cmp";
    cmpSel.append(opt("pb", "Personal best"), opt("avg", "Average of recent runs"), opt("none", "No comparison"));
    cmpSel.value = TL.cmp;
    cmpSel.addEventListener("change", () => { TL.cmp = cmpSel.value; render(); });
    const controls = el("div", "tl-controls"); controls.append(lab("Run", runSel), lab("Compare to", cmpSel));
    card.appendChild(controls);
    card.appendChild(el("p", "card-note", `${fmtDateTime(selRun.t)}, score ${fmtScore(selRun.score)}.` + (C ? ` Comparing with: ${cmpLabel}.` : "")));

    // ---- player ----
    const player = el("div", "tl-player");
    const playBtn = el("button", "btn primary"); playBtn.type = "button"; playBtn.dataset.fid = "tl-play";
    const restart = el("button", "btn", "Restart"); restart.type = "button";
    const speed = segment("Playback speed", [[1, "1×"], [2, "2×"], [4, "4×"], [8, "8×"]], () => TL.speed, v => { TL.speed = v; });
    const scrub = el("input", "scrub"); scrub.type = "range"; scrub.min = "0"; scrub.max = String(n); scrub.step = "0.05"; scrub.value = String(TL.t); scrub.setAttribute("aria-label", "Position in the run, in seconds");
    const timeLbl = el("span", "tl-time num");
    player.append(playBtn, restart, speed, scrub, timeLbl);
    card.appendChild(player);

    // ---- live counters ----
    const kp = el("div", "kpis");
    const cell = label => { const c = el("div", "kpi"); const v = el("div", "value"), sb = el("div", "sub"); c.append(el("div", "label", label), v, sb); kp.appendChild(c); return { v, sb }; };
    const cScoreC = cell("Score"), cKillsC = totalKills > 0 ? cell("Kills") : null, cShotsC = cell("Shots"), cHitsC = cell("Hits"), cAccC = cell("Accuracy");
    card.appendChild(kp);

    // ---- chart hosts ----
    const sec = (title, note) => { const d = el("div", "tl-sec"); d.appendChild(el("h4", null, title)); if (note) d.appendChild(el("p", "card-note", note)); card.appendChild(d); return d; };
    const paceSec = sec("Pace", "Running score through the run. Click the chart to jump to that second.");
    const lgPace = el("div", "legend");
    const key = (color, text) => { const sp = el("span"); const kk = el("span", "key-line"); kk.style.borderColor = color; sp.append(kk, document.createTextNode(text)); return sp; };
    lgPace.append(key("var(--s1)", "This run")); if (C) lgPace.append(key("var(--s2)", cmpLabel));
    paceSec.appendChild(lgPace);
    const paceHost = el("div", "chart"); paceSec.appendChild(paceHost);
    const barSec = sec("Score per second", "Bars fade out after the playhead.");
    const barHost = el("div", "chart"); barSec.appendChild(barHost);
    const accSec = sec("Accuracy per second", "Dots are single seconds. The line is a 5-second average.");
    const accHost = el("div", "chart"); accSec.appendChild(accHost);

    // ---- insights ----
    const fmtSum = v => Math.abs(v - Math.round(v)) < 0.05 ? nf0.format(Math.round(v)) : fmtScore(v);
    const half = Math.floor(n / 2), h1 = sumOf(S.sc.slice(0, half)), h2 = sumOf(S.sc.slice(half));
    const win = Math.max(3, Math.min(10, Math.floor(n / 4)));
    let best = { i: 0, v: -Infinity }, worst = { i: 0, v: Infinity };
    for (let i = 0; i + win <= n; i++) { const v = cS[i + win] - cS[i]; if (v > best.v) best = { i, v }; if (v < worst.v) worst = { i, v }; }
    const ins = el("div", "kpis");
    const dpct = h1 ? (h2 - h1) / h1 : 0;
    const icell = (label, value, sub) => { const c = el("div", "kpi"); c.append(el("div", "label", label), el("div", "value", value), el("div", "sub", sub)); ins.appendChild(c); };
    icell("First half", fmtSum(h1), `0–${half}s`);
    icell("Second half", fmtSum(h2), `${dpct >= 0 ? "+" : "−"}${nf1.format(Math.abs(dpct * 100))}% vs first half`);
    icell(`Best ${win} seconds`, fmtSum(best.v), `${best.i}s – ${best.i + win}s`);
    icell(`Weakest ${win} seconds`, fmtSum(worst.v), `${worst.i}s – ${worst.i + win}s`);
    const insSec = sec("Where the run was won", ""); insSec.appendChild(ins);

    // ---- across runs ----
    const recentPerfs = recent.filter(r => P.has(r.id)).map(r => shape(P.get(r.id)));
    let bandHost = null, bandData = null;
    if (recentPerfs.length >= 3) {
      const mean_ = [], lo = [], hi = [];
      for (let i = 0; i < n; i++) { const vals = recentPerfs.map(x => x.sc[i]).sort((a, b) => a - b); mean_.push(mean(vals)); lo.push(quantile(vals, 0.25)); hi.push(quantile(vals, 0.75)); }
      bandData = { mean_, lo, hi };
      const bs = sec(`Across your last ${recentPerfs.length} runs`, "The line is your average score in each second. The shaded band is the middle half of your runs.");
      bandHost = el("div", "chart"); bs.appendChild(bandHost);
    }

    // ---- drawing + playback ----
    const secTicks = Array.from({ length: Math.floor(n / 10) + 1 }, (_, i) => ({ x: i * 10, label: i * 10 + "s" }));
    const scrubTo = t => { stopPlayback(); TL.t = Math.max(0, Math.min(n, t)); upd(); };
    let paceApi, accApi, bandApi, barApi;
    const numFmt = (v, step) => step != null && step >= 1 ? nf0.format(v) : fmtScore(v);
    const draw = () => {
      const ptsC = Array.from({ length: n + 1 }, (_, i) => ({ x: i, y: cS[i] }));
      paceApi = lineChart(paceHost, {
        pts: ptsC, dots: false, yMinZero: true, xMode: "custom", xDomain: [0, n], xTicks: secTicks, yFmt: numFmt, height: 230, marker: true, label: "Running score",
        lines: [...(cC ? [{ data: cC.sc, color: "var(--s2)", width: 2 }] : []), { data: cS, color: "var(--s1)", width: 2.5 }],
        onPick: i => scrubTo(ptsC[i].x),
        tip: i => ({ head: `${i}s`, rows: [{ color: "var(--s1)", value: nf0.format(Math.round(cS[i])), label: "This run" }, ...(cC ? [{ color: "var(--s2)", value: nf0.format(Math.round(cC.sc[i])), label: cmpLabel }] : [])] })
      });
      barApi = barChart(barHost, {
        bars: S.sc.map((v, i) => ({ v, label: i + 1 + "s", tip: `Second ${i + 1}`, rows: [{ value: fmtSum(v), label: "score" }, { value: acc[i] == null ? "—" : fmtPct(acc[i]), label: "accuracy" }, { value: `${S.hits[i]}/${S.shots[i]}`, label: "hits / shots" }] })),
        yFmt: v => numFmt(v, 1), height: 170, labelAt: i => (i + 1) % 10 === 0, label: "Score per second", onPick: i => scrubTo(i + 1)
      });
      const ptsA = acc.map((v, i) => ({ x: i + 0.5, y: v }));
      accApi = lineChart(accHost, {
        pts: ptsA, dots: true, yMinZero: true, xMode: "custom", xDomain: [0, n], xTicks: secTicks, yFmt: v => Math.round(v * 100) + "%", yMax: 1, height: 190, marker: true, label: "Accuracy per second",
        lines: [...(accC ? [{ data: rollingNullable(accC, 5), color: "var(--s2)", width: 2 }] : []), { data: rollingNullable(acc, 5), color: "var(--s1-strong)", width: 2.25 }],
        onPick: i => scrubTo(ptsA[i].x),
        tip: i => ({ head: `Second ${i + 1}`, rows: [{ color: "var(--s1)", dot: true, value: acc[i] == null ? "—" : fmtPct(acc[i]), label: `${S.hits[i]}/${S.shots[i]}` }] })
      });
      if (bandHost) {
        const ptsB = bandData.mean_.map((v, i) => ({ x: i + 0.5, y: v }));
        bandApi = lineChart(bandHost, {
          pts: ptsB, dots: false, yMinZero: true, xMode: "custom", xDomain: [0, n], xTicks: secTicks, yFmt: (v, step) => numFmt(v, step), height: 200, marker: true, label: "Average score per second",
          bands: [{ lo: bandData.lo, hi: bandData.hi, color: "var(--s2)", opacity: 0.2 }],
          lines: [{ data: bandData.mean_, color: "var(--s2)", width: 2 }, { data: S.sc, color: "var(--s1)", width: 2 }],
          onPick: i => scrubTo(ptsB[i].x),
          tip: i => ({ head: `Second ${i + 1}`, rows: [{ color: "var(--s1)", value: fmtScore(S.sc[i]), label: "This run" }, { color: "var(--s2)", value: fmtScore(bandData.mean_[i]), label: "Your average" }, { color: "var(--fg-3)", value: `${fmtScore(bandData.lo[i])}–${fmtScore(bandData.hi[i])}`, label: "Middle half" }] })
        });
      }
      upd();
    };
    const sign = v => (v >= 0 ? "+" : "−") + nf0.format(Math.abs(Math.round(v)));
    function upd() {
      const t = TL.t;
      scrub.value = String(t);
      timeLbl.textContent = `${t.toFixed(1)} / ${n} s`;
      const sc_ = cumAt(cS, t), sh = cumAt(cSh, t), hi_ = cumAt(cHi, t);
      cScoreC.v.textContent = nf0.format(Math.round(sc_));
      if (cKillsC) { cKillsC.v.textContent = nf0.format(Math.floor(cumAt(cKi, t) + 1e-6)); cKillsC.sb.textContent = `of ${nf0.format(totalKills)}`; }
      cShotsC.v.textContent = nf0.format(Math.round(sh)); cShotsC.sb.textContent = `of ${nf0.format(cSh[n])}`;
      cHitsC.v.textContent = nf0.format(Math.round(hi_)); cHitsC.sb.textContent = `of ${nf0.format(cHi[n])}`;
      cAccC.v.textContent = sh > 0 ? fmtPct(hi_ / sh) : "—";
      if (cC) {
        const d = sc_ - cumAt(cC.sc, t);
        cScoreC.sb.textContent = `${sign(d)} vs ${cmpLabel}`; cScoreC.sb.className = "sub delta " + (Math.round(d) > 0 ? "up" : Math.round(d) < 0 ? "down" : "");
        const csh = cumAt(cC.shots, t);
        if (sh > 0 && csh > 0) { const dd = (hi_ / sh - cumAt(cC.hits, t) / csh) * 100; cAccC.sb.textContent = `${dd >= 0 ? "+" : "−"}${nf1.format(Math.abs(dd))} pts vs ${cmpLabel}`; cAccC.sb.className = "sub delta " + (dd > 0.05 ? "up" : dd < -0.05 ? "down" : ""); }
        else { cAccC.sb.textContent = " "; cAccC.sb.className = "sub"; }
      } else { cScoreC.sb.textContent = "Running total"; cAccC.sb.textContent = "Hits ÷ shots so far"; cScoreC.sb.className = cAccC.sb.className = "sub"; }
      if (paceApi) paceApi.marker(t);
      if (accApi) accApi.marker(t);
      if (bandApi) bandApi.marker(t);
      if (barApi) barApi.setDim(i => t > 0 && i >= Math.ceil(t - 1e-9));
      playBtn.textContent = TL.playing ? "❚❚ Pause" : TL.t >= n ? "↻ Replay" : "▶ Play";
      playBtn.setAttribute("aria-label", TL.playing ? "Pause" : "Play the run");
    }
    const tick = now => {
      if (!TL.playing) return;
      const dt = (now - last) / 1000; last = now;
      TL.t = Math.min(n, TL.t + dt * TL.speed);
      if (TL.t >= n) { TL.playing = false; upd(); return; }
      upd(); TL.raf = requestAnimationFrame(tick);
    };
    let last = 0;
    playBtn.addEventListener("click", () => {
      if (TL.playing) { stopPlayback(); upd(); return; }
      if (TL.t >= n) TL.t = 0;
      TL.playing = true; last = performance.now(); TL.raf = requestAnimationFrame(tick); upd();
    });
    restart.addEventListener("click", () => { stopPlayback(); TL.t = 0; upd(); });
    scrub.addEventListener("input", () => { stopPlayback(); TL.t = +scrub.value; upd(); });
    chartJobs.push(draw);
    draw();
  }

  /* ---------------- render ---------------- */
  /* ---------------- PDF export ---------------- */
  // Builds a light, print-ready report in a hidden #report element, then opens the browser's print window.
  // "Save as PDF" in that window gives the file. Nothing is uploaded.
  const EXP = Object.assign({ scope: "overall", scenarios: "tracked", range: "current", acc: true, proj: true, timeline: true, table: false }, store.get("kvk-export", {}) || {});
  const saveExp = () => store.set("kvk-export", EXP);
  let REPORT_BUSY = false;

  function openExport(preScenario) {
    if (!RUNS.length) { toast("Load some runs first."); return; }
    if (document.getElementById("exportModal")) return;
    const cur = preScenario || (currentView().type === "scenario" ? currentView().sc : null);
    const o = Object.assign({}, EXP);
    o.scope = preScenario ? "scenario" : EXP.scope;
    if (o.scope === "scenario" && !cur) o.scope = "overall";
    const back = el("div", "modal-back"); back.id = "exportModal";
    const box = el("div", "modal"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "exportTitle");
    box.appendChild(el("h2", null, "Export PDF")); box.firstChild.id = "exportTitle";
    box.appendChild(el("p", "modal-sub", "Makes a printable report in light colors, whatever theme the site is using."));
    const info = el("p", "modal-info");
    const group = (title) => { const g = el("fieldset", "fgroup"); g.appendChild(el("legend", null, title)); box.appendChild(g); return g; };
    const radio = (g, name, val, label, checked, disabled) => {
      const l = el("label", "opt"); const i = el("input"); i.type = "radio"; i.name = name; i.value = val; i.checked = checked; i.disabled = !!disabled;
      i.addEventListener("change", () => { o[name] = val; refresh(); });
      l.append(i, el("span", null, label)); g.appendChild(l);
    };
    const check = (g, key, label, hint) => {
      const l = el("label", "opt"); const i = el("input"); i.type = "checkbox"; i.checked = !!o[key];
      i.addEventListener("change", () => { o[key] = i.checked; refresh(); });
      const sp = el("span", null, label); if (hint) sp.appendChild(el("small", null, hint));
      l.append(i, sp); g.appendChild(l);
    };
    const gScope = group("What to export");
    radio(gScope, "scope", "overall", "Overall report with a section for each scenario", o.scope === "overall");
    radio(gScope, "scope", "scenario", cur ? `Only ${cur}` : "A single scenario (open its page first)", o.scope === "scenario", !cur);
    const gScen = group("Scenarios in the overall report");
    radio(gScen, "scenarios", "tracked", "Tracked (starred) only", o.scenarios === "tracked");
    radio(gScen, "scenarios", "all", "All scenarios", o.scenarios === "all");
    const gRange = group("Dates");
    radio(gRange, "range", "current", RANGE === "all" ? "All history" : `Current range (last ${RANGE} days)`, o.range === "current");
    if (RANGE !== "all") radio(gRange, "range", "all", "All history", o.range === "all"); else o.range = "all";
    const gInc = group("Include for each scenario");
    check(gInc, "acc", "Accuracy chart");
    check(gInc, "proj", "Projection", "Needs 5+ days of play");
    check(gInc, "timeline", "Best-run timeline", "Pace and shots per second, from the .perf file");
    check(gInc, "table", "Recent runs table", "Last 25 runs");
    box.appendChild(info);
    const acts = el("div", "modal-actions");
    const cancel = el("button", "btn", "Cancel"); cancel.type = "button";
    const go = el("button", "btn primary", "Create PDF"); go.type = "button";
    acts.append(cancel, go); box.appendChild(acts);
    box.appendChild(el("p", "modal-hint", "Your browser's print window opens next. Choose Save as PDF as the destination."));
    back.appendChild(box); document.body.appendChild(back);
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    back.addEventListener("click", e => { if (e.target === back) close(); });
    cancel.addEventListener("click", close);
    const names = () => reportScenarios(o, cur);
    function refresh() {
      const n = names().length;
      const per = 1 + (o.timeline ? 1 : 0);
      const pages = (o.scope === "overall" ? 1 : 0) + n * per;
      for (const r of gScen.querySelectorAll("input")) r.disabled = o.scope !== "overall";
      gScen.style.opacity = o.scope === "overall" ? "1" : ".5";
      info.textContent = o.scope === "overall" ? `${n} ${n === 1 ? "scenario" : "scenarios"}, roughly ${pages} ${pages === 1 ? "page" : "pages"}.` : "About " + (o.timeline ? "2 pages." : "1 page.");
      go.disabled = !n;
    }
    refresh();
    go.addEventListener("click", async () => { Object.assign(EXP, o); saveExp(); close(); await runReport(o, cur); });
    go.focus();
  }

  function reportScenarios(o, cur) {
    const runs = o.range === "all" ? RUNS : filtered();
    const groups = groupByScenario(runs);
    if (o.scope === "scenario") return cur && groups.has(cur) ? [cur] : [];
    let names = [...groups.keys()];
    if (o.scenarios === "tracked") { const t = names.filter(n => TRACKED.has(n)); if (t.length) names = t; }
    return names.sort((a, b) => groups.get(b).length - groups.get(a).length || a.localeCompare(b));
  }

  async function runReport(o, cur) {
    if (REPORT_BUSY) return; REPORT_BUSY = true;
    cleanupReport();
    toast("Building your report…");
    try {
      const root = el("div"); root.id = "report";
      document.body.appendChild(root);
      await buildReport(root, o, cur);
      document.body.classList.add("printing");
      await new Promise(r => setTimeout(r, 150));
      window.print();
    } catch (e) { console.error(e); toast("Couldn't build the report."); cleanupReport(); }
    REPORT_BUSY = false;
  }
  function cleanupReport() { document.body.classList.remove("printing"); const r = document.getElementById("report"); if (r) r.remove(); }
  window.addEventListener("afterprint", cleanupReport);

  const repChart = (parent, cls) => { const h = el("div", "chart" + (cls ? " " + cls : "")); parent.appendChild(h); return h; };
  const repLegend = items => { const lg = el("div", "legend"); for (const [col, label, style] of items) { const sp = el("span"); const k = el("span", style === "dot" ? "key-dot" : "key-line"); k.style.borderColor = col; if (style === "dashed") k.style.borderTopStyle = "dashed"; if (style === "dot") k.style.background = col; sp.append(k, document.createTextNode(label)); lg.appendChild(sp); } return lg; };

  async function buildReport(root, o, cur) {
    const runs = o.range === "all" ? RUNS : filtered();
    const groups = groupByScenario(runs), allGroups = groupByScenario(RUNS);
    const names = reportScenarios(o, cur);
    const t0 = runs[0].t, t1 = runs.at(-1).t;
    const when = new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
    const stamp = () => IS_SAMPLE ? el("span", "rep-stamp", "Sample data") : null;

    if (o.scope === "overall") {
      const pg = el("section", "rep-page"); root.appendChild(pg);
      const h = el("h1", null, "KovaaK's "); h.appendChild(el("span", "rep-accent", "Progress Report")); const st = stamp(); if (st) h.appendChild(st);
      pg.appendChild(h);
      pg.appendChild(el("p", "rep-sub", `${fmtDate(t0)} to ${fmtDate(t1)} · ${o.range === "all" ? "All history" : `Last ${RANGE} days`} · Exported ${when}`));
      pg.appendChild(el("hr", "rep-rule"));
      const inScope = new Set(names);
      const sRuns = runs.filter(r => inScope.has(r.sc));
      const days = new Set(sRuns.map(r => dayKey(r.t)));
      const time = sRuns.reduce((s, r) => s + (r.dur || 0), 0);
      const k = el("div", "kpis");
      k.append(kpi("Runs", nf0.format(sRuns.length), `${names.length} ${names.length === 1 ? "scenario" : "scenarios"}`), kpi("Time played", fmtDur(time), "Sum of run lengths"), kpi("Active days", nf0.format(days.size), `of ${Math.round((dayStart(t1) - dayStart(t0)) / DAY) + 1} in range`), kpi("Per active day", days.size ? nf1.format(sRuns.length / days.size) + " runs" : "—", "Average"));
      pg.appendChild(k);
      // practice volume
      const sp = Math.round((dayStart(t1) - dayStart(t0)) / DAY) + 1;
      let kind = pickBucket(sp), buckets = makeBuckets(t0, t1, kind);
      while (buckets.length > 60 && kind !== "month") { kind = kind === "day" ? "week" : "month"; buckets = makeBuckets(t0, t1, kind); }
      let bi = 0; for (const r of sRuns) { while (bi < buckets.length - 1 && r.t >= buckets[bi].e) bi++; buckets[bi].n++; }
      pg.appendChild(el("h2", null, "Practice volume")); pg.appendChild(el("div", "rep-h3", `Runs per ${kind}`));
      const bh = repChart(pg);
      barChart(bh, { bars: buckets.map(b => ({ v: b.n, label: kind === "month" ? new Date(b.s).toLocaleDateString(undefined, { month: "short" }) : fmtDate(b.s), tip: "" })), yFmt: v => nf0.format(v), minMax: 4, height: 150, label: `Runs per ${kind}` });
      // table
      pg.appendChild(el("h2", null, "Scenarios"));
      const tb = el("table", "rep-table"); const th = el("thead"), hr = el("tr");
      for (const [t, r] of [["Scenario"], ["Runs", 1], ["Personal best", 1], ["Recent avg", 1], ["Change", 1]]) hr.appendChild(el("th", r ? "r" : "", t));
      th.appendChild(hr); tb.appendChild(th); const tbd = el("tbody");
      for (const n of names) {
        const a = groups.get(n), sm = summarize(a), tr = el("tr");
        const chg = sm.change == null ? "—" : (sm.change > 0 ? "+" : sm.change < 0 ? "−" : "") + nf1.format(Math.abs(sm.change * 100)) + "%";
        tr.append(el("td", null, (TRACKED.has(n) ? "★ " : "") + n), el("td", "r", nf0.format(a.length)), el("td", "r", fmtScore(sm.pb.score)), el("td", "r", fmtScore(sm.lastAvg)), el("td", "r " + (sm.change > 0.005 ? "pos" : sm.change < -0.005 ? "neg" : ""), chg));
        tbd.appendChild(tr);
      }
      tb.appendChild(tbd); pg.appendChild(tb);
      pg.appendChild(el("p", "rep-note", `Recent avg is the last ${ROLL} runs. Change compares your first and last ${ROLL} runs in range. ★ marks scenarios you track.`));
    }

    for (const n of names) await buildScenarioSection(root, o, n, groups.get(n), allGroups.get(n), stamp);
  }

  async function buildScenarioSection(root, o, sc, runs, allRuns, stamp) {
    const pg = el("section", "rep-page"); root.appendChild(pg);
    const h = el("h1", "rep-h1s", sc); const st = stamp(); if (st) h.appendChild(st);
    pg.appendChild(h);
    const modes = [...new Set(runs.map(r => r.mode).filter(Boolean))];
    pg.appendChild(el("p", "rep-sub", `${nf0.format(runs.length)} runs in this report · first played ${fmtDate(runs[0].t)} · last played ${fmtDate(runs.at(-1).t)}` + (modes.length ? " · " + modes.join(", ") : "")));
    pg.appendChild(el("hr", "rep-rule"));
    const s = summarize(runs);
    const k = el("div", "kpis");
    k.append(kpi("Personal best", fmtScore(s.pb.score), fmtDate(s.pb.t)), kpi(`${ROLL}-run average`, fmtScore(s.lastAvg), `${Math.round((s.lastAvg / s.pb.score) * 100)}% of best`),
      kpi("Change", s.change == null ? "—" : (s.change > 0 ? "+" : "") + nf1.format(s.change * 100) + "%", s.change == null ? "Needs 6+ runs" : `First ${s.k} vs last ${s.k} runs`), kpi("Accuracy", fmtPct(s.acc), "Hits ÷ shots"));
    pg.appendChild(k);

    // score chart
    const firstIdx = allRuns.indexOf(runs[0]);
    const rollAll = rolling(allRuns.map(r => r.score), SET.win), pbAll = pbLine(allRuns.map(r => r.score));
    const roll = rollAll.slice(firstIdx, firstIdx + runs.length), pbs = pbAll.slice(firstIdx, firstIdx + runs.length);
    pg.appendChild(el("h2", null, "Score over time"));
    pg.appendChild(repLegend([["var(--s1)", "Each run", "dot"], ["var(--s1-strong)", `${SET.win}-run average`], ["var(--s2)", "Personal best"]]));
    const sh = repChart(pg);
    lineChart(sh, { pts: runs.map(r => ({ x: r.t, y: r.score })), dots: true, xMode: "date", height: 220, label: `${sc} score`, yFmt: (v, st2) => st2 != null && st2 >= 1 ? nf0.format(v) : fmtScore(v),
      lines: [{ data: pbs, color: "var(--s2)", width: 2, step: true }, { data: roll, color: "var(--s1-strong)", width: 2.25 }], tip: () => ({ head: "", rows: [] }) });

    const row = el("div", "rep-two"); pg.appendChild(row);
    if (o.acc && runs.some(r => r.acc != null)) {
      const b = el("div", "rep-block"); b.appendChild(el("div", "rep-h3", "Accuracy")); row.appendChild(b);
      const aroll = rollingNullable(allRuns.map(r => r.acc), SET.win).slice(firstIdx, firstIdx + runs.length);
      lineChart(repChart(b), { pts: runs.map(r => ({ x: r.t, y: r.acc })), dots: true, xMode: "date", yMax: 1, height: 180, label: `${sc} accuracy`, yFmt: v => Math.round(v * 100) + "%", lines: [{ data: aroll, color: "var(--s1-strong)", width: 2.25 }], tip: () => ({ head: "", rows: [] }) });
    }
    if (o.proj) projectionCard(row, sc, allRuns, true);
    if (!row.children.length) row.remove();

    if (o.table) {
      pg.appendChild(el("h2", null, "Recent runs"));
      const tb = el("table", "rep-table"), th = el("thead"), hr = el("tr");
      for (const [t, r] of [["When"], ["Score", 1], ["Accuracy", 1], ["Kills", 1], ["Sens", 1]]) hr.appendChild(el("th", r ? "r" : "", t));
      th.appendChild(hr); tb.appendChild(th); const tbd = el("tbody");
      for (const r of runs.slice(-25).reverse()) { const tr = el("tr"); tr.append(el("td", null, fmtDateTime(r.t)), el("td", "r", fmtScore(r.score)), el("td", "r", fmtPct(r.acc)), el("td", "r", r.kills == null ? "—" : nf0.format(r.kills)), el("td", "r", r.sens || "—")); tbd.appendChild(tr); }
      tb.appendChild(tbd); pg.appendChild(tb);
    }
    if (o.timeline) await buildBestRun(root, sc, allRuns, stamp);
  }

  async function buildBestRun(root, sc, allRuns, stamp) {
    const cands = allRuns.filter(hasPerf); if (!cands.length) return;
    const best = cands.reduce((a, b) => (b.score > a.score ? b : a), cands[0]);
    const others = cands.filter(r => r.id !== best.id).slice(-50);
    const recs = await Promise.all([best, ...others].map(getPerf));
    if (!recs[0]) return;
    const n = recs[0].n;
    const arr = a => Array.from({ length: n }, (_, i) => (a && a[i]) || 0);
    const shape = p => ({ sc: arr(p.score && p.score.some(v => v > 0) ? p.score : p.hits), shots: arr(p.shots), hits: arr(p.hits) });
    const B = shape(recs[0]);
    const O = recs.slice(1).filter(Boolean).map(shape);
    const avgOf = key => Array.from({ length: n }, (_, i) => O.length ? mean(O.map(x => x[key][i])) : 0);
    const A = O.length ? { sc: avgOf("sc"), shots: avgOf("shots"), hits: avgOf("hits") } : null;
    const pg = el("section", "rep-page"); root.appendChild(pg);
    const h = el("h1", "rep-h1s", sc + " "); h.appendChild(el("small", null, "· best run")); const st = stamp(); if (st) h.appendChild(st); pg.appendChild(h);
    pg.appendChild(el("p", "rep-sub", `${fmtDateTime(best.t)} · score ${fmtScore(best.score)} · ${n} s` + (A ? ` · compared with the average of ${O.length} other ${O.length === 1 ? "run" : "runs"}` : "")));
    pg.appendChild(el("hr", "rep-rule"));
    const tot = a => a.reduce((x, y) => x + y, 0);
    const cB = prefix(B.sc), cA = A && prefix(A.sc);
    const shB = tot(B.shots), hiB = tot(B.hits), accB = shB ? hiB / shB : null;
    const k = el("div", "kpis");
    const dlt = (v, a, f) => A ? `${v - a >= 0 ? "+" : "−"}${f(Math.abs(v - a))} vs average` : " ";
    k.append(kpi("Score", fmtScore(cB[n]), A ? dlt(cB[n], cA[n], fmtScore) : " "), kpi("Shots", nf0.format(shB), A ? "avg " + nf0.format(tot(A.shots)) : " "), kpi("Hits", nf0.format(hiB), A ? "avg " + nf0.format(tot(A.hits)) : " "),
      kpi("Accuracy", fmtPct(accB), A && tot(A.shots) ? "avg " + fmtPct(tot(A.hits) / tot(A.shots)) : " "));
    pg.appendChild(k);
    pg.appendChild(el("h2", null, "Pace"));
    pg.appendChild(repLegend([["var(--s1-strong)", "Best run"], ...(A ? [["var(--s2)", "Average run", "dashed"]] : [])]));
    const step = [15, 30, 60, 120, 300, 600].find(s => n / s <= 6) || 600;
    const xTicks = []; for (let t = 0; t <= n; t += step) xTicks.push({ x: t, label: t >= 120 ? Math.round(t / 60) + "m" : t + "s" });
    const pts = Array.from({ length: n + 1 }, (_, i) => ({ x: i, y: cB[i] }));
    lineChart(repChart(pg), { pts, dots: false, xMode: "custom", xTicks, xDomain: [0, n], yMinZero: true, height: 210, label: `${sc} pace`, yFmt: (v, st2) => st2 != null && st2 >= 1 ? nf0.format(v) : fmtScore(v),
      lines: [...(A ? [{ data: cA, color: "var(--s2)", width: 2, dash: "6 5" }] : []), { data: cB, color: "var(--s1-strong)", width: 2.5 }], tip: () => ({ head: "", rows: [] }) });
    pg.appendChild(el("p", "rep-note", "Running score through the run. Where the lines pull apart is where this run got ahead."));
    // shots and hits per bucket of seconds
    const bsz = Math.max(1, Math.ceil(n / 90)), nb = Math.ceil(n / bsz);
    const sumB = a => Array.from({ length: nb }, (_, i) => tot(a.slice(i * bsz, i * bsz + bsz)));
    const bs = sumB(B.shots), bh = sumB(B.hits), mx = Math.max(1, ...bs, ...bh);
    pg.appendChild(el("h2", null, bsz === 1 ? "Shots and hits per second" : `Shots and hits per ${bsz} seconds`));
    pg.appendChild(repLegend([["var(--fg-3)", "Shots", "dot"], ["var(--s1)", "Hits", "dot"]]));
    const host = repChart(pg), NS = "http://www.w3.org/2000/svg";
    const W = 700, H = 150, m = { l: 36, r: 6, t: 8, b: 22 }, iw = W - m.l - m.r, ih = H - m.t - m.b, yt = niceTicks(0, mx, 4);
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Shots and hits over time");
    const mk = (tag, a) => { const e = document.createElementNS(NS, tag); for (const kk in a) e.setAttribute(kk, a[kk]); svg.appendChild(e); return e; };
    for (const v of yt.ticks) { const y = m.t + ih - (v / yt.hi) * ih; mk("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "gridline" }); mk("text", { x: m.l - 6, y: y + 3.5, "text-anchor": "end" }).textContent = nf0.format(v); }
    const slot = iw / nb;
    for (let i = 0; i < nb; i++) for (const [v, col] of [[bs[i], "var(--fg-3)"], [bh[i], "var(--s1)"]]) { const hh = (v / yt.hi) * ih; mk("rect", { x: (m.l + i * slot + slot * 0.08).toFixed(1), y: (m.t + ih - hh).toFixed(1), width: (slot * 0.84).toFixed(1), height: hh.toFixed(1), fill: col }); }
    for (let t = 0; t <= n; t += step) mk("text", { x: m.l + (t / n) * iw, y: H - 6, "text-anchor": "middle" }).textContent = t >= 120 ? Math.round(t / 60) + "m" : t + "s";
    host.appendChild(svg);
    pg.appendChild(el("p", "rep-note", "Built from the run's .perf file."));
  }

  let chartJobs = [];
  function queueChart(fn) { chartJobs.push(fn); }
  function render() {
    const main = $("#main");
    const prevY = window.scrollY;
    const fid = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fid : null;
    stopPlayback(); TL_TOKEN++;
    main.textContent = "";
    chartJobs = [];
    const runs = filtered();
    const groups = groupByScenario(runs);
    const allGroups = groupByScenario(RUNS);
    SLUGS = new Map([...allGroups.keys()].map(n => [slugify(n), n]));

    $("#banner").hidden = !IS_SAMPLE;
    const chip = $("#sourceChip");
    chip.textContent = IS_SAMPLE ? "Sample data" : `${nf0.format(RUNS.length)} runs · ${allGroups.size} scenarios`;
    chip.classList.toggle("sample", IS_SAMPLE);
    $("#btnClear").hidden = IS_SAMPLE;
    for (const b of $("#rangeSeg").children) b.setAttribute("aria-pressed", b.dataset.range === String(RANGE));
    $("#sort").value = SORT;

    renderRail(groups, allGroups);
    const view = currentView();
    $("#gear").setAttribute("aria-current", view.type === "settings" ? "page" : "false");
    if (view.type === "settings") {
      document.title = "Settings · KovaaK's Progress Tracker";
      renderSettings(main);
    } else if (view.type === "scenario") {
      document.title = view.sc + (view.sub ? " timeline" : "") + " · KovaaK's Progress Tracker";
      renderScenario(main, view.sc, groups.get(view.sc) || [], allGroups.get(view.sc), view.sub);
    } else {
      document.title = "KovaaK's Progress Tracker";
      renderOverview(main, runs, groups);
    }
    drawCharts();
    window.scrollTo(0, prevY);
    if (fid) { const f = document.querySelector(`[data-fid="${CSS.escape(fid)}"]`); if (f && !f.disabled) f.focus({ preventScroll: true }); }
    if (SCROLL_TO) { const t = document.getElementById(SCROLL_TO); SCROLL_TO = null; if (t) t.scrollIntoView({ block: "start", behavior: SET.motion === "reduce" ? "auto" : "smooth" }); }
  }
  function drawCharts() { for (const fn of chartJobs) fn(); }

  let rT;
  let lastW = 0;
  new ResizeObserver(entries => {
    const w = Math.round(entries[0].contentRect.width);
    if (Math.abs(w - lastW) < 4) return; lastW = w;
    clearTimeout(rT); rT = setTimeout(drawCharts, 120);
  }).observe($("#main"));

  /* ---------------- loading files ---------------- */
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 4500);
  }
  async function ingest(files) {
    const csvs = files.filter(f => /\.csv$/i.test(f.name));
    const perfs = files.filter(f => /\.perf$/i.test(f.name));
    if (!csvs.length && !perfs.length) { toast("No .csv or .perf files found. Pick the stats folder inside FPSAimTrainer. It holds both file types."); return; }
    $("#main").classList.add("loading");
    toast(`Reading ${nf0.format(csvs.length + perfs.length)} files…`);
    const fresh = [];
    let skipped = 0;
    for (let i = 0; i < csvs.length; i += 200) {
      const batch = csvs.slice(i, i + 200);
      const texts = await Promise.all(batch.map(f => f.text().catch(() => "")));
      batch.forEach((f, j) => { const r = parseStats(f.webkitRelativePath || f.name, texts[j], f.lastModified); if (r) fresh.push(r); else skipped++; });
    }
    const perfRecs = [];
    let perfSkipped = 0;
    for (let i = 0; i < perfs.length; i += 100) {
      const batch = perfs.slice(i, i + 100);
      const bufs = await Promise.all(batch.map(f => f.arrayBuffer().catch(() => null)));
      batch.forEach((f, j) => { const r = bufs[j] && parsePerf(f.webkitRelativePath || f.name, bufs[j]); if (r) perfRecs.push(r); else perfSkipped++; });
    }
    if (IS_SAMPLE && fresh.length) { RUNS = []; IS_SAMPLE = false; TRACKED = new Set(store.get("kvk-tracked", [])); }
    const byId = new Map(RUNS.map(r => [r.id, r]));
    let added = 0;
    for (const r of fresh) {
      const ex = byId.get(r.id);
      if (ex) { if (!ex.key && r.key) ex.key = r.key; }
      else { byId.set(r.id, r); RUNS.push(r); added++; }
    }
    RUNS.sort((a, b) => a.t - b.t);
    const saved = !IS_SAMPLE && store.set("kvk-runs", RUNS);
    if (perfRecs.length) {
      await idbReady;
      for (const r of perfRecs) { PERF_MEM.set(r.key, r); PERF_KEYS.add(r.key); }
      await idb.putMany(perfRecs);
    }
    $("#main").classList.remove("loading");
    const dup = fresh.length - added;
    const parts = [];
    if (csvs.length) { let m = `Added ${nf0.format(added)} runs`; if (dup) m += `, ${nf0.format(dup)} already loaded`; if (skipped) m += `, ${nf0.format(skipped)} files weren't KovaaK's stats`; parts.push(m); }
    if (perfs.length) parts.push(`${nf0.format(perfRecs.length)} performance files` + (perfSkipped ? ` (${nf0.format(perfSkipped)} couldn't be read)` : ""));
    let msg = parts.join(", ");
    if (!csvs.length && IS_SAMPLE) msg += ". Also load the matching Stats.csv files, since each performance file needs its CSV to be matched to a run";
    if (!IS_SAMPLE && csvs.length && !saved) msg += ". Couldn't save runs in this browser, so reload the folder next time";
    toast(msg + ".");
    if (currentView().type === "scenario" && !SLUGS.has(decodeURIComponent(location.hash.slice(1)).split("/")[0])) location.hash = "overview";
    render();
  }
  async function entriesToFiles(entries) {
    const out = [];
    async function walk(entry) {
      if (!entry) return;
      if (entry.isFile) { await new Promise(res => entry.file(f => { out.push(f); res(); }, () => res())); }
      else if (entry.isDirectory) {
        const reader = entry.createReader();
        let batch;
        do {
          batch = await new Promise(res => reader.readEntries(res, () => res([])));
          for (const e of batch) await walk(e);
        } while (batch.length);
      }
    }
    for (const e of entries) await walk(e);
    return out;
  }

  $("#btnFolder").addEventListener("click", () => $("#inFolder").click());
  $("#btnExport").addEventListener("click", () => openExport());
  $("#btnFolder2").addEventListener("click", () => $("#inFolder").click());
  $("#btnFiles").addEventListener("click", () => $("#inFiles").click());
  for (const id of ["#inFolder", "#inFiles"]) $(id).addEventListener("change", e => { ingest([...e.target.files]); e.target.value = ""; });

  let dragDepth = 0;
  window.addEventListener("dragenter", e => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { dragDepth++; $("#drop").hidden = false; } });
  window.addEventListener("dragleave", () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $("#drop").hidden = true; });
  window.addEventListener("dragover", e => e.preventDefault());
  window.addEventListener("drop", async e => {
    e.preventDefault(); dragDepth = 0; $("#drop").hidden = true;
    const items = [...(e.dataTransfer?.items || [])];
    const entries = items.map(it => it.webkitGetAsEntry && it.webkitGetAsEntry()).filter(Boolean);
    const files = entries.length ? await entriesToFiles(entries) : [...(e.dataTransfer?.files || [])];
    ingest(files);
  });

  const clearBtn = $("#btnClear");
  clearBtn.addEventListener("click", () => {
    if (!clearBtn.classList.contains("armed")) {
      clearBtn.classList.add("armed"); clearBtn.textContent = "Click again to clear";
      clearTimeout(clearBtn._t); clearBtn._t = setTimeout(() => { clearBtn.classList.remove("armed"); clearBtn.textContent = "Clear data"; }, 3000);
      return;
    }
    clearBtn.classList.remove("armed"); clearBtn.textContent = "Clear data";
    store.del("kvk-runs"); idb.clear(); PERF_KEYS.clear(); PERF_MEM.clear();
    loadSample();
    location.hash = "overview";
    toast("Cleared your runs from this browser. Showing sample data.");
    render();
  });

  $("#rangeSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; RANGE = b.dataset.range; store.set("kvk-range", RANGE); render(); });
  $("#sort").addEventListener("change", e => { SORT = e.target.value; store.set("kvk-sort", SORT); render(); });
  $("#search").addEventListener("input", e => { QUERY = e.target.value; renderRail(groupByScenario(filtered()), groupByScenario(RUNS)); });
  window.addEventListener("hashchange", () => { WEEK = null; DAYSEL = null; TL.sel = "latest"; TL.t = 0; render(); window.scrollTo({ top: 0 }); });

  function loadSample() {
    RUNS = makeSample().sort((a, b) => a.t - b.t);
    IS_SAMPLE = true;
    TRACKED = new Set(store.get("kvk-tracked-sample", ["1wall 6targets small", "Close Long Strafes Invincible", "Pasu Voltaic Easy", "Tile Frenzy"]));
  }

  // boot
  const saved = store.get("kvk-runs", null);
  if (Array.isArray(saved) && saved.length) {
    RUNS = saved.sort((a, b) => a.t - b.t); IS_SAMPLE = false;
    TRACKED = new Set(store.get("kvk-tracked", []));
  } else loadSample();
  if (!["7", "30", "90", "365", "all"].includes(String(RANGE))) RANGE = "all";
  render();
  idbReady.then(async ok => { if (!ok) return; (await idb.keys()).forEach(k => PERF_KEYS.add(k)); if (PERF_KEYS.size && !IS_SAMPLE) render(); });

  window.__kvk = { parseStats }; // for testing
})();
