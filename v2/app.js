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
  const DEFAULTS = { theme: "system", accent: "blue", density: "comfortable", fs: "1", font: "condensed", motion: "auto", layout: "left", dots: true, win: 10 };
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
    const btns = options.map(([v, l]) => { const b = el("button", null, l); b.type = "button"; b.addEventListener("click", () => { set(v); sync(); }); return [v, b]; });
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
    const fm = FN.exec(base);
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
  function cutoff() { return RANGE === "all" ? -Infinity : Date.now() - (+RANGE) * DAY; }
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
  // pts: [{x, y}] sorted by x (scatter, one per run); lines: [{data:[y|null], color, width, dash}] aligned to pts
  function lineChart(host, opt) {
    host.textContent = "";
    const { pts, lines, yFmt, xMode, tip } = opt;
    const showDots = opt.dots !== false;
    const W = Math.max(280, host.clientWidth || 600);
    const H = opt.height || (W < 500 ? 220 : 280);
    const m = { l: 52, r: 14, t: 10, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const ys = [];
    if (showDots) for (const p of pts) if (p.y != null) ys.push(p.y);
    for (const L of lines) for (const v of L.data) if (v != null) ys.push(v);
    if (!ys.length) { host.appendChild(el("div", "empty", "No data for this chart.")); return; }
    let ymin = Math.min(...ys), ymax = Math.max(...ys);
    const pad = (ymax - ymin) * 0.06 || Math.abs(ymax) * 0.05 || 1;
    if (opt.yMinZero) ymin = 0; else ymin -= pad;
    ymax += pad;
    if (opt.yMax != null) ymax = Math.min(ymax, opt.yMax);
    const yt = niceTicks(ymin, ymax, ih < 180 ? 4 : 5);
    const yLo = Math.max(yt.lo, opt.yMinZero ? 0 : -Infinity), yHi = yt.hi;
    const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
    const xspan = x1 - x0 || 1;
    const sx = x => m.l + (pts.length === 1 ? iw / 2 : ((x - x0) / xspan) * iw);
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

    let xticks;
    if (xMode === "date") {
      xticks = dateTicks(x0, x1, Math.max(2, Math.floor(iw / 80)));
      for (const t of xticks) { const tx = mk("text", { x: sx(t), y: H - 6, "text-anchor": "middle" }); tx.textContent = fmtTickDate(t, xspan); }
    } else {
      const xt = niceTicks(Math.max(1, x0), x1, Math.max(2, Math.floor(iw / 70)));
      for (const v of xt.ticks) { if (v < x0 || v > x1) continue; const tx = mk("text", { x: sx(v), y: H - 6, "text-anchor": "middle" }); tx.textContent = "#" + nf0.format(v); }
    }

    const r = pts.length > 400 ? 2 : pts.length > 120 ? 2.6 : 3.4;
    if (showDots) {
      const dots = mk("g", { fill: opt.dotColor || "var(--s1)", "fill-opacity": pts.length > 400 ? 0.35 : 0.5 });
      for (const p of pts) if (p.y != null) mk("circle", { cx: sx(p.x).toFixed(1), cy: sy(p.y).toFixed(1), r }, dots);
    }

    for (const L of lines) {
      let d = "", started = false, prevY = null;
      L.data.forEach((v, i) => {
        if (v == null) { started = false; return; }
        const X = sx(pts[i].x).toFixed(1), Y = sy(v).toFixed(1);
        if (!started) { d += `M${X},${Y}`; started = true; }
        else if (L.step) d += `H${X}V${Y}`;
        else d += `L${X},${Y}`;
        prevY = Y;
      });
      if (L.step && started) d += `H${(m.l + iw).toFixed(1)}`;
      mk("path", { d, fill: "none", stroke: L.color, "stroke-width": L.width || 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(L.dash ? { "stroke-dasharray": L.dash } : {}) });
    }

    // hover layer
    const hair = mk("line", { y1: m.t, y2: m.t + ih, class: "hair", visibility: "hidden" });
    const ring = mk("circle", { r: r + 2.5, fill: "var(--s1)", stroke: "var(--surface)", "stroke-width": 2, visibility: "hidden" });
    const hit = mk("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent", tabindex: 0 });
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
    hit.addEventListener("pointermove", e => { const b = svg.getBoundingClientRect(); show(nearest((e.clientX - b.left) * (W / b.width))); });
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("focus", () => show(cur));
    hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { show(Math.max(0, cur - 1)); e.preventDefault(); } if (e.key === "ArrowRight") { show(Math.min(pts.length - 1, cur + 1)); e.preventDefault(); } });
  }

  /* ---------------- bar chart ---------------- */
  function barChart(host, opt) {
    host.textContent = "";
    const { bars, yFmt } = opt;
    const W = Math.max(280, host.clientWidth || 600), H = opt.height || 200;
    const m = { l: 40, r: 8, t: 10, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = Math.max(1, ...bars.map(b => b.v));
    const yt = niceTicks(0, max, 4);
    const sy = v => m.t + ih - (v / yt.hi) * ih;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", opt.label || "Bar chart");
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    for (const v of yt.ticks) { const y = sy(v); mk("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "gridline" }); const t = mk("text", { x: m.l - 8, y: y + 3.5, "text-anchor": "end" }); t.textContent = yFmt(v); }
    const n = bars.length, slot = iw / n, gap = Math.min(6, Math.max(2, slot * 0.2)), bw = Math.max(1, slot - gap);
    const every = Math.ceil(n / Math.max(1, Math.floor(iw / 64)));
    const tipEl = el("div", "tip"); tipEl.hidden = true;
    bars.forEach((b, i) => {
      const x = m.l + i * slot + gap / 2, y = sy(b.v), h = m.t + ih - y;
      const rad = Math.min(4, bw / 2, h);
      if (b.v > 0) mk("path", { d: `M${x},${m.t + ih}V${y + rad}Q${x},${y} ${x + rad},${y}H${x + bw - rad}Q${x + bw},${y} ${x + bw},${y + rad}V${m.t + ih}Z`, fill: "var(--s1)", class: "bar" });
      if (i % every === 0) { const t = mk("text", { x: x + bw / 2, y: H - 6, "text-anchor": "middle" }); t.textContent = b.label; }
      const hitR = mk("rect", { x: m.l + i * slot, y: m.t, width: slot, height: ih, fill: "transparent" });
      hitR.addEventListener("pointerenter", () => {
        tipEl.textContent = "";
        tipEl.appendChild(el("div", "t-head", b.tip));
        const rr = el("div", "t-row"); const k = el("span", "t-key"); k.style.cssText = "width:8px;height:8px;border:0;border-radius:2px;background:var(--s1);margin-left:2px";
        rr.append(k, el("b", null, nf0.format(b.v)), el("span", null, b.v === 1 ? "run" : "runs"));
        tipEl.appendChild(rr);
        tipEl.hidden = false;
        const scale = host.clientWidth / W; let left = (x + bw / 2) * scale + 10; if (left + tipEl.offsetWidth > host.clientWidth) left = (x + bw / 2) * scale - tipEl.offsetWidth - 10;
        tipEl.style.left = Math.max(0, left) + "px"; tipEl.style.top = "4px";
      });
      hitR.addEventListener("pointerleave", () => { tipEl.hidden = true; });
    });
    mk("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: "axis" });
    host.appendChild(svg); host.appendChild(tipEl);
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
    if (h.startsWith("s-") && SLUGS.has(h)) return { type: "scenario", sc: SLUGS.get(h) };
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

  /* ---------------- overview ---------------- */
  function renderOverview(main, runs, groups) {
    const head = el("div", "section-head");
    const h = el("div"); h.appendChild(el("h2", null, "Overview"));
    h.appendChild(el("p", null, RANGE === "all" ? "All recorded runs" : `Last ${RANGE} days`));
    head.appendChild(h); main.appendChild(head);

    if (!runs.length) { main.appendChild(el("div", "empty", RUNS.length ? "No runs in this date range. Try a longer range." : "Load your stats folder to get started.")); return; }

    const days = new Set(runs.map(r => dayKey(r.t)));
    const time = runs.reduce((s, r) => s + (r.dur || 0), 0);
    const byDay = new Map(); for (const r of runs) byDay.set(dayKey(r.t), (byDay.get(dayKey(r.t)) || 0) + 1);
    // current streak (days in a row ending today or yesterday)
    let streak = 0; { const d = new Date(); d.setHours(12); if (!byDay.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); while (byDay.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); } }
    let improved = 0, withChange = 0;
    for (const a of groups.values()) { const s = summarize(a); if (s.change != null) { withChange++; if (s.change > 0.005) improved++; } }
    const k = el("div", "kpis");
    k.append(
      kpi("Runs", nf0.format(runs.length), `${nf1.format(runs.length / days.size)} per active day`),
      kpi("Time in scenarios", fmtDur(time), "Sum of run lengths"),
      kpi("Scenarios", nf0.format(groups.size), withChange ? `${improved} of ${withChange} trending up` : ""),
      kpi("Active days", nf0.format(days.size), streak ? `${streak}-day streak` : "No current streak")
    );
    main.appendChild(k);

    // activity chart
    const card = el("div", "card");
    const ch = el("div", "card-head");
    const t0 = runs[0].t, t1 = Date.now();
    const monthly = (t1 - t0) > 200 * DAY;
    ch.append(el("h3", null, monthly ? "Runs per month" : "Runs per week"), el("span", "hint", "Hover a bar for details"));
    card.appendChild(ch);
    const chartHost = el("div", "chart"); card.appendChild(chartHost);
    main.appendChild(card);
    const buckets = [];
    if (monthly) {
      const d = new Date(t0); d.setDate(1); d.setHours(0, 0, 0, 0);
      while (d.getTime() <= t1) { const s = d.getTime(); d.setMonth(d.getMonth() + 1); buckets.push({ s, e: d.getTime() }); }
    } else {
      const d = new Date(t0); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      while (d.getTime() <= t1) { const s = d.getTime(); d.setDate(d.getDate() + 7); buckets.push({ s, e: d.getTime() }); }
    }
    let bi = 0; const counts = buckets.map(() => 0);
    for (const r of runs) { while (bi < buckets.length - 1 && r.t >= buckets[bi].e) bi++; counts[bi]++; }
    const bars = buckets.map((b, i) => ({
      v: counts[i],
      label: monthly ? new Date(b.s).toLocaleDateString(undefined, { month: "short" }) : fmtDate(b.s),
      tip: monthly ? new Date(b.s).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "Week of " + fmtDate(b.s)
    }));
    queueChart(() => barChart(chartHost, { bars, yFmt: v => nf0.format(v), label: "Runs over time" }));

    // tracked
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

    // all scenarios table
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
  function renderScenario(main, sc, runs, allRuns) {
    const back = el("a", "back", "← Overview"); back.href = "#overview";
    main.appendChild(back);
    const title = el("div", "page-title");
    title.append(el("h2", null, sc), starBtn(sc));
    main.appendChild(title);
    const modes = [...new Set(allRuns.map(r => r.mode).filter(Boolean))];
    const ml = el("div", "meta-line");
    ml.append(el("span", null, `${allRuns.length} runs all time`), el("span", null, `First played ${fmtDate(allRuns[0].t)}`), el("span", null, `Last played ${fmtDateTime(allRuns.at(-1).t)}`));
    if (modes.length) ml.append(el("span", null, modes.join(", ")));
    main.appendChild(ml);

    if (!runs.length) { main.appendChild(el("div", "empty", "No runs of this scenario in the selected range. Try a longer range.")); return; }
    const s = summarize(runs);

    const k = el("div", "kpis");
    k.append(
      kpi("Personal best", fmtScore(s.pb.score), fmtDate(s.pb.t)),
      kpi("10-run average", fmtScore(s.lastAvg), `${Math.round((s.lastAvg / s.pb.score) * 100)}% of best`),
      kpi("Change", s.change == null ? "—" : (s.change > 0 ? "+" : "") + nf1.format(s.change * 100) + "%", s.change == null ? "Needs 6+ runs" : `First ${s.k} vs last ${s.k} runs`),
      kpi("Runs", nf0.format(s.n), fmtDur(s.time) + " played"),
      kpi("Accuracy", fmtPct(s.acc), "Average hits / shots")
    );
    main.appendChild(k);

    // chart options: apply to both charts below
    const tools = el("div", "chart-tools");
    tools.appendChild(el("span", "tool-label", "Chart options"));
    const dotsBtn = el("button", "btn", "Run dots: " + (SET.dots ? "On" : "Off")); dotsBtn.type = "button";
    dotsBtn.setAttribute("aria-pressed", String(SET.dots)); dotsBtn.title = "Show or hide the dot for each run";
    dotsBtn.addEventListener("click", () => { SET.dots = !SET.dots; saveSettings(); render(); });
    const winLabel = el("span", "tool-hint", "Average of last");
    const winSeg = segment("Rolling average window in runs", [[5, "5"], [10, "10"], [20, "20"], [50, "50"]], () => SET.win, v => { SET.win = v; saveSettings(); render(); });
    tools.append(dotsBtn, winLabel, winSeg, el("span", "tool-hint", "runs · applies to both charts"));
    main.appendChild(tools);

    // score chart
    const card = el("div", "card");
    const ch = el("div", "card-head");
    ch.appendChild(el("h3", null, "Score over time"));
    const seg = el("div", "seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "X axis");
    for (const [v, l] of [["date", "By date"], ["run", "By run #"]]) {
      const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", XMODE === v);
      b.addEventListener("click", () => { XMODE = v; store.set("kvk-xmode", v); render(); });
      seg.appendChild(b);
    }
    ch.appendChild(seg);
    card.appendChild(ch);
    const lg = el("div", "legend");
    const mkKey = (cls, color, label, dash) => { const sp = el("span"); const kk = el("span", cls); if (color) kk.style.borderColor = color; if (dash) kk.style.borderTopStyle = "dashed"; sp.append(kk, document.createTextNode(label)); return sp; };
    if (SET.dots) lg.append(mkKey("key-dot", null, "Each run"));
    lg.append(mkKey("key-line", "var(--s1-strong)", `${SET.win}-run average`), mkKey("key-line", "var(--s2)", "Personal best"));
    card.appendChild(lg);
    const host = el("div", "chart"); host.style.marginTop = "8px"; card.appendChild(host);
    main.appendChild(card);

    const firstIdx = allRuns.length - runs.length; // runs are the tail of allRuns in time order
    const scores = runs.map(r => r.score);
    const roll = rolling(scores, SET.win);
    // PB line counts runs before the range too, so it shows the real all-time best at each moment
    const priorBest = firstIdx > 0 ? Math.max(...allRuns.slice(0, firstIdx).map(r => r.score)) : -Infinity;
    const pbs = pbLine(scores).map(v => Math.max(v, priorBest));
    const pts = runs.map((r, i) => ({ x: XMODE === "date" ? r.t : firstIdx + i + 1, y: r.score }));
    queueChart(() => lineChart(host, {
      pts, dots: SET.dots, xMode: XMODE === "date" ? "date" : "index", yFmt: (v, step) => step != null && step >= 1 ? nf0.format(v) : fmtScore(v), label: `${sc} score over time`,
      lines: [{ data: pbs, color: "var(--s2)", width: 2, step: true }, { data: roll, color: "var(--s1-strong)", width: 2.25 }],
      tip: i => ({
        head: `Run #${firstIdx + i + 1} · ${fmtDateTime(runs[i].t)}`,
        rows: [
          { color: "var(--s1)", dot: true, value: fmtScore(runs[i].score), label: "Score" + (runs[i].score === pbs[i] && (i === 0 ? runs[i].score > priorBest : pbs[i] > pbs[i - 1]) ? " · new PB" : "") },
          { color: "var(--s1-strong)", value: fmtScore(roll[i]), label: `${SET.win}-run avg` },
          { color: "var(--s2)", value: fmtScore(pbs[i]), label: "Best so far" }
        ]
      })
    }));

    // accuracy chart
    const hasAcc = runs.some(r => r.acc != null);
    const row = el("div", "grid-2");
    if (hasAcc) {
      const ac = el("div", "card");
      const ah = el("div", "card-head"); ah.append(el("h3", null, "Accuracy"), el("span", "hint", "Hits ÷ shots per run"));
      ac.appendChild(ah);
      const al = el("div", "legend"); if (SET.dots) al.append(mkKey("key-dot", null, "Each run"));
      al.append(mkKey("key-line", "var(--s1-strong)", `${SET.win}-run average`));
      ac.appendChild(al);
      const ahost = el("div", "chart"); ahost.style.marginTop = "8px"; ac.appendChild(ahost);
      row.appendChild(ac);
      const accs = runs.map(r => r.acc);
      const aroll = rollingNullable(accs, SET.win);
      const apts = runs.map((r, i) => ({ x: XMODE === "date" ? r.t : firstIdx + i + 1, y: r.acc }));
      queueChart(() => lineChart(ahost, {
        pts: apts, dots: SET.dots, xMode: XMODE === "date" ? "date" : "index", yFmt: v => Math.round(v * 100) + "%", yMax: 1, height: 220, label: `${sc} accuracy over time`,
        lines: [{ data: aroll, color: "var(--s1-strong)", width: 2.25 }],
        tip: i => ({ head: `Run #${firstIdx + i + 1} · ${fmtDateTime(runs[i].t)}`, rows: [
          { color: "var(--s1)", dot: true, value: fmtPct(accs[i]), label: runs[i].shots ? `${runs[i].hits}/${runs[i].shots}` : "Accuracy" },
          { color: "var(--s1-strong)", value: fmtPct(aroll[i]), label: `${SET.win}-run avg` }
        ] })
      }));
    }

    // sessions (per day)
    const sess = new Map();
    for (const r of runs) { const key = dayKey(r.t); if (!sess.has(key)) sess.set(key, []); sess.get(key).push(r); }
    const sc2 = el("div", "card");
    const sh = el("div", "card-head"); sh.append(el("h3", null, "Sessions"), el("span", "hint", "Grouped by day, newest first"));
    sc2.appendChild(sh);
    const sw = el("div", "table-wrap"); sw.style.maxHeight = "300px"; sw.style.overflowY = "auto";
    const st = el("table");
    const shr = el("tr"); for (const [t, r] of [["Day"], ["Runs", 1], ["Average", 1], ["Best", 1], ["Accuracy", 1]]) shr.appendChild(el("th", r ? "r" : "", t));
    const sth = el("thead"); sth.appendChild(shr); st.appendChild(sth);
    const stb = el("tbody");
    const pbScore = s.pb.score;
    for (const arr of [...sess.values()].reverse()) {
      const best = Math.max(...arr.map(r => r.score));
      const tr = el("tr");
      const bc = el("td", "r", fmtScore(best)); if (best === pbScore) bc.appendChild(el("span", "pb-mark", "PB"));
      tr.append(el("td", null, fmtDate(arr[0].t)), el("td", "r", String(arr.length)), el("td", "r", fmtScore(mean(arr.map(r => r.score)))), bc, el("td", "r", fmtPct(mean(arr.map(r => r.acc).filter(v => v != null)))));
      stb.appendChild(tr);
    }
    st.appendChild(stb); sw.appendChild(st); sc2.appendChild(sw);
    row.appendChild(sc2);
    main.appendChild(row);

    // settings breakdown
    const combos = new Map();
    for (const r of runs) { const key = [r.sens || "Unknown sens", r.fov ? "FOV " + r.fov : ""].filter(Boolean).join(" · "); if (!combos.has(key)) combos.set(key, []); combos.get(key).push(r); }
    const setc = el("div", "card");
    const seh = el("div", "card-head"); seh.append(el("h3", null, "By sensitivity & FOV"), el("span", "hint", combos.size > 1 ? "Compare how each setup scores" : "All runs in range used one setup"));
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

    // recent runs
    const rc = el("div", "card");
    const rh = el("div", "card-head"); rh.append(el("h3", null, "Recent runs"), el("span", "hint", "Last 25 in range"));
    rc.appendChild(rh);
    const rw = el("div", "table-wrap"); rw.style.maxHeight = "300px"; rw.style.overflowY = "auto";
    const rt = el("table");
    const rhr = el("tr"); for (const [t, r] of [["When"], ["Score", 1], ["Accuracy", 1], ["Kills", 1], ["Sens", 1]]) rhr.appendChild(el("th", r ? "r" : "", t));
    const rth = el("thead"); rth.appendChild(rhr); rt.appendChild(rth);
    const rtb = el("tbody");
    for (const r of runs.slice(-25).reverse()) {
      const tr = el("tr");
      const scc = el("td", "r", fmtScore(r.score)); if (r.score === pbScore) scc.appendChild(el("span", "pb-mark", "PB"));
      tr.append(el("td", null, fmtDateTime(r.t)), scc, el("td", "r", fmtPct(r.acc)), el("td", "r", r.kills == null ? "—" : nf0.format(r.kills)), el("td", "r", r.sens || "—"));
      rtb.appendChild(tr);
    }
    rt.appendChild(rtb); rw.appendChild(rt); rc.appendChild(rw);
    const row2 = el("div", "grid-2"); row2.append(rc, setc);
    main.appendChild(row2);
  }

  /* ---------------- render ---------------- */
  let chartJobs = [];
  function queueChart(fn) { chartJobs.push(fn); }
  function render() {
    const main = $("#main");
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
      document.title = view.sc + " · KovaaK's Progress Tracker";
      renderScenario(main, view.sc, groups.get(view.sc) || [], allGroups.get(view.sc));
    } else {
      document.title = "KovaaK's Progress Tracker";
      renderOverview(main, runs, groups);
    }
    drawCharts();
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
    if (!csvs.length) { toast("No .csv files found. Pick the stats folder inside FPSAimTrainer."); return; }
    $("#main").classList.add("loading");
    toast(`Reading ${nf0.format(csvs.length)} files…`);
    const fresh = [];
    let skipped = 0;
    for (let i = 0; i < csvs.length; i += 200) {
      const batch = csvs.slice(i, i + 200);
      const texts = await Promise.all(batch.map(f => f.text().catch(() => "")));
      batch.forEach((f, j) => { const r = parseStats(f.webkitRelativePath || f.name, texts[j], f.lastModified); if (r) fresh.push(r); else skipped++; });
    }
    if (IS_SAMPLE && fresh.length) { RUNS = []; IS_SAMPLE = false; TRACKED = new Set(store.get("kvk-tracked", [])); }
    const seen = new Set(RUNS.map(r => r.id));
    let added = 0;
    for (const r of fresh) if (!seen.has(r.id)) { seen.add(r.id); RUNS.push(r); added++; }
    RUNS.sort((a, b) => a.t - b.t);
    const saved = !IS_SAMPLE && store.set("kvk-runs", RUNS);
    $("#main").classList.remove("loading");
    const dup = fresh.length - added;
    let msg = `Added ${nf0.format(added)} runs`;
    if (dup) msg += `, ${nf0.format(dup)} already loaded`;
    if (skipped) msg += `, ${nf0.format(skipped)} files weren't KovaaK's stats`;
    if (!IS_SAMPLE && !saved) msg += ". Couldn't save in this browser, so reload the folder next time";
    toast(msg + ".");
    if (currentView().type === "scenario" && !SLUGS.has(location.hash.slice(1))) location.hash = "overview";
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
    store.del("kvk-runs");
    loadSample();
    location.hash = "overview";
    toast("Cleared your runs from this browser. Showing sample data.");
    render();
  });

  $("#rangeSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; RANGE = b.dataset.range; store.set("kvk-range", RANGE); render(); });
  $("#sort").addEventListener("change", e => { SORT = e.target.value; store.set("kvk-sort", SORT); render(); });
  $("#search").addEventListener("input", e => { QUERY = e.target.value; renderRail(groupByScenario(filtered()), groupByScenario(RUNS)); });
  window.addEventListener("hashchange", () => { render(); window.scrollTo({ top: 0 }); });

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

  window.__kvk = { parseStats }; // for testing
})();
