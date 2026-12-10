/* Navet Graph - eget diagramkort för Home Assistant. Byggd av src/, inga beroenden. */
(() => {
'use strict';
/* ---------- grund: hjälpfunktioner, språk, teman, konfiguration ---------- */
const VERSION = '2.1.1';
const MIN = 60e3, HOUR = 36e5, DAY = 864e5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toNum = (v) => {
  if (v === 'on' || v === 'open' || v === 'home') return 1;
  if (v === 'off' || v === 'closed' || v === 'not_home') return 0;
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/* gränsvärden får vara en siffra eller en entitet: sensor.x eller climate.x.max_temp */
let limitStates = {};
const LIMIT_RE = /^([a-z_]+\.[a-z0-9_]+)(?:\.(\w+))?$/;
const limit = (v) => {
  const n = toNum(typeof v === 'string' ? v.trim().replace(',', '.') : v);
  if (n !== null || typeof v !== 'string') return n;
  const m = v.trim().match(LIMIT_RE), st = m && limitStates[m[1]];
  return st ? toNum(m[2] ? st.attributes[m[2]] : st.state) : null;
};
const limitIds = (cfg) => [cfg, cfg.gauge, ...(cfg.entities || [])]
  .flatMap((o) => (o ? [o.min, o.max, o.target, o.alert_above, o.alert_below] : []))
  .map((v) => typeof v === 'string' && v.trim().match(LIMIT_RE)?.[1]).filter(Boolean);

const LANG = {
  sv: { now: 'Nu', min: 'Min', max: 'Max', avg: 'Medel', total: 'Totalt', nodata: 'Ingen data för perioden', loading: 'Hämtar data…', prev: 'föregående', csv: 'Exportera CSV', png: 'Spara som bild', full: 'Helskärm', reload: 'Uppdatera', reset: 'Återställ zoom', count: 'Antal', error: 'Fel' },
  en: { now: 'Now', min: 'Min', max: 'Max', avg: 'Average', total: 'Total', nodata: 'No data for this period', loading: 'Loading…', prev: 'previous', csv: 'Export CSV', png: 'Save as image', full: 'Fullscreen', reload: 'Refresh', reset: 'Reset zoom', count: 'Count', error: 'Error' },
};

const TYPES = {
  line: ['Linje', 'M3 17l5-6 4 3 5-8 4 5'],
  area: ['Yta', 'M3 20v-6l5-5 4 3 5-7 4 4v11z'],
  bar: ['Staplar', 'M5 20V11M10 20V5M15 20v-7M20 20V8'],
  scatter: ['Punkter', 'M5 16h.1M9 10h.1M13 14h.1M17 6h.1M20 11h.1'],
  candle: ['Ljusstakar', 'M7 3v18M5 7h4v9H5zM17 3v18M15 6h4v8h-4z'],
  sparkline: ['Minikurva', 'M2 14l4-3 3 5 4-9 3 6 6-4'],
  stat: ['Nyckeltal', 'M4 6h8M4 11h13M4 19l5-3 4 2 7-5'],
  gauge: ['Mätare', 'M4 17a8 8 0 1 1 16 0M12 17l4-5'],
  rings: ['Ringar', 'M12 3a9 9 0 1 1-9 9M12 7a5 5 0 1 1-5 5'],
  tank: ['Tank', 'M6 4h12v16H6zM6 12q3-3 6 0t6 0'],
  pie: ['Cirkel', 'M12 3a9 9 0 1 0 9 9h-9z'],
  donut: ['Munk', 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0'],
  rose: ['Rosdiagram', 'M12 12V3a9 9 0 0 1 8 5zM12 12l5 3a6 6 0 0 1-9 2zM12 12H5a7 7 0 0 1 3-6z'],
  radar: ['Radar', 'M12 3l9 7-4 11H7L3 10zM12 8l4 4-2 4-5-1z'],
  ranking: ['Topplista', 'M3 6h17M3 12h12M3 18h7'],
  heatmap: ['Värmekarta', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
  calendar: ['Kalender', 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5'],
  clock: ['Dygnsklocka', 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2'],
  timeline: ['Tidslinje', 'M3 7h8M13 7h8M3 17h4M9 17h12'],
  histogram: ['Histogram', 'M3 20v-4h4v4M7 20v-9h4v9M11 20V5h4v15M15 20v-7h4v7'],
  xy: ['Samband X/Y', 'M4 4v16h16M7 17l11-11M9 13h.1M14 13h.1M13 8h.1'],
  glass: ['Ölglas', 'M6 5h11l-2 16H8zM6.5 10h10M17 8h3v6h-4M8 4a2 2 0 0 1 4-1 2 2 0 0 1 4 1'],
  thermometer: ['Termometer', 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0M12 11v6'],
  branch: ['Trädgren', 'M3 3v18M3 8q10-1 18 9M10 9l1-4M15 12l4-3M12 10v5'],
  battery: ['Batteri', 'M7 6h10v15H7zM10 3h4v3M9 14h6v5H9z'],
  plant: ['Planta', 'M12 15V7M12 10Q6 10 6 5q6 0 6 5M12 9q6 0 6-5-6 0-6 5M7 15h10l-2 6H9z'],
  bulb: ['Glödlampa', 'M9 16a6 6 0 1 1 6 0v2H9zM10 21h4'],
  windmill: ['Vindkraftverk', 'M12 9v12M12 9V2M12 9l6 4M12 9l-6 4'],
  picture: ['Egen bild', 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 9h.1'],
  treemap: ['Trädkarta', 'M3 4h18v16H3zM12 4v16M12 11h9M16 11v9'],
  waterfall: ['Vattenfall', 'M3 20v-7h3v7M9 13V9h3v4M15 9V5h3v4M3 20h18'],
  bullet: ['Målstapel', 'M3 7h18M3 7v3h12V7M3 15h18M3 15v3h8v-3M17 5v7'],
  sankey: ['Flöden (Sankey)', 'M3 5h3c6 0 6 4 12 4h3M3 9h3c6 0 6 10 12 10h3M3 5v4M21 7v4M21 17v4'],
  windrose: ['Vindros', 'M12 3v18M3 12h18M12 12l5-7 2 4zM12 12l-7 3 2 3z'],
  compass: ['Kompass', 'M12 3a9 9 0 1 0 .1 0M15.5 8.5l-2 5-5 2 2-5z'],
  yearly: ['År mot år', 'M4 20V10M7 20V6M13 20v-8M16 20V9M3 20h18M20 5v.1'],
  profile: ['Dygnsprofil', 'M3 17c3 0 3-9 6-9s3 6 5 6 3-10 7-10M3 21h18M12 21v-2'],
  boxplot: ['Lådagram', 'M7 3v4M7 15v6M4 7h6v8H4zM7 11H4h6M17 5v3M17 17v3M14 8h6v9h-6zM14 13h6'],
};
const CARTESIAN = ['line', 'area', 'bar', 'scatter', 'candle', 'sparkline'];
const LATEST_TYPES = ['gauge', 'rings', 'tank', 'radar', 'compass'];
const SUM_TYPES = ['pie', 'donut', 'rose', 'ranking'];

const PAL = ['#38bdf8', '#f472b6', '#4ade80', '#fbbf24', '#a78bfa', '#fb7185', '#2dd4bf', '#fb923c', '#818cf8', '#a3e635'];
const T = (name, bg, text, muted, pal, extra = {}) => ({ name, bg, text, muted, pal, grid: 'rgba(148,163,184,.16)', glow: 0, ...extra });
const THEMES = {
  auto: T('Följ Home Assistant', '', '', '', PAL),
  aurora: T('Aurora', 'radial-gradient(120% 100% at 0% 0%,#123a4a 0%,transparent 55%),radial-gradient(100% 90% at 100% 100%,#3b1f5c 0%,transparent 60%),#0b1020', '#eef2ff', '#94a3c8', ['#5eead4', '#a78bfa', '#38bdf8', '#f0abfc', '#86efac', '#fcd34d'], { glow: 4 }),
  neon: T('Neon', '#07070d', '#f5f5ff', '#8a8aa8', ['#00f0ff', '#ff2bd6', '#b6ff00', '#ffb000', '#9d6bff', '#ff4d4d'], { glow: 7, border: '1px solid rgba(0,240,255,.35)' }),
  glass: T('Glas', 'linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(30,41,59,.55)', '#ffffff', '#cbd5e1', PAL, { border: '1px solid rgba(255,255,255,.22)', blur: 18 }),
  midnight: T('Midnatt', 'linear-gradient(160deg,#111a33,#080c18)', '#e2e8f0', '#7c8db0', ['#60a5fa', '#818cf8', '#22d3ee', '#c084fc', '#34d399', '#f472b6']),
  sunset: T('Solnedgång', 'linear-gradient(160deg,#3a1c3f,#1c1024 60%,#2a1410)', '#fff1e6', '#d3a6a6', ['#ff8a5b', '#ff4d8d', '#ffd166', '#c77dff', '#4cc9f0', '#90e0a8'], { glow: 3 }),
  ocean: T('Hav', 'linear-gradient(180deg,#06324a,#04121f)', '#e0f7ff', '#7fb3c8', ['#22d3ee', '#2dd4bf', '#7dd3fc', '#a5f3fc', '#818cf8', '#fde68a']),
  forest: T('Skog', 'linear-gradient(160deg,#13281d,#0a130e)', '#ecfdf0', '#8fb59b', ['#6ee7a8', '#d9f99d', '#fbbf24', '#5eead4', '#fdba74', '#c4b5fd']),
  retro: T('Retro', '#1d1a16', '#f4e9cd', '#b3a68a', ['#e9c46a', '#e76f51', '#2a9d8f', '#f4a261', '#8ab17d', '#d4a5a5'], { radius: 6 }),
  ovako: T('Stål', 'linear-gradient(160deg,#1b2129,#0f1318)', '#f1f5f9', '#94a3b8', ['#e2001a', '#9aa7b5', '#ff7a45', '#4f9dde', '#f5c542', '#6ccf8e'], { border: '1px solid #2c3643', radius: 8 }),
  paper: T('Papper (ljus)', '#fdfcf8', '#1f2430', '#6b7280', ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#dc2626'], { border: '1px solid #e7e2d5' }),
  mono: T('Svartvit', '#101010', '#fafafa', '#8a8a8a', ['#ffffff', '#bdbdbd', '#8f8f8f', '#e0e0e0', '#707070', '#cfcfcf']),
};
const HEAT = {
  thermal: ['#313695', '#4575b4', '#74add1', '#fee090', '#f46d43', '#a50026'],
  viridis: ['#440154', '#3b528b', '#21918c', '#5ec962', '#fde725'],
  neon: ['#12002f', '#5b21b6', '#db2777', '#fb923c', '#fef08a'],
  ocean: ['#04121f', '#0e5a7a', '#22d3ee', '#d5fbff'],
  traffic: ['#16a34a', '#eab308', '#dc2626'],
};
const hexRgb = (c) => {
  let h = String(c).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  if (/^[0-9a-f]{6}/i.test(h)) return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const m = String(c).match(/\d+(\.\d+)?/g);
  return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
};
const mix = (a, b, f) => {
  const x = hexRgb(a), y = hexRgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`;
};
const ramp = (stops, f) => {
  if (!isNum(f)) f = 0;
  const p = clamp(f, 0, 1) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  return mix(stops[i], stops[i + 1], p - i);
};

/* "24h", "7d", "30min", "2w" -> millisekunder */
const dur = (s, fallback = 0) => {
  if (isNum(s)) return s * HOUR;
  const m = String(s ?? '').trim().match(/^([+-]?[\d.]+)\s*(ms|s|sec|min|m|h|d|w|month|y)?/i);
  if (!m) return fallback;
  const u = (m[2] || 'h').toLowerCase();
  const f = { ms: 1, s: 1000, sec: 1000, m: MIN, min: MIN, h: HOUR, d: DAY, w: 7 * DAY, month: 30 * DAY, y: 365 * DAY }[u];
  return Number(m[1]) * f;
};

const floorTo = (t, period) => {
  const d = new Date(t);
  if (period === '5minute' || period === '15minute') {
    const n = period === '5minute' ? 5 : 15;
    d.setMinutes(Math.floor(d.getMinutes() / n) * n, 0, 0);
    return d.getTime();
  }
  d.setMinutes(0, 0, 0);
  if (period === 'hour') return d.getTime();
  d.setHours(0);
  if (period === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (period === 'month') d.setDate(1);
  if (period === 'year') d.setMonth(0, 1);
  return d.getTime();
};
const nextOf = (t, period) => {
  const d = new Date(t);
  if (period === '5minute') return t + 5 * MIN;
  if (period === '15minute') return t + 15 * MIN;
  if (period === 'hour') return t + HOUR;
  if (period === 'day') d.setDate(d.getDate() + 1);
  else if (period === 'week') d.setDate(d.getDate() + 7);
  else if (period === 'month') d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  return d.getTime();
};
const autoPeriod = (ms) => (ms <= 3 * HOUR ? '5minute' : ms <= 12 * HOUR ? '15minute' : ms <= 4 * DAY ? 'hour' : ms <= 75 * DAY ? 'day' : ms <= 400 * DAY ? 'week' : 'month');

function timeWindow(cfg, hours, now = Date.now()) {
  const span = hours ? 'rolling' : cfg.span || 'rolling';
  const fwd = dur(cfg.hours_forward || 0);
  const day = floorTo(now, 'day');
  const make = (a, b) => ({ start: a, end: b });
  switch (span) {
    case 'today': return make(day, nextOf(day, 'day'));
    case 'yesterday': return make(floorTo(day - HOUR, 'day'), day);
    case 'today_tomorrow': return make(day, nextOf(nextOf(day, 'day'), 'day'));
    case 'tomorrow': return make(nextOf(day, 'day'), nextOf(nextOf(day, 'day'), 'day'));
    case 'this_week': { const a = floorTo(now, 'week'); return make(a, nextOf(a, 'week')); }
    case 'last_week': { const b = floorTo(now, 'week'); return make(floorTo(b - DAY, 'week'), b); }
    case 'this_month': { const a = floorTo(now, 'month'); return make(a, nextOf(a, 'month')); }
    case 'last_month': { const b = floorTo(now, 'month'); return make(floorTo(b - DAY, 'month'), b); }
    case 'this_year': { const a = floorTo(now, 'year'); return make(a, nextOf(a, 'year')); }
    default: {
      const len = dur(hours || cfg.hours_to_show || 24, 24 * HOUR);
      return make(now - len, now + fwd);
    }
  }
}

/* Tar emot både egna nycklar och ApexCharts-kortets (series, graph_span, header, group_by ...) */
function normalize(raw) {
  const c = clone(raw) || {};
  if (!c.entities && c.series) {
    c.entities = c.series;
    if (c.graph_span) c.hours_to_show = dur(c.graph_span) / HOUR;
    if (c.header?.title && !c.title) c.title = c.header.title;
    if (c.span?.start === 'day') c.span = dur(c.graph_span) > 30 * HOUR ? 'today_tomorrow' : 'today';
    else if (c.span?.start === 'week') c.span = 'this_week';
    else if (c.span?.start === 'month') c.span = 'this_month';
    else if (c.span?.start === 'year') c.span = 'this_year';
    else if (typeof c.span === 'object') delete c.span;
    if (c.chart_type === 'radialBar') c.chart_type = 'rings';
    if (c.now?.show) c.show = { ...c.show, now_line: true };
    const ax = Array.isArray(c.yaxis) ? c.yaxis : [];
    if (ax[0]) c.y_axis = { min: toNum(ax[0].min) ?? undefined, max: toNum(ax[0].max) ?? undefined, ...c.y_axis };
  }
  c.chart_type = TYPES[c.chart_type] ? c.chart_type : 'line';
  const list = Array.isArray(c.entities) ? c.entities : c.entity ? [c.entity] : [];
  c.entities = list.map((e) => {
    const o = typeof e === 'string' ? { entity: e } : { ...e };
    if (o.type === 'column') o.type = 'bar';
    if (o.group_by) {
      const g = o.group_by;
      if (g.func && g.func !== 'raw') {
        o.aggregate = { avg: 'mean', diff: 'delta' }[g.func] || g.func;
        const d = dur(g.duration || '1h');
        o.period = d >= 28 * DAY ? 'month' : d >= 7 * DAY ? 'week' : d >= DAY ? 'day' : d >= HOUR ? 'hour' : d >= 15 * MIN ? '15minute' : '5minute';
      }
    }
    if (o.curve === 'stepline') o.curve = 'step';
    if (o.stroke_width !== undefined) o.line_width = o.stroke_width;
    if (o.statistics) { o.source = 'statistics'; o.period = o.statistics.period || o.period; o.stat_type = o.statistics.type || o.stat_type; }
    if (o.yaxis_id && Array.isArray(c.yaxis) && c.yaxis.findIndex((a) => a.id === o.yaxis_id) > 0) o.axis = 'right';
    if (o.invert === undefined && c.invert) o.invert = true;
    return o;
  });
  c.controls = (Array.isArray(c.controls) ? c.controls : []).filter((o) => o && typeof o === 'object');
  if (!c.controls.length) delete c.controls;
  /* tap_action får skrivas kort ("toggle") eller som i Home Assistants egna kort */
  for (const k of ['tap_action', 'hold_action', 'double_tap_action']) {
    if (typeof c[k] === 'string') c[k] = { action: c[k] };
    if (c[k] && !c[k].action) delete c[k];
  }
  /* vindkort på en väderentitet läser riktning och hastighet ur attributen */
  if (c.chart_type === 'compass' || c.chart_type === 'windrose') {
    const weatherId = (o) => String(o?.entity || '').startsWith('weather.') && !o.attribute;
    if (c.entities.length === 1 && weatherId(c.entities[0])) c.entities.push({ entity: c.entities[0].entity });
    c.entities = c.entities.map((o, i) => (weatherId(o) ? { ...o, attribute: i ? 'wind_speed' : 'wind_bearing' } : o));
  }
  if ((c.chart_type === 'profile' || c.chart_type === 'boxplot') && c.source === 'statistics' && !c.period) c.period = 'hour';
  if (!c.span && c.hours_to_show === undefined) {
    const hours = { compass: 1, profile: 168, boxplot: 168 }[c.chart_type];
    if (hours) c.hours_to_show = hours;
  }
  /* väderkort utan egen period tittar framåt */
  const weather = c.entities.find((o) => String(o.entity || '').startsWith('weather.') && !o.attribute);
  if (weather && (!c.span || c.span === 'rolling') && c.hours_forward === undefined) {
    const daily = weather.forecast_type === 'daily' || weather.forecast_type === 'twice_daily';
    c.hours_forward = daily ? 168 : 48;
    if (c.hours_to_show === undefined) c.hours_to_show = c.entities.every((o) => String(o.entity || '').startsWith('weather.')) ? (daily ? 24 : 1) : 24;
  }
  if (typeof LIVE_TYPES !== 'undefined' && LIVE_TYPES.includes(c.chart_type) && !c.span && c.hours_to_show === undefined) c.hours_to_show = 1;
  c.show = { header: true, legend: true, tooltip: true, grid: true, x_axis: true, y_axis: true, ranges: false, menu: true, ...(c.show || {}) };
  return c;
}
/* ---------- språk: svenska är grundspråk, engelska via ordlista ---------- */
const LANG_KEY = 'navet-graph-lang';
const stored = (k) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const uiLang = (hass, cfg) => {
  let l = cfg?.language && cfg.language !== 'auto' ? cfg.language : stored(LANG_KEY);
  if (!l || l === 'auto') l = hass?.locale?.language || hass?.language || String(stored('selectedLanguage') || '').replace(/"/g, '') || navigator.language || 'sv';
  return String(l).startsWith('sv') ? 'sv' : 'en';
};
const EN = {
  'Dra dem på ytan nedan för att placera dem, eller skriv in procent. Ytan är ungefärlig, kontrollera i kortet.': 'Drag them on the area below to place them, or type percentages. The area is approximate, check in the card.',
  'Åtgärd': 'Action', 'Automatiskt (efter entitet)': 'Automatic (by entity)', 'Anropa tjänst': 'Call service', 'Tjänst': 'Service', 'Mål (entitet)': 'Target (entity)', 'Data (JSON)': 'Data (JSON)', 'Be om bekräftelse': 'Ask for confirmation',
  'Kontroller': 'Controls', 'På/av-knapp': 'On/off switch', 'Reglage': 'Slider', 'Knapp': 'Button', 'Typ': 'Type', 'Vågrätt läge (0–100 %)': 'Horizontal position (0–100 %)', 'Lodrätt läge (0–100 %)': 'Vertical position (0–100 %)', 'Bredd (%)': 'Width (%)', 'Lägsta': 'Lowest', 'Högsta': 'Highest', 'Steg': 'Step', 'Vid tryck (JSON, valfritt)': 'On tap (JSON, optional)', 'Lägg till kontroll': 'Add control',
  'Lägg på/av-knappar, reglage och knappar ovanpå diagrammet. Läget anges i procent av ytan.': 'Place on/off switches, sliders and buttons on top of the chart. Position is given in percent of the area.',
  'Åtgärder och zoom': 'Actions and zoom', 'Vid långtryck': 'On hold', 'Vid dubbeltryck': 'On double tap', 'Standard': 'Default', 'Mer information': 'More info', 'Gå till en vy': 'Go to a view', 'Öppna länk': 'Open link', 'Sökväg': 'Path', 'Länk': 'Link', 'Annan entitet (valfritt)': 'Other entity (optional)', 'Zoom': 'Zoom', 'Zooma med hjulet utan Ctrl': 'Wheel zoom without Ctrl',
  'Standard: levande diagram visar information vid tryck, övriga visar verktygstips. Zooma genom att nypa, dra med musen eller hålla Ctrl och rulla.': 'Default: living charts show info on tap, others show a tooltip. Zoom by pinching, dragging with the mouse or holding Ctrl while scrolling.',
  'Flöden (Sankey)': 'Sankey (flows)', 'Vindros': 'Wind rose', 'Kompass': 'Compass', 'År mot år': 'Year over year', 'Dygnsprofil': 'Daily profile', 'Lådagram': 'Box plot',
  'Välj en entitet med vindriktning': 'Pick an entity with wind direction', 'Flödet går i cirkel – kontrollera Från och Till': 'The flow loops – check From and To', 'Totalt': 'Total',
  'Varje serie är ett band. Ange Från och Till per entitet under Entiteter för flera steg, annars går alla från samma startnod.': 'Each series is one band. Set From and To per entity under Entities for several steps; otherwise all start at the same node.',
  'Första entiteten är vindriktningen (grader eller väderstreck), den andra vindhastigheten. En väderentitet räcker ensam.': 'The first entity is wind direction (degrees or compass point), the second wind speed. A weather entity is enough on its own.',
  'Visar den första entiteten månad för månad ur långtidsstatistiken.': 'Shows the first entity month by month from long-term statistics.',
  'Medelvärdet för varje klockslag över hela perioden, med lägsta och högsta som band.': 'The average for each hour of the day over the whole period, with lowest and highest as a band.',
  'Spridningen per dag: strecket går från lägsta till högsta, lådan är den mittersta halvan och linjen medianen.': 'Spread per day: the stem runs from lowest to highest, the box is the middle half and the line is the median.',
  'Startnodens namn': 'Start node name', 'Antal sektorer': 'Number of sectors', 'Hastighetsgränser': 'Speed limits', 'Antal år': 'Number of years', 'Flöde': 'Flow', 'Från': 'From', 'Till': 'To',
  'Linje': 'Line', 'Yta': 'Area', 'Staplar': 'Bar', 'Punkter': 'Scatter', 'Ljusstakar': 'Candlestick', 'Minikurva': 'Sparkline', 'Nyckeltal': 'Stat', 'Mätare': 'Gauge', 'Ringar': 'Rings', 'Tank': 'Tank', 'Cirkel': 'Pie', 'Munk': 'Donut', 'Rosdiagram': 'Rose', 'Radar': 'Radar', 'Topplista': 'Ranking', 'Värmekarta': 'Heatmap', 'Kalender': 'Calendar', 'Dygnsklocka': '24h clock', 'Tidslinje': 'Timeline', 'Histogram': 'Histogram', 'Samband X/Y': 'X/Y correlation',
  'Följ Home Assistant': 'Follow Home Assistant', 'Glas': 'Glass', 'Midnatt': 'Midnight', 'Solnedgång': 'Sunset', 'Hav': 'Ocean', 'Skog': 'Forest', 'Stål': 'Steel', 'Papper (ljus)': 'Paper (light)', 'Svartvit': 'Monochrome',
  'Mallar': 'Presets', 'Diagram': 'Chart', 'Utseende': 'Style', 'Axlar & trösklar': 'Axes & thresholds', 'Rubrik': 'Title', 'Ikon (mdi:…)': 'Icon (mdi:…)', 'Period': 'Period', 'Rullande (timmar)': 'Rolling (hours)', 'Idag': 'Today', 'Igår': 'Yesterday', 'Idag + imorgon': 'Today + tomorrow', 'Imorgon': 'Tomorrow', 'Denna vecka': 'This week', 'Förra veckan': 'Last week', 'Denna månad': 'This month', 'Förra månaden': 'Last month', 'I år': 'This year',
  'Timmar bakåt': 'Hours back', 'Timmar framåt (prognos)': 'Hours ahead (forecast)', 'Datakälla': 'Data source', 'Historik': 'History', 'Långtidsstatistik': 'Long-term statistics', 'Gruppering': 'Group by', '5 min': '5 min', '15 min': '15 min', 'Timme': 'Hour', 'Dag': 'Day', 'Vecka': 'Week', 'Månad': 'Month', 'Beräkning': 'Aggregation', 'Medel': 'Mean', 'Median': 'Median', 'Första': 'First', 'Sista': 'Last', 'Summa': 'Sum', 'Förbrukning (mätare)': 'Consumption (meter)', 'Antal': 'Count',
  'Jämför med': 'Compare with', 'Ingen': 'None', 'Föregående period': 'Previous period', 'Dagen före': 'Day before', 'Veckan före': 'Week before', 'Året före': 'Year before', 'Värde i rubrik': 'Header value', 'Aktuellt': 'Current', 'Språk': 'Language', 'Automatiskt': 'Automatic',
  'Upp': 'Up', 'Ner': 'Down', 'Ta bort': 'Remove', 'Ny serie': 'New series', 'Entitet': 'Entity', 'Namn': 'Name', 'Färg': 'Color', 'Rita som': 'Draw as', 'Som diagrammet': 'Same as chart', 'Y-axel': 'Y axis', 'Vänster': 'Left', 'Höger': 'Right', 'Kurva': 'Curve', 'Auto': 'Auto', 'Mjuk': 'Smooth', 'Rak': 'Straight', 'Trappa': 'Step', 'Attribut': 'Attribute', 'Enhet': 'Unit', 'Decimaler': 'Decimals', 'Linjebredd': 'Line width', 'Streckning': 'Dash pattern', 'Multiplicera': 'Multiply', 'Addera': 'Add', 'Min (mätare)': 'Min (gauge)', 'Max (mätare)': 'Max (gauge)', 'Invertera': 'Invert', 'Dölj i rubrik': 'Hide in header', 'Avancerat': 'Advanced', 'Prognos-/prisattribut': 'Forecast/price attribute', 'Formel': 'Formula', 'Formelns variabler': 'Formula variables', 'Omräkning (x)': 'Transform (x)', 'Sök entitet…': 'Search entity…', 'Lägg till': 'Add',
  'Höjd (px)': 'Height (px)', 'Hörnradie': 'Corner radius', 'Accentfärg': 'Accent color', 'Egen bakgrund (CSS)': 'Custom background (CSS)', 'Visa': 'Show', 'Värden': 'Values', 'Förklaring': 'Legend', 'Periodknappar': 'Range buttons', 'Meny (export, helskärm)': 'Menu (export, fullscreen)', 'Verktygstips': 'Tooltip', 'Rutnät': 'Grid', 'X-axel': 'X axis', 'Min/medel/max': 'Min/avg/max', 'Förändring i %': 'Change in %', 'Markera topp/botten': 'Mark min/max', 'Medellinje': 'Average line', 'Trendlinje': 'Trend line', 'Min–max-band': 'Min–max band', 'Värden på staplar': 'Values on bars', 'Nu-linje': 'Now line', 'Tona passerad tid': 'Dim past', 'Skugga natten': 'Shade night', 'Glöd': 'Glow', 'Pulserande punkt': 'Pulsing dot', 'Animationer': 'Animations', 'Zooma med musen': 'Mouse zoom', 'Genomskinlig': 'Transparent', 'Staplade staplar': 'Stacked bars', 'Lägre är bättre': 'Lower is better',
  'Vänster min': 'Left min', 'Vänster max': 'Left max', 'Höger min': 'Right min', 'Höger max': 'Right max', 'Mätare min': 'Gauge min', 'Mätare max': 'Gauge max', 'Mätarnål': 'Gauge needle', 'Färgskala (värmekarta)': 'Color scale (heatmap)', 'Termisk': 'Thermal', 'Trafikljus': 'Traffic light', 'Staplar i histogram': 'Histogram bins', 'Trösklar': 'Thresholds', 'Etikett': 'Label', 'Lägg till tröskel': 'Add threshold', 'Färga efter trösklar': 'Color by thresholds', 'Ta med trösklar i axeln': 'Include thresholds in axis',
  'En mall ställer in utseende och funktioner. Dina entiteter behålls.': 'A preset sets style and features. Your entities are kept.', 'Har du ett ApexCharts-kort? Öppna kortets YAML och byt bara': 'Got an ApexCharts card? Open its YAML and just change', 'till': 'to',
  'Elpris idag & imorgon': 'Electricity price today & tomorrow', 'Temperatur 48 h': 'Temperature 48 h', 'Energi per dag': 'Energy per day', 'Jämför med igår': 'Compare with yesterday', 'CO₂-mätare': 'CO₂ gauge', 'Batterinivåer': 'Battery levels', 'Neon-nyckeltal': 'Neon stat', 'Värmekarta 2 veckor': 'Heatmap 2 weeks', 'Elpris': 'Electricity price', 'Temperatur': 'Temperature', 'Idag mot igår': 'Today vs yesterday', 'Batterier': 'Batteries',
  'Väderprognos 48 h': 'Weather forecast 48 h', 'Väderprognos': 'Weather forecast', 'Elkostnad per dag': 'Electricity cost per day', 'Elkostnad per månad': 'Electricity cost per month',
  'Lägsta temperatur': 'Low temperature', 'Nederbörd': 'Precipitation', 'Regnrisk': 'Rain probability', 'Vind': 'Wind', 'Byvind': 'Wind gust', 'Luftfuktighet': 'Humidity', 'Molnighet': 'Cloud cover', 'Lufttryck': 'Pressure', 'UV-index': 'UV index',
  'Prognosvärde': 'Forecast value', 'Prognostyp': 'Forecast type', 'Per timme': 'Hourly', 'Per dag': 'Daily', 'Två gånger per dag': 'Twice daily', 'Elkostnad (energimätare)': 'Electricity cost (energy meter)', 'Pris: entitet eller fast kr/kWh': 'Price: entity or fixed per kWh', 'Påslag per kWh (nät, skatt)': 'Extra per kWh (grid, tax)', 'Moms att lägga på (%)': 'VAT to add (%)',
  'Händelser': 'Events', 'Visar i grafen när något hände: dörr öppnad, värme på, automation körd. Fungerar i alla diagramtyper.': 'Shows when something happened: door opened, heating on, automation run. Works in every chart type.', 'I linje-, yt-, stapel-, punkt- och ljusstaksdiagram ritas de i grafen. I övriga visas en händelserad under diagrammet.': 'In line, area, bar, scatter and candlestick charts they are drawn in the chart. Others show an event strip below the chart.', 'Händelserad: timmar bakåt': 'Event strip: hours back', 'Tillstånd': 'State', 'Lägg till händelse': 'Add event',
  'Ölglas': 'Beer glass', 'Termometer': 'Thermometer', 'Trädgren': 'Tree branch', 'Batteri': 'Battery', 'Planta': 'Plant', 'Glödlampa': 'Light bulb', 'Vindkraftverk': 'Wind turbine', 'Egen bild': 'Own picture', 'Trädkarta': 'Treemap', 'Vattenfall': 'Waterfall', 'Målstapel': 'Bullet',
  'Bild': 'Image', 'Värde vid tomt/lägst': 'Value at empty/lowest', 'Värde vid fullt/högst': 'Value at full/highest', 'Rörelser': 'Motion', 'Fulla': 'Full', 'Lugna': 'Calm', 'Av': 'Off', 'Vid tryck': 'On tap', 'Visa information': 'Show info', 'Slå av/på': 'Toggle', 'Inget': 'Nothing', 'Dryck': 'Drink', 'Vänd skalan': 'Reverse scale', 'Lägst och högst kan vara en siffra eller en entitet.': 'Lowest and highest can be a number or an entity.', 'Min (siffra eller entitet)': 'Min (number or entity)', 'Max (siffra eller entitet)': 'Max (number or entity)', 'Rörelser och hastighet': 'Motion and speed', 'Varv/min vid lägsta värdet': 'RPM at lowest value', 'Varv/min vid högsta värdet': 'RPM at highest value', 'Animationsfart (%)': 'Animation speed (%)', 'Rörelsens styrka (%)': 'Movement strength (%)', 'Mängd bubblor (%)': 'Amount of bubbles (%)', 'Reaktion på nya värden (%)': 'Response to new values (%)', 'Snurra moturs': 'Spin counter-clockwise',
  'Ljus öl': 'Lager', 'Mörk öl': 'Dark ale', 'Vatten': 'Water', 'Läsk': 'Soda', 'Rödvin': 'Red wine', 'Mjölk': 'Milk', 'Kaffe': 'Coffee',
  'Område som fylls (% av bilden)': 'Fill area (% of image)', 'Från vänster': 'From left', 'Från toppen': 'From top', 'Bredd': 'Width', 'Höjd': 'Height', 'Smalare i botten (%)': 'Narrower at bottom (%)', 'Täckning (%)': 'Opacity (%)', 'Vridpunkt (% av bilden)': 'Pivot (% of image)', 'Vinkel vid lägst (°)': 'Angle at lowest (°)', 'Vinkel vid högst (°)': 'Angle at highest (°)', 'Nålens längd (%)': 'Needle length (%)',
  'Animation': 'Animation', 'Ta bort enfärgad bakgrund': 'Remove solid background', 'Känslighet bakgrund': 'Background tolerance', 'Fyll nedifrån': 'Fill from bottom', 'Animerad vätska i bilden': 'Animated liquid in image', 'Vinkla (hänger ner)': 'Bend (droops)', 'Visarnål': 'Needle', 'Rotera (fart efter värde)': 'Spin (speed by value)', 'Väx': 'Grow', 'Tona mellan flera bilder': 'Fade between images',
  'Bilder': 'Images', 'Bild (tom)': 'Image (empty)', 'Bild (full, valfri)': 'Image (full, optional)', 'Roterande del (valfri)': 'Rotating part (optional)', 'Bakgrund (valfri)': 'Background (optional)', 'Ladda upp': 'Upload', 'Skapa bild med Gemini': 'Create image with Gemini', 'Motiv': 'Subject', 'Spara som': 'Save as', 'Modell': 'Model', 'Gemini API-nyckel': 'Gemini API key', 'Detta skickas till Gemini (ändra fritt)': 'This is sent to Gemini (edit freely)', 'Skicka med nuvarande bild som förlaga': 'Send current image as reference', 'Skapa bild': 'Create image', 'Skapar…': 'Creating…',
  'Anropet kostar på din egen Gemini-nyckel. Nyckeln sparas bara i den här webbläsaren, aldrig i kortet. Bilden sparas i Home Assistant och kan öppnas av den som har dess länk.': 'The call is billed to your own Gemini key. The key is stored only in this browser, never in the card. The image is stored in Home Assistant and can be opened by anyone with its link.',
  'Ölglas: tomt (steg 1)': 'Beer glass: empty (step 1)', 'Ölglas: fullt (steg 2, bygger på bilden)': 'Beer glass: full (step 2, from the image)', 'Vattentunna': 'Water barrel', 'Fläkt / rotor': 'Fan / rotor', 'Eget motiv': 'Custom subject', 'Fyll i din Gemini API-nyckel.': 'Enter your Gemini API key.', 'Välj en bild under fliken Bild': 'Choose an image under the Image tab', 'Laddar bilden…': 'Loading image…',
  'Larmeffekt (kortet blinkar rött)': 'Alert effect (card flashes red)', 'När värdet är över': 'When value is above', 'När värdet är under': 'When value is below', 'Mål (målstapel)': 'Target (bullet)', 'Grönt/rött efter tecken (vattenfall)': 'Green/red by sign (waterfall)',
  'Radar kräver minst 3 entiteter': 'Radar needs at least 3 entities', 'Samband kräver 2 entiteter (X och Y)': 'Correlation needs 2 entities (X and Y)', 'Lägg till en entitet i editorn': 'Add an entity in the editor', 'Meny': 'Menu',
};
const tr = (s, lang) => (lang === 'en' ? EN[s] ?? s : s);
/* översätter färdigritad HTML; användarens egna namn lämnas orörda */
function translateDom(root, lang) {
  if (lang !== 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement?.closest('style,datalist,.ent button.name')) continue;
    const key = n.textContent.trim();
    if (EN[key]) n.textContent = n.textContent.replace(key, EN[key]);
    else if (key.startsWith('Serier (')) n.textContent = key.replace('Serier', 'Series');
  }
  root.querySelectorAll('[placeholder],[title]').forEach((el) => {
    for (const a of ['placeholder', 'title']) if (EN[el.getAttribute(a)]) el.setAttribute(a, EN[el.getAttribute(a)]);
  });
}
/* ---------- data: historik, statistik, attribut, formler ---------- */
const periodOf = (cfg, e, win) => {
  const p = e.period || cfg.period;
  return p && p !== 'auto' ? p : autoPeriod(win.end - win.start);
};
const isCounter = (st) => ['total', 'total_increasing'].includes(st?.attributes?.state_class);

function parseTime(v) {
  if (v instanceof Date) return v.getTime();
  if (isNum(v)) return v < 1e11 ? v * 1000 : v;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

/* Serier från ett attribut (elpriser, väderprognos, solprognos ...) */
function fromAttribute(st, spec) {
  const o = typeof spec === 'string' || Array.isArray(spec) ? { attribute: spec } : spec;
  const names = [].concat(o.attribute || []);
  const out = [];
  for (const name of names) {
    const data = st?.attributes?.[name];
    if (!data) continue;
    const rows = Array.isArray(data) ? data : Object.entries(data).map(([k, v]) => ({ time: k, value: v }));
    for (const r of rows) {
      if (Array.isArray(r)) { out.push({ t: parseTime(r[0]), v: toNum(r[1]) }); continue; }
      if (!r || typeof r !== 'object') continue;
      const tk = o.time_key || ['start', 'datetime', 'time', 'start_time', 'startsAt', 'period_start', 'hour', 'date'].find((k) => k in r);
      const vk = o.value_key || ['value', 'price', 'total', 'temperature', 'pv_estimate', 'native_value'].find((k) => k in r);
      out.push({ t: parseTime(r[tk]), v: toNum(r[vk]) });
    }
  }
  return out.filter((p) => p.t !== null).sort((a, b) => a.t - b.t);
}

function transform(e, hass, points) {
  const fn = e.transform ? new Function('x', 'entity', 'hass', e.transform.includes('return') ? e.transform : `return (${e.transform});`) : null;
  const st = hass.states[e.entity];
  return points.map((p) => {
    const f = (v) => {
      if (v === null || v === undefined) return v === undefined ? undefined : null;
      let n = fn ? toNum(fn(v, st, hass)) : v;
      if (n === null) return null;
      if (e.multiply !== undefined) n *= Number(e.multiply);
      if (e.offset_value !== undefined) n += Number(e.offset_value);
      if (e.invert) n = -n;
      return n;
    };
    const q = { t: p.t, v: f(p.v) };
    if (p.min !== undefined) { const a = f(p.min), b = f(p.max); q.min = Math.min(a, b); q.max = Math.max(a, b); }
    if (p.raw !== undefined) q.raw = p.raw;
    if (p.open !== undefined) { q.open = f(p.open); q.close = f(p.close); }
    return q;
  });
}

/* Samlar punkter i fasta tidsfack. Historik är trappformad, så medel vägs på tid. */
function bucketize(points, period, fn, start, end) {
  const out = [];
  const now = Math.min(end, Date.now());
  let i = 0, carry = null;
  while (i < points.length && points[i].t < floorTo(start, period)) { carry = points[i].v ?? carry; i++; }
  for (let a = floorTo(start, period); a < end; a = nextOf(a, period)) {
    const b = nextOf(a, period);
    const inside = [];
    while (i < points.length && points[i].t < b) inside.push(points[i++]);
    const prev = carry;
    const vals = inside.map((p) => p.v).filter(isNum);
    if (vals.length) carry = vals[vals.length - 1];
    if (a >= now && !inside.length) continue;
    const all = (prev !== null ? [prev] : []).concat(vals);
    if (!all.length) continue;
    const q = { t: a, v: null, min: Math.min(...all), max: Math.max(...all), open: all[0], close: all[all.length - 1] };
    if (fn === 'min') q.v = q.min;
    else if (fn === 'max') q.v = q.max;
    else if (fn === 'first') q.v = q.open;
    else if (fn === 'last') q.v = q.close;
    else if (fn === 'count') q.v = vals.length;
    else if (fn === 'sum') q.v = vals.reduce((s, v) => s + v, 0);
    else if (fn === 'median') { const s = [...all].sort((x, y) => x - y); q.v = (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2; }
    else if (fn === 'delta') {
      let sum = 0;
      for (let k = 1; k < all.length; k++) sum += all[k] >= all[k - 1] ? all[k] - all[k - 1] : all[k];
      q.v = sum;
    } else {
      let acc = 0, weight = 0, at = a, val = prev;
      const stop = Math.min(b, now);
      for (const p of inside) {
        if (!isNum(p.v)) continue;
        if (val !== null && p.t > at) { acc += val * (p.t - at); weight += p.t - at; }
        at = Math.max(at, p.t); val = p.v;
      }
      if (val !== null && stop > at) { acc += val * (stop - at); weight += stop - at; }
      q.v = weight ? acc / weight : all[all.length - 1];
    }
    out.push(q);
  }
  return out;
}

/* Gallrar långa serier men behåller toppar och dalar */
function downsample(points, max) {
  if (points.length <= max) return points;
  const step = points.length / (max / 2);
  const out = [points[0]];
  for (let i = 0; i < points.length; i += step) {
    const part = points.slice(Math.floor(i), Math.floor(i + step));
    let lo = null, hi = null;
    for (const p of part) {
      if (!isNum(p.v)) continue;
      if (!lo || p.v < lo.v) lo = p;
      if (!hi || p.v > hi.v) hi = p;
    }
    if (!lo) { if (part[0]) out.push(part[0]); continue; }
    out.push(...(lo === hi ? [lo] : [lo, hi].sort((a, b) => a.t - b.t)));
  }
  out.push(points[points.length - 1]);
  return out;
}

async function fetchHistory(hass, ids, start, end, withAttrs) {
  if (!ids.length) return {};
  return hass.callWS({
    type: 'history/history_during_period', start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(),
    entity_ids: ids, minimal_response: !withAttrs, no_attributes: !withAttrs, significant_changes_only: false,
  });
}
const rowPoint = (r, attr) => {
  const t = (r.lu ?? r.lc) !== undefined ? (r.lu ?? r.lc) * 1000 : Date.parse(r.last_updated || r.last_changed);
  const raw = attr ? r.a?.[attr] : r.s ?? r.state;
  return { t, v: toNum(raw), raw };
};

async function loadSeries(hass, cfg, win, shift = 0) {
  const start = win.start - shift, end = win.end - shift;
  const wantStats = (e) => (e.source || cfg.source) === 'statistics' || String(e.entity).includes(':');
  const special = (e) => e.formula || e.price !== undefined || isPlanned(e);
  const plain = [], attrs = [], stats = [];
  const wanted = [];
  for (const e of cfg.entities) {
    if (e.formula) { wanted.push(...Object.values(e.vars || {}).map((id) => ({ entity: id }))); continue; }
    if (special(e) || !e.entity) continue;
    wanted.push(e);
  }
  for (const e of wanted) (wantStats(e) ? stats : e.attribute ? attrs : plain).push(e);

  const uniq = (a) => [...new Set(a.map((e) => e.entity))];
  const queryEnd = Math.min(end, Date.now());
  const [hist, histA] = start < queryEnd
    ? await Promise.all([fetchHistory(hass, uniq(plain), start, queryEnd, false), fetchHistory(hass, uniq(attrs), start, queryEnd, true)])
    : [{}, {}];

  const statData = {};
  for (const e of stats) {
    const period = periodOf(cfg, e, win);
    const p = period === '15minute' ? '5minute' : period === 'year' ? 'month' : period;
    const key = `${e.entity}|${p}`;
    if (!statData[key] && start < queryEnd) {
      const res = await hass.callWS({
        type: 'recorder/statistics_during_period', start_time: new Date(floorTo(start, p)).toISOString(),
        end_time: new Date(queryEnd).toISOString(), statistic_ids: [e.entity], period: p, types: ['mean', 'min', 'max', 'change', 'sum', 'state'],
      });
      statData[key] = res[e.entity] || [];
    }
    e._stat = key;
  }

  const rawOf = (e) => {
    if (wantStats(e)) {
      return (statData[e._stat] || []).map((r) => {
        let k = e.stat_type || cfg.stat_type;
        if (!k || k === 'auto') k = isNum(r.mean) ? 'mean' : 'change';
        return { t: parseTime(r.start), v: toNum(r[k]), min: toNum(r.min) ?? undefined, max: toNum(r.max) ?? undefined };
      });
    }
    const rows = (e.attribute ? histA : hist)[e.entity] || [];
    return rows.map((r) => rowPoint(r, e.attribute));
  };

  const series = [], forecasts = {};
  for (let i = 0; i < cfg.entities.length; i++) {
    const e = cfg.entities[i];
    const st = hass.states[e.entity];
    let points = [], grouped = false, error = '', warning = '';
    try {
      if (e.price !== undefined && e.price !== '') {
        let period = periodOf(cfg, e, win);
        if (period === '5minute' || period === '15minute') period = 'hour';
        const res = await costSeries(hass, e, win, shift, period);
        points = res.points; grouped = true;
        if (res.missing) warning = `${res.missing} h utan pris räknas inte med`;
      } else if (isWeather(e)) points = await weatherSeries(hass, e, forecasts);
      else if (e.data_attribute) points = fromAttribute(st, e.data_attribute).map((p) => ({ t: p.t, v: p.v }));
      else if (e.data_generator) {
        const fn = new Function('entity', 'start', 'end', 'hass', e.data_generator);
        const res = await fn(st, new Date(start), new Date(end), hass);
        points = (res || []).map((r) => ({ t: parseTime(r[0]), v: toNum(r[1]) })).filter((p) => p.t !== null);
      } else if (e.formula) points = formulaSeries(e, rawOf);
      else points = rawOf(e);

      const type = e.type || (cfg.chart_type === 'sparkline' ? 'area' : cfg.chart_type);
      const stat = e.entity && wantStats(e);
      const needGroup = !stat && !grouped && !isPlanned(e) &&
        (['bar', 'candle'].includes(type) || (e.period && e.aggregate) || (cfg.period && cfg.period !== 'auto' && CARTESIAN.includes(type)));
      if (needGroup) {
        let fn = e.aggregate || cfg.aggregate;
        if (!fn || fn === 'auto') fn = isCounter(st) ? 'delta' : 'mean';
        points = bucketize(points, periodOf(cfg, e, win), fn, start, end);
        grouped = true;
      }
      points = transform(e, hass, points);
    } catch (err) { error = err.message || String(err); }

    series.push({
      index: i, cfg: e, points, grouped: grouped || (e.entity && wantStats(e)), error, warning,
      name: e.name || (isWeather(e) ? tr(WEATHER_FIELDS.find((f) => f[0] === (e.forecast || 'temperature'))?.[1] || e.forecast, uiLang(hass, cfg)) : e.price !== undefined && st ? `${uiLang(hass, cfg) === 'en' ? 'Cost' : 'Kostnad'} ${st.attributes.friendly_name}` : st?.attributes?.friendly_name) || e.entity || e.formula || `Serie ${i + 1}`,
      unit: e.unit ?? (e.price !== undefined && e.price !== '' ? cfg.currency || 'kr' : isWeather(e) ? weatherUnit(st, e.forecast || 'temperature') : st?.attributes?.unit_of_measurement ?? ''),
      decimals: e.decimals ?? cfg.decimals ?? (e.price !== undefined || isWeather(e) ? undefined : hass.entities?.[e.entity]?.display_precision),
      state: st,
    });
  }
  return series;
}

/* Formelserie: t.ex. formula "sol - hus", vars {sol: sensor.a, hus: sensor.b} */
function formulaSeries(e, rawOf) {
  const names = Object.keys(e.vars || {});
  const expr = String(e.formula);
  const words = expr.match(/[A-Za-z_]\w*/g) || [];
  const bad = words.find((w) => !names.includes(w) && !['min', 'max', 'abs', 'round', 'floor', 'ceil', 'sqrt', 'pow', 'log'].includes(w));
  if (bad || /[^\w\s+\-*/%().,?:<>=!&|]/.test(expr)) throw new Error(`Ogiltig formel${bad ? `: okänd variabel "${bad}"` : ''}`);
  const fn = new Function(...names, `const {min,max,abs,round,floor,ceil,sqrt,pow,log}=Math; return (${expr});`);
  const data = names.map((n) => rawOf({ entity: e.vars[n] }));
  const times = [...new Set(data.flatMap((d) => d.map((p) => p.t)))].sort((a, b) => a - b);
  const idx = names.map(() => 0), cur = names.map(() => null);
  const out = [];
  for (const t of times) {
    data.forEach((d, k) => { while (idx[k] < d.length && d[idx[k]].t <= t) cur[k] = d[idx[k]++].v; });
    if (cur.every(isNum)) { const v = fn(...cur); out.push({ t, v: Number.isFinite(v) ? v : null }); }
  }
  return out;
}

function summarize(s) {
  let min = null, max = null, sum = 0, n = 0, last = null;
  const planned = !!s.cfg && isPlanned(s.cfg);
  for (const p of s.points) {
    if (!isNum(p.v)) continue;
    /* prognoser och priser räknas hela vägen, men "aktuellt" är senaste passerade punkten */
    const future = p.t > Date.now() && last;
    if (future && !planned) continue;
    if (!min || p.v < min.v) min = p;
    if (!max || p.v > max.v) max = p;
    sum += p.v; n++;
    if (!future) last = p;
  }
  return { min, max, avg: n ? sum / n : null, sum: n ? sum : null, n, last, first: s.points.find((p) => isNum(p.v)) };
}
/* ---------- väderprognos, elkostnad, händelser ---------- */
const isWeather = (e) => !!e.entity && String(e.entity).startsWith('weather.') && !e.attribute;
const isPlanned = (e) => !!(e.data_attribute || e.data_generator || isWeather(e));
const WEATHER_FIELDS = [['temperature', 'Temperatur'], ['templow', 'Lägsta temperatur'], ['precipitation', 'Nederbörd'], ['precipitation_probability', 'Regnrisk'], ['wind_speed', 'Vind'], ['wind_gust_speed', 'Byvind'], ['humidity', 'Luftfuktighet'], ['cloud_coverage', 'Molnighet'], ['pressure', 'Lufttryck'], ['uv_index', 'UV-index']];
function weatherUnit(st, field) {
  const a = st?.attributes || {};
  if (['temperature', 'templow'].includes(field)) return a.temperature_unit || '°C';
  if (field === 'precipitation') return a.precipitation_unit || 'mm';
  if (field.startsWith('wind')) return a.wind_speed_unit || 'm/s';
  if (field === 'pressure') return a.pressure_unit || 'hPa';
  return field === 'uv_index' ? '' : '%';
}
function forecastType(st, wanted) {
  const f = st?.attributes?.supported_features ?? 3;
  const has = { daily: f & 1, hourly: f & 2, twice_daily: f & 4 };
  if (wanted && has[wanted]) return wanted;
  return has.hourly ? 'hourly' : has.daily ? 'daily' : has.twice_daily ? 'twice_daily' : wanted || 'daily';
}
async function weatherSeries(hass, e, cache) {
  const type = forecastType(hass.states[e.entity], e.forecast_type);
  const key = `${e.entity}|${type}`;
  cache[key] = cache[key] || hass.callWS({ type: 'call_service', domain: 'weather', service: 'get_forecasts', service_data: { type }, target: { entity_id: e.entity }, return_response: true });
  const res = await cache[key];
  const rows = res?.response?.[e.entity]?.forecast || [];
  const field = e.forecast || 'temperature';
  return rows.map((r) => ({ t: parseTime(r.datetime), v: toNum(r[field]) })).filter((p) => p.t !== null).sort((a, b) => a.t - b.t);
}

/* kWh per timme x pris under samma timme */
const energyFactor = (unit) => ({ wh: 0.001, kwh: 1, mwh: 1000, gj: 277.778 }[String(unit || 'kWh').toLowerCase()] ?? 1);
const priceFactor = (unit) => {
  const u = String(unit || '').toLowerCase();
  let f = u.startsWith('öre') || u.startsWith('cent') ? 0.01 : 1;
  if (u.endsWith('/mwh')) f /= 1000;
  else if (u.endsWith('/wh')) f *= 1000;
  return f;
};
async function costSeries(hass, e, win, shift, period) {
  const start = floorTo(win.start - shift, period === '5minute' || period === '15minute' ? 'hour' : period);
  const end = Math.min(win.end - shift, Date.now());
  if (start >= end) return { points: [], missing: 0 };
  const stats = (id, types) => hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(), statistic_ids: [id], period: 'hour', types }).then((r) => r[id] || []);
  const energy = await stats(e.entity, ['change']);
  const prices = new Map();
  const fixed = toNum(e.price);
  if (fixed === null) {
    const st = hass.states[e.price];
    const factor = priceFactor(st?.attributes?.unit_of_measurement);
    for (const r of await stats(e.price, ['mean'])) if (isNum(r.mean)) prices.set(floorTo(parseTime(r.start), 'hour'), r.mean * factor);
    /* priser utan långtidsstatistik hämtas ur historiken */
    if (energy.some((r) => !prices.has(floorTo(parseTime(r.start), 'hour')))) {
      const hist = await fetchHistory(hass, [e.price], start, end, false);
      const points = (hist[e.price] || []).map((r) => rowPoint(r));
      if (points.length) {
        for (const p of bucketize(points, 'hour', 'mean', Math.max(start, floorTo(points[0].t, 'hour')), end)) if (!prices.has(p.t)) prices.set(p.t, p.v * factor);
      }
    }
  }
  const kwh = energyFactor(hass.states[e.entity]?.attributes?.unit_of_measurement);
  const add = toNum(e.price_add) ?? 0, vat = 1 + (toNum(e.price_vat) ?? 0) / 100;
  const sums = new Map();
  let missing = 0;
  for (const r of energy) {
    if (!isNum(r.change)) continue;
    const hour = floorTo(parseTime(r.start), 'hour');
    const price = fixed !== null ? fixed : prices.get(hour);
    if (!isNum(price)) { missing++; continue; }
    const bucket = ['hour', '5minute', '15minute'].includes(period) ? hour : floorTo(hour, period);
    sums.set(bucket, (sums.get(bucket) || 0) + r.change * kwh * (price + add) * vat);
  }
  return { points: [...sums].map(([t, v]) => ({ t, v })).sort((a, b) => a.t - b.t), missing };
}

/* händelser: perioder (på/av) eller enstaka tillfällen */
const EVENT_COLORS = ['#f59e0b', '#a78bfa', '#2dd4bf', '#fb7185', '#84cc16'];
async function loadEvents(hass, cfg, win) {
  const list = (cfg.events || []).filter((v) => v?.entity);
  const end = Math.min(win.end, Date.now());
  if (!list.length || win.start >= end) return [];
  return Promise.all(list.map(async (ev, i) => {
    const domain = ev.entity.split('.')[0];
    const triggered = domain === 'automation' || domain === 'script';
    const attr = triggered ? 'last_triggered' : ev.attribute;
    const rows = (await fetchHistory(hass, [ev.entity], win.start, end, !!attr))[ev.entity] || [];
    const want = ev.state ?? (attr ? undefined : { binary_sensor: 'on', switch: 'on', input_boolean: 'on', light: 'on', fan: 'on', lock: 'unlocked', cover: 'open', person: 'home' }[domain]);
    const spans = [];
    let previous, open = null;
    rows.forEach((r, k) => {
      const t = (r.lu ?? r.lc) * 1000;
      const raw = attr ? r.a?.[attr] : r.s;
      if (triggered) {
        const at = parseTime(raw);
        if (raw !== previous && at >= win.start && at <= end) spans.push([at, at, '']);
      } else if (want !== undefined) {
        if (String(raw) === String(want)) open = open ?? Math.max(t, win.start);
        else if (open !== null) { spans.push([open, t, String(want)]); open = null; }
      } else if (k > 0 && raw !== previous && raw !== undefined) spans.push([t, t, String(raw)]);
      previous = raw;
    });
    if (open !== null) spans.push([open, end, String(want)]);
    /* pågår fortfarande om sista perioden aldrig stängdes och tidsfönstret når fram till nu */
    const active = !triggered && want !== undefined && open !== null && end >= Date.now() - MIN;
    return { entity: ev.entity, active, name: ev.name || hass.states[ev.entity]?.attributes?.friendly_name || ev.entity, color: ev.color || EVENT_COLORS[i % EVENT_COLORS.length], spans };
  }));
}
/* ---------- ritning (ren SVG) ---------- */
const f1 = (n) => Math.round(n * 10) / 10;
const svgText = (x, y, text, color, size = 11, anchor = 'middle', weight = 400) =>
  `<text x="${f1(x)}" y="${f1(y)}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(text)}</text>`;
const rect = (x, y, w, h, fill, r = 0, extra = '') =>
  `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(Math.max(0, h))}" rx="${f1(Math.max(0, Math.min(r, w / 2, h / 2)))}" fill="${fill}" ${extra}/>`;

function niceTicks(lo, hi, count = 5) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const raw = (hi - lo) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

function timeTicks(a, b, width, locale) {
  const want = Math.max(2, Math.floor(width / 70));
  const span = b - a;
  const steps = [5 * MIN, 15 * MIN, 30 * MIN, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY, 14 * DAY, 30 * DAY, 91 * DAY, 365 * DAY];
  const step = steps.find((s) => span / s <= want) || steps[steps.length - 1];
  const out = [];
  const d = new Date(floorTo(a, 'day'));
  for (let t = d.getTime(); t <= b; t += step) {
    if (t < a) continue;
    const x = new Date(t);
    let label;
    if (step >= 30 * DAY) label = x.toLocaleDateString(locale, { month: 'short' });
    else if (step >= DAY || (x.getHours() === 0 && x.getMinutes() === 0)) label = x.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    else label = x.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    out.push({ t, label });
  }
  return out;
}

function curvePath(pts, curve) {
  if (!pts.length) return '';
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  if (curve === 'step') {
    for (let i = 1; i < pts.length; i++) d += `H${f1(pts[i][0])}V${f1(pts[i][1])}`;
  } else if (curve === 'linear' || pts.length < 3) {
    for (let i = 1; i < pts.length; i++) d += `L${f1(pts[i][0])},${f1(pts[i][1])}`;
  } else {
    /* monoton kubisk interpolation - inga falska översvängar */
    const n = pts.length, s = [], m = [];
    for (let i = 0; i < n - 1; i++) s.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1));
    m.push(s[0]);
    for (let i = 1; i < n - 1; i++) m.push(s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2);
    m.push(s[n - 2]);
    for (let i = 0; i < n - 1; i++) {
      if (!s[i]) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / s[i], b = m[i + 1] / s[i], h = a * a + b * b;
      if (h > 9) { m[i] = (3 / Math.sqrt(h)) * a * s[i]; m[i + 1] = (3 / Math.sqrt(h)) * b * s[i]; }
    }
    for (let i = 0; i < n - 1; i++) {
      const h = (pts[i + 1][0] - pts[i][0]) / 3;
      d += `C${f1(pts[i][0] + h)},${f1(pts[i][1] + m[i] * h)} ${f1(pts[i + 1][0] - h)},${f1(pts[i + 1][1] - m[i + 1] * h)} ${f1(pts[i + 1][0])},${f1(pts[i + 1][1])}`;
    }
  }
  return d;
}

const thresholdColor = (list, v) => {
  let c = null;
  for (const t of [...(list || [])].sort((a, b) => a.value - b.value)) if (v >= t.value) c = t.color;
  return c;
};
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
function arc(cx, cy, r0, r1, a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-4) a1 = a0 + Math.PI * 2 - 1e-4;
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const p = (r, a) => polar(cx, cy, r, a).map(f1).join(',');
  return `M${p(r1, a0)}A${f1(r1)},${f1(r1)} 0 ${big} 1 ${p(r1, a1)}L${p(r0, a1)}A${f1(r0)},${f1(r0)} 0 ${big} 0 ${p(r0, a0)}Z`;
}
const line = (cx, cy, r, a0, a1) => {
  const a = polar(cx, cy, r, a0), b = polar(cx, cy, r, a1);
  return `M${f1(a[0])},${f1(a[1])}A${f1(r)},${f1(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f1(b[0])},${f1(b[1])}`;
};

/* ----- koordinatdiagram: linje, yta, staplar, punkter, ljusstakar ----- */
function drawCartesian(x) {
  const { cfg, series, W, H, th, view, fmt, locale, prev } = x;
  const spark = cfg.chart_type === 'sparkline';
  const show = cfg.show;
  const typeOf = (s) => s.cfg.type || (spark ? 'area' : cfg.chart_type);
  const sideOf = (s) => (s.cfg.axis === 'right' ? 'right' : 'left');
  const vis = series.filter((s) => !s.hidden);
  const hasRight = !spark && vis.some((s) => sideOf(s) === 'right');
  const pad = spark ? { l: 2, r: 2, t: 6, b: 2 } : { l: show.y_axis ? 44 : 6, r: hasRight ? 44 : 8, t: 10, b: show.x_axis ? 22 : 6 };
  const iw = Math.max(10, W - pad.l - pad.r), ih = Math.max(10, H - pad.t - pad.b);
  let [t0, t1] = view;
  /* hela första och sista stapeln ska synas */
  if (!x.zoomed) {
    for (const s of vis) {
      if (!['bar', 'candle'].includes(typeOf(s)) || s.points.length < 2) continue;
      const first = s.points[0].t, last = s.points[s.points.length - 1].t;
      const step = last - s.points[s.points.length - 2].t;
      if (s.grouped || isPlanned(s.cfg)) { t0 = Math.min(t0, first); t1 = Math.max(t1, last + step); }
    }
  }
  const X = (t) => pad.l + ((t - t0) / (t1 - t0)) * iw;

  const bars = vis.filter((s) => typeOf(s) === 'bar');
  const stacked = cfg.stacked && bars.length > 1;
  const stacks = new Map();
  if (stacked) {
    for (const s of bars) {
      s._base = new Map();
      for (const p of s.points) {
        if (!isNum(p.v)) continue;
        const k = `${sideOf(s)}|${p.t}|${p.v >= 0}`;
        const base = stacks.get(k) || 0;
        s._base.set(p.t, base);
        stacks.set(k, base + p.v);
      }
    }
  } else for (const s of bars) s._base = null;

  const scales = {};
  for (const side of ['left', 'right']) {
    const list = vis.filter((s) => sideOf(s) === side);
    if (!list.length) continue;
    const ax = (side === 'left' ? cfg.y_axis : cfg.y_axis_right) || {};
    let lo = Infinity, hi = -Infinity;
    const see = (v) => { if (isNum(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    for (const s of list) {
      const candle = typeOf(s) === 'candle';
      for (const p of s.points) {
        if (p.t < t0 - (t1 - t0) * 0.05 || p.t > t1) continue;
        see(p.v);
        if (candle || show.band) { see(p.min); see(p.max); }
      }
      if (prev[s.index]) prev[s.index].points.forEach((p) => see(p.v));
      if (typeOf(s) === 'bar') { see(0); if (stacked) for (const [k, v] of stacks) if (k.startsWith(side)) see(v); }
    }
    if (cfg.fit_thresholds) (cfg.thresholds || []).forEach((t) => see(Number(t.value)));
    if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
    if (!spark) { const m = (hi - lo) * 0.06; if (lo !== 0) lo -= m; if (hi !== 0) hi += m; }
    const fixLo = toNum(ax.min), fixHi = toNum(ax.max);
    const ticks = niceTicks(fixLo ?? lo, fixHi ?? hi, Math.max(2, Math.round(ih / 42)));
    const min = fixLo ?? (spark ? lo : ticks[0]), max = fixHi ?? (spark ? hi : ticks[ticks.length - 1]);
    const span = max - min || 1;
    scales[side] = { min, max, ticks: ticks.filter((v) => v >= min - 1e-9 && v <= max + 1e-9), y: (v) => pad.t + ih - ((v - min) / span) * ih, unit: ax.unit ?? list[0].unit };
  }

  let defs = `<clipPath id="clip"><rect x="${pad.l - 1}" y="0" width="${iw + 2}" height="${H - pad.b + 1}"/></clipPath>`;
  let back = '', body = '', front = '';

  if (show.sun && x.sun) {
    for (let d = floorTo(t0, 'day') - DAY; d < t1; d += DAY) {
      const a = d + x.sun.set, b = d + DAY + x.sun.rise;
      if (b > t0 && a < t1) back += rect(X(Math.max(a, t0)), pad.t, X(Math.min(b, t1)) - X(Math.max(a, t0)), ih, th.muted, 0, 'opacity=".09"');
    }
  }
  const left = scales.left || scales.right;
  if (left && !spark) {
    for (const v of left.ticks) {
      if (show.grid) back += `<line x1="${pad.l}" x2="${pad.l + iw}" y1="${f1(left.y(v))}" y2="${f1(left.y(v))}" stroke="${th.grid}"/>`;
      if (show.y_axis) back += svgText(pad.l - 6, left.y(v) + 4, fmt(v, null, true), th.muted, 11, 'end');
    }
    if (hasRight && scales.right && show.y_axis) for (const v of scales.right.ticks) back += svgText(pad.l + iw + 6, scales.right.y(v) + 4, fmt(v, null, true), th.muted, 11, 'start');
    if (show.x_axis) for (const k of timeTicks(t0, t1, iw, locale)) back += svgText(clamp(X(k.t), pad.l + 14, pad.l + iw - 14), H - 6, k.label, th.muted);
  }
  for (const t of cfg.thresholds || []) {
    if (!left || show.thresholds === false) break;
    const y = left.y(Number(t.value));
    if (y < pad.t - 1 || y > pad.t + ih + 1) continue;
    back += `<line x1="${pad.l}" x2="${pad.l + iw}" y1="${f1(y)}" y2="${f1(y)}" stroke="${esc(t.color)}" stroke-dasharray="5 4" opacity=".75"/>`;
    if (t.label && !spark) back += svgText(pad.l + iw - 4, y - 4, t.label, esc(t.color), 10, 'end', 600);
  }

  /* stapelbredd */
  let slot = iw;
  for (const s of bars) for (let i = 1; i < s.points.length; i++) slot = Math.min(slot, Math.max(1, X(s.points[i].t) - X(s.points[i - 1].t)));
  if (bars.length && bars.every((s) => s.points.length < 2)) slot = iw / 12;

  vis.forEach((s) => {
    const sc = scales[sideOf(s)];
    const type = typeOf(s);
    const i = s.index;
    const gap = s.points.length > 1 ? null : 0;
    const byTh = cfg.color_by_threshold && cfg.thresholds?.length;
    let paint = s.color;
    if (byTh && type !== 'bar' && type !== 'scatter') {
      const stops = [...cfg.thresholds].sort((a, b) => b.value - a.value);
      const off = (v) => clamp((sc.y(v) - pad.t) / ih, 0, 1);
      let g = '', above = stops[0].color;
      for (let k = 0; k < stops.length; k++) {
        const o = off(stops[k].value);
        const below = stops[k + 1]?.color ?? s.color;
        g += `<stop offset="${o}" stop-color="${esc(above)}"/><stop offset="${o}" stop-color="${esc(below)}"/>`;
        above = below;
      }
      defs += `<linearGradient id="th${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${pad.t}" y2="${pad.t + ih}">${g}</linearGradient>`;
      paint = `url(#th${i})`;
    }

    if (prev[i]) {
      const pts = downsample(prev[i].points, iw).filter((p) => isNum(p.v)).map((p) => [X(p.t), sc.y(p.v)]);
      body += `<path d="${curvePath(pts, 'linear')}" fill="none" stroke="${s.color}" stroke-width="1.5" stroke-dasharray="3 4" opacity=".5"/>`;
    }

    if (type === 'bar') {
      const group = stacked ? 1 : bars.length;
      const bw = Math.max(1, (slot * (cfg.bar_width ?? 0.74)) / group);
      const pos = stacked ? 0 : bars.indexOf(s);
      defs += `<linearGradient id="bg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}"/><stop offset="1" stop-color="${s.color}" stop-opacity=".45"/></linearGradient>`;
      const grouped = s.grouped || isPlanned(s.cfg);
      s.points.forEach((p) => {
        if (!isNum(p.v)) return;
        const base = s._base?.get(p.t) || 0;
        const y0 = sc.y(clamp(base, sc.min, sc.max)), y1 = sc.y(clamp(base + p.v, sc.min, sc.max));
        const cx = X(p.t) + (grouped ? slot / 2 : 0) + (pos - (group - 1) / 2) * bw;
        const c = byTh ? thresholdColor(cfg.thresholds, p.v) : null;
        const past = show.dim_past && p.t + (t1 - t0) / 48 < Date.now();
        body += rect(cx - bw / 2 + 0.5, Math.min(y0, y1), bw - 1, Math.abs(y1 - y0), c ? esc(c) : `url(#bg${i})`, cfg.bar_radius ?? Math.min(6, bw / 3), `class="grow" ${past ? 'opacity=".4"' : ''}`);
        if (show.values && bw > 20) front += svgText(cx, Math.min(y0, y1) - 4, fmt(p.v, s, true), th.text, 10);
      });
      s._offset = grouped ? 0.5 : 0;
    } else if (type === 'candle') {
      const step = s.points.length > 1 ? X(s.points[1].t) - X(s.points[0].t) : iw / 20;
      const bw = Math.max(2, step * 0.6);
      const up = cfg.candle_up || '#22c55e', down = cfg.candle_down || '#ef4444';
      s.points.forEach((p) => {
        if (!isNum(p.v)) return;
        const o = p.open ?? p.v, c = p.close ?? p.v, col = c >= o ? up : down, cx = X(p.t) + step / 2;
        body += `<line x1="${f1(cx)}" x2="${f1(cx)}" y1="${f1(sc.y(p.max ?? p.v))}" y2="${f1(sc.y(p.min ?? p.v))}" stroke="${col}"/>`;
        body += rect(cx - bw / 2, sc.y(Math.max(o, c)), bw, Math.max(1, Math.abs(sc.y(o) - sc.y(c))), col, 2);
      });
      s._offset = 0.5;
    } else {
      const data = downsample(s.points, Math.max(100, Math.round(iw * 1.5)));
      const curve = s.cfg.curve || cfg.curve || (s.state && ['on', 'off'].includes(s.state.state) ? 'step' : 'smooth');
      const segments = [[]];
      for (const p of data) {
        if (!isNum(p.v)) { if (segments[segments.length - 1].length) segments.push([]); continue; }
        segments[segments.length - 1].push([X(p.t), sc.y(p.v)]);
      }
      /* håll kvar sista värdet fram till nu */
      const last = data[data.length - 1];
      const hold = !s.grouped && !isPlanned(s.cfg);
      if (hold && last && isNum(last.v) && Math.min(t1, Date.now()) > last.t) segments[segments.length - 1].push([X(Math.min(t1, Date.now())), sc.y(last.v)]);

      if (show.band && data.some((p) => isNum(p.min))) {
        const hi = data.filter((p) => isNum(p.max)).map((p) => [X(p.t), sc.y(p.max)]);
        const lo = data.filter((p) => isNum(p.min)).map((p) => [X(p.t), sc.y(p.min)]).reverse();
        body += `<path d="${curvePath(hi, 'linear')}L${curvePath(lo, 'linear').slice(1)}Z" fill="${s.color}" opacity=".16"/>`;
      }
      if (type === 'scatter') {
        for (const seg of segments) for (const [px, py] of seg) body += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${s.cfg.point_size || 3}" fill="${s.color}" opacity=".8"/>`;
      } else {
        const op = s.cfg.fill_opacity ?? cfg.fill_opacity ?? (spark ? 0.35 : 0.4);
        if (type === 'area') {
          defs += `<linearGradient id="ar${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${pad.t}" y2="${pad.t + ih}"><stop offset="0" stop-color="${s.color}" stop-opacity="${op}"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`;
        }
        const zero = sc.y(clamp(0, sc.min, sc.max));
        for (const seg of segments) {
          if (!seg.length) continue;
          const d = curvePath(seg, curve);
          if (type === 'area') body += `<path class="fade" d="${d}L${f1(seg[seg.length - 1][0])},${f1(zero)}L${f1(seg[0][0])},${f1(zero)}Z" fill="url(#ar${i})"/>`;
          body += `<path class="draw" pathLength="1" d="${d}" fill="none" stroke="${paint}" stroke-width="${s.cfg.line_width ?? cfg.line_width ?? 2.4}" stroke-linecap="round" stroke-linejoin="round" ${s.cfg.dash ? `stroke-dasharray="${esc(s.cfg.dash)}" data-dash="1"` : ''} ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
        }
        if (show.points || s.cfg.show_points) for (const seg of segments) for (const [px, py] of seg) body += `<circle cx="${f1(px)}" cy="${f1(py)}" r="2.6" fill="${s.color}"/>`;
        const tail = segments[segments.length - 1].slice(-1)[0];
        if (tail && show.pulse !== false && gap === null && t1 <= Date.now() + MIN) front += `<circle class="pulse" cx="${f1(tail[0])}" cy="${f1(tail[1])}" r="3.5" fill="${s.color}"/>`;
      }
      s._offset = 0;
    }

    const sum = summarize(s);
    if (show.min_max && sum.min && sum.max && type !== 'candle') {
      for (const [p, dy] of [[sum.max, -8], [sum.min, 16]]) {
        if (p.v === 0 && type === 'bar') continue;
        const px = X(p.t) + (s._offset || 0) * slot, py = sc.y(p.v);
        if (px < pad.l || px > pad.l + iw) continue;
        front += `<circle cx="${f1(px)}" cy="${f1(py)}" r="3" fill="none" stroke="${s.color}" stroke-width="2"/>`;
        front += svgText(clamp(px, pad.l + 22, pad.l + iw - 22), clamp(py + dy, 10, pad.t + ih - 2), fmt(p.v, s), s.color, 10, 'middle', 700);
      }
    }
    if (show.average && isNum(sum.avg)) {
      const y = sc.y(sum.avg);
      front += `<line x1="${pad.l}" x2="${pad.l + iw}" y1="${f1(y)}" y2="${f1(y)}" stroke="${s.color}" stroke-dasharray="2 3" opacity=".8"/>` + svgText(pad.l + 4, y - 3, `⌀ ${fmt(sum.avg, s)}`, s.color, 10, 'start');
    }
    if (show.trend && sum.n > 2) {
      const pts = s.points.filter((p) => isNum(p.v) && p.t <= Date.now());
      const mx = pts.reduce((a, p) => a + p.t, 0) / pts.length, my = sum.avg;
      const k = pts.reduce((a, p) => a + (p.t - mx) * (p.v - my), 0) / (pts.reduce((a, p) => a + (p.t - mx) ** 2, 0) || 1);
      front += `<line x1="${f1(X(pts[0].t))}" y1="${f1(sc.y(my + k * (pts[0].t - mx)))}" x2="${f1(X(pts[pts.length - 1].t))}" y2="${f1(sc.y(my + k * (pts[pts.length - 1].t - mx)))}" stroke="${s.color}" stroke-width="1.5" stroke-dasharray="8 4" opacity=".85"/>`;
    }
  });

  const events = x.events || [];
  events.forEach((ev, k) => {
    const y = pad.t + ih - (events.length - k) * 6;
    for (const [a, b] of ev.spans) {
      if (b < t0 || a > t1) continue;
      const xa = X(Math.max(a, t0)), w = X(Math.min(b, t1)) - xa;
      if (a === b) front += `<line x1="${f1(xa)}" x2="${f1(xa)}" y1="${pad.t}" y2="${pad.t + ih}" stroke="${esc(ev.color)}" stroke-dasharray="2 3" opacity=".7"/><path d="M${f1(xa - 4)},${pad.t}h8l-4,7z" fill="${esc(ev.color)}"/>`;
      else {
        back += rect(xa, pad.t, Math.max(1, w), ih, esc(ev.color), 0, 'opacity=".10"');
        front += rect(xa, y, Math.max(2, w), 4, esc(ev.color), 2);
      }
    }
  });

  const now = Date.now();
  if (show.now_line && now > t0 && now < t1) {
    front += `<line x1="${f1(X(now))}" x2="${f1(X(now))}" y1="${pad.t}" y2="${pad.t + ih}" stroke="${th.text}" stroke-dasharray="3 3" opacity=".6"/>` + svgText(X(now), pad.t + 2, x.L.now, th.text, 10, 'middle', 600);
  }

  const hover = { type: 'time', events, pad, iw, ih, X, T: (px) => t0 + ((px - pad.l) / iw) * (t1 - t0), scales, sideOf, slot, typeOf };
  return { svg: `<defs>${defs}</defs>${back}<g clip-path="url(#clip)">${body}</g>${front}<g class="cross"></g>`, hover };
}

/* ----- mätare, ringar, tank ----- */
const rangeOf = (cfg, s) => {
  const thermo = cfg.chart_type === 'thermometer' ? (String(s.unit).includes('F') ? [-20, 110] : [-30, 40]) : null;
  const min = limit(s.cfg.min) ?? limit(cfg.min) ?? limit(cfg.gauge?.min) ?? thermo?.[0] ?? 0;
  const max = limit(s.cfg.max) ?? limit(cfg.max) ?? limit(cfg.gauge?.max) ?? thermo?.[1] ?? 100;
  return [min, max === min ? min + 1 : max];
};
const gridOf = (n, W, H) => {
  let best = [1, n, 0];
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), size = Math.min(W / cols, H / rows);
    if (size > best[2]) best = [cols, rows, size];
  }
  return { cols: best[0], rows: best[1], cw: W / best[0], ch: H / best[1] };
};

function drawGauge({ cfg, series, W, H, th, fmt }) {
  const vis = series.filter((s) => !s.hidden);
  const g = gridOf(vis.length, W, H);
  let out = '';
  vis.forEach((s, k) => {
    const [min, max] = rangeOf(cfg, s);
    const v = summarize(s).last?.v;
    const cx = g.cw * (k % g.cols) + g.cw / 2;
    const r = Math.max(20, Math.min(g.cw / 2 - 10, (g.ch - 28) * 0.58));
    const cy = g.ch * Math.floor(k / g.cols) + (g.ch - 18) / 2 + r * 0.16;
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, w = Math.max(7, r * 0.17);
    const at = (val) => a0 + clamp((val - min) / (max - min), 0, 1) * (a1 - a0);
    out += `<path d="${line(cx, cy, r, a0, a1)}" fill="none" stroke="${th.grid}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
    const th_ = [...(cfg.thresholds || [])].sort((a, b) => a.value - b.value);
    th_.forEach((t, i) => {
      const from = at(t.value), to = at(th_[i + 1]?.value ?? max);
      if (to - from > 0.01) out += `<path d="${line(cx, cy, r + w * 0.85, from, to)}" fill="none" stroke="${esc(t.color)}" stroke-width="3" opacity=".85"/>`;
    });
    const color = thresholdColor(th_, v) || s.color;
    if (isNum(v) && at(v) - a0 > 0.01) out += `<path class="draw" pathLength="1" d="${line(cx, cy, r, a0, at(v))}" fill="none" stroke="${esc(color)}" stroke-width="${f1(w)}" stroke-linecap="round" ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
    if (cfg.gauge?.needle && isNum(v)) {
      const p = polar(cx, cy, r - w, at(v));
      out += `<line x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(p[0])}" y2="${f1(p[1])}" stroke="${th.text}" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
    }
    out += svgText(cx, cy + r * 0.1, isNum(v) ? fmt(v, s, true) : '–', th.text, Math.max(14, r * 0.4), 'middle', 700);
    out += svgText(cx, cy + r * 0.38, s.unit, th.muted, Math.max(10, r * 0.15));
    out += svgText(cx - r * 0.72, cy + r * 0.93, fmt(min, null, true), th.muted, 10) + svgText(cx + r * 0.72, cy + r * 0.93, fmt(max, null, true), th.muted, 10);
    out += svgText(cx, cy + r * 0.72 + 12, s.name, th.muted, 12, 'middle', 600);
  });
  return { svg: out };
}

function drawRings({ cfg, series, W, H, th, fmt }) {
  const vis = series.filter((s) => !s.hidden);
  const R = Math.max(30, Math.min(W * 0.28, H / 2 - 6));
  const cx = Math.max(R + 6, W * 0.3), cy = H / 2;
  const w = Math.max(5, Math.min(18, (R * 0.75) / vis.length));
  let out = '';
  vis.forEach((s, k) => {
    const [min, max] = rangeOf(cfg, s);
    const v = summarize(s).last?.v;
    const r = R - w / 2 - k * (w + 3);
    const f = isNum(v) ? clamp((v - min) / (max - min), 0, 1) : 0;
    out += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="none" stroke="${s.color}" stroke-width="${f1(w)}" opacity=".18"/>`;
    if (f > 0.003) out += `<path class="draw" pathLength="1" d="${line(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2 - 0.001)}" fill="none" stroke="${s.color}" stroke-width="${f1(w)}" stroke-linecap="round" ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
    const y = cy - ((vis.length - 1) * 34) / 2 + k * 34;
    const lx = cx + R + 18;
    out += `<circle cx="${f1(lx)}" cy="${f1(y - 6)}" r="5" fill="${s.color}"/>` + svgText(lx + 12, y - 2, s.name, th.muted, 11, 'start') + svgText(lx + 12, y + 14, isNum(v) ? fmt(v, s) : '–', th.text, 14, 'start', 700);
  });
  return { svg: out };
}

function drawTank({ cfg, series, W, H, th, fmt }) {
  const vis = series.filter((s) => !s.hidden);
  const cw = W / vis.length;
  let out = '';
  vis.forEach((s, k) => {
    const [min, max] = rangeOf(cfg, s);
    const v = summarize(s).last?.v;
    const w = Math.min(cw - 16, 130), h = H - 28, x = k * cw + (cw - w) / 2;
    const f = isNum(v) ? clamp((v - min) / (max - min), 0, 1) : 0;
    const y = 4 + h * (1 - f), color = thresholdColor(cfg.thresholds, v) || s.color;
    const wave = (amp, shift) => {
      let d = `M${f1(x - w)},${f1(y)}`;
      for (let i = 0; i < 6; i++) d += `q${f1(w / 4)},${i % 2 ? amp : -amp} ${f1(w / 2)},0`;
      return `<path class="wave" style="--w:${f1(w)}px;animation-delay:${shift}s" d="${d}V${H}H${f1(x - w)}Z" fill="${esc(color)}"`;
    };
    out += `<clipPath id="tk${k}">${rect(x, 4, w, h, '#000', 18)}</clipPath>`;
    out += rect(x, 4, w, h, th.grid, 18);
    out += `<g clip-path="url(#tk${k})">${wave(7, -1.4)} opacity=".4"/>${wave(5, 0)} opacity=".85"/></g>`;
    out += rect(x, 4, w, h, 'none', 18, `stroke="${esc(color)}" stroke-width="2" opacity=".7"`);
    out += svgText(x + w / 2, 4 + h / 2 + 6, isNum(v) ? fmt(v, s) : '–', th.text, Math.max(13, Math.min(24, w / 5)), 'middle', 700);
    out += svgText(x + w / 2, H - 6, s.name, th.muted, 12);
  });
  return { svg: out };
}

/* ----- cirkel, munk, ros, topplista ----- */
const shareValue = (x, s) => {
  const sum = summarize(s);
  const mode = s.cfg.value || x.cfg.value || (s.grouped || isCounter(s.state) ? 'sum' : 'last');
  if (mode === 'sum' && isCounter(s.state) && !s.grouped) return sum.first && sum.last ? Math.max(0, sum.last.v - sum.first.v) : 0;
  return (mode === 'sum' ? sum.sum : mode === 'avg' ? sum.avg : mode === 'max' ? sum.max?.v : mode === 'min' ? sum.min?.v : sum.last?.v) || 0;
};

function drawPie(x) {
  const { cfg, series, W, H, th, fmt } = x;
  const vis = series.filter((s) => !s.hidden).map((s) => ({ s, v: Math.max(0, shareValue(x, s)) }));
  const total = vis.reduce((a, b) => a + b.v, 0);
  if (!total) return { svg: svgText(W / 2, H / 2, x.L.nodata, th.muted, 13) };
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 6;
  const rose = cfg.chart_type === 'rose';
  const inner = cfg.chart_type === 'donut' ? R * (1 - (cfg.donut_width ?? 0.34)) : rose ? R * 0.14 : 0;
  const top = Math.max(...vis.map((p) => p.v));
  let a = -Math.PI / 2, out = '';
  const items = [];
  for (const p of vis) {
    const da = rose ? (Math.PI * 2) / vis.length : (p.v / total) * Math.PI * 2;
    const r = rose ? inner + (R - inner) * Math.sqrt(p.v / top) : R;
    out += `<path class="slice" data-i="${items.length}" d="${arc(cx, cy, inner, r, a, a + da)}" fill="${p.s.color}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>`;
    if (da > 0.32 && !rose) {
      const m = polar(cx, cy, inner ? (inner + R) / 2 : R * 0.65, a + da / 2);
      out += svgText(m[0], m[1] + 4, `${Math.round((p.v / total) * 100)}%`, '#fff', 11, 'middle', 700);
    }
    items.push({ title: p.s.name, rows: [[p.s.color, fmt(p.v, p.s), `${f1((p.v / total) * 100)} %`]] });
    a += da;
  }
  if (cfg.chart_type === 'donut') {
    out += svgText(cx, cy + 2, fmt(total, vis[0].s, true), th.text, Math.max(14, inner * 0.38), 'middle', 700);
    out += svgText(cx, cy + 20, cfg.donut_label || `${vis[0].s.unit} ${x.L.total.toLowerCase()}`, th.muted, 11);
  }
  return { svg: out, hover: { type: 'item', items } };
}

function drawRanking(x) {
  const { series, W, H, th, fmt } = x;
  const vis = series.filter((s) => !s.hidden).map((s) => ({ s, v: shareValue(x, s) })).sort((a, b) => b.v - a.v);
  const top = Math.max(...vis.map((p) => Math.abs(p.v)), 1e-9);
  const row = H / vis.length, bh = Math.max(4, Math.min(14, row - 20));
  let out = '';
  vis.forEach((p, i) => {
    const y = i * row + (row - bh - 16) / 2;
    out += svgText(0, y + 11, p.s.name, th.muted, 12, 'start') + svgText(W, y + 11, fmt(p.v, p.s), th.text, 12, 'end', 700);
    out += rect(0, y + 16, W, bh, th.grid, bh / 2);
    out += rect(0, y + 16, (Math.abs(p.v) / top) * W, bh, p.s.color, bh / 2, 'class="widen"');
  });
  return { svg: out };
}

function drawRadar(x) {
  const { cfg, series, W, H, th, fmt } = x;
  const vis = series.filter((s) => !s.hidden);
  if (vis.length < 3) return { svg: svgText(W / 2, H / 2, tr('Radar kräver minst 3 entiteter', x.lang), th.muted, 13) };
  const cx = W / 2, cy = H / 2, R = Math.max(30, Math.min(W / 2 - 60, H / 2 - 22));
  const ang = (i) => -Math.PI / 2 + (i / vis.length) * Math.PI * 2;
  const poly = (fr) => vis.map((s, i) => polar(cx, cy, R * fr(s, i), ang(i)).map(f1).join(',')).join(' ');
  let out = '';
  for (let k = 1; k <= 4; k++) out += `<polygon points="${poly(() => k / 4)}" fill="none" stroke="${th.grid}"/>`;
  const color = vis[0].color;
  out += `<polygon class="fade" points="${poly((s) => { const [a, b] = rangeOf(cfg, s); return clamp(((summarize(s).last?.v ?? a) - a) / (b - a), 0, 1); })}" fill="${color}" fill-opacity=".3" stroke="${color}" stroke-width="2.5" ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
  vis.forEach((s, i) => {
    const p = polar(cx, cy, R + 12, ang(i));
    const anchor = Math.abs(p[0] - cx) < 8 ? 'middle' : p[0] > cx ? 'start' : 'end';
    const v = summarize(s).last?.v;
    out += `<line x1="${cx}" y1="${cy}" x2="${f1(polar(cx, cy, R, ang(i))[0])}" y2="${f1(polar(cx, cy, R, ang(i))[1])}" stroke="${th.grid}"/>`;
    out += svgText(p[0], p[1], s.name, th.muted, 11, anchor) + svgText(p[0], p[1] + 13, isNum(v) ? fmt(v, s) : '–', th.text, 11, anchor, 700);
  });
  return { svg: out };
}

/* ----- värmekarta, kalender, dygnsklocka ----- */
function heatSetup(x, cells) {
  const h = x.cfg.heatmap || {};
  const stops = h.colors || HEAT[h.scheme] || HEAT.thermal;
  const vals = cells.map((c) => c.v).filter(isNum);
  const lo = toNum(h.min) ?? Math.min(...vals), hi = toNum(h.max) ?? Math.max(...vals);
  const color = (v) => (x.cfg.color_by_threshold && thresholdColor(x.cfg.thresholds, v)) || ramp(stops, hi === lo ? 0.5 : (v - lo) / (hi - lo));
  return { color, lo, hi, stops };
}
const scaleBar = (x, hs, y) => {
  const { W, th, fmt } = x;
  const w = Math.min(160, W * 0.5), x0 = (W - w) / 2;
  if (!Number.isFinite(hs.lo)) return '';
  let out = `<linearGradient id="hm">${hs.stops.map((c, i) => `<stop offset="${i / (hs.stops.length - 1)}" stop-color="${esc(c)}"/>`).join('')}</linearGradient>`;
  out += rect(x0, y, w, 7, 'url(#hm)', 3.5);
  return out + svgText(x0 - 6, y + 7, fmt(hs.lo, x.series[0]), th.muted, 10, 'end') + svgText(x0 + w + 6, y + 7, fmt(hs.hi, x.series[0]), th.muted, 10, 'start');
};
const heatCells = (x, period) => {
  const s = x.series.find((q) => !q.hidden) || x.series[0];
  if (s.grouped) return { s, cells: s.points };
  const fn = s.cfg.aggregate || x.cfg.aggregate;
  return { s, cells: bucketize(s.points, period, !fn || fn === 'auto' ? (isCounter(s.state) ? 'delta' : 'mean') : fn, x.view[0], x.view[1]) };
};

function drawHeatmap(x) {
  const { W, H, th, fmt, locale } = x;
  const { s, cells } = heatCells(x, 'hour');
  const days = [];
  for (let d = floorTo(x.view[0], 'day'); d < x.view[1]; d = nextOf(d, 'day')) days.push(d);
  const hs = heatSetup(x, cells);
  const pl = 22, pb = 36, cw = (W - pl) / days.length, ch = (H - pb) / 24;
  let out = '';
  const items = [];
  for (const c of cells) {
    if (!isNum(c.v)) continue;
    const d = days.indexOf(floorTo(c.t, 'day'));
    if (d < 0) continue;
    const hour = new Date(c.t).getHours();
    out += `<rect class="slice" data-i="${items.length}" x="${f1(pl + d * cw + 0.5)}" y="${f1(hour * ch + 0.5)}" width="${f1(Math.max(1, cw - 1))}" height="${f1(Math.max(1, ch - 1))}" rx="2" fill="${hs.color(c.v)}"/>`;
    items.push({ title: new Date(c.t).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), rows: [[hs.color(c.v), fmt(c.v, s), s.name]] });
  }
  for (let h = 0; h < 24; h += 3) out += svgText(pl - 4, h * ch + ch / 2 + 4, String(h).padStart(2, '0'), th.muted, 9, 'end');
  const every = Math.ceil(days.length / Math.max(1, Math.floor(W / 42)));
  days.forEach((d, i) => { if (i % every === 0) out += svgText(pl + i * cw + cw / 2, H - pb + 12, String(new Date(d).getDate()), th.muted, 9); });
  return { svg: out + scaleBar(x, hs, H - 12), hover: { type: 'item', items } };
}

function drawCalendar(x) {
  const { W, H, th, fmt, locale } = x;
  const { s, cells } = heatCells(x, 'day');
  const hs = heatSetup(x, cells);
  const first = floorTo(x.view[0], 'week');
  const weeks = Math.max(1, Math.round((floorTo(x.view[1] - 1, 'week') - first) / (7 * DAY)) + 1);
  const size = Math.max(3, Math.min((W - 24) / weeks, (H - 34) / 7));
  const x0 = 22 + Math.max(0, (W - 24 - size * weeks) / 2);
  let out = '', month = -1;
  const items = [];
  for (const c of cells) {
    if (!isNum(c.v)) continue;
    const d = new Date(c.t), w = Math.round((floorTo(c.t, 'week') - first) / (7 * DAY)), wd = (d.getDay() + 6) % 7;
    out += `<rect class="slice" data-i="${items.length}" x="${f1(x0 + w * size + 1)}" y="${f1(14 + wd * size + 1)}" width="${f1(size - 2)}" height="${f1(size - 2)}" rx="${f1(size / 5)}" fill="${hs.color(c.v)}"/>`;
    if (size > 22) out += svgText(x0 + w * size + size / 2, 14 + wd * size + size / 2 + 4, String(d.getDate()), '#fff', 10);
    if (d.getMonth() !== month) { month = d.getMonth(); out += svgText(x0 + w * size, 9, d.toLocaleDateString(locale, { month: 'short' }), th.muted, 9, 'start'); }
    items.push({ title: d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }), rows: [[hs.color(c.v), fmt(c.v, s), s.name]] });
  }
  [0, '', 2, '', 4, '', 6].map((d) => (d === '' ? '' : new Date(2024, 0, 1 + d).toLocaleDateString(locale, { weekday: 'narrow' }))).forEach((t, i) => { if (t) out += svgText(x0 - 6, 14 + i * size + size / 2 + 3, t, th.muted, 9, 'end'); });
  return { svg: out + scaleBar(x, hs, H - 12), hover: { type: 'item', items } };
}

function drawClock(x) {
  const { W, H, th, fmt } = x;
  const { s, cells } = heatCells(x, 'hour');
  const acc = Array.from({ length: 24 }, () => []);
  cells.forEach((c) => { if (isNum(c.v)) acc[new Date(c.t).getHours()].push(c.v); });
  const hours = acc.map((a) => ({ v: a.length ? a.reduce((p, q) => p + q, 0) / a.length : null }));
  const hs = heatSetup(x, hours);
  const cx = W / 2, cy = (H - 16) / 2, R = Math.min(W, H - 16) / 2 - 14, r0 = R * 0.34;
  const top = Math.max(...hours.map((h) => h.v ?? 0), 1e-9), bottom = Math.min(0, ...hours.map((h) => h.v ?? 0));
  let out = '';
  const items = [];
  hours.forEach((h, i) => {
    const a = -Math.PI / 2 + (i / 24) * Math.PI * 2;
    out += `<path d="${arc(cx, cy, r0, R, a + 0.012, a + Math.PI / 12 - 0.012)}" fill="${th.grid}" opacity=".5"/>`;
    if (!isNum(h.v)) return;
    const r = r0 + (R - r0) * clamp((h.v - bottom) / (top - bottom || 1), 0.06, 1);
    out += `<path class="slice" data-i="${items.length}" d="${arc(cx, cy, r0, r, a + 0.012, a + Math.PI / 12 - 0.012)}" fill="${hs.color(h.v)}"/>`;
    items.push({ title: `${String(i).padStart(2, '0')}:00 – ${String((i + 1) % 24).padStart(2, '0')}:00`, rows: [[hs.color(h.v), fmt(h.v, s), `${x.L.avg}`]] });
  });
  for (const h of [0, 6, 12, 18]) {
    const p = polar(cx, cy, R + 9, -Math.PI / 2 + (h / 24) * Math.PI * 2);
    out += svgText(p[0], p[1] + 4, String(h).padStart(2, '0'), th.muted, 10);
  }
  const nowA = -Math.PI / 2 + ((new Date().getHours() + new Date().getMinutes() / 60) / 24) * Math.PI * 2;
  const n = polar(cx, cy, r0 - 5, nowA);
  out += `<line x1="${cx}" y1="${cy}" x2="${f1(n[0])}" y2="${f1(n[1])}" stroke="${th.text}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="3.5" fill="${th.text}"/>`;
  return { svg: out + scaleBar(x, hs, H - 10), hover: { type: 'item', items } };
}

/* ----- tidslinje för tillstånd ----- */
function drawTimeline(x) {
  const { cfg, series, W, H, th, locale, view } = x;
  const vis = series.filter((s) => !s.hidden);
  const [t0, t1] = view;
  const pb = 20, row = (H - pb) / vis.length, bh = Math.max(8, Math.min(28, row - 18));
  const X = (t) => clamp(((t - t0) / (t1 - t0)) * W, 0, W);
  const fixed = { on: '#22c55e', off: th.grid, home: '#22c55e', not_home: '#64748b', open: '#f59e0b', closed: '#334155', unavailable: '#7f1d1d', unknown: '#57534e', ...(cfg.state_colors || {}) };
  const seen = [];
  const colorOf = (raw) => {
    if (fixed[raw]) return fixed[raw];
    const n = toNum(raw);
    if (n !== null && cfg.thresholds?.length) return thresholdColor(cfg.thresholds, n) || th.grid;
    if (!seen.includes(raw)) seen.push(raw);
    return x.palette[seen.indexOf(raw) % x.palette.length];
  };
  let out = '';
  const items = [];
  vis.forEach((s, k) => {
    const y = k * row + (row - bh - 14) / 2;
    out += svgText(0, y + 10, s.name, th.muted, 11, 'start');
    const blocks = [];
    for (const p of s.points) {
      const raw = String(p.raw ?? p.v);
      if (!blocks.length || blocks[blocks.length - 1].raw !== raw) blocks.push({ raw, t: p.t });
    }
    blocks.forEach((b, i) => {
      const a = Math.max(b.t, t0), e = Math.min(blocks[i + 1]?.t ?? Date.now(), t1);
      if (e <= a) return;
      const w = Math.max(0.8, X(e) - X(a)), c = esc(colorOf(b.raw));
      out += `<rect class="slice" data-i="${items.length}" x="${f1(X(a))}" y="${f1(y + 14)}" width="${f1(w)}" height="${bh}" rx="2" fill="${c}"/>`;
      if (w > b.raw.length * 7 + 8) out += `<g pointer-events="none">${svgText(X(a) + w / 2, y + 14 + bh / 2 + 4, b.raw, '#fff', 10)}</g>`;
      const mins = Math.round((e - a) / MIN);
      const time = (t) => new Date(t).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
      items.push({ title: s.name, rows: [[c, b.raw, `${time(a)}–${time(e)} (${mins >= 60 ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60} min)`]] });
    });
  });
  for (const k of timeTicks(t0, t1, W, locale)) out += svgText(clamp(X(k.t), 18, W - 18), H - 4, k.label, th.muted);
  return { svg: out, hover: { type: 'item', items } };
}

/* ----- histogram och samband ----- */
function drawHistogram(x) {
  const { cfg, series, W, H, th, fmt } = x;
  const vis = series.filter((s) => !s.hidden);
  const all = vis.flatMap((s) => s.points.map((p) => p.v)).filter(isNum);
  if (!all.length) return { svg: svgText(W / 2, H / 2, x.L.nodata, th.muted, 13) };
  const lo = Math.min(...all), hi = Math.max(...all), n = cfg.bins || 20, step = (hi - lo) / n || 1;
  const counts = vis.map((s) => { const c = new Array(n).fill(0); s.points.forEach((p) => { if (isNum(p.v)) c[Math.min(n - 1, Math.floor((p.v - lo) / step))]++; }); return c; });
  const top = Math.max(...counts.flat(), 1);
  const pl = 34, pb = 20, iw = W - pl - 4, ih = H - pb - 6, slot = iw / n;
  let out = '';
  const items = [];
  for (const v of niceTicks(0, top, 4)) {
    if (v > top) continue;
    const y = 6 + ih - (v / top) * ih;
    out += `<line x1="${pl}" x2="${W - 4}" y1="${f1(y)}" y2="${f1(y)}" stroke="${th.grid}"/>` + svgText(pl - 5, y + 4, String(v), th.muted, 10, 'end');
  }
  vis.forEach((s, k) => counts[k].forEach((c, i) => {
    if (!c) return;
    const bw = (slot - 2) / vis.length, h = (c / top) * ih;
    out += rect(pl + i * slot + 1 + k * bw, 6 + ih - h, bw, h, s.color, 3, `class="grow slice" data-i="${items.length}"`);
    items.push({ title: `${fmt(lo + i * step, s)} – ${fmt(lo + (i + 1) * step, s)}`, rows: [[s.color, `${c}`, x.L.count]] });
  }));
  for (let i = 0; i <= 4; i++) out += svgText(clamp(pl + (iw * i) / 4, pl + 12, W - 18), H - 5, fmt(lo + ((hi - lo) * i) / 4, vis[0], true), th.muted, 10);
  return { svg: out, hover: { type: 'item', items } };
}

function drawXY(x) {
  const { series, W, H, th, fmt, view, locale } = x;
  const vis = series.filter((s) => !s.hidden);
  if (vis.length < 2) return { svg: svgText(W / 2, H / 2, tr('Samband kräver 2 entiteter (X och Y)', x.lang), th.muted, 13) };
  const [a, b] = vis;
  const period = x.cfg.period && x.cfg.period !== 'auto' ? x.cfg.period : view[1] - view[0] <= 2 * DAY ? '15minute' : 'hour';
  const group = (s) => (s.grouped ? s.points : bucketize(s.points, period, 'mean', view[0], view[1]));
  const bm = new Map(group(b).map((p) => [p.t, p.v]));
  const pts = group(a).filter((p) => isNum(p.v) && isNum(bm.get(p.t))).map((p) => ({ x: p.v, y: bm.get(p.t), t: p.t }));
  if (pts.length < 2) return { svg: svgText(W / 2, H / 2, x.L.nodata, th.muted, 13) };
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const tx = niceTicks(Math.min(...xs), Math.max(...xs), 5), ty = niceTicks(Math.min(...ys), Math.max(...ys), 4);
  const pl = 44, pb = 32, iw = W - pl - 8, ih = H - pb - 16;
  const X = (v) => pl + ((v - tx[0]) / (tx[tx.length - 1] - tx[0])) * iw;
  const Y = (v) => 16 + ih - ((v - ty[0]) / (ty[ty.length - 1] - ty[0])) * ih;
  let out = '';
  const items = [];
  for (const v of ty) out += `<line x1="${pl}" x2="${W - 8}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${th.grid}"/>` + svgText(pl - 5, Y(v) + 4, fmt(v, null, true), th.muted, 10, 'end');
  for (const v of tx) out += svgText(X(v), H - 18, fmt(v, null, true), th.muted, 10);
  pts.forEach((p, i) => {
    const c = ramp([mix(a.color, '#000000', 0.35), a.color, b.color], i / (pts.length - 1));
    out += `<circle class="slice" data-i="${i}" cx="${f1(X(p.x))}" cy="${f1(Y(p.y))}" r="4" fill="${c}" opacity=".75"/>`;
    items.push({ title: new Date(p.t).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), rows: [[a.color, fmt(p.x, a), a.name], [b.color, fmt(p.y, b), b.name]] });
  });
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
  const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0);
  if (sxx && syy) {
    const k = sxy / sxx, x1 = Math.min(...xs), x2 = Math.max(...xs);
    out += `<line x1="${f1(X(x1))}" y1="${f1(Y(my + k * (x1 - mx)))}" x2="${f1(X(x2))}" y2="${f1(Y(my + k * (x2 - mx)))}" stroke="${th.text}" stroke-width="2" stroke-dasharray="6 4" opacity=".7"/>`;
    out += svgText(W - 8, 11, `r = ${(sxy / Math.sqrt(sxx * syy)).toFixed(2)}`, th.text, 11, 'end', 700);
  }
  out += svgText(pl + iw / 2, H - 4, `${a.name} (${a.unit}) →`, th.muted, 10) + svgText(pl, 11, `↑ ${b.name} (${b.unit})`, th.muted, 10, 'start');
  return { svg: out, hover: { type: 'item', items } };
}

const RENDER = {
  line: drawCartesian, area: drawCartesian, bar: drawCartesian, scatter: drawCartesian, candle: drawCartesian, sparkline: drawCartesian,
  gauge: drawGauge, rings: drawRings, tank: drawTank, pie: drawPie, donut: drawPie, rose: drawPie, ranking: drawRanking, radar: drawRadar,
  heatmap: drawHeatmap, calendar: drawCalendar, clock: drawClock, timeline: drawTimeline, histogram: drawHistogram, xy: drawXY,
};
/* ---------- levande diagram: ritas på canvas och animeras ---------- */
const LIQUIDS = {
  beer: ['Ljus öl', '#ffd75e', '#d98a0b', 22, 1], ale: ['Mörk öl', '#c9701c', '#6e2f08', 14, 0.8], stout: ['Stout', '#3a1d0e', '#120804', 6, 0.7],
  cider: ['Cider', '#ffe9a3', '#e0a92e', 24, 0.15], cola: ['Cola', '#6b2a12', '#240b04', 20, 0.25], juice: ['Juice', '#ffb52e', '#f26a0f', 0, 0],
  water: ['Vatten', '#a5e4ff', '#1583c9', 5, 0], soda: ['Läsk', '#c8ffb0', '#3fae4a', 24, 0.1], wine: ['Rödvin', '#a3123a', '#3d0416', 0, 0],
  milk: ['Mjölk', '#ffffff', '#ded9cc', 0, 0.12], coffee: ['Kaffe', '#8a5a34', '#2b1608', 0, 0.3],
};
const noise = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TAU = Math.PI * 2;
const linear = (g, x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
const radial = (g, x, y, r, stops) => { const l = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
const rgba = (c, a) => `rgba(${hexRgb(c).join(',')},${a})`;
const dot = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fillStyle = fill; g.fill(); };
const rr = (g, x, y, w, h, r) => {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath();
};

/* vätska med vågig yta och bubblor inom den aktuella klippningen */
/* procentreglage för rörelser: 100 = normalt */
const percent = (v, max = 500) => clamp(toNum(v) ?? 100, 0, max) / 100;

/* varvtal i varv/min: stilla vid lägsta värdet, annars rpm_min..rpm_max, med mjuk uppvarvning */
function spinStep(o, defaultMax) {
  const { cfg, s, f, dt } = o;
  const low = clamp(toNum(cfg.rpm_min) ?? 0, 0, 1500), high = clamp(toNum(cfg.rpm_max) ?? defaultMax, 0, 1500);
  const target = s.target <= 0.001 ? 0 : low + (high - low) * f;
  if (s.rpm === undefined || o.still) s.rpm = target;
  else s.rpm += (target - s.rpm) * Math.min(1, o.realDt * 2.2 * percent(cfg.anim_response));
  const step = (s.rpm / 60) * TAU * dt * (cfg.spin_reverse ? -1 : 1);
  s.angle = ((s.angle || 0) + step) % TAU;
  return step;
}

/* ritar den roterande delen; vid hög fart läggs svagare kopior bakåt (rörelseoskärpa) */
function spun(g, angle, step, paint) {
  const span = Math.sign(step) * Math.min(2.1, Math.abs(step));
  const copies = Math.abs(step) > 0.16 ? Math.min(14, Math.ceil(Math.abs(span) / 0.11)) : 0;
  for (let i = copies; i > 0; i--) { g.save(); g.globalAlpha *= 1.7 / (copies + 2); paint(angle - (span * i) / copies); g.restore(); }
  g.save(); g.globalAlpha *= copies ? 0.6 : 1; paint(angle); g.restore();
}

function liquid(g, s, x0, x1, bottom, surface, [, light, dark, fizz], t, amp) {
  const w = x1 - x0;
  amp *= s.strength ?? 1;
  const wave = (x) => surface + Math.sin(x / w * 7 + t * 2.6) * amp + Math.sin(x / w * 13 - t * 3.7) * amp * 0.45;
  g.beginPath(); g.moveTo(x0, bottom);
  for (let i = 0; i <= 28; i++) { const x = x0 + (w * i) / 28; g.lineTo(x, wave(x)); }
  g.lineTo(x1, bottom); g.closePath();
  g.fillStyle = linear(g, 0, surface, 0, bottom, [[0, light], [1, dark]]);
  g.fill();
  g.fillStyle = linear(g, x0, 0, x1, 0, [[0, 'rgba(0,0,0,.28)'], [0.28, 'rgba(255,255,255,.16)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.32)']]);
  g.fill();
  const depth = bottom - surface;
  if (depth > 4) {
    for (let i = 0; i < Math.round(fizz * 2 * (s.bubbles ?? 1)); i++) {
      const speed = 0.12 + noise(i + 1) * 0.28;
      const p = (t * speed * (140 / Math.max(60, depth)) + noise(i + 2)) % 1;
      const x = x0 + w * (0.1 + noise(i % 9 + 3) * 0.8) + Math.sin(t * 3 + i) * 1.6;
      const r = (0.6 + noise(i + 4) * 1.8) * (0.55 + p * 0.65);
      const y = bottom - p * depth;
      dot(g, x, y, r, 'rgba(255,255,255,.38)');
      dot(g, x - r * 0.3, y - r * 0.3, r * 0.35, 'rgba(255,255,255,.9)');
    }
  }
  return wave;
}

function drawGlass(g, w, h, o) {
  const { f, t, s } = o;
  const kind = LIQUIDS[o.cfg.liquid] || LIQUIDS.beer;
  const gw = Math.min(w * 0.66, h * 0.58), gh = h * 0.9, cx = w / 2, top = h * 0.07, base = top + gh;
  const half = (y) => { const p = (y - top) / gh; return (gw / 2) * (1 - 0.24 * p + 0.04 * Math.sin(Math.min(1, p * 2.4) * Math.PI)); };
  const shape = (inset = 0) => {
    g.beginPath(); g.moveTo(cx - half(top) + inset, top);
    for (let i = 1; i <= 20; i++) { const y = top + (gh * i) / 20; g.lineTo(cx - half(y) + inset, Math.min(y, base - inset)); }
    g.quadraticCurveTo(cx, base + gw * 0.07 - inset, cx + half(base) - inset, base - inset);
    for (let i = 19; i >= 0; i--) { const y = top + (gh * i) / 20; g.lineTo(cx + half(y) - inset, Math.min(y, base - inset)); }
    g.closePath();
  };
  g.fillStyle = radial(g, cx, base + 6, gw * 0.62, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]);
  g.save(); g.translate(0, (base + 6) * 0.8); g.scale(1, 0.2); g.translate(0, 0); g.fillRect(cx - gw, 0, gw * 2, (base + 6) * 2); g.restore();
  shape(); g.fillStyle = 'rgba(190,220,255,.07)'; g.fill();
  const floor = base - gh * 0.075;
  const surface = floor - f * (gh * 0.8);
  g.save(); shape(4); g.clip();
  if (f > 0.005) {
    const wave = liquid(g, s, cx - gw / 2, cx + gw / 2, floor + 3, surface, kind, t, 1.4 + s.slosh * 9);
    const foam = kind[4] * Math.min(gh * 0.1, 4 + f * gh);
    if (foam > 1) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) { const x = cx - gw / 2 + (gw * i) / 24; g.lineTo(x, wave(x) - foam * (0.75 + 0.25 * Math.sin(i * 1.7 + t))); }
      for (let i = 24; i >= 0; i--) { const x = cx - gw / 2 + (gw * i) / 24; g.lineTo(x, wave(x) + 2); }
      g.closePath();
      g.fillStyle = linear(g, 0, surface - foam, 0, surface, [[0, '#fffdf4'], [1, kind === LIQUIDS.cola ? '#c9a37a' : '#f3dfae']]);
      g.fill();
      for (let i = 0; i < 70; i++) {
        const x = cx - gw / 2 + gw * noise(i + 20);
        const y = wave(x) - foam * noise(i + 50) + Math.sin(t * 1.5 + i) * 0.7;
        const r = (1 + noise(i + 80) * 3.2) * Math.min(1, foam / 12);
        dot(g, x, y, r, i % 3 ? 'rgba(255,255,250,.75)' : 'rgba(214,180,110,.28)');
      }
    }
  }
  g.restore();
  /* kondens, reflexer och glaskant */
  g.save(); shape(2); g.clip();
  for (let i = 0; i < 46; i++) {
    let y = top + gh * (0.2 + noise(i + 7) * 0.75);
    if (i < 3) y = top + gh * (0.2 + ((t * 0.03 * (1 + i) + noise(i)) % 1) * 0.75);
    const x = cx + (noise(i + 9) - 0.5) * 1.9 * half(y), r = 0.7 + noise(i + 11) * 1.9;
    if (y > surface && f > 0.05) { dot(g, x, y, r, 'rgba(255,255,255,.2)'); dot(g, x - r * 0.3, y - r * 0.35, r * 0.4, 'rgba(255,255,255,.75)'); }
  }
  g.fillStyle = linear(g, cx - gw / 2, 0, cx + gw / 2, 0, [[0.05, 'rgba(255,255,255,0)'], [0.14, 'rgba(255,255,255,.34)'], [0.24, 'rgba(255,255,255,0)'], [0.78, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,.18)'], [0.9, 'rgba(255,255,255,0)']]);
  g.fillRect(cx - gw, top, gw * 2, gh);
  g.restore();
  g.fillStyle = linear(g, 0, floor, 0, base + 6, [[0, 'rgba(255,255,255,.05)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(160,200,255,.12)']]);
  g.beginPath(); g.moveTo(cx - half(floor) + 4, floor + 3); g.lineTo(cx + half(floor) - 4, floor + 3); g.lineTo(cx + half(base) - 4, base - 3);
  g.quadraticCurveTo(cx, base + gw * 0.07 - 5, cx - half(base) + 4, base - 3); g.fill();
  shape(); g.strokeStyle = 'rgba(200,225,255,.6)'; g.lineWidth = 2; g.stroke();
  g.beginPath(); g.ellipse(cx, top, half(top), gw * 0.045, 0, 0, TAU); g.strokeStyle = 'rgba(235,245,255,.75)'; g.stroke();
}

function drawThermometer(g, w, h, o) {
  const { f, t, value, min, max, th } = o;
  const tw = Math.max(14, Math.min(w * 0.13, h * 0.1)), bulb = tw * 1.15, cx = w / 2, top = h * 0.06, by = h - bulb - h * 0.04;
  const low = by - bulb * 1.15, high = top + tw;
  const color = o.color || (value <= 0 ? '#38bdf8' : '#ef2b2d');
  const glass = (grow) => { g.beginPath(); g.arc(cx, top + tw / 2, tw / 2 + grow, Math.PI, 0); const a = Math.asin(Math.min(0.99, (tw / 2 + grow) / (bulb + grow))); g.arc(cx, by, bulb + grow, -Math.PI / 2 + a, Math.PI * 1.5 - a); g.closePath(); };
  g.fillStyle = linear(g, cx - tw * 3, 0, cx + tw * 3, 0, [[0, '#6b4524'], [0.5, '#b98552'], [1, '#6b4524']]);
  rr(g, cx - tw * 2.6, 2, tw * 5.2, h - 4, tw); g.fill();
  rr(g, cx - tw * 2.2, 8, tw * 4.4, h - 16, tw * 0.8); g.fillStyle = '#f6f0e2'; g.fill();
  glass(3); g.fillStyle = 'rgba(120,150,180,.35)'; g.fill();
  glass(0); g.fillStyle = '#eef6fb'; g.fill();
  const y = low - f * (low - high);
  dot(g, cx, by, bulb - 3, radial(g, cx - bulb * 0.3, by - bulb * 0.3, bulb * 1.5, [[0, mix(color, '#ffffff', 0.55)], [0.5, color], [1, mix(color, '#000000', 0.4)]]));
  g.fillStyle = linear(g, cx - tw * 0.25, 0, cx + tw * 0.25, 0, [[0, mix(color, '#000000', 0.25)], [0.4, mix(color, '#ffffff', 0.3)], [1, mix(color, '#000000', 0.2)]]);
  rr(g, cx - tw * 0.24, y + Math.sin(t * 2) * 0.5, tw * 0.48, by - y, tw * 0.22); g.fill();
  const ticks = niceTicks(min, max, 7).filter((v) => v >= min && v <= max);
  g.fillStyle = '#3b3226'; g.font = `600 ${Math.max(9, tw * 0.55)}px sans-serif`; g.textBaseline = 'middle';
  ticks.forEach((v, i) => {
    const ty = low - ((v - min) / (max - min)) * (low - high);
    g.textAlign = 'right'; g.fillText(String(v), cx - tw * 0.95, ty);
    g.fillRect(cx - tw * 0.82, ty - 0.7, tw * 0.3, 1.4); g.fillRect(cx + tw * 0.52, ty - 0.7, tw * 0.3, 1.4);
    const next = ticks[i + 1];
    if (next !== undefined) for (let k = 1; k < 5; k++) g.fillRect(cx + tw * 0.52, ty - ((next - v) / (max - min)) * (low - high) * (k / 5) - 0.4, tw * 0.17, 0.8);
  });
  g.textAlign = 'left'; g.fillText(o.unit, cx + tw * 0.95, high);
  g.fillStyle = 'rgba(255,255,255,.65)'; rr(g, cx - tw * 0.36, high - 4, tw * 0.13, low - high + 4, 3); g.fill();
  g.beginPath(); g.ellipse(cx - bulb * 0.42, by - bulb * 0.4, bulb * 0.16, bulb * 0.28, 0.7, 0, TAU); g.fill();
  /* snö när det är minus, värmedaller när det är hett */
  if (/°|^C$|^F$/.test(o.unit)) {
    const cold = o.unit.includes('F') ? 32 : 0, hot = o.unit.includes('F') ? 77 : 25;
    if (value <= cold) for (let i = 0; i < 40; i++) dot(g, noise(i) * w + Math.sin(t + i) * 6, ((t * (12 + noise(i + 1) * 22) + noise(i + 2) * h) % h), 1 + noise(i + 3) * 2, rgba(th.dark ? '#ffffff' : '#7dd3fc', 0.75));
    if (value >= hot) for (let i = 0; i < 18; i++) { const p = (t * 0.25 + noise(i)) % 1; dot(g, noise(i + 5) * w + Math.sin(t * 3 + i) * 5, h - p * h, 2 + noise(i + 6) * 4, `rgba(255,150,50,${0.35 * (1 - p)})`); }
  }
}

function leaf(g, x, y, size, angle, hue, light) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(size * 0.35, -size * 0.55, size * 0.9, -size * 0.4, size * 1.25, 0); g.bezierCurveTo(size * 0.9, size * 0.4, size * 0.35, size * 0.55, 0, 0);
  g.fillStyle = linear(g, 0, -size * 0.4, size, size * 0.4, [[0, `hsl(${hue},55%,${light + 12}%)`], [1, `hsl(${hue + 8},62%,${light - 10}%)`]]);
  g.fill();
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(size * 0.6, -size * 0.05, size * 1.15, 0); g.strokeStyle = 'rgba(235,255,200,.35)'; g.lineWidth = 0.9; g.stroke();
  g.restore();
}

function drawBranch(g, w, h, o) {
  const { f, t, s } = o;
  const bark = linear(g, 0, 0, w * 0.1, h, [[0, '#6f4a2d'], [1, '#3d2616']]);
  const trunk = Math.max(14, w * 0.09);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(trunk * 0.9, 0); g.bezierCurveTo(trunk * 0.6, h * 0.4, trunk * 0.9, h * 0.7, trunk * 1.5, h); g.lineTo(0, h); g.fillStyle = bark; g.fill();
  for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(noise(i) * trunk * 0.7, noise(i + 1) * h, 1.5, 8 + noise(i + 2) * 18); }
  const n = 14, len = (w * 0.84 - trunk * 0.6) / n;
  const points = [[trunk * 0.6, h * 0.24]];
  let angle = -0.22;
  for (let i = 0; i < n; i++) {
    angle += (f * 1.55 * (0.35 + i / n) / n) * 1.25 + Math.sin(t * 1.3 - i * 0.25) * 0.0045 * (i / n) * (1 + s.slosh * 14) * s.strength;
    const p = points[i];
    points.push([p[0] + Math.cos(angle) * len, Math.min(h - 8, p[1] + Math.sin(angle) * len)]);
  }
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.beginPath(); g.moveTo(...points[i]); g.lineTo(...points[i + 1]);
    g.strokeStyle = '#4b301c'; g.lineWidth = Math.max(2, trunk * 0.72 * (1 - i / n) + 2); g.stroke();
    g.strokeStyle = 'rgba(190,140,95,.35)'; g.lineWidth = Math.max(0.8, g.lineWidth * 0.25); g.stroke();
  }
  const size = Math.min(w, h * 1.4) * 0.058;
  for (let i = 2; i <= n; i++) {
    const [x, y] = points[i];
    for (let k = 0; k < 4; k++) {
      const id = i * 7 + k;
      const sway = Math.sin(t * (1.6 + noise(id)) + id) * 0.12 * s.strength;
      leaf(g, x + (noise(id) - 0.5) * len, y + (k % 2 ? 2 : -2), size * (0.75 + noise(id + 1) * 0.6), (k % 2 ? 1 : -1) * (0.5 + noise(id + 2)) + f * 0.7 + sway, 92 + noise(id + 3) * 30, 30 + noise(id + 4) * 14);
    }
    if (i > 4 && i % 2 === 0) {
      const r = size * (0.2 + f * 0.62), drop = size * 0.7 + r + noise(i) * size, sx = x + Math.sin(t * 1.7 + i) * (1.5 + s.slosh * 10) * s.strength;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y + drop * 0.5, sx, y + drop - r); g.strokeStyle = '#4b301c'; g.lineWidth = 1.4; g.stroke();
      dot(g, sx, y + drop, r, radial(g, sx - r * 0.35, y + drop - r * 0.35, r * 1.6, [[0, '#ffb4a0'], [0.4, '#e0301e'], [1, '#7d0f0a']]));
    }
  }
  for (let i = 0; i < 3; i++) { const p = (t * 0.07 + noise(i + 40)) % 1; leaf(g, w * (0.3 + noise(i + 41) * 0.5) + Math.sin(t * 2 + i * 3) * 16, h * 0.3 + p * h * 0.7, size * 0.7, t * (1 + i) * 0.8, 70 + i * 14, 40); }
}

function drawBattery(g, w, h, o) {
  const { f, t, s, th } = o;
  const bw = Math.min(w * 0.55, h * 0.5), bh = h * 0.86, x = (w - bw) / 2, y = h * 0.1;
  const color = o.color || (f < 0.2 ? '#ef4444' : f < 0.45 ? '#f59e0b' : '#22c55e');
  g.fillStyle = linear(g, x, 0, x + bw, 0, [[0, '#6b7280'], [0.35, '#e5e7eb'], [1, '#4b5563']]);
  rr(g, x + bw * 0.32, y - h * 0.055, bw * 0.36, h * 0.07, 4); g.fill();
  rr(g, x, y, bw, bh, bw * 0.16); g.fill();
  rr(g, x + 6, y + 6, bw - 12, bh - 12, bw * 0.12); g.fillStyle = '#0b1018'; g.fill();
  g.save(); g.clip();
  if (f > 0.005) liquid(g, s, x + 6, x + bw - 6, y + bh - 6, y + bh - 6 - f * (bh - 12), ['', mix(color, '#ffffff', 0.35), mix(color, '#000000', 0.35), 14], t, 1.2 + s.slosh * 8);
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, x + 12, y + 12, bw * 0.14, bh - 24, 6); g.fill();
  if (s.rising) {
    g.save(); g.translate(w / 2, y + bh / 2); g.scale(bw / 90, bw / 90);
    g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 5); g.beginPath(); g.moveTo(6, -30); g.lineTo(-16, 6); g.lineTo(-2, 6); g.lineTo(-8, 30); g.lineTo(18, -8); g.lineTo(3, -8); g.closePath();
    g.fillStyle = '#fff8b0'; g.shadowColor = '#fde047'; g.shadowBlur = 14; g.fill(); g.restore();
  }
  g.strokeStyle = th.dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; rr(g, x, y, bw, bh, bw * 0.16); g.stroke();
}

function drawPlant(g, w, h, o) {
  const { f, t, s } = o;
  const cx = w / 2, pw = Math.min(w * 0.5, h * 0.42), ph = h * 0.22, soil = h - ph - 4;
  const height = (soil - h * 0.1) * (0.2 + f * 0.8), droop = Math.max(0, 0.35 - f) * 2.4;
  const size = Math.min(pw * 0.34, h * 0.09);
  const at = (p) => [cx + Math.sin(p * 2.6 + t * 0.9) * pw * 0.07 * p * s.strength + droop * pw * 0.55 * p * p, soil - height * p + droop * height * 0.45 * p * p * p];
  g.beginPath(); g.moveTo(cx, soil);
  for (let i = 1; i <= 20; i++) g.lineTo(...at(i / 20));
  g.strokeStyle = f < 0.2 ? '#8a7a35' : '#3f7d2c'; g.lineWidth = Math.max(3, pw * 0.04); g.lineCap = 'round'; g.stroke();
  const leaves = 3 + Math.round(f * 9);
  for (let i = 0; i < leaves; i++) {
    const [x, y] = at((i + 1) / (leaves + 1)), side = i % 2 ? 1 : -1;
    leaf(g, x, y, size * (1.25 - (i / leaves) * 0.55), (side > 0 ? -0.45 : Math.PI + 0.45) + side * droop * 1.1 + Math.sin(t * 1.4 + i) * 0.07 * s.strength, f < 0.2 ? 52 : 105, f < 0.2 ? 40 : 34);
  }
  const [tx, ty] = at(1), bloom = clamp((f - 0.6) / 0.4, 0, 1);
  if (bloom > 0) {
    for (let i = 0; i < 9; i++) leafPetal(g, tx, ty, size * (0.4 + bloom * 0.65), (i / 9) * TAU + Math.sin(t) * 0.05);
    dot(g, tx, ty, size * 0.28 * (0.5 + bloom), radial(g, tx - 2, ty - 2, size * 0.5, [[0, '#fff3a0'], [1, '#d98b00']]));
  } else leaf(g, tx, ty, size * 0.6, -Math.PI / 2 + droop * 2, 100, 40);
  g.beginPath(); g.ellipse(cx, soil, pw * 0.48, ph * 0.14, 0, 0, TAU); g.fillStyle = f < 0.25 ? '#a07c52' : '#3b2616'; g.fill();
  g.beginPath(); g.moveTo(cx - pw / 2, soil); g.lineTo(cx - pw * 0.37, h - 5); g.quadraticCurveTo(cx, h + 2, cx + pw * 0.37, h - 5); g.lineTo(cx + pw / 2, soil); g.quadraticCurveTo(cx, soil + ph * 0.3, cx - pw / 2, soil);
  g.fillStyle = linear(g, cx - pw / 2, 0, cx + pw / 2, 0, [[0, '#8f3f22'], [0.3, '#e07a4c'], [1, '#6e2d17']]); g.fill();
  rr(g, cx - pw * 0.54, soil - 2, pw * 1.08, ph * 0.22, 4); g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1;
  if (s.rising) for (let i = 0; i < 8; i++) { const p = (t * 0.7 + noise(i)) % 1; dot(g, cx + (noise(i + 2) - 0.5) * pw, p * soil, 2.4, 'rgba(96,190,255,.85)'); }
}
function leafPetal(g, x, y, size, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.ellipse(size * 0.62, 0, size * 0.62, size * 0.26, 0, 0, TAU);
  g.fillStyle = linear(g, 0, 0, size * 1.2, 0, [[0, '#d6246e'], [1, '#ffb3d1']]); g.fill();
  g.restore();
}

function drawBulb(g, w, h, o) {
  const { f, t, th } = o;
  const r = Math.min(w * 0.3, h * 0.3), cx = w / 2, cy = h * 0.4, color = o.color || '#ffc53d';
  const flicker = f * (1 + Math.sin(t * 23) * 0.012 + Math.sin(t * 7.3) * 0.012);
  g.fillStyle = radial(g, cx, cy, r * (1.3 + flicker * 1.5), [[0, rgba(color, 0.75 * flicker)], [0.45, rgba(color, 0.25 * flicker)], [1, rgba(color, 0)]]);
  g.fillRect(0, 0, w, h);
  g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.25); g.bezierCurveTo(cx + r * 0.45, cy + r, cx + r * 0.42, cy + r * 1.1, cx + r * 0.42, cy + r * 1.4); g.lineTo(cx - r * 0.42, cy + r * 1.4); g.bezierCurveTo(cx - r * 0.42, cy + r * 1.1, cx - r * 0.45, cy + r, cx + r * Math.cos(Math.PI * 0.75), cy + r * Math.sin(Math.PI * 0.75));
  g.fillStyle = radial(g, cx, cy, r * 1.1, [[0, f > 0.02 ? mix(color, '#ffffff', 0.85 * f) : 'rgba(255,255,255,.1)'], [1, rgba(color, 0.08 + flicker * 0.6)]]); g.fill();
  g.strokeStyle = th.dark ? 'rgba(255,255,255,.55)' : 'rgba(60,70,90,.5)'; g.lineWidth = 1.8; g.stroke();
  g.beginPath(); g.moveTo(cx - r * 0.2, cy + r * 1.35); g.lineTo(cx - r * 0.3, cy);
  for (let i = 0; i <= 8; i++) g.lineTo(cx - r * 0.3 + (r * 0.6 * i) / 8, cy + (i % 2 ? -r * 0.13 : 0));
  g.lineTo(cx + r * 0.2, cy + r * 1.35);
  g.save(); g.strokeStyle = f > 0.02 ? mix('#9a5b2a', '#fffbe0', f) : '#8a8f99'; g.shadowColor = color; g.shadowBlur = 22 * flicker; g.stroke(); g.restore();
  g.fillStyle = linear(g, cx - r * 0.45, 0, cx + r * 0.45, 0, [[0, '#5b6270'], [0.35, '#d9dde4'], [1, '#4a505c']]);
  rr(g, cx - r * 0.46, cy + r * 1.38, r * 0.92, r * 0.6, 5); g.fill();
  g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 1; i < 4; i++) g.fillRect(cx - r * 0.46, cy + r * 1.38 + i * r * 0.15, r * 0.92, 2);
  g.beginPath(); g.ellipse(cx - r * 0.45, cy - r * 0.45, r * 0.13, r * 0.27, 0.75, 0, TAU); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
}

function drawWindmill(g, w, h, o) {
  const { f, t, s, th, dt } = o;
  const step = spinStep(o, 62);
  g.fillStyle = linear(g, 0, 0, 0, h, th.dark ? [[0, '#0f2545'], [1, '#3c6b8f']] : [[0, '#7cc4f5'], [1, '#e3f4ff']]);
  rr(g, 2, 0, w - 4, h, 12); g.fill();
  g.save(); g.clip();
  s.drift = (s.drift || 0) + dt * (4 + f * 70);
  for (let i = 0; i < 4; i++) {
    const x = ((noise(i) * w + s.drift * (0.5 + noise(i + 1))) % (w + 120)) - 60, y = h * (0.12 + noise(i + 2) * 0.3);
    for (let k = 0; k < 4; k++) dot(g, x + k * 14, y + (k % 2 ? -6 : 0), 12 + noise(k + i) * 8, 'rgba(255,255,255,.2)');
  }
  g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.3, h * 0.72, w * 0.65, h * 0.86); g.quadraticCurveTo(w * 0.85, h * 0.92, w, h * 0.8); g.lineTo(w, h); g.fillStyle = linear(g, 0, h * 0.75, 0, h, [[0, '#4f9a4a'], [1, '#23521f']]); g.fill();
  const cx = w / 2, cy = h * 0.4, R = Math.min(w * 0.42, h * 0.34);
  g.beginPath(); g.moveTo(cx - 3, cy); g.lineTo(cx + 3, cy); g.lineTo(cx + 8, h * 0.85); g.lineTo(cx - 8, h * 0.85); g.fillStyle = linear(g, cx - 8, 0, cx + 8, 0, [[0, '#c3cad3'], [0.4, '#ffffff'], [1, '#9aa3ae']]); g.fill();
  spun(g, s.angle, step, (a) => { for (let i = 0; i < 3; i++) {
    g.save(); g.translate(cx, cy); g.rotate(a + (i * TAU) / 3);
    g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(R * 0.25, -R * 0.14, R * 0.6, -R * 0.06, R, -1); g.lineTo(R, 1.5); g.bezierCurveTo(R * 0.6, R * 0.02, R * 0.3, R * 0.03, 0, 4);
    g.fillStyle = linear(g, 0, -R * 0.1, 0, R * 0.05, [[0, '#ffffff'], [1, '#b8c0cb']]); g.fill(); g.restore();
  } });
  dot(g, cx, cy, 6, '#e8ecf1'); dot(g, cx, cy, 2.5, '#7a828d');
  g.restore();
}

/* ----- egen bild (uppladdad eller skapad med Gemini) ----- */
const imageCache = new Map();
/* gör enfärgad bakgrund genomskinlig: färgen läses av i hörnen */
function removeBackground(img, tolerance) {
  const cv = document.createElement('canvas');
  cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, cv.width, cv.height), d = data.data;
  const corners = [0, cv.width - 1, (cv.height - 1) * cv.width, cv.height * cv.width - 1].map((i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  const key = [0, 1, 2].map((k) => corners.map((c) => c[k]).sort((a, b) => a - b)[1]);
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - key[0], d[i + 1] - key[1], d[i + 2] - key[2]);
    if (dist < tolerance) d[i + 3] = 0;
    else if (dist < tolerance * 1.7) d[i + 3] = Math.round(d[i + 3] * ((dist - tolerance) / (tolerance * 0.7)));
  }
  g.putImageData(data, 0, 0);
  return cv;
}
function picture(src, key, tolerance, onload) {
  if (!src) return null;
  const id = `${src}|${key ? tolerance : ''}`;
  let entry = imageCache.get(id);
  if (!entry) {
    entry = { ready: null, waiting: new Set() };
    imageCache.set(id, entry);
    const img = new Image();
    img.onload = () => {
      let out = img;
      if (key) try { out = removeBackground(img, tolerance); } catch { /* främmande domän: visa som den är */ }
      entry.ready = out; entry.waiting.forEach((f) => f()); entry.waiting.clear();
    };
    img.onerror = () => { entry.failed = true; entry.waiting.forEach((f) => f()); };
    img.src = src;
  }
  if (!entry.ready && onload) entry.waiting.add(onload);
  return entry.ready;
}
function drawPicture(g, w, h, o) {
  const { f, t, s, cfg, th } = o;
  const v = cfg.visual || {};
  const mode = v.mode || 'reveal';
  const tol = v.tolerance ?? 70;
  const get = (src, key = v.key) => picture(src, key, tol, o.redraw);
  const frames = (v.frames || []).filter(Boolean);
  const main = mode === 'frames' ? get(frames[0]) : get(v.src);
  if (!main) {
    g.fillStyle = th.muted; g.font = '13px sans-serif'; g.textAlign = 'center';
    g.fillText(tr(v.src || frames.length ? 'Laddar bilden…' : 'Välj en bild under fliken Bild', o.lang), w / 2, h / 2);
    return;
  }
  const iw = main.naturalWidth || main.width, ih = main.naturalHeight || main.height;
  const k = Math.min(w / iw, h / ih), dw = iw * k, dh = ih * k, x = (w - dw) / 2, y = (h - dh) / 2;
  const put = (img) => g.drawImage(img, x, y, dw, dh);
  const back = v.background ? get(v.background, false) : null;
  if (back) put(back);
  const pc = (n, d) => (toNum(n) ?? d) / 100;
  const area = { x: x + dw * pc(v.area?.left, 20), y: y + dh * pc(v.area?.top, 10), w: dw * pc(v.area?.width, 60), h: dh * pc(v.area?.height, 80) };
  const pivot = [x + dw * pc(v.pivot?.x, 5), y + dh * pc(v.pivot?.y, 30)];
  const angle = (((toNum(v.angle_from) ?? 0) + ((toNum(v.angle_to) ?? 35) - (toNum(v.angle_from) ?? 0)) * f) * Math.PI) / 180;
  if (mode === 'bend') {
    g.save(); g.translate(...pivot); g.rotate(angle + Math.sin(t * 1.4) * 0.012 * (1 + s.slosh * 10) * s.strength); g.translate(-pivot[0], -pivot[1]); put(main); g.restore();
  } else if (mode === 'spin') {
    const step = spinStep(o, 76);
    const over = v.overlay ? get(v.overlay) : null;
    if (over) put(main);
    spun(g, s.angle, step, (a) => { g.translate(...pivot); g.rotate(a); g.translate(-pivot[0], -pivot[1]); put(over || main); });
  } else if (mode === 'needle') {
    put(main);
    const len = dh * pc(v.length, 35);
    g.save(); g.translate(...pivot); g.rotate(angle); g.beginPath(); g.moveTo(-4, 6); g.lineTo(0, -len); g.lineTo(4, 6); g.closePath();
    g.fillStyle = v.color || '#e11d48'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 5; g.fill(); g.restore();
    dot(g, pivot[0], pivot[1], 7, '#333a45');
  } else if (mode === 'scale') {
    const size = 0.25 + f * 0.75;
    g.drawImage(main, x + (dw * (1 - size)) / 2, y + dh * (1 - size), dw * size, dh * size);
  } else if (mode === 'frames') {
    const p = f * (frames.length - 1), i = Math.min(frames.length - 1, Math.floor(p)), next = get(frames[i + 1]);
    put(get(frames[i]) || main);
    if (next) { g.globalAlpha = p - i; put(next); g.globalAlpha = 1; }
  } else if (mode === 'liquid') {
    put(main);
    const taper = pc(v.taper, 10) * area.w;
    g.save(); g.beginPath(); g.moveTo(area.x, area.y); g.lineTo(area.x + area.w, area.y); g.lineTo(area.x + area.w - taper, area.y + area.h); g.lineTo(area.x + taper, area.y + area.h); g.closePath(); g.clip();
    g.globalAlpha = pc(v.opacity, 75);
    const kind = LIQUIDS[cfg.liquid] || LIQUIDS.beer;
    if (f > 0.005) {
      const level = area.y + area.h * (1 - f * 0.94);
      const wave = liquid(g, s, area.x, area.x + area.w, area.y + area.h, level, kind, t, 1.5 + s.slosh * 9);
      for (let i = 0; i < 60 * kind[4]; i++) { const px = area.x + noise(i + 3) * area.w; dot(g, px, wave(px) - noise(i + 5) * area.h * 0.05, 1.5 + noise(i + 7) * 3, 'rgba(255,251,235,.9)'); }
    }
    g.restore();
  } else {
    /* fyll nedifrån: tom bild under, full bild syns upp till nivån */
    const full = v.src_full ? get(v.src_full) : null;
    if (full) put(main);
    else { g.save(); g.globalAlpha = 0.28; g.filter = 'grayscale(1)'; put(main); g.restore(); }
    const bottom = area.y + area.h, level = bottom - area.h * f;
    g.save(); g.beginPath(); g.moveTo(x, y + dh);
    g.lineTo(x, f >= 0.995 ? y : f <= 0.005 ? y + dh : level);
    for (let i = 1; i <= 24; i++) g.lineTo(x + (dw * i) / 24, f >= 0.995 ? y : f <= 0.005 ? y + dh : level + Math.sin(i * 0.7 + t * 2.5) * (1.2 + s.slosh * 8) * s.strength);
    g.lineTo(x + dw, y + dh); g.closePath(); g.clip(); put(full || main); g.restore();
  }
}

const SCENES = { glass: drawGlass, thermometer: drawThermometer, branch: drawBranch, battery: drawBattery, plant: drawPlant, bulb: drawBulb, windmill: drawWindmill, picture: drawPicture };
const LIVE_TYPES = Object.keys(SCENES);

class LiveScene {
  constructor(canvas) {
    this.canvas = canvas; this.items = []; this.states = []; this.visible = true; this.t = 0; this.last = 0; this.frame = null;
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.io = window.IntersectionObserver ? new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; this.run(); }) : null;
    this.io?.observe(canvas);
  }

  update(items, opts) {
    this.items = items; this.opts = opts;
    items.forEach((item, i) => {
      const s = this.states[i] || (this.states[i] = { level: 0, slosh: 0.6, rising: false });
      if (s.target !== undefined && item.f !== s.target) { s.slosh = Math.min(1, s.slosh + Math.abs(item.f - s.target) * 4); s.rising = item.f > s.target; s.since = 0; }
      s.target = item.f;
    });
    this.states.length = items.length;
    const { width, height } = opts;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(width * ratio) || this.canvas.height !== Math.round(height * ratio)) {
      this.canvas.width = Math.round(width * ratio); this.canvas.height = Math.round(height * ratio);
    }
    this.canvas.style.height = `${height}px`;
    this.ratio = ratio;
    this.draw(0);
    this.run();
  }

  get still() { return this.opts?.motion === 'off' || this.reduced; }

  run() {
    if (this.frame || !this.visible || !this.items.length || this.stopped) return;
    if (this.still) { this.draw(0); return; }
    const step = (now) => {
      this.frame = null;
      if (!this.canvas.isConnected || !this.visible || this.stopped) return;
      const dt = (now - this.last) / 1000;
      /* 30 bilder/s räcker och sparar batteri på väggplattor */
      const fast = this.states.some((s) => Math.abs(s.rpm || 0) > 60);
      if (dt >= 1 / (fast ? 64 : 32)) { this.last = now; if (!document.hidden) this.draw(Math.min(0.1, dt)); }
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  draw(dt) {
    if (!this.opts) return;
    const g = this.canvas.getContext('2d');
    const { width, height, cfg, th, type, lang } = this.opts;
    const calm = cfg.motion === 'calm' ? 0.4 : 1;
    const pace = calm * percent(cfg.anim_speed);
    this.t += dt * pace;
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.clearRect(0, 0, width, height);
    const cw = width / Math.max(1, this.items.length), label = 36;
    this.items.forEach((item, i) => {
      const s = this.states[i];
      if (this.still) { s.level = item.f; s.slosh = 0; }
      else {
        s.level += (item.f - s.level) * Math.min(1, dt * 2.2 * percent(cfg.anim_response));
        s.slosh *= Math.exp(-dt * 0.9);
        s.since = (s.since || 0) + dt;
        if (s.since > 20) s.rising = false;
      }
      s.strength = percent(cfg.anim_strength, 400);
      s.bubbles = percent(cfg.anim_bubbles, 400);
      g.save(); g.translate(i * cw + 4, 0); g.beginPath(); g.rect(0, 0, cw - 8, height - label); g.clip();
      SCENES[type](g, cw - 8, height - label, { ...item, f: clamp(s.level, 0, 1), t: this.t, dt: dt * calm, realDt: dt, still: this.still, s, cfg, th, lang, redraw: () => { this.draw(0); this.run(); } });
      g.restore();
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = th.text; g.font = '700 17px sans-serif'; g.fillText(item.text, i * cw + cw / 2, height - 17, cw - 6);
      g.fillStyle = th.muted; g.font = '11px sans-serif'; g.fillText(item.name, i * cw + cw / 2, height - 3, cw - 6);
    });
  }

  stop() { this.stopped = true; if (this.frame) cancelAnimationFrame(this.frame); this.frame = null; }
  resume() { this.stopped = false; this.run(); }
}

/* ----- nya datadiagram ----- */
function drawTreemap(x) {
  const { series, W, H, th, fmt } = x;
  const list = series.filter((s) => !s.hidden).map((s) => ({ s, v: Math.max(0, shareValue(x, s)) })).filter((p) => p.v > 0).sort((a, b) => b.v - a.v);
  if (!list.length) return { svg: svgText(W / 2, H / 2, x.L.nodata, th.muted, 13) };
  const total = list.reduce((a, p) => a + p.v, 0);
  let out = '';
  const items = [];
  const split = (part, px, py, pw, ph) => {
    if (part.length === 1) {
      const p = part[0];
      out += rect(px + 1.5, py + 1.5, pw - 3, ph - 3, p.s.color, 8, `class="slice" data-i="${items.length}"`);
      if (pw > 62 && ph > 34) out += `<g pointer-events="none">${svgText(px + 9, py + 18, p.s.name.slice(0, Math.floor(pw / 7)), '#fff', 11, 'start', 600)}${svgText(px + 9, py + 34, fmt(p.v, p.s), '#fff', 13, 'start', 700)}</g>`;
      items.push({ title: p.s.name, rows: [[p.s.color, fmt(p.v, p.s), `${f1((p.v / total) * 100)} %`]] });
      return;
    }
    const sum = part.reduce((a, p) => a + p.v, 0);
    let acc = 0, i = 0;
    while (i < part.length - 1 && acc + part[i].v <= sum / 2) acc += part[i++].v;
    if (!i) acc = part[i++].v;
    const r = acc / sum;
    if (pw >= ph) { split(part.slice(0, i), px, py, pw * r, ph); split(part.slice(i), px + pw * r, py, pw * (1 - r), ph); }
    else { split(part.slice(0, i), px, py, pw, ph * r); split(part.slice(i), px, py + ph * r, pw, ph * (1 - r)); }
  };
  split(list, 0, 0, W, H);
  return { svg: out, hover: { type: 'item', items } };
}
function drawWaterfall(x) {
  const { cfg, series, W, H, th, fmt } = x;
  const list = series.filter((s) => !s.hidden).map((s) => ({ s, v: shareValue(x, s) }));
  let run = 0;
  const bars = list.map((p) => { const from = run; run += p.v; return { ...p, from, to: run, name: p.s.name }; });
  if (!bars.length) return { svg: svgText(W / 2, H / 2, x.L.nodata, th.muted, 13) };
  bars.push({ s: bars[0].s, from: 0, to: run, v: run, name: x.L.total, total: true });
  const ticks = niceTicks(Math.min(0, ...bars.map((b) => Math.min(b.from, b.to))), Math.max(0, ...bars.map((b) => Math.max(b.from, b.to))), 4);
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const pl = 44, ih = H - 34, slot = (W - pl) / bars.length;
  const Y = (v) => 12 + ih - ((v - lo) / (hi - lo)) * ih;
  let out = '';
  for (const v of ticks) out += `<line x1="${pl}" x2="${W}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${th.grid}"/>` + svgText(pl - 5, Y(v) + 4, fmt(v, null, true), th.muted, 10, 'end');
  bars.forEach((b, i) => {
    const bx = pl + i * slot + slot * 0.16, bw = slot * 0.68;
    const color = b.total ? th.accent : cfg.color_by_sign ? (b.v >= 0 ? '#22c55e' : '#ef4444') : b.s.color;
    out += rect(bx, Y(Math.max(b.from, b.to)), bw, Math.max(1, Math.abs(Y(b.from) - Y(b.to))), color, 5, 'class="grow"');
    out += svgText(bx + bw / 2, Y(Math.max(b.from, b.to)) - 3, fmt(b.v, b.s, true), th.text, 10, 'middle', 700);
    if (!b.total && i < bars.length - 1) out += `<line x1="${f1(bx + bw)}" x2="${f1(bx + slot)}" y1="${f1(Y(b.to))}" y2="${f1(Y(b.to))}" stroke="${th.muted}" stroke-dasharray="2 2"/>`;
    out += svgText(bx + bw / 2, H - 5, b.name.slice(0, Math.max(3, Math.floor(slot / 6.5))), th.muted, 10);
  });
  return { svg: out };
}
function drawBullet(x) {
  const { cfg, series, W, H, th, fmt } = x;
  const vis = series.filter((s) => !s.hidden);
  const row = H / Math.max(1, vis.length), bh = Math.max(10, Math.min(22, row - 22));
  let out = '';
  vis.forEach((s, i) => {
    const [min, max] = rangeOf(cfg, s);
    const v = x.current(s), target = limit(s.cfg.target) ?? limit(cfg.target);
    const y = i * row + (row - bh - 18) / 2;
    const X = (n) => clamp((n - min) / (max - min), 0, 1) * W;
    out += svgText(0, y + 11, s.name, th.muted, 12, 'start') + svgText(W, y + 11, `${isNum(v) ? fmt(v, s) : '–'}${target !== null ? ` / ${fmt(target, s)}` : ''}`, th.text, 12, 'end', 700);
    out += rect(0, y + 17, W, bh, th.grid, 4);
    const bands = [...(cfg.thresholds || [])].sort((a, b) => a.value - b.value);
    bands.forEach((band, k) => { const a = X(band.value), b = X(bands[k + 1]?.value ?? max); out += rect(a, y + 17, b - a, bh, esc(band.color), 0, 'opacity=".28"'); });
    if (isNum(v)) out += rect(0, y + 17 + bh * 0.25, X(v), bh * 0.5, s.color, bh / 4, 'class="widen"');
    if (target !== null) out += rect(X(target) - 1.5, y + 15, 3, bh + 4, th.text, 1);
  });
  return { svg: out };
}
Object.assign(RENDER, { treemap: drawTreemap, waterfall: drawWaterfall, bullet: drawBullet });
LATEST_TYPES.push(...LIVE_TYPES, 'bullet');
SUM_TYPES.push('treemap', 'waterfall');
/* ---------- flöden, vind, år mot år, dygnsprofil, lådagram ---------- */
const POINTS16 = { sv: ['N', 'NNÖ', 'NÖ', 'ÖNÖ', 'Ö', 'ÖSÖ', 'SÖ', 'SSÖ', 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV'], en: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'] };
/* grader (0–360) eller väderstreck på svenska/engelska */
const degOf = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (Number.isFinite(n)) return ((n % 360) + 360) % 360;
  const i = POINTS16.en.indexOf(String(v).trim().toUpperCase().replace(/[ÖO]/g, 'E').replace(/V/g, 'W'));
  return i < 0 ? null : i * 22.5;
};
const pointName = (deg, lang) => POINTS16[lang === 'en' ? 'en' : 'sv'][Math.round(deg / 22.5) % 16];
const rawNow = (s) => (s.state ? (s.cfg.attribute ? s.state.attributes[s.cfg.attribute] : s.state.state) : s.points[s.points.length - 1]?.raw);
const speedUnit = (s) => s.unit || s.state?.attributes?.wind_speed_unit || 'm/s';
const note = (x, text) => ({ svg: svgText(x.W / 2, x.H / 2, text, x.th.muted, 13) });
const dirPoint = (cx, cy, r, deg) => polar(cx, cy, r, ((deg - 90) * Math.PI) / 180);

function drawCompass(x) {
  const { series, W, H, th, fmt, lang } = x;
  const [dir, speed] = series.filter((s) => !s.hidden);
  const deg = dir ? degOf(rawNow(dir)) : null;
  if (deg === null) return note(x, tr('Välj en entitet med vindriktning', lang));
  const cx = W / 2, cy = H / 2, R = Math.max(40, Math.min(W, H) / 2 - 6);
  let out = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${th.grid}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${f1(R * 0.62)}" fill="${th.grid}" opacity=".5"/>`;
  for (let a = 0; a < 360; a += 15) {
    const major = a % 45 === 0, p = dirPoint(cx, cy, R - (major ? 10 : 5), a), q = dirPoint(cx, cy, R - 1, a);
    out += `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${th.muted}" stroke-width="${major ? 2 : 1}" opacity=".7"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const p = dirPoint(cx, cy, R - 21, i * 45), main = i % 2 === 0;
    out += svgText(p[0], p[1] + 4, pointName(i * 45, lang), main ? th.text : th.muted, main ? 13 : 9, 'middle', main ? 700 : 400);
  }
  const tip = dirPoint(cx, cy, R * 0.66, deg), left = dirPoint(cx, cy, R + 2, deg - 9), right = dirPoint(cx, cy, R + 2, deg + 9);
  out += `<path class="fade" d="M${tip.map(f1)}L${left.map(f1)}L${right.map(f1)}Z" fill="${dir.color}" stroke="#fff" stroke-width="1.5" ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
  const v = speed ? x.current(speed) : null;
  const big = Math.max(16, R * 0.27);
  out += svgText(cx, cy + big * 0.15, isNum(v) ? fmt(v, speed, true) : pointName(deg, lang), th.text, big, 'middle', 700);
  if (isNum(v)) out += svgText(cx, cy + big * 0.15 + 15, speedUnit(speed), th.muted, 11);
  out += svgText(cx, cy - big * 0.9, isNum(v) ? `${pointName(deg, lang)} ${Math.round(deg)}°` : `${Math.round(deg)}°`, th.muted, 11);
  return { svg: out };
}

/* andel av tiden per väderstreck, staplad efter vindstyrka */
function drawWindRose(x) {
  const { cfg, series, W, H, th, lang, view } = x;
  const [dir, speed] = series.filter((s) => !s.hidden);
  if (!dir) return note(x, tr('Välj en entitet med vindriktning', lang));
  const n = Number(cfg.sectors) === 8 ? 8 : 16;
  const bins = (Array.isArray(cfg.speed_bins) ? cfg.speed_bins.map(Number).filter(isNum) : [2, 5, 8, 11]).sort((a, b) => a - b);
  const classes = speed ? bins.length + 1 : 1;
  const colors = [...Array(classes)].map((_, i) => (speed ? ramp(['#7dd3fc', '#22c55e', '#eab308', '#f97316', '#dc2626'], classes > 1 ? i / (classes - 1) : 0) : dir.color));
  const counts = [...Array(n)].map(() => new Array(classes).fill(0));
  const end = Math.min(view[1], Date.now()), step = Math.max(5 * MIN, (end - view[0]) / 1500);
  /* historiken är trappformad: läs av med jämna mellanrum så att andelen blir tidsriktig */
  const reader = (points, get) => { let i = 0, v = null; return (t) => { while (i < points.length && points[i].t <= t) { const q = get(points[i++]); if (q !== null) v = q; } return v; }; };
  const dirAt = reader(dir.points, (p) => degOf(p.raw ?? p.v));
  const speedAt = speed ? reader(speed.points, (p) => (isNum(p.v) ? p.v : null)) : null;
  let total = 0;
  for (let t = view[0]; t <= end; t += step) {
    const d = dirAt(t), v = speedAt ? speedAt(t) : 0;
    if (d === null || v === null) continue;
    let k = 0;
    if (speed) while (k < bins.length && v >= bins[k]) k++;
    counts[Math.round(d / (360 / n)) % n][k]++;
    total++;
  }
  if (!total) return note(x, x.L.nodata);
  const legend = speed ? 20 : 0;
  const cx = W / 2, cy = (H - legend) / 2, R = Math.max(30, Math.min(W / 2, (H - legend) / 2) - 16);
  const top = Math.max(...counts.map((c) => c.reduce((a, b) => a + b, 0))) / total;
  const half = (Math.PI / n) * 0.86, inner = R * 0.07;
  let out = '';
  for (let k = 1; k <= 3; k++) {
    const r = inner + ((R - inner) * k) / 3;
    out += `<circle cx="${cx}" cy="${cy}" r="${f1(r)}" fill="none" stroke="${th.grid}"/>`;
  }
  const items = [];
  counts.forEach((c, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    let sum = 0;
    c.forEach((count, k) => {
      if (!count) return;
      const r0 = inner + ((R - inner) * sum) / total / top;
      sum += count;
      const r1 = inner + ((R - inner) * sum) / total / top;
      out += `<path class="slice" data-i="${items.length}" d="${arc(cx, cy, r0, r1, a - half, a + half)}" fill="${colors[k]}"/>`;
      const label = !speed ? dir.name : k === 0 ? `< ${bins[0]} ${speedUnit(speed)}` : k === bins.length ? `≥ ${bins[k - 1]} ${speedUnit(speed)}` : `${bins[k - 1]}–${bins[k]} ${speedUnit(speed)}`;
      items.push({ title: pointName((i * 360) / n, lang), rows: [[colors[k], `${f1((count / total) * 100)} %`, label]] });
    });
  });
  for (let i = 0; i < 4; i++) {
    const p = dirPoint(cx, cy, R + 9, i * 90);
    out += svgText(p[0], p[1] + 4, pointName(i * 90, lang), th.text, 12, 'middle', 700);
  }
  const ringLabel = dirPoint(cx, cy, R, 56);
  out += svgText(ringLabel[0] + 4, ringLabel[1], `${Math.round(top * 100)} %`, th.muted, 10, 'start');
  if (speed) {
    const w = W / classes;
    colors.forEach((c, k) => {
      const label = k === 0 ? `<${bins[0]}` : k === bins.length ? `≥${bins[k - 1]}` : `${bins[k - 1]}–${bins[k]}`;
      out += rect(k * w + w / 2 - 24, H - 10, 9, 9, c, 2) + svgText(k * w + w / 2 - 11, H - 2, label, th.muted, 10, 'start');
    });
  }
  return { svg: out, hover: { type: 'item', items } };
}

function drawSankey(x) {
  const { cfg, series, W, H, th, fmt, lang } = x;
  const root = cfg.flow_root || tr('Totalt', lang);
  const links = series.filter((s) => !s.hidden)
    .map((s) => ({ s, v: shareValue(x, s), from: String(s.cfg.flow_from || root), to: String(s.cfg.flow_to || s.name) }))
    .filter((l) => l.v > 0 && l.from !== l.to);
  if (!links.length) return note(x, x.L.nodata);
  const nodes = new Map();
  const node = (name) => nodes.get(name) || nodes.set(name, { name, in: 0, out: 0, depth: 0, color: null, unit: null }).get(name);
  for (const l of links) {
    l.a = node(l.from); l.b = node(l.to);
    l.a.out += l.v; l.b.in += l.v;
    l.b.color = l.b.color || l.s.color;
    l.a.unit = l.a.unit || l.s; l.b.unit = l.b.unit || l.s;
  }
  for (let round = 0, moved = true; moved; round++) {
    moved = false;
    for (const l of links) if (l.b.depth <= l.a.depth) { l.b.depth = l.a.depth + 1; moved = true; }
    if (round > nodes.size) return note(x, tr('Flödet går i cirkel – kontrollera Från och Till', lang));
  }
  const list = [...nodes.values()];
  const last = Math.max(...list.map((q) => q.depth));
  const columns = [...Array(last + 1)].map((_, d) => list.filter((q) => q.depth === d));
  const nw = 11, gap = 12;
  const k = Math.min(...columns.filter((c) => c.length).map((c) => (H - gap * (c.length - 1)) / c.reduce((a, q) => a + Math.max(q.in, q.out), 0)));
  columns.forEach((col, d) => {
    /* ordna efter var inflödena kommer ifrån, så korsar banden mindre */
    if (d) {
      const from = (q) => { const l = links.filter((v) => v.b === q); return l.reduce((a, v) => a + (v.a.y + v.a.h / 2) * v.v, 0) / (q.in || 1); };
      col.sort((p, q) => from(p) - from(q));
    }
    for (const q of col) q.h = Math.max(2, Math.max(q.in, q.out) * k);
    let y = Math.max(0, (H - col.reduce((a, q) => a + q.h, 0) - gap * (col.length - 1)) / 2);
    for (const q of col) { q.x = last ? (d * (W - nw)) / last : 0; q.y = y; y += q.h + gap; q.so = 0; q.si = 0; }
  });
  let out = '';
  const items = [];
  for (const l of [...links].sort((p, q) => p.a.y - q.a.y || p.b.y - q.b.y)) {
    const w = Math.max(1, l.v * k), y0 = l.a.y + l.a.so + w / 2, y1 = l.b.y + l.b.si + w / 2, x0 = l.a.x + nw, x1 = l.b.x, mid = (x0 + x1) / 2;
    l.a.so += w; l.b.si += w;
    out += `<path class="slice fade" data-i="${items.length}" d="M${f1(x0)},${f1(y0)}C${f1(mid)},${f1(y0)} ${f1(mid)},${f1(y1)} ${f1(x1)},${f1(y1)}" fill="none" stroke="${l.s.color}" stroke-width="${f1(w)}" stroke-opacity=".45"/>`;
    items.push({ title: `${l.from} → ${l.to}`, rows: [[l.s.color, fmt(l.v, l.s), `${f1((l.v / (l.a.out || l.v)) * 100)} %`]] });
  }
  /* tvåradiga etiketter får inte hamna på varandra när noderna är små */
  for (const col of columns) {
    let free = 10;
    for (const q of col) { q.ly = Math.max(q.y + q.h / 2, free); free = q.ly + 26; }
    let ceil = H - 14;
    for (const q of [...col].reverse()) { q.ly = Math.min(q.ly, ceil); ceil = q.ly - 26; }
  }
  for (const q of list) {
    const color = q.color || th.accent, end = q.depth === last && last > 0;
    out += rect(q.x, q.y, nw, q.h, color, 3);
    const tx = end ? q.x - 5 : q.x + nw + 5, anchor = end ? 'end' : 'start', cy = q.ly;
    const halo = (y, text, c, size, weight) => svgText(tx, y, text, c, size, anchor, weight).replace('<text', '<text pointer-events="none" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:3px"');
    out += halo(cy, q.name, th.text, 11, 700) + halo(cy + 12, fmt(Math.max(q.in, q.out), q.unit), th.text, 10, 400);
  }
  return { svg: out, hover: { type: 'item', items } };
}

/* jämför samma månad mellan år */
function drawYearly(x) {
  const { series, W, H, th, fmt, locale } = x;
  const s = series.find((q) => !q.hidden);
  const data = (s?.points || []).filter((p) => isNum(p.v));
  if (!data.length) return note(x, x.L.nodata);
  const years = [...new Set(data.map((p) => new Date(p.t).getFullYear()))].sort();
  const table = years.map(() => new Array(12).fill(null));
  for (const p of data) { const d = new Date(p.t); table[years.indexOf(d.getFullYear())][d.getMonth()] = p.v; }
  const vals = data.map((p) => p.v);
  const ticks = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals), 4);
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const pl = 40, pt = 22, pb = 18, iw = W - pl - 4, ih = H - pt - pb, slot = iw / 12;
  const Y = (v) => pt + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const color = (i) => x.palette[(years.length - 1 - i) % x.palette.length];
  let out = svgText(0, 12, s.unit ? `${s.name} (${s.unit})` : s.name, th.muted, 11, 'start');
  years.forEach((year, i) => {
    const lx = W - (years.length - i) * 50;
    out += rect(lx, 4, 9, 9, color(i), 2) + svgText(lx + 13, 12, String(year), th.text, 10, 'start');
  });
  for (const v of ticks) out += `<line x1="${pl}" x2="${W - 4}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${th.grid}"/>` + svgText(pl - 5, Y(v) + 4, fmt(v, null, true), th.muted, 10, 'end');
  const items = [];
  const bw = (slot * 0.82) / years.length;
  for (let m = 0; m < 12; m++) {
    const name = new Date(2001, m, 15).toLocaleDateString(locale, { month: 'short' }).replace('.', '');
    out += svgText(pl + slot * (m + 0.5), H - 4, slot < 30 ? name[0].toUpperCase() : name, th.muted, 10);
    const rows = [];
    years.forEach((year, i) => {
      const v = table[i][m];
      if (v === null) return;
      const y = Y(Math.max(0, v)), h = Math.abs(Y(v) - Y(0));
      out += rect(pl + m * slot + slot * 0.09 + i * bw, y, Math.max(1, bw - 1), Math.max(1, h), color(i), Math.min(3, bw / 2), 'class="grow"');
      const prev = i ? table[i - 1][m] : null;
      const change = prev ? ` (${v >= prev ? '+' : ''}${f1(((v - prev) / Math.abs(prev)) * 100)} %)` : '';
      rows.push([color(i), fmt(v, s), `${year}${change}`]);
    });
    if (rows.length) {
      out += `<rect class="slice" data-i="${items.length}" x="${f1(pl + m * slot)}" y="${pt}" width="${f1(slot)}" height="${ih}" fill="transparent"/>`;
      items.push({ title: new Date(2001, m, 15).toLocaleDateString(locale, { month: 'long' }), rows });
    }
  }
  return { svg: out, hover: { type: 'item', items } };
}

const sampleCells = (x, s, period) => {
  if (s.grouped) return s.points;
  const fn = s.cfg.aggregate || x.cfg.aggregate;
  const counter = isCounter(s.state);
  return bucketize(s.points, counter ? 'hour' : period, !fn || fn === 'auto' ? (counter ? 'delta' : 'mean') : fn, x.view[0], x.view[1]);
};
const valueAxis = (x, lo, hi, pl, pt, ih) => {
  const ticks = niceTicks(lo, hi, 4);
  const a = ticks[0], b = ticks[ticks.length - 1];
  const Y = (v) => pt + ih - ((v - a) / (b - a || 1)) * ih;
  const out = ticks.map((v) => `<line x1="${pl}" x2="${x.W - 4}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${x.th.grid}"/>` + svgText(pl - 5, Y(v) + 4, x.fmt(v, null, true), x.th.muted, 10, 'end')).join('');
  return { Y, out };
};

/* medelvärde för varje klockslag över hela perioden */
function drawProfile(x) {
  const { series, W, H, th, fmt } = x;
  const rows = series.filter((s) => !s.hidden).map((s) => {
    const hours = [...Array(24)].map(() => []);
    for (const p of sampleCells(x, s, 'hour')) if (isNum(p.v)) hours[new Date(p.t).getHours()].push(p.v);
    return { s, hours: hours.map((v) => (v.length ? { avg: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v) } : null)) };
  }).filter((r) => r.hours.some(Boolean));
  if (!rows.length) return note(x, x.L.nodata);
  const band = rows.length <= 2;
  const all = rows.flatMap((r) => r.hours.filter(Boolean).flatMap((h) => (band ? [h.min, h.max] : [h.avg])));
  const pl = 40, pt = 8, pb = 18, iw = W - pl - 8, ih = H - pt - pb;
  const X = (h) => pl + (h / 23) * iw;
  const axis = valueAxis(x, Math.min(...all), Math.max(...all), pl, pt, ih);
  let out = axis.out;
  for (let h = 0; h < 24; h += W < 420 ? 6 : 3) out += svgText(X(h), H - 4, `${String(h).padStart(2, '0')}`, th.muted, 10);
  for (const r of rows) {
    const have = r.hours.map((h, i) => (h ? { ...h, i } : null)).filter(Boolean);
    const at = (key) => have.map((h) => [X(h.i), axis.Y(h[key])]);
    if (band) out += `<path d="M${at('max').map((p) => p.map(f1)).join('L')}L${at('min').reverse().map((p) => p.map(f1)).join('L')}Z" fill="${r.s.color}" opacity=".16"/>`;
    out += `<path class="fade" d="M${at('avg').map((p) => p.map(f1)).join('L')}" fill="none" stroke="${r.s.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" ${th.glow ? 'filter="url(#glow)"' : ''}/>`;
  }
  const now = new Date();
  const nx = X(Math.min(23, now.getHours() + now.getMinutes() / 60));
  out += `<line x1="${f1(nx)}" x2="${f1(nx)}" y1="${pt}" y2="${pt + ih}" stroke="${th.text}" stroke-dasharray="3 3" opacity=".5"/>`;
  const items = [];
  for (let h = 0; h < 24; h++) {
    const list = rows.filter((r) => r.hours[h]).map((r) => [r.s.color, fmt(r.hours[h].avg, r.s), `${r.s.name} (${fmt(r.hours[h].min, r.s, true)}–${fmt(r.hours[h].max, r.s, true)})`]);
    if (!list.length) continue;
    out += `<rect class="slice" data-i="${items.length}" x="${f1(X(h) - iw / 46)}" y="${pt}" width="${f1(iw / 23)}" height="${ih}" fill="transparent"/>`;
    items.push({ title: `${String(h).padStart(2, '0')}:00`, rows: list });
  }
  return { svg: out, hover: { type: 'item', items } };
}

/* spridning per dag (eller vecka/månad vid långa perioder): median, kvartiler och ytterlägen */
function drawBoxPlot(x) {
  const { series, W, H, th, fmt, view, locale } = x;
  const vis = series.filter((s) => !s.hidden);
  const span = view[1] - view[0];
  const period = span <= 45 * DAY ? 'day' : span <= 200 * DAY ? 'week' : 'month';
  const keys = [];
  for (let t = floorTo(view[0], period); t < Math.min(view[1], Date.now()); t = nextOf(t, period)) keys.push(t);
  const quant = (a, q) => { const p = (a.length - 1) * q, i = Math.floor(p); return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (p - i); };
  const data = vis.map((s) => {
    const map = new Map();
    for (const p of sampleCells(x, s, '15minute')) {
      if (!isNum(p.v)) continue;
      const k = floorTo(p.t, period);
      const g = map.get(k) || map.set(k, { v: [], lo: Infinity, hi: -Infinity }).get(k);
      const raw = !isCounter(s.state);
      g.v.push(p.v);
      g.lo = Math.min(g.lo, raw && isNum(p.min) ? p.min : p.v);
      g.hi = Math.max(g.hi, raw && isNum(p.max) ? p.max : p.v);
    }
    for (const g of map.values()) { g.v.sort((a, b) => a - b); g.q1 = quant(g.v, 0.25); g.med = quant(g.v, 0.5); g.q3 = quant(g.v, 0.75); }
    return { s, map };
  });
  const all = data.flatMap((d) => [...d.map.values()].flatMap((g) => [g.lo, g.hi]));
  if (!all.length) return note(x, x.L.nodata);
  const used = keys.filter((k) => data.some((d) => d.map.has(k)));
  const pl = 40, pt = 8, pb = 18, iw = W - pl - 4, ih = H - pt - pb, slot = iw / used.length;
  const axis = valueAxis(x, Math.min(...all), Math.max(...all), pl, pt, ih);
  let out = axis.out;
  const items = [];
  const bw = Math.min(26, (slot * 0.78) / vis.length);
  const label = (t) => new Date(t).toLocaleDateString(locale, period === 'month' ? { month: 'short' } : { day: 'numeric', month: 'numeric' });
  const every = Math.max(1, Math.ceil(38 / slot));
  used.forEach((k, i) => {
    const cx = pl + slot * (i + 0.5);
    if (i % every === 0) out += svgText(cx, H - 4, label(k), th.muted, 10);
    data.forEach((d, n) => {
      const g = d.map.get(k);
      if (!g) return;
      const mx = cx + (n - (vis.length - 1) / 2) * bw;
      const w = Math.max(2, bw - 2);
      out += `<line x1="${f1(mx)}" x2="${f1(mx)}" y1="${f1(axis.Y(g.hi))}" y2="${f1(axis.Y(g.lo))}" stroke="${d.s.color}" stroke-width="1.5"/>`;
      out += rect(mx - w / 2, axis.Y(g.q3), w, Math.max(2, axis.Y(g.q1) - axis.Y(g.q3)), d.s.color, Math.min(3, w / 3), 'class="grow" fill-opacity=".75"');
      out += `<line x1="${f1(mx - w / 2)}" x2="${f1(mx + w / 2)}" y1="${f1(axis.Y(g.med))}" y2="${f1(axis.Y(g.med))}" stroke="${th.text}" stroke-width="2"/>`;
      out += `<rect class="slice" data-i="${items.length}" x="${f1(mx - bw / 2)}" y="${pt}" width="${f1(bw)}" height="${ih}" fill="transparent"/>`;
      items.push({ title: `${new Date(k).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · ${d.s.name}`, rows: [['max', g.hi], ['75 %', g.q3], ['median', g.med], ['25 %', g.q1], ['min', g.lo]].map(([n2, v]) => [d.s.color, fmt(v, d.s), n2]) });
    });
  });
  return { svg: out, hover: { type: 'item', items } };
}

Object.assign(RENDER, { sankey: drawSankey, windrose: drawWindRose, compass: drawCompass, yearly: drawYearly, profile: drawProfile, boxplot: drawBoxPlot });
/* ---------- kortet ---------- */
const CSS = `
:host{display:block;height:100%}
ha-card{position:relative;overflow:hidden;height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:14px 16px 12px;color:var(--ng-text);transition:box-shadow .25s,transform .25s}
/* :where gör att card-mod och teman kan skriva över utan !important */
:where(ha-card.themed){background:var(--ng-bg);border:var(--ng-border);border-radius:var(--ng-radius);backdrop-filter:var(--ng-blur);-webkit-backdrop-filter:var(--ng-blur)}
:where(ha-card.clear){background:none;border:none;box-shadow:none}
.plot{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}

.actions svg{cursor:pointer}
.controls{position:absolute;inset:0;pointer-events:none;z-index:3}
.ctl{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ng-text);background:color-mix(in srgb,var(--ng-pop) 82%,transparent);border:1px solid var(--ng-grid);border-radius:99px;padding:5px 10px;backdrop-filter:blur(6px);max-width:92%;box-sizing:border-box;touch-action:manipulation}
.ctl.off .sw{background:var(--ng-grid)}
.ctl .sw{width:34px;height:20px;border-radius:99px;background:var(--ng-accent);position:relative;flex:none;transition:background .2s}
.ctl .sw::after{content:'';position:absolute;top:2px;left:16px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .2s}
.ctl.off .sw::after{left:2px}
.ctl button{display:flex;align-items:center;gap:8px;color:inherit}
.ctl.btn button{font-weight:600}
.ctl.slider{border-radius:14px;flex-direction:column;align-items:stretch;gap:2px;padding:6px 12px}
.ctl.slider .top{display:flex;justify-content:space-between;gap:10px;color:var(--ng-muted)}
.ctl.slider .top b{color:var(--ng-text);font-variant-numeric:tabular-nums}
.ctl input[type=range]{width:100%;margin:2px 0;accent-color:var(--ng-accent);touch-action:pan-y}
.ctl.na{opacity:.5}
ha-card:fullscreen{padding:24px;border-radius:0;background:var(--ng-full)}
.head{display:flex;align-items:center;gap:8px;min-height:24px}
.head ha-icon{color:var(--ng-accent)}
.title{flex:1;font-size:15px;font-weight:600;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.chips{display:flex;gap:2px;background:var(--ng-grid);border-radius:99px;padding:2px}
.chips button{font-size:11px;padding:2px 8px;border-radius:99px;color:var(--ng-muted)}
.chips button.on{background:var(--ng-accent);color:#0b1020;font-weight:700}
.dots{font-size:18px;line-height:1;color:var(--ng-muted);padding:2px 6px;border-radius:8px}
.menu{position:absolute;right:10px;top:40px;z-index:5;background:var(--ng-pop);border:1px solid var(--ng-grid);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.35);padding:4px;display:none}
.menu.open{display:block}
.menu button{display:block;width:100%;text-align:left;padding:8px 14px;border-radius:8px;font-size:13px}
.menu button:hover{background:var(--ng-grid)}
.values{display:flex;flex-wrap:wrap;gap:4px 20px;margin:6px 0 2px}
.val{cursor:pointer;min-width:0}
.val b{font-size:24px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.val small{font-size:12px;color:var(--ng-muted);margin-left:2px}
.val .name{font-size:11px;color:var(--ng-muted);display:flex;align-items:center;gap:5px}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}
.delta{font-size:11px;font-weight:700;margin-left:6px}
.stats{font-size:10px;color:var(--ng-muted)}
.big .val b{font-size:42px}
.plot{position:relative;flex:1 0 auto;touch-action:pan-y;margin-top:4px}
svg{display:block;width:100%;overflow:visible;font-family:inherit;user-select:none}
.legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin-top:8px;font-size:12px;color:var(--ng-muted)}
.legend button{display:flex;align-items:center;gap:6px}
.legend button.off{opacity:.35;text-decoration:line-through}
.tip{position:absolute;pointer-events:none;z-index:4;background:var(--ng-pop);border:1px solid var(--ng-grid);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:7px 10px;font-size:12px;white-space:nowrap;display:none}
.tip h4{margin:0 0 3px;font-size:11px;font-weight:500;color:var(--ng-muted)}
.tip div{display:flex;align-items:center;gap:6px}
.tip span.n{color:var(--ng-muted);margin-left:auto;padding-left:10px}
.live{display:block;width:100%;cursor:pointer}
.live[hidden]{display:none}
.events:empty{display:none}
.events{margin-top:8px;display:grid;grid-template-columns:minmax(0,auto) minmax(40px,1fr) auto;gap:5px 10px;align-items:center;font-size:11px;color:var(--ng-muted)}
.events .row{display:contents;cursor:pointer}
.events .n{display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px}
.events .track{position:relative;height:8px;border-radius:99px;background:var(--ng-grid);overflow:hidden}
.events .track b{position:absolute;top:0;bottom:0;min-width:3px;border-radius:99px}
.events .when{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.events .on{color:var(--ng-text);font-weight:700}
.events .span{grid-column:1/-1;text-align:right;font-size:10px;opacity:.7}
ha-card.alert{animation:alert 1.2s ease-in-out infinite}
@keyframes alert{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0),inset 0 0 0 0 rgba(239,68,68,0)}50%{box-shadow:0 0 18px 2px rgba(239,68,68,.75),inset 0 0 0 2px #ef4444}}
.msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;color:var(--ng-muted);pointer-events:none}
.err{color:#f87171;font-size:12px;margin-top:4px}
.zoom{position:absolute;right:4px;top:0;font-size:11px;background:var(--ng-pop);border:1px solid var(--ng-grid);border-radius:99px;padding:2px 10px;display:none}
.slice{transition:filter .15s,opacity .15s}.slice:hover{filter:brightness(1.25)}
.pulse{animation:pulse 2s ease-out infinite;transform-box:fill-box;transform-origin:center}
.wave{animation:wave 3.5s linear infinite}
.anim .draw:not([data-dash]){stroke-dasharray:1;animation:draw 1.1s ease-out}
.anim .fade{animation:fade 1.2s ease-out}
.anim .grow{animation:grow .7s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:bottom}
.anim .widen{animation:widen .8s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:left}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes fade{from{opacity:0}}
@keyframes grow{from{transform:scaleY(0)}}
@keyframes widen{from{transform:scaleX(0)}}
@keyframes pulse{0%{opacity:1;transform:scale(1)}70%{opacity:.35;transform:scale(1.9)}100%{opacity:1;transform:scale(1)}}
@keyframes wave{from{transform:translateX(0)}to{transform:translateX(var(--w))}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;
const RANGES = [['1h', 1], ['6h', 6], ['24h', 24], ['7d', 168], ['30d', 720]];

class NavetGraphCard extends HTMLElement {
  static getConfigElement() { return document.createElement('navet-graph-card-editor'); }
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {});
    const pick = ids.find((id) => hass.states[id].attributes.device_class === 'temperature') || ids.find((id) => id.startsWith('sensor.') && toNum(hass.states[id].state) !== null);
    return { type: 'custom:navet-graph-card', chart_type: 'area', theme: 'auto', entities: pick ? [pick] : [] };
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._hidden = new Set();
    this._series = null;
    this._seq = 0;
  }

  setConfig(config) {
    if (!config) throw new Error('Konfiguration saknas');
    this._raw = config;
    this._cfg = normalize(config);
    this._series = null;
    this._zoom = null;
    this._range = null;
    this._hidden = new Set(this._cfg.entities.map((e, i) => (e.hidden || e.show?.in_chart === false ? i : -1)).filter((i) => i >= 0));
    this._build();
    if (this._hass) this._load(true);
  }

  getCardSize() { return Math.ceil(((this._cfg?.height || 200) + 100) / 50); }
  getGridOptions() { return { columns: 12, min_columns: 4, min_rows: 2 }; }

  set hass(hass) {
    const first = !this._hass;
    const old = this._hass;
    this._hass = hass;
    if (!this._cfg) return;
    if (first) { this._load(true); return; }
    if (old?.themes?.darkMode !== hass.themes?.darkMode) this._render();
    if (!this._series) return;
    let changed = limitIds(this._cfg).some((id) => hass.states[id] !== old.states[id]), reload = false;
    for (const s of this._series) {
      const e = s.cfg;
      const ids = e.formula ? Object.values(e.vars || {}) : [e.entity];
      if (!ids.some((id) => hass.states[id] !== old.states[id])) continue;
      const st = hass.states[e.entity];
      s.state = st;
      if (e.formula || e.price !== undefined || isPlanned(e) || (s.grouped && !LATEST_TYPES.includes(this._cfg.chart_type))) { reload = true; continue; }
      if (!st) continue;
      const rawValue = e.attribute ? st.attributes[e.attribute] : st.state;
      const t = Date.parse(st.last_updated) || Date.now();
      const [p] = transform(e, hass, [{ t, v: toNum(rawValue), raw: rawValue }]);
      const last = s.points[s.points.length - 1];
      if (!last || t > last.t) { s.points.push(p); changed = true; }
    }
    if ((this._cfg.events || []).some((v) => v?.entity && hass.states[v.entity] !== old.states[v.entity])) reload = true;
    if (reload && !this._pending) this._pending = setTimeout(() => { this._pending = null; this._load(false); }, 15000);
    this._updateControls();
    if (changed && !this._frame) this._frame = setTimeout(() => { this._frame = null; this._render(); }, 500);
  }

  connectedCallback() {
    this._ro = new ResizeObserver(() => {
      const w = this._plot?.clientWidth, h = this.shadowRoot.fullscreenElement ? this._plot?.clientHeight : 0;
      if (w && (w !== this._width || h !== this._fullH)) { this._width = w; this._fullH = h; this._render(); }
    });
    if (this._plot) this._ro.observe(this._plot);
    const every = Math.max(30, Number(this._cfg?.refresh_interval) || 300) * 1000;
    this._timer = setInterval(() => this._load(false), every);
    if (this._hass && this._series) this._load(false);
    this._scene?.resume();
    this._outside = (ev) => { if (!ev.composedPath().includes(this)) this._menu?.classList.remove('open'); };
    document.addEventListener('click', this._outside);
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._scene?.stop();
    clearInterval(this._timer);
    clearTimeout(this._pending); this._pending = null;
    clearTimeout(this._tapTimer); this._tapTimer = null;
    document.removeEventListener('click', this._outside);
  }

  _build() {
    const c = this._cfg;
    const chips = (c.show.ranges ? c.ranges || RANGES.map((r) => r[0]) : []).map((r) => `<button data-h="${dur(r) / HOUR}">${esc(r)}</button>`).join('');
    const head = c.show.header && (c.title || chips || c.show.menu);
    const mods = [...this.shadowRoot.children].filter((n) => n.localName === 'card-mod');
    this.shadowRoot.innerHTML = `<style>${CSS}</style><style class="vars"></style><ha-card>
      ${head ? `<div class="head">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ''}<div class="title">${esc(c.title || '')}</div>
        ${chips ? `<div class="chips">${chips}</div>` : ''}${c.show.menu ? `<button class="dots" title="${tr('Meny', uiLang(this._hass, c))}">⋮</button>` : ''}</div><div class="menu"></div>` : ''}
      <div class="values"></div><div class="plot"><svg></svg><canvas class="live" hidden></canvas><div class="tip"></div><div class="controls"></div><div class="msg"></div><button class="zoom"></button></div>
      <div class="legend"></div><div class="events"></div><div class="err"></div></ha-card>`;
    for (const m of mods) {
      this.shadowRoot.appendChild(m);
      m.styles = this._raw.card_mod?.style ?? '';
    }
    this._watchMods();
    const $ = (q) => this.shadowRoot.querySelector(q);
    this._card = $('ha-card'); this._plot = $('.plot'); this._svg = $('svg'); this._tip = $('.tip'); this._msg = $('.msg');
    this._values = $('.values'); this._legend = $('.legend'); this._menu = $('.menu'); this._zoomBtn = $('.zoom'); this._err = $('.err');
    this._animate = c.animate !== false;
    this._scene?.stop(); this._scene?.io?.disconnect(); this._scene = null;
    this._canvas = $('canvas');
    this._ctlBox = $('.controls'); this._ctlKey = '';
    this._strip = $('.events');
    this._strip.addEventListener('click', (ev) => {
      const id = ev.target.closest('[data-ev]')?.dataset.ev;
      if (id && c.click_opens_more_info !== false) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true }));
    });
    this._canvas.addEventListener('pointerdown', (ev) => { if (!ev.button) this._pressStart(ev); });
    this._canvas.addEventListener('pointermove', (ev) => this._pressMove(ev));
    this._canvas.addEventListener('pointerup', (ev) => this._pressEnd(ev));
    this._canvas.addEventListener('pointercancel', () => { this._press = null; });
    this._ro?.disconnect(); this._ro?.observe(this._plot);

    this.shadowRoot.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => {
      this._range = Number(b.dataset.h); this._zoom = null; this._animate = c.animate !== false; this._load(false);
    }));
    $('.dots')?.addEventListener('click', () => {
      const L = LANG[this._lang()];
      this._menu.innerHTML = [['reload', L.reload], ['csv', L.csv], ['png', L.png], ['full', L.full]].map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('');
      this._menu.classList.toggle('open');
    });
    this._menu?.addEventListener('click', (ev) => {
      const k = ev.target.dataset.k;
      this._menu.classList.remove('open');
      if (k === 'reload') { this._animate = true; this._load(false); }
      if (k === 'csv') this._exportCsv();
      if (k === 'png') this._exportPng();
      if (k === 'full') (document.fullscreenElement ? document.exitFullscreen() : this._card.requestFullscreen?.());
    });
    this._zoomBtn.addEventListener('click', () => this._setZoom(null));
    this._values.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-e]');
      if (el?.dataset.e && c.click_opens_more_info !== false) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: el.dataset.e }, bubbles: true, composed: true }));
    });
    this._legend.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      const i = Number(b.dataset.i);
      this._hidden.has(i) ? this._hidden.delete(i) : this._hidden.add(i);
      this._render();
    });
    this._bindPointer();
    this._bindActions(this._plot);
  }

  /* card-mod lägger in sin stil efter att kortet ritats; då ska även SVG och canvas få de nya färgerna */
  _watchMods() {
    const redraw = () => { clearTimeout(this._modTimer); this._modTimer = setTimeout(() => this._render(), 60); };
    this._modStyle = this._modStyle || new MutationObserver(redraw);
    const watch = () => this.shadowRoot.querySelectorAll(':scope > card-mod').forEach((m) => this._modStyle.observe(m, { childList: true, characterData: true, subtree: true }));
    if (!this._modAdded) {
      this._modAdded = new MutationObserver((list) => {
        if (list.some((r) => [...r.addedNodes].some((n) => n.localName === 'card-mod'))) { watch(); redraw(); }
      });
      this._modAdded.observe(this.shadowRoot, { childList: true });
    }
    watch();
  }

  /* ----- kontroller: på/av, reglage och knappar ovanpå diagrammet ----- */
  _slider(c) {
    const st = this._hass.states[c.entity], a = st?.attributes || {}, d = String(c.entity).split('.')[0];
    const own = (k, v) => (toNum(c[k]) ?? v);
    const n = (v) => toNum(v);
    const def = {
      input_number: { min: n(a.min) ?? 0, max: n(a.max) ?? 100, step: n(a.step) ?? 1, val: n(st?.state), call: (v) => ['input_number', 'set_value', { value: v }] },
      number: { min: n(a.min) ?? 0, max: n(a.max) ?? 100, step: n(a.step) ?? 1, val: n(st?.state), call: (v) => ['number', 'set_value', { value: v }] },
      light: { min: 0, max: 100, step: 1, val: st?.state === 'on' ? Math.round(((n(a.brightness) ?? 0) / 255) * 100) : 0, unit: '%', call: (v) => (v ? ['light', 'turn_on', { brightness_pct: v }] : ['light', 'turn_off', {}]) },
      fan: { min: 0, max: 100, step: n(a.percentage_step) ?? 1, val: st?.state === 'on' ? n(a.percentage) ?? 0 : 0, unit: '%', call: (v) => ['fan', 'set_percentage', { percentage: v }] },
      cover: { min: 0, max: 100, step: 1, val: n(a.current_position), unit: '%', call: (v) => ['cover', 'set_cover_position', { position: v }] },
      media_player: { min: 0, max: 100, step: 1, val: a.volume_level !== undefined ? Math.round(a.volume_level * 100) : null, unit: '%', call: (v) => ['media_player', 'volume_set', { volume_level: v / 100 }] },
      climate: { min: n(a.min_temp) ?? 5, max: n(a.max_temp) ?? 35, step: n(a.target_temp_step) ?? 0.5, val: n(a.temperature), unit: '°', call: (v) => ['climate', 'set_temperature', { temperature: v }] },
    }[d] || { min: 0, max: 100, step: 1, val: n(st?.state), call: (v) => ['input_number', 'set_value', { value: v }] };
    return { ...def, min: own('min', def.min), max: own('max', def.max), step: own('step', def.step), unit: c.unit ?? def.unit ?? a.unit_of_measurement ?? '' };
  }

  _ctlName(c) { return c.name || this._hass.states[c.entity]?.attributes?.friendly_name || c.entity || ''; }

  _updateControls() {
    const list = this._cfg?.controls || [], box = this._ctlBox;
    if (!box || !this._hass) return;
    const key = JSON.stringify(list) + this._lang();
    if (key !== this._ctlKey) {
      this._ctlKey = key;
      box.innerHTML = list.map((c, i) => {
        const pos = `left:${clamp(toNum(c.x) ?? 50, 0, 100)}%;top:${clamp(toNum(c.y) ?? 90, 0, 100)}%`;
        const w = c.type === 'slider' ? `;width:${clamp(toNum(c.width) ?? 50, 15, 100)}%` : '';
        if (c.type === 'slider') return `<div class="ctl slider" data-i="${i}" style="${pos}${w}"><div class="top"><span class="nm"></span><b class="val"></b></div><input type="range"></div>`;
        if (c.type === 'button') return `<div class="ctl btn" data-i="${i}" style="${pos}"><button><ha-icon icon="${esc(c.icon || 'mdi:gesture-tap')}"></ha-icon><span class="nm"></span></button></div>`;
        return `<div class="ctl tgl" data-i="${i}" style="${pos}"><button><span class="sw"></span><span class="nm"></span></button></div>`;
      }).join('');
      box.querySelectorAll('.ctl').forEach((el) => {
        const c = list[Number(el.dataset.i)];
        if (c.type === 'slider') this._bindSlider(el, c);
        else el.querySelector('button').addEventListener('click', () => this._pressControl(c));
      });
    }
    box.querySelectorAll('.ctl').forEach((el) => {
      const c = list[Number(el.dataset.i)], st = this._hass.states[c.entity];
      el.querySelector('.nm').textContent = this._ctlName(c);
      el.classList.toggle('na', !!c.entity && (!st || st.state === 'unavailable'));
      if (c.type === 'slider') {
        const s = this._slider(c), r = el.querySelector('input');
        if (this._dragging === el) return;
        r.min = s.min; r.max = s.max; r.step = s.step;
        r.value = isNum(s.val) ? s.val : s.min;
        el.querySelector('.val').textContent = isNum(s.val) ? `${this._fmt(s.val)}${s.unit ? ` ${s.unit}` : ''}` : '–';
      } else if (c.type !== 'button') el.classList.toggle('off', !st || ['off', 'closed', 'unavailable', 'unknown', 'idle', 'standby', 'not_home', 'locked'].includes(st.state));
    });
  }

  _bindSlider(el, c) {
    const r = el.querySelector('input');
    const show = () => { const s = this._slider(c); el.querySelector('.val').textContent = `${this._fmt(Number(r.value))}${s.unit ? ` ${s.unit}` : ''}`; };
    r.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); this._dragging = el; });
    r.addEventListener('input', show);
    r.addEventListener('change', () => {
      const [d, s, data] = this._slider(c).call(Number(r.value));
      this._hass.callService(d, s, data, { entity_id: c.entity });
      setTimeout(() => { if (this._dragging === el) this._dragging = null; this._updateControls(); }, 800);
    });
    r.addEventListener('blur', () => { if (this._dragging === el) this._dragging = null; });
  }

  _pressControl(c) {
    const act = c.tap_action;
    if (act) {
      this.dispatchEvent(new CustomEvent('hass-action', { bubbles: true, composed: true, detail: { action: 'tap', config: { entity: c.entity, tap_action: typeof act === 'string' ? { action: act } : act } } }));
      return;
    }
    if (!c.entity) return;
    const d = c.entity.split('.')[0];
    const svc = { button: ['button', 'press'], input_button: ['input_button', 'press'], script: ['script', 'turn_on'], scene: ['scene', 'turn_on'], automation: ['automation', 'trigger'], lock: null, cover: null }[d];
    if (svc && c.type === 'button') this._hass.callService(svc[0], svc[1], {}, { entity_id: c.entity });
    else if (d === 'lock') this._hass.callService('lock', this._hass.states[c.entity]?.state === 'locked' ? 'unlock' : 'lock', {}, { entity_id: c.entity });
    else this._hass.callService('homeassistant', 'toggle', {}, { entity_id: c.entity });
  }

  _bindPointer() {
    const svg = this._svg;
    const pos = (ev) => { const r = svg.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const touches = new Map();
    let drag = null, pan = null, pinch = null;
    const zoomable = () => this._hover?.type === 'time' && this._cfg.zoom !== false && !['sparkline', 'stat'].includes(this._cfg.chart_type);
    const view = () => this._zoom || [this._win.start, this._win.end];
    const dist = () => { const [a, b] = [...touches.values()]; return Math.max(24, Math.abs(a - b)); };

    svg.addEventListener('pointerdown', (ev) => {
      const [x, y] = pos(ev);
      if (ev.pointerType !== 'mouse') {
        if (zoomable()) {
          touches.set(ev.pointerId, x);
          try { svg.setPointerCapture(ev.pointerId); } catch { /* redan släppt */ }
          if (touches.size === 2) {
            const [a, b] = [...touches.values()];
            pinch = { dist: dist(), span: view()[1] - view()[0], at: this._hover.T((a + b) / 2) };
            pan = null; this._press = null; this._tip.style.display = 'none';
            return;
          }
          if (this._zoom) pan = { x, view: [...this._zoom], moved: false };
        }
        this._pressStart(ev);
        this._move(x, y);
        return;
      }
      if (ev.button) return;
      this._pressStart(ev);
      if (zoomable()) { drag = x; svg.setPointerCapture(ev.pointerId); } else this._move(x, y);
    });

    svg.addEventListener('pointermove', (ev) => {
      const [x, y] = pos(ev);
      this._pressMove(ev);
      if (touches.has(ev.pointerId)) touches.set(ev.pointerId, x);
      if (pinch) {
        if (touches.size < 2) return;
        const [a, b] = [...touches.values()], mid = (a + b) / 2;
        const { pad, iw } = this._hover;
        const span = (pinch.span * pinch.dist) / dist();
        const from = pinch.at - clamp((mid - pad.l) / iw, 0, 1) * span;
        this._zoomTo(from, from + span);
      } else if (pan) {
        if (Math.abs(x - pan.x) < 6 && !pan.moved) return;
        pan.moved = true; this._press = null; this._tip.style.display = 'none';
        const shift = ((pan.x - x) / this._hover.iw) * (pan.view[1] - pan.view[0]);
        this._zoomTo(pan.view[0] + shift, pan.view[1] + shift, true);
      } else if (drag !== null) {
        if (Math.abs(x - drag) < 4) return;
        const { pad, ih } = this._hover;
        this._svg.querySelector('.cross').innerHTML = rect(Math.min(drag, x), pad.t, Math.abs(x - drag), ih, this._th.accent, 2, 'opacity=".2"');
        this._tip.style.display = 'none';
      } else this._move(x, y);
    });

    const release = (ev, cancelled) => {
      touches.delete(ev.pointerId);
      if (pinch) { if (!touches.size) pinch = null; this._press = null; return; }
      pan = null;
      if (drag !== null) {
        const x = pos(ev)[0];
        if (!cancelled && Math.abs(x - drag) > 8) { this._press = null; this._setZoom([this._hover.T(Math.min(drag, x)), this._hover.T(Math.max(drag, x))]); }
        drag = null;
      }
      if (cancelled) this._press = null; else this._pressEnd(ev);
    };
    svg.addEventListener('pointerup', (ev) => release(ev, false));
    svg.addEventListener('pointercancel', (ev) => release(ev, true));
    svg.addEventListener('pointerleave', () => { this._tip.style.display = 'none'; const c = svg.querySelector('.cross'); if (c) c.innerHTML = ''; });

    /* Ctrl + hjul (och nyp på styrplatta) zoomar; zoom_wheel: true zoomar även utan Ctrl */
    svg.addEventListener('wheel', (ev) => {
      if (!zoomable() || !(ev.ctrlKey || ev.metaKey || this._cfg.zoom_wheel)) return;
      ev.preventDefault();
      const [from, to] = view(), at = this._hover.T(clamp(pos(ev)[0], this._hover.pad.l, this._hover.pad.l + this._hover.iw));
      const k = Math.exp(clamp(ev.deltaY, -120, 120) * (ev.ctrlKey ? 0.006 : 0.0025));
      this._zoomTo(at - (at - from) * k, at + (to - at) * k);
    }, { passive: false });
  }

  /* håller zoomen inom kortets period och minst fem minuter bred */
  _zoomTo(from, to, keepSpan) {
    const { start, end } = this._win, full = end - start;
    let span = clamp(to - from, Math.min(5 * MIN, full), full);
    if (!keepSpan) from += (to - from - span) / 2;
    from = clamp(from, start, end - span);
    this._zoom = span >= full * 0.999 ? null : [from, from + span];
    if (!this._zoomFrame) this._zoomFrame = requestAnimationFrame(() => { this._zoomFrame = null; this._render(); });
  }

  /* ----- tryck, håll och dubbeltryck ----- */
  _bindActions(el) {
    el.addEventListener('contextmenu', (ev) => { if (this._cfg.hold_action) ev.preventDefault(); });
  }

  _pressStart(ev) {
    this._press = { x: ev.clientX, y: ev.clientY, at: Date.now() };
  }

  _pressMove(ev) {
    if (this._press && Math.hypot(ev.clientX - this._press.x, ev.clientY - this._press.y) > 10) this._press = null;
  }

  _pressEnd(ev) {
    const press = this._press;
    this._press = null;
    if (!press) return;
    const cfg = this._cfg, live = LIVE_TYPES.includes(cfg.chart_type);
    if (cfg.hold_action && Date.now() - press.at >= 500) { clearTimeout(this._tapTimer); this._tapTimer = null; this._run('hold', ev); return; }
    const again = this._tapTimer;
    clearTimeout(this._tapTimer); this._tapTimer = null;
    const second = again || (this._lastTap && Date.now() - this._lastTap < 300);
    this._lastTap = Date.now();
    if (second && this._zoom) { this._lastTap = 0; this._setZoom(null); return; }
    if (second && cfg.double_tap_action) { this._lastTap = 0; this._run('double_tap', ev); return; }
    /* levande diagram öppnar information vid tryck även utan inställning, datadiagram visar bara verktygstips */
    if (!cfg.tap_action && !live) return;
    if (!cfg.double_tap_action) { this._run('tap', ev); return; }
    const point = { clientX: ev.clientX };
    this._tapTimer = setTimeout(() => { this._tapTimer = null; this._run('tap', point); }, 280);
  }

  _run(kind, ev) {
    const cfg = this._cfg, action = cfg[`${kind}_action`] || (kind === 'tap' ? { action: 'more-info' } : null);
    if (!action || action.action === 'none') return;
    let entity = action.entity;
    if (!entity && LIVE_TYPES.includes(cfg.chart_type)) {
      const items = this._liveItems || [], box = this._canvas.getBoundingClientRect();
      entity = items[Math.floor(((ev.clientX - box.left) / box.width) * items.length)]?.entity;
    }
    entity = entity || this._series?.find((s) => !s.hidden && s.cfg.entity)?.cfg.entity;
    this._tip.style.display = 'none';
    /* Home Assistant sköter själva åtgärden, inklusive bekräftelsedialogen */
    this.dispatchEvent(new CustomEvent('hass-action', { bubbles: true, composed: true, detail: { action: kind, config: { entity, [`${kind}_action`]: action } } }));
  }

  /* aktuellt värde: tillståndet direkt när det går, annars senaste punkten */
  _current(s) {
    const e = s.cfg;
    if (s.state && !e.formula && !s.grouped && !isPlanned(e) && e.price === undefined) {
      const [p] = transform(e, this._hass, [{ t: 0, v: toNum(e.attribute ? s.state.attributes[e.attribute] : s.state.state) }]);
      return p.v;
    }
    return summarize(s).last?.v ?? null;
  }

  setDemo(fraction) { this._demo = fraction; this._render(); }

  _renderLive(type, th, height) {
    const cfg = this._cfg;
    const items = this._series.filter((s) => !s.hidden).map((s) => {
      const [min, max] = rangeOf(cfg, s);
      const value = isNum(this._demo) ? min + (max - min) * this._demo : this._current(s);
      let f = isNum(value) ? clamp((value - min) / (max - min), 0, 1) : 0;
      if (cfg.reverse) f = 1 - f;
      return { f, value: value ?? min, min, max, unit: s.unit, name: s.name, entity: s.cfg.entity, text: isNum(value) ? this._fmt(value, s) : '–', color: thresholdColor(cfg.thresholds, value) || (s.cfg.color ? s.color : null) };
    });
    this._liveItems = items;
    this._scene = this._scene || new LiveScene(this._canvas);
    const rgb = hexRgb(th.text);
    this._scene.update(items, { width: this._plot.clientWidth || this._width || 380, height, cfg, type, lang: this._lang(), motion: cfg.motion, th: { ...th, dark: rgb[0] + rgb[1] + rgb[2] > 380 } });
  }

  _checkAlert() {
    const above = limit(this._cfg.alert_above), below = limit(this._cfg.alert_below);
    const hit = (above !== null || below !== null) && this._series.some((s) => { const v = this._current(s); return isNum(v) && ((above !== null && v > above) || (below !== null && v < below)); });
    this._card.classList.toggle('alert', hit);
  }

  _setZoom(z) { this._zoom = z; this._render(); }

  _move(px, py) {
    const h = this._hover;
    if (!h || this._cfg.show.tooltip === false) return;
    let title = '', rows = [];
    if (h.type === 'item') {
      const el = this.shadowRoot.elementFromPoint?.(px + this._svg.getBoundingClientRect().left, py + this._svg.getBoundingClientRect().top);
      const item = h.items[el?.dataset?.i];
      if (!item) { this._tip.style.display = 'none'; return; }
      ({ title, rows } = item);
    } else {
      const t = h.T(clamp(px, h.pad.l, h.pad.l + h.iw));
      let marks = '', best = null;
      for (const s of this._series) {
        if (this._hidden.has(s.index) || !s.points.length) continue;
        /* binärsök närmaste punkt */
        const bar = ['bar', 'candle'].includes(h.typeOf(s));
        let lo = 0, hi = s.points.length - 1;
        while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s.points[m].t <= t) lo = m; else hi = m - 1; }
        let p = s.points[lo];
        const n = s.points[lo + 1];
        if (!bar && n && Math.abs(n.t - t) < Math.abs(p.t - t)) p = n;
        if (!isNum(p.v)) continue;
        const sc = h.scales[h.sideOf(s)];
        rows.push([s.color, this._fmt(p.v, s), s.name]);
        if (!bar) marks += `<circle cx="${f1(h.X(p.t))}" cy="${f1(sc.y(p.v))}" r="4.5" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`;
        const q = this._prevSeries?.[s.index];
        if (q) {
          const near = q.points.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), q.points[0]);
          if (near && isNum(near.v)) rows.push([s.color, this._fmt(near.v, s), LANG[this._lang()].prev]);
        }
        if (best === null || Math.abs(p.t - t) < Math.abs(best - t)) best = p.t;
      }
      if (best === null) return;
      const near = (h.T(h.pad.l + 5) - h.T(h.pad.l));
      for (const ev of h.events || []) {
        const hit = ev.spans.find(([a, b]) => t >= a - near && t <= b + near);
        if (hit) rows.push([ev.color, ev.name, hit[2] || new Date(hit[0]).toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' })]);
      }
      const cross = this._svg.querySelector('.cross');
      cross.innerHTML = `<line x1="${f1(px)}" x2="${f1(px)}" y1="${h.pad.t}" y2="${h.pad.t + h.ih}" stroke="${this._th.muted}" stroke-dasharray="3 3"/>${marks}`;
      title = new Date(best).toLocaleString(this._locale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    }
    this._tip.innerHTML = `<h4>${esc(title)}</h4>` + rows.map((r) => `<div><i class="dot" style="background:${esc(r[0])}"></i><b>${esc(r[1])}</b><span class="n">${esc(r[2])}</span></div>`).join('');
    this._tip.style.display = 'block';
    const w = this._tip.offsetWidth;
    this._tip.style.left = `${clamp(px + 14 + w > this._plot.clientWidth ? px - w - 14 : px + 14, 0, Math.max(0, this._plot.clientWidth - w))}px`;
    this._tip.style.top = `${Math.max(0, py - this._tip.offsetHeight - 10)}px`;
  }

  _lang() { return uiLang(this._hass, this._cfg); }
  _locale() {
    const own = this._hass?.locale?.language || 'sv-SE';
    const lang = this._lang();
    return String(own).startsWith(lang) ? own : lang === 'sv' ? 'sv-SE' : 'en-GB';
  }

  _fmt(v, s, bare) {
    if (!isNum(v)) return '–';
    let d = s?.decimals ?? this._cfg.decimals;
    if (d === undefined || d === null) { const a = Math.abs(v); d = a >= 100 ? 0 : a >= 10 ? 1 : 2; }
    const opts = { maximumFractionDigits: d, minimumFractionDigits: bare && !s ? 0 : s?.decimals ?? 0 };
    const text = v.toLocaleString(this._locale(), opts);
    return bare || !s?.unit ? text : `${text} ${s.unit}`;
  }

  async _load(first) {
    if (!this._hass || !this._cfg) return;
    const seq = ++this._seq;
    const cfg = clone(this._cfg);
    if (this._range) delete cfg.period;
    if (first && !this._series) this._msg.textContent = LANG[this._lang()].loading;
    try {
      let win = timeWindow(cfg, this._range);
      const eventWin = this._eventWindow(cfg, win);
      /* år mot år har ett eget fönster: hela kalenderår ur långtidsstatistiken, per månad */
      if (cfg.chart_type === 'yearly') {
        const years = clamp(Math.round(toNum(cfg.years) || 3), 2, 6);
        win = { start: new Date(new Date().getFullYear() - years + 1, 0, 1).getTime(), end: Date.now() };
        cfg.period = 'month';
        cfg.entities = cfg.entities.map((e) => ({ ...e, source: 'statistics', period: 'month' }));
      }
      const shift = cfg.compare && CARTESIAN.includes(cfg.chart_type) ? (cfg.compare === true || cfg.compare === 'previous' ? win.end - win.start : dur(cfg.compare)) : 0;
      const [series, prev, events] = await Promise.all([
        loadSeries(this._hass, cfg, win), shift ? loadSeries(this._hass, cfg, win, shift) : null,
        loadEvents(this._hass, cfg, eventWin).catch(() => []),
      ]);
      if (seq !== this._seq) return;
      this._series = series;
      this._events = events;
      this._eventWin = eventWin;
      this._win = win;
      this._prevSeries = prev ? prev.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p, t: p.t + shift })) })) : null;
      this._loadError = '';
    } catch (err) {
      if (seq !== this._seq) return;
      this._loadError = err.message || String(err);
      this._series = this._series || [];
      this._win = this._win || timeWindow(cfg, this._range);
    }
    this._render();
  }

  /* diagram över tid använder kortets period; övriga visar minst ett dygn (eller events_hours) */
  _eventWindow(cfg, win) {
    if (CARTESIAN.includes(cfg.chart_type)) return win;
    const hours = toNum(cfg.events_hours);
    if (hours > 0 && !this._range) return { start: Date.now() - hours * HOUR, end: Date.now() };
    const end = Math.min(win.end, Date.now());
    return end - win.start >= 23 * HOUR || this._range ? { start: win.start, end } : { start: end - DAY, end };
  }

  /* händelserad under diagram som saknar egen tidsaxel för händelser */
  _renderEventStrip(type) {
    const list = CARTESIAN.includes(type) ? [] : this._events || [];
    if (!list.length) { this._strip.innerHTML = ''; return; }
    const { start, end } = this._eventWin, len = end - start || 1, en = this._lang() === 'en';
    const when = (t) => new Date(t).toLocaleString(this._locale(), end - t < DAY ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' });
    this._strip.innerHTML = list.map((v) => {
      const last = v.spans[v.spans.length - 1];
      const marks = v.spans.map(([a, b]) => `<b style="left:${f1(clamp((a - start) / len, 0, 0.99) * 100)}%;width:${f1(clamp((b - a) / len, 0, 1) * 100)}%;background:${esc(v.color)}"></b>`).join('');
      const text = v.active ? (en ? 'Active now' : 'Aktiv nu') : last ? when(last[1]) : '–';
      return `<div class="row" data-ev="${esc(v.entity)}"><span class="n"><i class="dot" style="background:${esc(v.color)}"></i>${esc(v.name)}${v.spans.length > 1 ? ` (${v.spans.length})` : ''}</span><span class="track">${marks}</span><span class="when${v.active ? ' on' : ''}">${esc(text)}</span></div>`;
    }).join('') + `<div class="span">${en ? 'Events, last' : 'Händelser, senaste'} ${len > 48 * HOUR ? `${Math.round(len / DAY)} ${en ? 'days' : 'dygn'}` : `${Math.round(len / HOUR)} h`}</div>`;
  }

  _theme() {
    const base = THEMES[this._cfg.theme] || THEMES.auto;
    const css = getComputedStyle(this);
    const v = (n, f) => css.getPropertyValue(n).trim() || f;
    const auto = !base.bg;
    return {
      ...base, auto,
      text: auto ? v('--primary-text-color', '#e5e7eb') : base.text,
      muted: auto ? v('--secondary-text-color', '#9ca3af') : base.muted,
      pop: auto ? v('--card-background-color', '#1f2430') : this._cfg.theme === 'paper' ? '#ffffff' : '#151a28',
      pal: this._cfg.colors?.length ? this._cfg.colors : base.pal,
      accent: this._cfg.accent || (auto ? v('--primary-color', '#38bdf8') : base.pal[0]),
      glow: this._cfg.show.glow === true ? base.glow || 5 : this._cfg.show.glow === false ? 0 : base.glow,
    };
  }

  _color(c, i, th) {
    if (!c) return th.pal[i % th.pal.length];
    const m = String(c).match(/^var\((--[\w-]+)\)$/);
    if (m) return getComputedStyle(this).getPropertyValue(m[1]).trim() || th.pal[i % th.pal.length];
    return esc(c);
  }

  _sun() {
    const sun = this._hass.states['sun.sun']?.attributes;
    const of = (iso, f) => { if (!iso) return f; const d = new Date(iso); return d.getHours() * HOUR + d.getMinutes() * MIN; };
    return { rise: of(sun?.next_rising, 6 * HOUR), set: of(sun?.next_setting, 18 * HOUR) };
  }

  _render() {
    if (!this._series || !this._hass || !this._card) return;
    const cfg = this._cfg, th = this._theme(), L = LANG[this._lang()];
    this._th = th;
    limitStates = this._hass.states;
    const card = this._card;
    card.classList.toggle('themed', !th.auto && !cfg.transparent);
    card.classList.toggle('clear', !!cfg.transparent);
    const vars = {
      '--ng-text': th.text, '--ng-muted': th.muted, '--ng-grid': th.grid, '--ng-accent': th.accent, '--ng-pop': th.pop,
      '--ng-bg': cfg.background || th.bg, '--ng-border': th.border || 'none', '--ng-radius': `${cfg.radius ?? th.radius ?? 16}px`,
      '--ng-blur': th.blur ? `blur(${th.blur}px)` : 'none', '--ng-full': th.auto ? th.pop : th.bg,
    };
    /* i ett eget stilblad med låg vikt, så att card-mod kan ändra variablerna */
    const sheet = this.shadowRoot.querySelector('style.vars');
    const css = `:where(ha-card){${Object.entries(vars).map(([k, v]) => `${k}:${String(v).replace(/[{};<>]/g, '')}`).join(';')}}`;
    if (sheet.textContent !== css) sheet.textContent = css;
    const now = getComputedStyle(card);
    for (const [key, name] of [['text', '--ng-text'], ['muted', '--ng-muted'], ['grid', '--ng-grid'], ['accent', '--ng-accent']]) {
      const value = now.getPropertyValue(name).trim();
      if (value && value !== String(vars[name]).trim()) th[key] = esc(value);
    }
    card.classList.toggle('actions', !!cfg.tap_action);

    for (const s of this._series) {
      s.color = this._color(s.cfg.color, s.index, th);
      s.hidden = this._hidden.has(s.index);
    }
    const type = cfg.chart_type;

    /* huvudvärden */
    const chipBox = this.shadowRoot.querySelector('.chips');
    if (chipBox) chipBox.style.display = type === 'yearly' || type === 'compass' ? 'none' : '';
    const showValues = cfg.show.header && cfg.show.states !== false && (CARTESIAN.includes(type) || type === 'stat' || cfg.show.states === true);
    this._values.classList.toggle('big', type === 'stat');
    this._values.innerHTML = !showValues ? '' : this._series.filter((s) => !s.cfg.hide_state && s.cfg.show?.in_header !== false).map((s) => {
      const sum = summarize(s);
      const live = s.state && !s.grouped && !s.cfg.formula && !isPlanned(s.cfg);
      let v = sum.last?.v;
      if (isWeather(s.cfg)) v = (s.points.find((p) => p.t >= Date.now() - HOUR) || s.points[0])?.v;
      else if (s.cfg.data_attribute) v = [...s.points].reverse().find((p) => p.t <= Date.now())?.v ?? v;
      const mode = s.cfg.header_value || cfg.header_value;
      if (mode === 'sum' || (!mode && s.grouped && (isCounter(s.state) || s.cfg.price !== undefined))) v = sum.sum;
      else if (mode === 'avg') v = sum.avg;
      else if (mode === 'min') v = sum.min?.v;
      else if (mode === 'max') v = sum.max?.v;
      const text = live && !isNum(v) ? s.state.state : this._fmt(v, s, true);
      let delta = '';
      const wantDelta = cfg.show.delta ?? (type === 'stat' || !!this._prevSeries);
      if (wantDelta && isNum(v)) {
        let base = sum.first?.v, now = v;
        const q = this._prevSeries?.[s.index];
        if (q) { const b = summarize({ points: q.points.filter((p) => p.t <= Date.now()) }); now = s.grouped ? sum.sum : sum.avg; base = s.grouped ? b.sum : b.avg; }
        if (isNum(base) && isNum(now) && Math.abs(now - base) > 1e-9) {
          const up = now > base, good = up !== !!cfg.lower_is_better;
          delta = `<span class="delta" style="color:${good ? '#22c55e' : '#f87171'}">${up ? '▲' : '▼'} ${base ? `${Math.abs(((now - base) / Math.abs(base)) * 100).toFixed(1)}%` : this._fmt(Math.abs(now - base), s)}</span>`;
        }
      }
      return `<div class="val" data-e="${esc(s.cfg.entity || '')}"><div class="name"><i class="dot" style="background:${s.color}"></i>${esc(s.name)}</div>
        <b>${esc(text)}</b><small>${esc(s.unit)}</small>${delta}
        ${cfg.show.stats && sum.n ? `<div class="stats">${L.min} ${esc(this._fmt(sum.min.v, s, true))} · ${L.avg} ${esc(this._fmt(sum.avg, s, true))} · ${L.max} ${esc(this._fmt(sum.max.v, s, true))}</div>` : ''}</div>`;
    }).join('');

    /* diagrammet */
    const W = this._plot.clientWidth || this._width || 380;
    const full = this.shadowRoot.fullscreenElement === card;
    let H = Number(cfg.height) || { sankey: 280, windrose: 270, compass: 230, yearly: 230, profile: 220, boxplot: 230, glass: 280, thermometer: 300, branch: 260, battery: 260, plant: 270, bulb: 260, windmill: 260, picture: 280, bullet: Math.max(70, this._series.length * 52), sparkline: 80, stat: 70, ranking: Math.max(80, this._series.length * 38), timeline: this._series.length * 48 + 22, heatmap: 260, calendar: 170 }[type] || 210;
    if (full) H = Math.max(200, window.innerHeight - 190);
    const view = this._zoom || [this._win.start, this._win.end];
    const has = this._series.some((s) => s.points.length);
    this._msg.textContent = this._series.length === 0 && !this._loadError ? tr('Lägg till en entitet i editorn', this._lang()) : has ? '' : L.nodata;

    this._checkAlert();
    this._updateControls();
    this._renderEventStrip(type);
    const live = LIVE_TYPES.includes(type);
    this._canvas.hidden = !live;
    this._svg.style.display = live ? 'none' : '';
    if (live) {
      this._msg.textContent = this._series.length ? '' : tr('Lägg till en entitet i editorn', this._lang());
      this._err.textContent = [this._loadError, ...this._series.map((s) => s.error)].filter(Boolean).join(' · ');
      this._hover = null; this._legend.innerHTML = ''; this._zoomBtn.style.display = 'none'; this._tip.style.display = 'none';
      this._renderLive(type, th, H);
      this.shadowRoot.querySelectorAll('.chips button').forEach((b) => b.classList.remove('on'));
      return;
    }
    let out = { svg: '' };
    this._errors = [this._loadError, ...this._series.map((s) => s.error && `${s.name}: ${s.error}`)].filter(Boolean);
    if (has) {
      const ctx = {
        cfg, series: this._series, W, H, th, view, zoomed: !!this._zoom, events: this._events, lang: this._lang(), L, locale: this._locale(), palette: th.pal, prev: this._prevSeries || [],
        sun: cfg.show.sun ? this._sun() : null, current: (s) => this._current(s), fmt: (v, s, bare) => this._fmt(v, s, bare),
      };
      try {
        if (type === 'stat') {
          out = drawCartesian({ ...ctx, events: [], cfg: { ...cfg, chart_type: 'sparkline', thresholds: cfg.thresholds } });
          out.hover = out.hover && { ...out.hover };
        } else out = RENDER[type](ctx);
      } catch (err) { this._errors.push(err.message); }
    }
    const warnings = this._series.filter((s) => s.warning).map((s) => `${s.name}: ${this._lang() === 'en' ? s.warning.replace('h utan pris räknas inte med', 'h without a price are left out') : s.warning}`);
    this._err.textContent = [this._errors.length ? `${L.error}: ${this._errors.join(' · ')}` : '', ...warnings].filter(Boolean).join(' · ');
    this._hover = out.hover;
    this._svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this._svg.setAttribute('height', H);
    this._svg.classList.toggle('anim', !!this._animate);
    this._svg.innerHTML = (th.glow ? `<filter id="glow" filterUnits="userSpaceOnUse" x="-20" y="-20" width="${W + 40}" height="${H + 40}"><feGaussianBlur stdDeviation="${th.glow}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : '') + out.svg;
    if (has) this._animate = false;
    this._tip.style.display = 'none';

    this._zoomBtn.style.display = this._zoom ? 'block' : 'none';
    this._zoomBtn.textContent = L.reset;
    this.shadowRoot.querySelectorAll('.chips button').forEach((b) => b.classList.toggle('on', Number(b.dataset.h) === (this._range ?? (cfg.span && cfg.span !== 'rolling' ? 0 : Number(cfg.hours_to_show || 24)))));

    const legendTypes = !['gauge', 'rings', 'tank', 'radar', 'ranking', 'treemap', 'waterfall', 'bullet', 'sankey', 'windrose', 'compass', 'yearly', 'boxplot', 'timeline', 'heatmap', 'calendar', 'clock', 'xy', 'stat', 'sparkline'].includes(type);
    this._legend.innerHTML = cfg.show.legend && legendTypes && (this._series.length > 1 || ['pie', 'donut', 'rose'].includes(type))
      ? this._series.map((s) => `<button data-i="${s.index}" class="${s.hidden ? 'off' : ''}"><i class="dot" style="background:${s.color}"></i>${esc(s.name)}</button>`).join('') : '';
    if (cfg.show.legend && CARTESIAN.includes(type) && type !== 'sparkline') this._legend.innerHTML += (this._events || []).map((v) => `<span><i class="dot" style="background:${esc(v.color)};border-radius:2px"></i> ${esc(v.name)} (${v.spans.length})</span>`).join('');
  }

  _download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  _fileName(ext) { return `${(this._cfg.title || 'navet-graph').replace(/[^\p{L}\p{N}_-]+/gu, '_')}.${ext}`; }

  _exportCsv() {
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [(this._lang() === 'sv' ? ['tid', 'serie', 'värde', 'enhet'] : ['time', 'series', 'value', 'unit']).join(';')];
    for (const s of this._series || []) for (const p of s.points) {
      const v = isNum(p.v) ? String(p.v).replace('.', ',') : p.raw ?? '';
      rows.push([new Date(p.t).toLocaleString('sv-SE'), q(s.name), v, q(s.unit)].join(';'));
    }
    this._download(this._fileName('csv'), new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv' }));
  }

  _exportPng() {
    if (LIVE_TYPES.includes(this._cfg.chart_type)) { this._canvas.toBlob((b) => b && this._download(this._fileName('png'), b)); return; }
    const W = this._plot.clientWidth, H = Number(this._svg.getAttribute('height')), th = this._th, top = 34;
    const bg = th.auto ? th.pop : (String(th.bg).match(/#[0-9a-f]{6}(?![\s\S]*#[0-9a-f]{6})/i) || ['#101522'])[0];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W + 32}" height="${H + top + 20}" font-family="sans-serif">
      <rect width="100%" height="100%" fill="${bg}"/>${svgText(16, 22, this._cfg.title || '', th.text, 15, 'start', 700)}
      <g transform="translate(16,${top})">${this._svg.innerHTML.replace(/class="pulse"/g, '')}</g></svg>`;
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = (W + 32) * 2; cv.height = (H + top + 20) * 2;
      const g = cv.getContext('2d');
      g.scale(2, 2); g.drawImage(img, 0, 0);
      cv.toBlob((b) => b && this._download(this._fileName('png'), b));
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/&nbsp;/g, ' '))}`;
  }
}
/* ---------- visuell editor ---------- */
const ECSS = `
:host{display:block;color:var(--primary-text-color)}
.tabs{display:flex;gap:2px;border-bottom:1px solid var(--divider-color);margin-bottom:12px;overflow-x:auto}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.tabs button{padding:9px 12px;border-bottom:2px solid transparent;white-space:nowrap;color:var(--secondary-text-color)}
.tabs button.on{border-color:var(--primary-color);color:var(--primary-color);font-weight:600}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px;margin-bottom:12px}
.tile{border:1px solid var(--divider-color);border-radius:12px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px}
.tile.on{border-color:var(--primary-color);box-shadow:0 0 0 1px var(--primary-color);color:var(--primary-color)}
.tile svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.swatch{width:100%;height:30px;border-radius:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--secondary-text-color)}
label.check{flex-direction:row;align-items:center;gap:8px;color:var(--primary-text-color);font-size:13px}
input,select,textarea{font:inherit;font-size:14px;padding:8px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);min-width:0;width:100%;box-sizing:border-box}
input[type=checkbox]{width:18px;height:18px;accent-color:var(--primary-color)}
input[type=color]{padding:2px;height:38px}
textarea{font-family:monospace;font-size:12px;min-height:64px}
h4{margin:16px 0 8px;font-size:13px}
.ent{border:1px solid var(--divider-color);border-radius:10px;margin-bottom:8px}
.ent header{display:flex;align-items:center;gap:8px;padding:8px 10px}
.ent header button.name{flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ent .body{padding:0 10px 10px}
.row{display:flex;gap:8px;align-items:center}
.btn{background:var(--primary-color);color:var(--text-primary-color,#fff);border-radius:8px;padding:8px 14px;white-space:nowrap}
.hint{font-size:12px;color:var(--secondary-text-color);margin:6px 0}
.place{position:relative;aspect-ratio:16/10;border:1px dashed var(--divider-color);border-radius:12px;margin:8px 0 12px;background:repeating-linear-gradient(0deg,transparent 0 24px,rgba(128,128,128,.12) 24px 25px),repeating-linear-gradient(90deg,transparent 0 24px,rgba(128,128,128,.12) 24px 25px);touch-action:none;overflow:hidden}
.chip{position:absolute;transform:translate(-50%,-50%);background:var(--primary-color);color:var(--text-primary-color,#fff);border-radius:99px;padding:4px 10px;font-size:12px;cursor:grab;user-select:none;white-space:nowrap;max-width:90%;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
`;
const opts = (list) => list.map((o) => (Array.isArray(o) ? o : [o, o]));
const PRESETS = [
  ['Väderprognos 48 h', { chart_type: 'area', title: 'Väderprognos', hours_to_show: 1, hours_forward: 48, show: { min_max: true, now_line: true, sun: true } }, { forecast: 'temperature' }],
  ['Elkostnad per dag', { chart_type: 'bar', title: 'Elkostnad per dag', period: 'day', hours_to_show: 336, header_value: 'sum', show: { average: true } }, { price: 'sensor.ditt_elpris' }],
  ['Elkostnad per månad', { chart_type: 'bar', title: 'Elkostnad per månad', span: 'this_year', period: 'month', header_value: 'sum', show: { values: true } }, { price: 'sensor.ditt_elpris' }],
  ['Elpris idag & imorgon', { chart_type: 'bar', title: 'Elpris', span: 'today_tomorrow', color_by_threshold: true, thresholds: [{ value: -100, color: '#22c55e' }, { value: 1, color: '#eab308' }, { value: 2, color: '#ef4444' }], show: { now_line: true, dim_past: true, min_max: true, legend: false } }, { data_attribute: ['raw_today', 'raw_tomorrow'] }],
  ['Temperatur 48 h', { chart_type: 'area', title: 'Temperatur', theme: 'aurora', hours_to_show: 48, show: { min_max: true, sun: true, ranges: true, stats: true } }],
  ['Energi per dag', { chart_type: 'bar', title: 'Energi per dag', source: 'statistics', stat_type: 'change', period: 'day', hours_to_show: 336, stacked: true, header_value: 'sum', show: { average: true } }],
  ['Jämför med igår', { chart_type: 'line', title: 'Idag mot igår', span: 'today', compare: '24h', show: { now_line: true } }],
  ['CO₂-mätare', { chart_type: 'gauge', gauge: { min: 400, max: 1600, needle: true }, thresholds: [{ value: 400, color: '#22c55e' }, { value: 800, color: '#eab308' }, { value: 1100, color: '#ef4444' }] }],
  ['Batterinivåer', { chart_type: 'ranking', title: 'Batterier', hours_to_show: 1, value: 'last' }],
  ['Neon-nyckeltal', { chart_type: 'stat', theme: 'neon', hours_to_show: 24 }],
  ['Värmekarta 2 veckor', { chart_type: 'heatmap', source: 'statistics', period: 'hour', hours_to_show: 336 }],
];

const guessPrice = (hass) => Object.keys(hass?.states || {}).find((id) => /\/(k|m)wh$/i.test(hass.states[id].attributes.unit_of_measurement || '')) || '';

class NavetGraphEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); this._tab = 'chart'; this._open = -1; }

  setConfig(config) {
    const json = JSON.stringify(config);
    if (json === this._json) return;
    this._json = json;
    this._c = clone(config);
    /* ApexCharts-nycklar översätts när man börjar redigera */
    if (!this._c.entities && this._c.series) {
      const n = normalize(this._c);
      for (const k of ['series', 'graph_span', 'header', 'apex_config', 'yaxis', 'now']) delete n[k];
      delete n.show.header; if (!this._c.span?.start) delete n.span;
      this._c = n;
    }
    this._c.entities = (this._c.entities || []).map((e) => (typeof e === 'string' ? { entity: e } : e));
    for (const k of ['tap_action', 'hold_action', 'double_tap_action']) if (typeof this._c[k] === 'string') this._c[k] = { action: this._c[k] };
    for (const c of this._c.controls || []) if (typeof c.tap_action === 'string') c.tap_action = { action: c.tap_action };
    this._render();
  }

  set hass(h) { const first = !this._hass; this._hass = h; if (first && this._c) this._render(); }
  get _lang() { return uiLang(this._hass, this._c); }

  _emit(rerender) {
    const config = clone(this._c);
    config.entities = (config.entities || []).map((e) => (Object.keys(e).length === 1 && e.entity ? e.entity : e));
    this._json = JSON.stringify(config);
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
    if (rerender) this._render();
  }

  _get(path) { return path.split('.').reduce((o, k) => o?.[k], this._c); }

  _set(path, value) {
    const keys = path.split('.');
    let o = this._c;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]] = o[keys[i]] ?? {};
    const last = keys[keys.length - 1];
    if (value === '' || value === undefined) delete o[last];
    else o[last] = value;
  }

  _field(label, path, type = 'text', list, placeholder = '') {
    const v = this._get(path);
    if (type === 'check') {
      const def = /^show\.(header|legend|tooltip|grid|x_axis|y_axis|menu|pulse|states)$|^(animate|zoom)$/.test(path);
      return `<label class="check"><input type="checkbox" data-p="${path}" data-t="check" data-def="${def}" ${(v ?? def) ? 'checked' : ''}>${label}</label>`;
    }
    if (type === 'select') {
      return `<label>${label}<select data-p="${path}">${opts(list).map(([val, t]) => `<option value="${esc(val)}" ${String(v ?? '') === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    }
    if (type === 'color') {
      return `<label>${label}<div class="row"><input type="color" data-p="${path}" value="${/^#[0-9a-f]{6}$/i.test(v) ? v : '#38bdf8'}"><button data-clear="${path}">${v ? '✕' : 'auto'}</button></div></label>`;
    }
    if (type === 'json') {
      return `<label>${label}<textarea data-p="${path}" data-t="json" placeholder="${esc(placeholder)}">${v === undefined ? '' : esc(typeof v === 'string' ? v : JSON.stringify(v))}</textarea></label>`;
    }
    if (type === 'limit') {
      return `<label>${label}<input data-p="${path}" data-t="limit" value="${esc(v ?? '')}" placeholder="${esc(placeholder)}" list="ids"></label>`;
    }
    return `<label>${label}<input type="${type}" step="any" data-p="${path}" data-t="${type}" value="${esc(v ?? '')}" placeholder="${esc(placeholder)}" ${list ? 'list="ids"' : ''}></label>`;
  }

  _chartTab() {
    const c = this._c;
    return `<div class="tiles">${Object.entries(TYPES).map(([k, [name, d]]) => `<button class="tile ${(c.chart_type || 'line') === k ? 'on' : ''}" data-type="${k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${name}</button>`).join('')}</div>
    <div class="grid">
      ${this._field('Rubrik', 'title')}${this._field('Ikon (mdi:…)', 'icon')}
      ${this._field('Period', 'span', 'select', [['', 'Rullande (timmar)'], ['today', 'Idag'], ['yesterday', 'Igår'], ['today_tomorrow', 'Idag + imorgon'], ['tomorrow', 'Imorgon'], ['this_week', 'Denna vecka'], ['last_week', 'Förra veckan'], ['this_month', 'Denna månad'], ['last_month', 'Förra månaden'], ['this_year', 'I år']])}
      ${this._field('Timmar bakåt', 'hours_to_show', 'number', null, '24')}
      ${this._field('Timmar framåt (prognos)', 'hours_forward', 'number', null, '0')}
      ${this._field('Datakälla', 'source', 'select', [['', 'Historik'], ['statistics', 'Långtidsstatistik']])}
      ${this._field('Gruppering', 'period', 'select', [['', 'Auto'], ['5minute', '5 min'], ['15minute', '15 min'], ['hour', 'Timme'], ['day', 'Dag'], ['week', 'Vecka'], ['month', 'Månad']])}
      ${this._field('Beräkning', 'aggregate', 'select', [['', 'Auto'], ['mean', 'Medel'], ['min', 'Min'], ['max', 'Max'], ['median', 'Median'], ['first', 'Första'], ['last', 'Sista'], ['sum', 'Summa'], ['delta', 'Förbrukning (mätare)'], ['count', 'Antal']])}
      ${this._field('Jämför med', 'compare', 'select', [['', 'Ingen'], ['previous', 'Föregående period'], ['24h', 'Dagen före'], ['7d', 'Veckan före'], ['365d', 'Året före']])}
      ${this._field('Språk', 'language', 'select', [['', 'Automatiskt'], ['sv', 'Svenska'], ['en', 'English']])}
      ${this._field('Värde i rubrik', 'header_value', 'select', [['', 'Aktuellt'], ['sum', 'Summa'], ['avg', 'Medel'], ['min', 'Min'], ['max', 'Max']])}
    </div>${this._typeOptions(c.chart_type)}${this._actionFields()}`;
  }

  _controlFields() {
    const list = this._c.controls || [];
    const rows = list.map((v, i) => `<div class="ent"><div class="body" style="padding-top:10px"><div class="grid">
      ${this._field('Typ', `controls.${i}.type`, 'select', [['toggle', 'På/av-knapp'], ['slider', 'Reglage'], ['button', 'Knapp']])}
      ${this._field('Entitet', `controls.${i}.entity`, 'text', true)}${this._field('Namn', `controls.${i}.name`)}
      ${this._field('Vågrätt läge (0–100 %)', `controls.${i}.x`, 'number', null, '50')}${this._field('Lodrätt läge (0–100 %)', `controls.${i}.y`, 'number', null, '90')}
      ${v.type === 'slider' ? this._field('Bredd (%)', `controls.${i}.width`, 'number', null, '50') + this._field('Lägsta', `controls.${i}.min`, 'number') + this._field('Högsta', `controls.${i}.max`, 'number') + this._field('Steg', `controls.${i}.step`, 'number') : ''}
      ${v.type === 'button' ? this._field('Ikon (mdi:…)', `controls.${i}.icon`) + this._buttonAction(v, i) : ''}
      <label>&nbsp;<button class="btn" data-delctl="${i}">Ta bort</button></label></div></div></div>`).join('');
    const chips = list.map((v, i) => `<div class="chip" data-chip="${i}" style="left:${clamp(toNum(v.x) ?? 50, 0, 100)}%;top:${clamp(toNum(v.y) ?? 90, 0, 100)}%${v.type === 'slider' ? `;width:${clamp(toNum(v.width) ?? 50, 15, 100)}%` : ''}">${{ toggle: '◐', slider: '↔', button: '●' }[v.type || 'toggle']} ${esc(v.name || v.entity || i + 1)}</div>`).join('');
    return `<h4>Kontroller</h4><p class="hint">Lägg på/av-knappar, reglage och knappar ovanpå diagrammet. Dra dem på ytan nedan för att placera dem, eller skriv in procent. Ytan är ungefärlig, kontrollera i kortet.</p>
      ${list.length ? `<div class="place" id="place">${chips}</div>` : ''}${rows}<button class="btn" id="addctl">Lägg till kontroll</button>`;
  }

  /* åtgärd för en knapp utan JSON */
  _buttonAction(v, i) {
    const key = `controls.${i}.tap_action`, act = v.tap_action?.action ?? '';
    const sel = this._field('Åtgärd', `${key}.action`, 'select', [['', 'Automatiskt (efter entitet)'], ['perform-action', 'Anropa tjänst'], ['toggle', 'Slå av/på'], ['more-info', 'Mer information'], ['navigate', 'Gå till en vy'], ['url', 'Öppna länk'], ['none', 'Inget']]);
    let more = '';
    if (act === 'perform-action') more = this._field('Tjänst', `${key}.perform_action`, 'text', null, 'script.turn_on') + this._field('Mål (entitet)', `${key}.target.entity_id`, 'text', true) + this._field('Data (JSON)', `${key}.data`, 'json', null, '{"value":50}');
    else if (act === 'toggle' || act === 'more-info') more = this._field('Entitet', `${key}.entity`, 'text', true);
    else if (act === 'navigate') more = this._field('Sökväg', `${key}.navigation_path`, 'text', null, '/lovelace/energi');
    else if (act === 'url') more = this._field('Länk', `${key}.url_path`, 'text', null, 'https://…');
    return sel + more + (act && act !== 'none' ? this._field('Be om bekräftelse', `${key}.confirmation`, 'check') : '');
  }

  _bindPlacement() {
    const box = this.shadowRoot.querySelector('#place');
    if (!box) return;
    box.querySelectorAll('.chip').forEach((chip) => {
      const i = Number(chip.dataset.chip);
      chip.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        chip.setPointerCapture(ev.pointerId);
        const move = (e) => {
          const r = box.getBoundingClientRect();
          const x = Math.round(clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)), y = Math.round(clamp(((e.clientY - r.top) / r.height) * 100, 0, 100));
          chip.style.left = `${x}%`; chip.style.top = `${y}%`;
          this._set(`controls.${i}.x`, x); this._set(`controls.${i}.y`, y);
          for (const [k, v] of [['x', x], ['y', y]]) { const f = this.shadowRoot.querySelector(`[data-p="controls.${i}.${k}"]`); if (f) f.value = v; }
        };
        const done = () => { chip.removeEventListener('pointermove', move); chip.removeEventListener('pointerup', done); chip.removeEventListener('pointercancel', done); this._emit(false); };
        chip.addEventListener('pointermove', move); chip.addEventListener('pointerup', done); chip.addEventListener('pointercancel', done);
      });
    });
  }

  _actionFields() {
    const list = [['', 'Standard'], ['more-info', 'Mer information'], ['toggle', 'Slå av/på'], ['navigate', 'Gå till en vy'], ['url', 'Öppna länk'], ['none', 'Inget']];
    const rows = [['tap_action', 'Vid tryck'], ['hold_action', 'Vid långtryck'], ['double_tap_action', 'Vid dubbeltryck']].map(([key, label]) => {
      const action = this._c[key]?.action;
      const choices = action && !list.some(([v]) => v === action) ? [...list, [action, action]] : list;
      let extra = '';
      if (action === 'navigate') extra = this._field('Sökväg', `${key}.navigation_path`, 'text', null, '/lovelace/energi');
      else if (action === 'url') extra = this._field('Länk', `${key}.url_path`, 'text', null, 'https://…');
      else if (action === 'toggle' || action === 'more-info') extra = this._field('Annan entitet (valfritt)', `${key}.entity`, 'text', true);
      return `<div class="grid" style="margin-bottom:8px">${this._field(label, `${key}.action`, 'select', choices)}${extra}</div>`;
    }).join('');
    return `<h4>Åtgärder och zoom</h4>${rows}<p class="hint">Standard: levande diagram visar information vid tryck, övriga visar verktygstips. Zooma genom att nypa, dra med musen eller hålla Ctrl och rulla.</p>
      <div class="grid">${this._field('Zoom', 'zoom', 'check')}${this._field('Zooma med hjulet utan Ctrl', 'zoom_wheel', 'check')}</div>`;
  }

  _typeOptions(type) {
    const box = (hint, fields = '') => `<h4>${TYPES[type][0]}</h4><p class="hint">${hint}</p>${fields ? `<div class="grid">${fields}</div>` : ''}`;
    if (type === 'sankey') return box('Varje serie är ett band. Ange Från och Till per entitet under Entiteter för flera steg, annars går alla från samma startnod.', this._field('Startnodens namn', 'flow_root', 'text', null, 'Totalt'));
    if (type === 'compass') return box('Första entiteten är vindriktningen (grader eller väderstreck), den andra vindhastigheten. En väderentitet räcker ensam.');
    if (type === 'windrose') return box('Första entiteten är vindriktningen (grader eller väderstreck), den andra vindhastigheten. En väderentitet räcker ensam.', this._field('Antal sektorer', 'sectors', 'select', [['', '16'], ['8', '8']]) + this._field('Hastighetsgränser', 'speed_bins', 'json', null, '[2,5,8,11]'));
    if (type === 'yearly') return box('Visar den första entiteten månad för månad ur långtidsstatistiken.', this._field('Antal år', 'years', 'number', null, '3'));
    if (type === 'profile') return box('Medelvärdet för varje klockslag över hela perioden, med lägsta och högsta som band.');
    if (type === 'boxplot') return box('Spridningen per dag: strecket går från lägsta till högsta, lådan är den mittersta halvan och linjen medianen.');
    return '';
  }

  _entityTab() {
    const list = this._c.entities;
    return list.map((e, i) => `<div class="ent"><header><i style="width:12px;height:12px;border-radius:50%;background:${esc(e.color || PAL[i % PAL.length])}"></i>
      <button class="name" data-open="${i}">${esc(e.name || this._hass?.states[e.entity]?.attributes.friendly_name || e.entity || e.formula || 'Ny serie')}</button>
      <button data-move="${i},-1" title="Upp">▲</button><button data-move="${i},1" title="Ner">▼</button><button data-del="${i}" title="Ta bort">✕</button></header>
      ${this._open === i ? `<div class="body"><div class="grid">
        ${this._field('Entitet', `entities.${i}.entity`, 'text', true)}${this._field('Namn', `entities.${i}.name`)}
        ${this._field('Färg', `entities.${i}.color`, 'color')}
        ${this._field('Rita som', `entities.${i}.type`, 'select', [['', 'Som diagrammet'], ['line', 'Linje'], ['area', 'Yta'], ['bar', 'Staplar'], ['scatter', 'Punkter'], ['candle', 'Ljusstakar']])}
        ${this._field('Y-axel', `entities.${i}.axis`, 'select', [['', 'Vänster'], ['right', 'Höger']])}
        ${this._field('Kurva', `entities.${i}.curve`, 'select', [['', 'Auto'], ['smooth', 'Mjuk'], ['linear', 'Rak'], ['step', 'Trappa']])}
        ${this._field('Attribut', `entities.${i}.attribute`)}${this._field('Enhet', `entities.${i}.unit`)}
        ${this._field('Decimaler', `entities.${i}.decimals`, 'number')}${this._field('Linjebredd', `entities.${i}.line_width`, 'number')}
        ${this._field('Streckning', `entities.${i}.dash`, 'text', null, '6 4')}${this._field('Multiplicera', `entities.${i}.multiply`, 'number')}
        ${this._field('Addera', `entities.${i}.offset_value`, 'number')}
        ${this._field('Min (siffra eller entitet)', `entities.${i}.min`, 'limit')}${this._field('Max (siffra eller entitet)', `entities.${i}.max`, 'limit')}
        ${this._field('Invertera', `entities.${i}.invert`, 'check')}${this._field('Dölj i rubrik', `entities.${i}.hide_state`, 'check')}
      </div>${this._c.chart_type === 'sankey' ? `<h4>Flöde</h4><div class="grid">${this._field('Från', `entities.${i}.flow_from`, 'text', null, 'Sol')}${this._field('Till', `entities.${i}.flow_to`, 'text', null, 'Huset')}</div>` : ''}${String(e.entity || '').startsWith('weather.') ? `<h4>Väderprognos</h4><div class="grid">
        ${this._field('Prognosvärde', `entities.${i}.forecast`, 'select', [['', 'Temperatur'], ...WEATHER_FIELDS.slice(1)])}
        ${this._field('Prognostyp', `entities.${i}.forecast_type`, 'select', [['', 'Auto'], ['hourly', 'Per timme'], ['daily', 'Per dag'], ['twice_daily', 'Två gånger per dag']])}</div>` : `<h4>Elkostnad (energimätare)</h4><div class="grid">
        ${this._field('Pris: entitet eller fast kr/kWh', `entities.${i}.price`, 'text', true)}
        ${this._field('Påslag per kWh (nät, skatt)', `entities.${i}.price_add`, 'number', null, '0')}
        ${this._field('Moms att lägga på (%)', `entities.${i}.price_vat`, 'number', null, '0')}</div>`}
      <h4>Avancerat</h4><div class="grid">
        ${this._field('Prognos-/prisattribut', `entities.${i}.data_attribute`, 'json', null, '["raw_today","raw_tomorrow"]')}
        ${this._field('Formel', `entities.${i}.formula`, 'text', null, 'sol - hus')}
        ${this._field('Formelns variabler', `entities.${i}.vars`, 'json', null, '{"sol":"sensor.sol","hus":"sensor.hus"}')}
        ${this._field('Omräkning (x)', `entities.${i}.transform`, 'text', null, 'x / 1000')}
      </div></div>` : ''}</div>`).join('') +
      `<div class="row"><input id="add" list="ids" placeholder="Sök entitet…"><button class="btn" id="addbtn">Lägg till</button></div>`;
  }

  _eventTab() {
    const list = this._c.events || [];
    return `<p class="hint">Visar i grafen när något hände: dörr öppnad, värme på, automation körd. Fungerar i alla diagramtyper.</p><p class="hint">I linje-, yt-, stapel-, punkt- och ljusstaksdiagram ritas de i grafen. I övriga visas en händelserad under diagrammet.</p>${CARTESIAN.includes(this._c.chart_type) ? '' : `<div class="grid" style="margin-bottom:10px">${this._field('Händelserad: timmar bakåt', 'events_hours', 'number', null, '24')}</div>`}
    ${list.map((v, i) => `<div class="ent"><div class="body" style="padding-top:10px"><div class="grid">
      ${this._field('Entitet', `events.${i}.entity`, 'text', true)}${this._field('Namn', `events.${i}.name`)}
      ${this._field('Tillstånd', `events.${i}.state`, 'text', null, 'on')}${this._field('Attribut', `events.${i}.attribute`, 'text', null, 'hvac_action')}
      ${this._field('Färg', `events.${i}.color`, 'color')}<label>&nbsp;<button class="btn" data-delev="${i}">Ta bort</button></label></div></div></div>`).join('')}
    <button class="btn" id="addev">Lägg till händelse</button>`;
  }

  _styleTab() {
    return `<div class="tiles">${Object.entries(THEMES).map(([k, t]) => `<button class="tile ${(this._c.theme || 'auto') === k ? 'on' : ''}" data-theme="${k}"><div class="swatch" style="background:${t.bg || 'var(--card-background-color)'};border:1px solid var(--divider-color);display:flex;gap:3px;align-items:center;justify-content:center">${t.pal.slice(0, 4).map((p) => `<i style="width:8px;height:8px;border-radius:50%;background:${p}"></i>`).join('')}</div>${t.name}</button>`).join('')}</div>
    <div class="grid">${this._field('Höjd (px)', 'height', 'number', null, 'auto')}${this._field('Hörnradie', 'radius', 'number')}${this._field('Linjebredd', 'line_width', 'number', null, '2.4')}
      ${this._field('Accentfärg', 'accent', 'color')}${this._field('Egen bakgrund (CSS)', 'background')}</div>
    <h4>Visa</h4><div class="grid">
      ${[['header', 'Rubrik'], ['states', 'Värden'], ['legend', 'Förklaring'], ['ranges', 'Periodknappar'], ['menu', 'Meny (export, helskärm)'], ['tooltip', 'Verktygstips'], ['grid', 'Rutnät'], ['x_axis', 'X-axel'], ['y_axis', 'Y-axel'], ['stats', 'Min/medel/max'], ['delta', 'Förändring i %'], ['min_max', 'Markera topp/botten'], ['average', 'Medellinje'], ['trend', 'Trendlinje'], ['band', 'Min–max-band'], ['points', 'Punkter'], ['values', 'Värden på staplar'], ['now_line', 'Nu-linje'], ['dim_past', 'Tona passerad tid'], ['sun', 'Skugga natten'], ['glow', 'Glöd'], ['pulse', 'Pulserande punkt']].map(([k, t]) => this._field(t, `show.${k}`, 'check')).join('')}
      ${this._field('Animationer', 'animate', 'check')}${this._field('Zooma med musen', 'zoom', 'check')}${this._field('Genomskinlig', 'transparent', 'check')}${this._field('Staplade staplar', 'stacked', 'check')}${this._field('Lägre är bättre', 'lower_is_better', 'check')}</div>`;
  }

  _axisTab() {
    const th = this._c.thresholds || [];
    return `<div class="grid">${this._field('Vänster min', 'y_axis.min', 'number')}${this._field('Vänster max', 'y_axis.max', 'number')}${this._field('Höger min', 'y_axis_right.min', 'number')}${this._field('Höger max', 'y_axis_right.max', 'number')}
      ${this._field('Mätare min', 'gauge.min', 'limit', null, '0')}${this._field('Mätare max', 'gauge.max', 'limit', null, '100')}${this._field('Mätarnål', 'gauge.needle', 'check')}
      ${this._field('Färgskala (värmekarta)', 'heatmap.scheme', 'select', [['', 'Termisk'], ['viridis', 'Viridis'], ['neon', 'Neon'], ['ocean', 'Hav'], ['traffic', 'Trafikljus']])}
      ${this._field('Staplar i histogram', 'bins', 'number', null, '20')}</div>
    <h4>Larmeffekt (kortet blinkar rött)</h4><div class="grid">${this._field('När värdet är över', 'alert_above', 'limit')}${this._field('När värdet är under', 'alert_below', 'limit')}${this._field('Mål (målstapel)', 'target', 'limit')}${this._field('Grönt/rött efter tecken (vattenfall)', 'color_by_sign', 'check')}</div>
    <h4>Trösklar</h4>${th.map((t, i) => `<div class="row" style="margin-bottom:6px"><input type="number" step="any" data-p="thresholds.${i}.value" data-t="number" value="${esc(t.value)}"><input type="color" style="width:56px" data-p="thresholds.${i}.color" value="${esc(t.color)}"><input data-p="thresholds.${i}.label" placeholder="Etikett" value="${esc(t.label || '')}"><button data-delth="${i}">✕</button></div>`).join('')}
    <button class="btn" id="addth">Lägg till tröskel</button><div class="grid" style="margin-top:10px">${this._field('Färga efter trösklar', 'color_by_threshold', 'check')}${this._field('Ta med trösklar i axeln', 'fit_thresholds', 'check')}</div>`;
  }

  _presetTab() {
    return `<p class="hint">En mall ställer in utseende och funktioner. Dina entiteter behålls.</p><div class="grid">${PRESETS.map((p, i) => `<button class="tile" style="padding:14px;font-size:13px" data-preset="${i}">${p[0]}</button>`).join('')}</div>
      <p class="hint">Har du ett ApexCharts-kort? Öppna kortets YAML och byt bara <b>type</b> till <b>custom:navet-graph-card</b>.</p>`;
  }

  _render() {
    if (!this._c) return;
    const tabs = [['preset', 'Mallar'], ['chart', 'Diagram'], ['entity', `Serier (${this._c.entities.length})`], ...(LIVE_TYPES.includes(this._c.chart_type) ? [['visual', 'Bild']] : []), ['controls', `Kontroller${(this._c.controls || []).length ? ` (${this._c.controls.length})` : ''}`], ['events', 'Händelser'], ['style', 'Utseende'], ['axis', 'Axlar & trösklar']];
    if (this._tab === 'visual' && !LIVE_TYPES.includes(this._c.chart_type)) this._tab = 'chart';
    const body = { preset: () => this._presetTab(), chart: () => this._chartTab(), entity: () => this._entityTab(), style: () => this._styleTab(), events: () => this._eventTab(), visual: () => this._visualTab(), controls: () => this._controlFields(), axis: () => this._axisTab() }[this._tab]();
    this.shadowRoot.innerHTML = `<style>${ECSS}</style><div class="tabs">${tabs.map(([k, t]) => `<button class="${this._tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>${body}
      <datalist id="ids">${Object.keys(this._hass?.states || {}).sort().map((id) => `<option value="${esc(id)}">${esc(this._hass.states[id].attributes.friendly_name || '')}</option>`).join('')}</datalist>`;
    translateDom(this.shadowRoot, this._lang);
    this._bindVisual();
    this._bindPlacement();
    const all = (q, fn) => this.shadowRoot.querySelectorAll(q).forEach((el) => fn(el));
    const click = (q, fn) => all(q, (el) => el.addEventListener('click', () => fn(el)));

    click('[data-tab]', (el) => { this._tab = el.dataset.tab; this._render(); });
    click('[data-type]', (el) => { this._c.chart_type = el.dataset.type; this._emit(true); });
    click('[data-theme]', (el) => { this._c.theme = el.dataset.theme; this._emit(true); });
    click('[data-open]', (el) => { const i = Number(el.dataset.open); this._open = this._open === i ? -1 : i; this._render(); });
    click('[data-del]', (el) => { this._c.entities.splice(Number(el.dataset.del), 1); this._open = -1; this._emit(true); });
    click('[data-move]', (el) => {
      const [i, d] = el.dataset.move.split(',').map(Number), j = i + d, a = this._c.entities;
      if (j < 0 || j >= a.length) return;
      [a[i], a[j]] = [a[j], a[i]]; this._open = -1; this._emit(true);
    });
    click('[data-clear]', (el) => { this._set(el.dataset.clear, undefined); this._emit(true); });
    click('[data-delth]', (el) => { this._c.thresholds.splice(Number(el.dataset.delth), 1); this._emit(true); });
    click('#addth', () => {
      const t = this._c.thresholds || (this._c.thresholds = []);
      t.push({ value: t.length ? Number(t[t.length - 1].value) + 10 : 0, color: ['#22c55e', '#eab308', '#ef4444', '#a855f7'][t.length % 4] });
      this._emit(true);
    });
    click('#addctl', () => { this._c.controls = [...(this._c.controls || []), { type: 'toggle', entity: '', x: 50, y: 90 }]; this._emit(true); });
    click('[data-delctl]', (el) => { this._c.controls.splice(Number(el.dataset.delctl), 1); if (!this._c.controls.length) delete this._c.controls; this._emit(true); });
    click('#addev', () => { this._c.events = [...(this._c.events || []), { entity: '' }]; this._emit(true); });
    click('[data-delev]', (el) => { this._c.events.splice(Number(el.dataset.delev), 1); if (!this._c.events.length) delete this._c.events; this._emit(true); });
    click('#addbtn', () => {
      const id = this.shadowRoot.querySelector('#add').value.trim();
      if (!id) return;
      /* en tom mallserie fylls först */
      const empty = this._c.entities.find((e) => !e.entity && !e.formula);
      if (empty) empty.entity = id; else this._c.entities.push({ entity: id });
      this._emit(true);
    });
    click('[data-preset]', (el) => {
      const [, conf, series] = PRESETS[Number(el.dataset.preset)];
      const { type, entities } = this._c;
      /* behåll kortets placering och synlighet */
      const keep = Object.fromEntries(['grid_options', 'layout_options', 'view_layout', 'visibility', 'card_mod', 'controls', 'tap_action', 'hold_action', 'double_tap_action', 'zoom', 'zoom_wheel', 'events', 'events_hours', 'currency', 'visual', 'alert_above', 'alert_below', 'motion', 'rpm_min', 'rpm_max', 'spin_reverse', 'anim_speed', 'anim_strength', 'anim_bubbles', 'anim_response'].filter((k) => this._c[k] !== undefined).map((k) => [k, this._c[k]]));
      const list = entities.length ? entities : [{}];
      const language = this._c.language;
      this._c = { type, ...keep, ...(language ? { language } : {}), ...clone(conf), entities: list.map((e) => {
        const add = clone(series || {});
        if (add.price !== undefined) add.price = e.price ?? guessPrice(this._hass);
        return { ...e, ...add };
      }) };
      if (this._c.title) this._c.title = tr(this._c.title, this._lang);
      this._tab = this._c.entities[0].entity ? 'chart' : 'entity';
      this._emit(true);
    });
    all('[data-p]', (el) => el.addEventListener('change', () => {
      const t = el.dataset.t;
      let v = el.value;
      if (t === 'check') v = el.checked === (el.dataset.def === 'true') ? undefined : el.checked;
      else if (t === 'number') v = v === '' ? '' : Number(v);
      else if (t === 'limit') { v = v.trim(); const n = Number(v.replace(',', '.')); if (v !== '' && Number.isFinite(n)) v = n; }
      else if (t === 'json' && /^\s*[[{]/.test(v)) {
        try { v = JSON.parse(v); } catch { el.style.borderColor = '#ef4444'; return; }
      }
      el.style.borderColor = '';
      this._set(el.dataset.p, v);
      const action = el.dataset.p.match(/^(\w+_action)\.action$/)?.[1];
      if (action && !v) delete this._c[action];
      const ctlAct = /^controls\.\d+\.tap_action\.action$/.test(el.dataset.p);
      if (ctlAct && !v) { const [, n] = el.dataset.p.split('.'); delete this._c.controls[n].tap_action; }
      this._emit(!!action || ctlAct || /^controls\.\d+\.type$/.test(el.dataset.p));
    }));
  }
}

if (!customElements.get('navet-graph-card')) {
  customElements.define('navet-graph-card', NavetGraphCard);
  customElements.define('navet-graph-card-editor', NavetGraphEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'navet-graph-card', name: 'Navet Graph', description: uiLang() === 'en' ? `Modern charts: ${Object.keys(TYPES).length} types, ${Object.keys(THEMES).length} themes` : `Moderna diagram: ${Object.keys(TYPES).length} typer, ${Object.keys(THEMES).length} teman`, preview: true });
  console.info(`%c NAVET GRAPH %c ${VERSION} `, 'background:#38bdf8;color:#000;font-weight:700', 'background:#111;color:#fff');
}
/* ---------- bildfliken: egna bilder och Gemini ---------- */
const KEY_STORE = 'navet-graph-gemini-key', MODEL_STORE = 'navet-graph-gemini-model';
const MODELS = ['gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-3-pro-image'];
const BG = 'on a plain, flat, solid pure magenta (#FF00FF) background with no shadow, no gradient, no text and no other objects';
const PROMPTS = [
  ['Ölglas: tomt (steg 1)', `Photorealistic studio photo of an empty tall beer glass, straight front view, centered, filling most of the frame, ${BG}.`, { mode: 'liquid', key: true, area: { left: 33, top: 14, width: 34, height: 72 } }, 'src'],
  ['Ölglas: fullt (steg 2, bygger på bilden)', 'Keep exactly the same glass, size, position, camera angle and magenta background. Only change: the glass is now completely full of golden lager with a white foam head and tiny bubbles.', { mode: 'reveal', key: true }, 'src_full', true],
  ['Termometer', `Photorealistic vintage dial thermometer without any needle, straight front view, centered, ${BG}.`, { mode: 'needle', key: true, pivot: { x: 50, y: 50 }, angle_from: -135, angle_to: 135 }, 'src'],
  ['Trädgren', `Photorealistic apple tree branch with leaves and apples, entering from the left edge and reaching horizontally to the right, side view, branch base at about 30 percent from the top, ${BG}.`, { mode: 'bend', key: true, pivot: { x: 2, y: 30 }, angle_from: -4, angle_to: 32 }, 'src'],
  ['Vattentunna', `Photorealistic wooden water barrel with the front cut away showing an empty inside, straight front view, centered, ${BG}.`, { mode: 'liquid', key: true, area: { left: 28, top: 20, width: 44, height: 62 } }, 'src'],
  ['Fläkt / rotor', `Photorealistic metal fan rotor seen exactly from the front, perfectly centered, ${BG}.`, { mode: 'spin', key: true, pivot: { x: 50, y: 50 } }, 'src'],
  ['Eget motiv', `Photorealistic ..., centered, ${BG}.`, null, 'src'],
];
const MODES = [['reveal', 'Fyll nedifrån'], ['liquid', 'Animerad vätska i bilden'], ['bend', 'Vinkla (hänger ner)'], ['needle', 'Visarnål'], ['spin', 'Rotera (fart efter värde)'], ['scale', 'Väx'], ['frames', 'Tona mellan flera bilder']];

async function geminiImage({ key, model, prompt, reference }) {
  const parts = [{ text: prompt }];
  if (reference) parts.push({ inlineData: { mimeType: 'image/png', data: reference } });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`);
  const out = json.candidates?.[0]?.content?.parts || [];
  const image = out.map((p) => p.inlineData || p.inline_data).find((d) => d?.data);
  if (!image) throw new Error(out.map((p) => p.text).filter(Boolean).join(' ') || json.promptFeedback?.blockReason || 'Inget bildsvar från Gemini');
  return `data:${image.mimeType || image.mime_type || 'image/png'};base64,${image.data}`;
}

/* skalar till högst 1024 px och gör PNG, så att Home Assistant tar emot den */
const toPng = (url) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    resolve(cv);
  };
  img.onerror = () => reject(new Error('Bilden kunde inte läsas'));
  img.src = url;
});
async function storeImage(hass, url) {
  const canvas = await toPng(url);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const form = new FormData();
  form.append('file', blob, `navet-graph-${Date.now()}.png`);
  const res = await hass.fetchWithAuth('/api/image/upload', { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Uppladdningen misslyckades (HTTP ${res.status})`);
  return `/api/image/serve/${(await res.json()).id}/original`;
}

Object.assign(NavetGraphEditor.prototype, {
  _slots() {
    const v = this._c.visual || {}, mode = v.mode || 'reveal';
    if (mode === 'frames') return [...Array(Math.min(6, Math.max(2, (v.frames || []).filter(Boolean).length + 1)))].map((_, i) => [`frames.${i}`, `Bild ${i + 1}`]);
    const list = [['src', mode === 'reveal' ? 'Bild (tom)' : 'Bild']];
    if (mode === 'reveal') list.push(['src_full', 'Bild (full, valfri)']);
    if (mode === 'spin') list.push(['overlay', 'Roterande del (valfri)']);
    list.push(['background', 'Bakgrund (valfri)']);
    return list;
  },

  _visualTab() {
    const c = this._c, type = c.chart_type, v = c.visual || {}, mode = v.mode || 'reveal';
    const common = `<div class="grid">${this._field('Värde vid tomt/lägst', 'min', 'limit', null, type === 'thermometer' ? '-30' : '0')}${this._field('Värde vid fullt/högst', 'max', 'limit', null, type === 'thermometer' ? '40' : '100')}
      ${this._field('Rörelser', 'motion', 'select', [['', 'Fulla'], ['calm', 'Lugna'], ['off', 'Av']])}
      ${type === 'glass' || (type === 'picture' && mode === 'liquid') ? this._field('Dryck', 'liquid', 'select', Object.entries(LIQUIDS).map(([k, l]) => [k === 'beer' ? '' : k, l[0]])) : ''}
      ${this._field('Vänd skalan', 'reverse', 'check')}</div><p class="hint">Lägst och högst kan vara en siffra eller en entitet.</p>`;
    const spins = type === 'windmill' || (type === 'picture' && mode === 'spin');
    const moves = `<h4>Rörelser och hastighet</h4><div class="grid">${spins ? this._field('Varv/min vid lägsta värdet', 'rpm_min', 'number', null, '0') + this._field('Varv/min vid högsta värdet', 'rpm_max', 'number', null, type === 'windmill' ? '62' : '76') : ''}
      ${this._field('Animationsfart (%)', 'anim_speed', 'number', null, '100')}${this._field('Rörelsens styrka (%)', 'anim_strength', 'number', null, '100')}${this._field('Mängd bubblor (%)', 'anim_bubbles', 'number', null, '100')}${this._field('Reaktion på nya värden (%)', 'anim_response', 'number', null, '100')}
      ${spins ? this._field('Snurra moturs', 'spin_reverse', 'check') : ''}</div>`;
    if (type !== 'picture') return common + moves;
    const area = ['liquid', 'reveal'].includes(mode) ? `<h4>Område som fylls (% av bilden)</h4><div class="grid">${[['left', 'Från vänster', 20], ['top', 'Från toppen', 10], ['width', 'Bredd', 60], ['height', 'Höjd', 80]].map(([k, t, d]) => this._field(t, `visual.area.${k}`, 'number', null, String(d))).join('')}${mode === 'liquid' ? this._field('Smalare i botten (%)', 'visual.taper', 'number', null, '10') + this._field('Täckning (%)', 'visual.opacity', 'number', null, '75') : ''}</div>` : '';
    const pivot = ['bend', 'needle', 'spin'].includes(mode) ? `<h4>Vridpunkt (% av bilden)</h4><div class="grid">${this._field('Från vänster', 'visual.pivot.x', 'number', null, '5')}${this._field('Från toppen', 'visual.pivot.y', 'number', null, '30')}${mode !== 'spin' ? this._field('Vinkel vid lägst (°)', 'visual.angle_from', 'number', null, '0') + this._field('Vinkel vid högst (°)', 'visual.angle_to', 'number', null, '35') : ''}${mode === 'needle' ? this._field('Nålens längd (%)', 'visual.length', 'number', null, '35') : ''}</div>` : '';
    const slots = this._slots();
    return `${common}${moves}<div class="grid" style="margin-top:10px">${this._field('Animation', 'visual.mode', 'select', MODES)}${this._field('Ta bort enfärgad bakgrund', 'visual.key', 'check')}${this._field('Känslighet bakgrund', 'visual.tolerance', 'number', null, '70')}</div>${area}${pivot}
      <h4>Bilder</h4>${slots.map(([k, label]) => {
    const url = k.startsWith('frames.') ? v.frames?.[Number(k.split('.')[1])] : v[k];
    return `<div class="row" style="margin-bottom:8px">${url ? `<img src="${esc(url)}" alt="" style="width:48px;height:48px;object-fit:contain;border-radius:8px;border:1px solid var(--divider-color)">` : '<div style="width:48px;height:48px;border-radius:8px;border:1px dashed var(--divider-color);flex:none"></div>'}
        <label style="flex:1">${label}<input data-img="${k}" value="${esc(url || '')}" placeholder="/local/bild.png"></label><button class="btn" data-upload="${k}">Ladda upp</button>${url ? `<button data-imgdel="${k}">✕</button>` : ''}</div>`;
  }).join('')}<input type="file" id="file" accept="image/*" hidden>
      <h4>Skapa bild med Gemini</h4>
      <div class="grid"><label>Motiv<select id="subject">${PROMPTS.map((p, i) => `<option value="${i}" ${i === (this._subject || 0) ? 'selected' : ''}>${p[0]}</option>`).join('')}</select></label>
        <label>Spara som<select id="target">${slots.map(([k, l]) => `<option value="${k}" ${k === this._target ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Modell<input id="model" list="models" value="${esc(stored(MODEL_STORE) || MODELS[0])}"><datalist id="models">${MODELS.map((m) => `<option value="${m}"></option>`).join('')}</datalist></label>
        <label>Gemini API-nyckel<input id="key" type="password" autocomplete="off" value="${esc(stored(KEY_STORE) || '')}"></label></div>
      <label style="margin-top:8px">Detta skickas till Gemini (ändra fritt)<textarea id="prompt" style="min-height:96px"></textarea></label>
      <label class="check" style="margin:8px 0"><input type="checkbox" id="useref" ${this._useRef ? 'checked' : ''}>Skicka med nuvarande bild som förlaga</label>
      <button class="btn" id="generate" ${this._busy ? 'disabled' : ''}>${this._busy ? 'Skapar…' : 'Skapa bild'}</button>
      <p class="hint" id="imgstatus">${esc(this._imgStatus || '')}</p>
      <p class="hint">Anropet kostar på din egen Gemini-nyckel. Nyckeln sparas bara i den här webbläsaren, aldrig i kortet. Bilden sparas i Home Assistant och kan öppnas av den som har dess länk.</p>`;
  },

  _setImage(slot, url) {
    const v = this._c.visual || (this._c.visual = {});
    if (slot.startsWith('frames.')) {
      const list = [...(v.frames || [])];
      const i = Number(slot.split('.')[1]);
      if (url) list[i] = url; else list.splice(i, 1);
      v.frames = list.filter(Boolean);
    } else if (url) v[slot] = url;
    else delete v[slot];
    this._emit(true);
  },

  _bindVisual() {
    const root = this.shadowRoot, $ = (q) => root.querySelector(q);
    const prompt = $('#prompt');
    if (!prompt) return;
    const status = (text) => { this._imgStatus = text; const el = $('#imgstatus'); if (el) el.textContent = text; };
    prompt.value = this._prompt ?? PROMPTS[this._subject || 0][1];
    prompt.addEventListener('input', () => { this._prompt = prompt.value; });
    $('#subject').addEventListener('change', (ev) => {
      this._subject = Number(ev.target.value);
      const [, text, setup, target, ref] = PROMPTS[this._subject];
      this._prompt = text; this._target = target; this._useRef = !!ref;
      if (setup) { this._c.visual = { ...this._c.visual, ...clone(setup) }; this._emit(true); } else this._render();
    });
    $('#target').addEventListener('change', (ev) => { this._target = ev.target.value; });
    $('#useref').addEventListener('change', (ev) => { this._useRef = ev.target.checked; });
    $('#key').addEventListener('change', (ev) => { try { localStorage.setItem(KEY_STORE, ev.target.value.trim()); } catch { /* privat läge */ } });
    $('#model').addEventListener('change', (ev) => { try { localStorage.setItem(MODEL_STORE, ev.target.value.trim()); } catch { /* privat läge */ } });
    root.querySelectorAll('[data-img]').forEach((el) => el.addEventListener('change', () => this._setImage(el.dataset.img, el.value.trim())));
    root.querySelectorAll('[data-imgdel]').forEach((el) => el.addEventListener('click', () => this._setImage(el.dataset.imgdel, '')));
    const file = $('#file');
    root.querySelectorAll('[data-upload]').forEach((el) => el.addEventListener('click', () => { this._uploadSlot = el.dataset.upload; file.value = ''; file.click(); }));
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      const local = URL.createObjectURL(file.files[0]);
      try { status('…'); const url = await storeImage(this._hass, local); this._imgStatus = ''; this._setImage(this._uploadSlot, url); } catch (err) { status(err.message); }
      URL.revokeObjectURL(local);
    });
    $('#generate').addEventListener('click', async () => {
      const key = $('#key').value.trim(), model = $('#model').value.trim(), target = $('#target').value, text = prompt.value.trim();
      if (!key) { status(tr('Fyll i din Gemini API-nyckel.', this._lang)); return; }
      const useRef = $('#useref').checked;
      this._prompt = text; this._busy = true; this._imgStatus = ''; this._render();
      try {
        let reference;
        const current = this._c.visual?.src || this._c.visual?.frames?.[0];
        if (useRef && current) reference = (await toPng(current)).toDataURL('image/png').split(',')[1];
        const data = await geminiImage({ key, model, prompt: text, reference });
        const url = await storeImage(this._hass, data);
        this._busy = false; this._imgStatus = '✓';
        this._setImage(target, url);
      } catch (err) {
        this._busy = false; this._imgStatus = err.message; this._render();
      }
    });
  },
});
/* ---------- egna kort i kortväljaren ---------- */
function pickStub(hass, type) {
  const states = hass?.states || {};
  const ids = Object.keys(states);
  const num = (id) => toNum(states[id].state) !== null;
  const dc = (...k) => ids.filter((id) => id.startsWith('sensor.') && k.includes(states[id].attributes.device_class) && num(id));
  const any = ids.filter((id) => id.startsWith('sensor.') && num(id) && states[id].attributes.unit_of_measurement);
  const first = (list, n) => (list.length >= n ? list : [...new Set([...list, ...any])]).slice(0, n);
  const temp = dc('temperature'), percent = dc('battery', 'humidity', 'moisture');
  const energy = dc('energy').filter((id) => isCounter(states[id]));
  const on = ids.filter((id) => id.startsWith('binary_sensor.'));
  const c = { chart_type: type };
  if (type === 'thermometer') return { ...c, entities: first(temp, 1) };
  if (['glass', 'battery', 'plant', 'picture'].includes(type)) return { ...c, entities: first(percent, 1) };
  if (type === 'branch') return { ...c, entities: first(dc('humidity', 'moisture', 'weight', 'battery'), 1) };
  if (type === 'bulb') { const light = dc('illuminance'); return light.length ? { ...c, max: 1000, entities: light.slice(0, 1) } : { ...c, entities: first(percent, 1) }; }
  if (type === 'windmill') { const wind = dc('wind_speed'); return wind.length ? { ...c, max: 20, entities: wind.slice(0, 1) } : { ...c, entities: first(percent, 1) }; }
  if (type === 'compass' || type === 'windrose') {
    const bearing = ids.filter((id) => id.startsWith('sensor.') && (states[id].attributes.device_class === 'wind_direction' || /wind.*(dir|bear)|vindriktning/i.test(id)));
    const weather = ids.filter((id) => id.startsWith('weather.') && states[id].attributes.wind_bearing !== undefined);
    return { ...c, entities: bearing.length ? [bearing[0], ...dc('wind_speed').slice(0, 1)] : weather.slice(0, 1) };
  }
  if (type === 'sankey') return { ...c, ...(energy.length ? { source: 'statistics', period: 'day', hours_to_show: 168, entities: energy.slice(0, 5) } : { entities: first(any, 3) }) };
  if (type === 'yearly') return { ...c, entities: energy.length ? energy.slice(0, 1) : first(temp, 1) };
  if (type === 'profile') return { ...c, hours_to_show: 168, entities: first(temp, 1) };
  if (type === 'boxplot') return { ...c, hours_to_show: 168, entities: first(temp, 1) };
  if (type === 'bullet') return { ...c, target: 70, entities: first(percent, 3) };
  if (['treemap', 'waterfall'].includes(type)) return { ...c, ...(energy.length ? { source: 'statistics', period: 'day', hours_to_show: 168, entities: energy.slice(0, 5) } : { entities: first(any, 4) }) };
  if (['gauge', 'tank'].includes(type)) c.entities = first(percent, 1);
  else if (type === 'rings') c.entities = first(percent, 3);
  else if (type === 'ranking') Object.assign(c, { value: 'last', hours_to_show: 1, entities: first(percent, 5) });
  else if (type === 'radar') c.entities = first(percent, 4);
  else if (type === 'xy') c.entities = first(temp, 2);
  else if (type === 'timeline') c.entities = on.slice(0, 3);
  else if (['pie', 'donut', 'rose'].includes(type)) Object.assign(c, energy.length ? { source: 'statistics', period: 'day', hours_to_show: 168, entities: energy.slice(0, 4) } : { entities: first(any, 3) });
  else if (['heatmap', 'clock'].includes(type)) Object.assign(c, { hours_to_show: 168, entities: first(temp, 1) });
  else if (type === 'calendar') Object.assign(c, { hours_to_show: 2160, source: 'statistics', period: 'day', entities: first(temp, 1) });
  else if (type === 'candle') Object.assign(c, { period: 'hour', entities: first(temp, 1) });
  else if (type === 'stat') c.entities = first(temp, 2);
  else c.entities = first(temp, 1);
  return c;
}
const elementName = (type) => `navet-graph-${type}-card`;

function registerTypeCards() {
  const lang = uiLang();
  for (const [type, [name]] of Object.entries(TYPES)) {
    const tag = elementName(type);
    if (customElements.get(tag)) continue;
    customElements.define(tag, class extends NavetGraphCard {
      static getStubConfig(hass) { return { type: `custom:${tag}`, ...pickStub(hass, type) }; }
      setConfig(config) { super.setConfig(config?.chart_type ? config : { ...config, chart_type: type }); }
    });
    window.customCards.push({ type: tag, name: `Navet: ${tr(name, lang)}`, description: lang === 'en' ? `Navet Graph – ${tr(name, lang).toLowerCase()} chart` : `Navet Graph – diagramtyp ${name.toLowerCase()}`, preview: true });
  }
}

const EXTRA_CARDS = [
  ['weather', 'Väderprognos', (hass) => ({ chart_type: 'area', hours_to_show: 1, hours_forward: 48, show: { min_max: true, now_line: true }, entities: Object.keys(hass?.states || {}).filter((id) => id.startsWith('weather.')).slice(0, 1).map((entity) => ({ entity, forecast: 'temperature' })) })],
  ['cost', 'Elkostnad per dag', (hass) => {
    const price = guessPrice(hass);
    const energy = pickStub(hass, 'donut').entities.slice(0, 1);
    return { chart_type: 'bar', period: 'day', hours_to_show: 168, header_value: 'sum', entities: price ? energy.map((entity) => ({ entity, price })) : [] };
  }],
];
function registerExtraCards() {
  const lang = uiLang();
  for (const [key, name, stub] of EXTRA_CARDS) {
    const tag = elementName(key);
    if (customElements.get(tag)) continue;
    customElements.define(tag, class extends NavetGraphCard { static getStubConfig(hass) { return { type: `custom:${tag}`, ...stub(hass) }; } });
    window.customCards.push({ type: tag, name: `Navet: ${tr(name, lang)}`, description: 'Navet Graph', preview: true });
  }
}

/* sök upp Navet-kort var som helst i en dashboard, även inne i staplar och sektioner */
function findCards(node, path = [], out = []) {
  if (Array.isArray(node)) node.forEach((v, i) => findCards(v, [...path, i], out));
  else if (node && typeof node === 'object') {
    if (String(node.type || '').startsWith('custom:navet-graph')) out.push({ path, card: node });
    else for (const k of Object.keys(node)) findCards(node[k], [...path, k], out);
  }
  return out;
}
const atPath = (obj, path) => path.reduce((o, k) => o?.[k], obj);
function replaceAt(config, path, value) {
  const next = clone(config);
  atPath(next, path.slice(0, -1))[path[path.length - 1]] = value;
  return next;
}

/* larm = vanliga Home Assistant-automationer */
const ALARM_PREFIX = 'navet_graph_';
function alarmConfig(a, name, unit) {
  const dir = a.direction === 'below' ? 'below' : 'above';
  const word = a.lang === 'en' ? { above: 'above', below: 'below', now: 'Now', alarm: 'Navet alarm' } : { above: 'över', below: 'under', now: 'Nu', alarm: 'Navet larm' };
  const title = `${name} ${word[dir]} ${a.value} ${unit}`.trim();
  const trigger = { trigger: 'numeric_state', entity_id: [a.entity], [dir]: Number(a.value) };
  if (Number(a.minutes) > 0) trigger.for = { minutes: Number(a.minutes) };
  return {
    alias: `${word.alarm}: ${title}`,
    description: 'Navet Graph',
    mode: 'single',
    triggers: [trigger],
    conditions: [],
    actions: [{ action: a.service, data: { title, message: a.message || `${word.now}: {{ states('${a.entity}') }} ${unit}`.trim() } }],
  };
}

/* ---------- egen sida i sidomenyn ---------- */
const PT = {
  sv: {
    intro: 'Välj en diagramtyp, ställ in den och lägg den på en dashboard.', gallery: 'Galleri', back: '← Alla diagram', howto: 'Så lägger du till en graf',
    s1: '<b>Här:</b> välj diagram nedan, välj entiteter och tryck <b>Lägg till på dashboard</b>.', s2: '<b>Från en dashboard:</b> tryck pennan, <b>Lägg till kort</b> och sök på <b>Navet</b>. Ingen YAML behövs.', s3: '<b>Från ApexCharts:</b> byt bara <b>type</b> i kortets YAML till <b>custom:navet-graph-card</b>.',
    add: 'Lägg till på dashboard', copy: 'Kopiera YAML', copied: 'Kopierat', dash: 'Dashboard', view: 'Vy', def: 'Översikt (standard)', newsec: 'Kortet läggs sist i vyn.',
    done: 'Kortet är tillagt.', open: 'Öppna dashboarden', auto: 'Den här dashboarden skapas automatiskt av Home Assistant. Öppna den, välj redigera och ta över kontrollen, eller välj en annan dashboard.',
    demo: 'Testa värde', create: 'Skapa', mine: 'Mina kort', alarms: 'Larm', guide: 'Guide', save: 'Spara ändringar', saved: 'Ändringarna är sparade.', changed: 'Kortet har ändrats på annat håll sedan du öppnade det. Gå tillbaka och öppna det igen.', nocards: 'Inga Navet-kort hittades på någon dashboard än.', searching: 'Söker igenom dashboards…', edit: 'Redigera',
    alarmFor: 'Skapa larm', newalarm: 'Nytt larm', entity: 'Entitet', when: 'Larma när värdet är', above: 'Över', below: 'Under', value: 'Gränsvärde', minutes: 'I minst (minuter)', notify: 'Skicka till', message: 'Eget meddelande (valfritt)', createAlarm: 'Skapa larm', test: 'Skicka testnotis', tested: 'Testnotisen är skickad.', created: 'Larmet är skapat. Det finns även under Inställningar → Automationer.', missing: 'Fyll i entitet, gränsvärde och mottagare.', existing: 'Befintliga larm', noalarms: 'Inga larm ännu.', del: 'Ta bort', sure: 'Tryck igen för att ta bort', persistent: 'Notis i Home Assistant', failed: 'Det gick inte',
    yaml: 'Den här dashboarden går inte att ändra härifrån (YAML-läge eller saknar behörighet). Använd Kopiera YAML.', noent: 'Välj minst en entitet först.', noview: 'Dashboarden har inga vyer.',
  },
  en: {
    intro: 'Pick a chart type, set it up and put it on a dashboard.', gallery: 'Gallery', back: '← All charts', howto: 'How to add a chart',
    s1: '<b>Here:</b> pick a chart below, choose entities and press <b>Add to dashboard</b>.', s2: '<b>From a dashboard:</b> press the pencil, <b>Add card</b> and search for <b>Navet</b>. No YAML needed.', s3: '<b>From ApexCharts:</b> just change <b>type</b> in the card YAML to <b>custom:navet-graph-card</b>.',
    add: 'Add to dashboard', copy: 'Copy YAML', copied: 'Copied', dash: 'Dashboard', view: 'View', def: 'Overview (default)', newsec: 'The card is placed last in the view.',
    done: 'Card added.', open: 'Open the dashboard', auto: 'This dashboard is generated automatically by Home Assistant. Open it, edit it and take control, or pick another dashboard.',
    demo: 'Try a value', create: 'Create', mine: 'My cards', alarms: 'Alarms', guide: 'Guide', save: 'Save changes', saved: 'Changes saved.', changed: 'The card was changed elsewhere after you opened it. Go back and open it again.', nocards: 'No Navet cards found on any dashboard yet.', searching: 'Searching dashboards…', edit: 'Edit',
    alarmFor: 'Create alarm', newalarm: 'New alarm', entity: 'Entity', when: 'Alert when the value is', above: 'Above', below: 'Below', value: 'Threshold', minutes: 'For at least (minutes)', notify: 'Send to', message: 'Custom message (optional)', createAlarm: 'Create alarm', test: 'Send test notification', tested: 'Test notification sent.', created: 'Alarm created. It is also listed under Settings → Automations.', missing: 'Fill in entity, threshold and recipient.', existing: 'Existing alarms', noalarms: 'No alarms yet.', del: 'Delete', sure: 'Press again to delete', persistent: 'Notification in Home Assistant', failed: 'Failed',
    yaml: 'This dashboard cannot be changed from here (YAML mode or missing permission). Use Copy YAML.', noent: 'Pick at least one entity first.', noview: 'The dashboard has no views.',
  },
};
function toYaml(v, ind = '') {
  const scalar = (x) => (typeof x === 'string' ? (/^[A-Za-z_][\w .\/-]*$/.test(x) && !/^(true|false|null|yes|no|on|off)$/i.test(x) && !x.endsWith(' ') ? x : JSON.stringify(x)) : JSON.stringify(x));
  const nested = (x) => x && typeof x === 'object' && Object.keys(x).length;
  if (Array.isArray(v)) return v.map((x) => (nested(x) ? `${ind}- ${toYaml(x, `${ind}  `).slice(ind.length + 2)}` : `${ind}- ${scalar(x)}`)).join('\n');
  return Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => (nested(x) ? `${ind}${k}:\n${toYaml(x, `${ind}  `)}` : `${ind}${k}: ${scalar(x)}`)).join('\n');
}
/* lägger kortet sist i vald vy utan att röra något annat */
function appendCard(config, index, card) {
  const next = clone(config);
  const view = next.views[index];
  if (view.type === 'sections' || view.sections) {
    view.sections = view.sections || [];
    view.sections.push({ type: 'grid', cards: [card] });
  } else view.cards = [...(view.cards || []), card];
  return next;
}

const PCSS = `
:host{display:block;min-height:100vh;background:var(--primary-background-color);color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif)}
header{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--divider-color)}
header h1{flex:1;font-size:20px;margin:0}
main{max-width:1200px;margin:0 auto;padding:16px}
button,select{font:inherit;color:inherit;cursor:pointer}
select{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:8px;min-width:0;max-width:100%}
.btn{background:var(--primary-color);color:var(--text-primary-color,#fff);border:0;border-radius:99px;padding:10px 18px;font-weight:600}
.ghost{background:none;border:1px solid var(--divider-color);border-radius:99px;padding:8px 16px}
.menu{background:none;border:0;font-size:22px;display:none}
.how{border:1px solid var(--divider-color);background:var(--card-background-color);border-radius:14px;padding:6px 18px;margin-bottom:16px}
.how li{margin:6px 0;line-height:1.5}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:14px;align-items:start}
.item{position:relative;cursor:pointer;border-radius:16px;transition:transform .2s}
.item:hover{transform:translateY(-3px)}
.item .cover{position:absolute;inset:0;z-index:6}
.item h3{font-size:13px;margin:0 0 6px;color:var(--secondary-text-color)}
.builder{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:14px}
.builder>*{min-width:0}
.side{position:sticky;top:12px;display:flex;flex-direction:column;gap:12px}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.status{font-size:14px;line-height:1.5}
.status a{color:var(--primary-color)}
pre{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:10px;padding:10px;font-size:12px;overflow:auto;margin:0}
nav{display:flex;gap:4px;padding:0 12px;border-bottom:1px solid var(--divider-color)}
nav button{background:none;border:0;border-bottom:2px solid transparent;padding:10px 14px;color:var(--secondary-text-color)}
nav button.on{color:var(--primary-color);border-color:var(--primary-color);font-weight:600}
.form{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-bottom:14px}
.form label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--secondary-text-color)}
.form input{font:inherit;padding:8px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);min-width:0}
.alarm{justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--divider-color)}
.how{padding-bottom:14px}
[hidden]{display:none!important}
@media (max-width:800px){.menu{display:block}.builder{grid-template-columns:minmax(0,1fr)}.side{position:static;order:-1}}
`;

class NavetGraphPanel extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); this._cards = []; this._draft = null; this._tab = 'create'; this._edit = null; this._alarm = {}; }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._render();
    else this._cards.forEach((c) => { c.hass = hass; });
    if (this._editor) this._editor.hass = hass;
    if (!first && this._tab === 'alarms' && this._alarmSig !== this._alarms().map((a) => a.entity_id + a.state).join()) this._renderAlarmList();
  }

  _card(config) {
    const el = document.createElement('navet-graph-card');
    el.setConfig(config);
    el.hass = this._hass;
    this._cards.push(el);
    return el;
  }

  _render() {
    const lang = uiLang(this._hass), P = PT[lang];
    this._cards = []; this._editor = null;
    const choice = stored(LANG_KEY) || 'auto';
    this.shadowRoot.innerHTML = `<style>${PCSS}</style><header><button class="menu">☰</button><h1>Navet Graph</h1>
      <select id="lang">${[['auto', tr('Automatiskt', lang)], ['sv', 'Svenska'], ['en', 'English']].map(([v, t]) => `<option value="${v}" ${v === choice ? 'selected' : ''}>${t}</option>`).join('')}</select></header><nav>${['create', 'mine', 'alarms', 'guide'].map((k) => `<button data-tab="${k}" class="${this._tab === k ? 'on' : ''}">${P[k]}</button>`).join('')}</nav><main></main>`;
    this._io?.disconnect();
    this.shadowRoot.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this._tab = b.dataset.tab; this._draft = null; this._edit = null; this._render(); }));
    const $ = (q) => this.shadowRoot.querySelector(q);
    $('.menu').addEventListener('click', () => this.dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true })));
    $('#lang').addEventListener('change', (ev) => { this._guideLang = null; try { localStorage.setItem(LANG_KEY, ev.target.value); } catch { /* privat läge */ } this._render(); });
    const main = $('main');
    if (this._draft) { this._renderBuilder(main, lang, P); return; }
    if (this._tab === 'mine') { this._renderMine(main, P); return; }
    if (this._tab === 'alarms') { this._renderAlarms(main, lang, P); return; }
    if (this._tab === 'guide') { this._renderGuide(main, lang); return; }
    main.innerHTML = `<p>${P.intro}</p><div class="how"><h3>${P.howto}</h3><ol><li>${P.s1}</li><li>${P.s2}</li><li>${P.s3}</li></ol></div><div class="gallery"></div>`;
    const grid = main.querySelector('.gallery');
    /* diagram ritas först när de syns, så att historiken inte hämtas för alla på en gång */
    this._io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      this._io.unobserve(e.target);
      const type = e.target.dataset.type;
      e.target.querySelector('.slot').replaceWith(this._card({ ...pickStub(this._hass, type), title: tr(TYPES[type][0], lang), show: { menu: false } }));
    }), { rootMargin: '200px' });
    for (const type of Object.keys(TYPES)) {
      const item = document.createElement('div');
      item.className = 'item'; item.dataset.type = type;
      item.innerHTML = '<div class="slot" style="height:220px"></div><div class="cover"></div>';
      item.addEventListener('click', () => {
        this._draft = { type: 'custom:navet-graph-card', ...pickStub(this._hass, type), title: tr(TYPES[type][0], lang) };
        this._render(); window.scrollTo(0, 0);
      });
      grid.appendChild(item);
      this._io.observe(item);
    }
  }

  _renderBuilder(main, lang, P) {
    main.innerHTML = `<button class="ghost" id="back">${this._edit ? '← ' + P.mine : P.back}</button><div class="builder"><div id="ed"></div><div class="side"><div id="prev"></div>
      <label class="row" id="demorow" hidden><input type="checkbox" id="demoon"> ${P.demo} <input type="range" id="demo" min="0" max="100" value="60" style="flex:1"></label>
      <div class="row" ${this._edit ? 'hidden' : ''}><label>${P.dash} <select id="dash"></select></label><label>${P.view} <select id="view"></select></label></div>
      <div class="row"><button class="btn" id="add">${this._edit ? P.save : P.add}</button><button class="ghost" id="copy">${P.copy}</button><button class="ghost" id="toalarm">${P.alarmFor}</button></div>
      <div class="status" id="status">${this._edit ? '' : P.newsec}</div><pre id="yaml"></pre></div></div>`;
    const $ = (q) => main.querySelector(q);
    const editor = document.createElement('navet-graph-card-editor');
    const card = this._card(this._draft);
    editor.hass = this._hass;
    editor.setConfig(this._draft);
    this._editor = editor;
    const demo = () => card.setDemo($('#demoon').checked ? Number($('#demo').value) / 100 : null);
    const show = () => { $('#yaml').textContent = toYaml(this._draft); $('#demorow').hidden = !LIVE_TYPES.includes(this._draft.chart_type); };
    $('#demoon').addEventListener('change', demo);
    $('#demo').addEventListener('input', () => { $('#demoon').checked = true; demo(); });
    editor.addEventListener('config-changed', (ev) => {
      this._draft = ev.detail.config;
      card.setConfig(this._draft);
      editor.setConfig(this._draft);
      show();
    });
    $('#ed').appendChild(editor);
    $('#prev').appendChild(card);
    show();
    $('#back').addEventListener('click', () => { this._draft = null; this._edit = null; this._render(); });
    $('#toalarm').addEventListener('click', () => {
      const first = this._draft.entities?.[0];
      const th = this._draft.thresholds;
      this._alarm = { entity: typeof first === 'string' ? first : first?.entity, value: th?.length ? th[th.length - 1].value : '' };
      this._tab = 'alarms'; this._draft = null; this._edit = null; this._render();
    });
    $('#copy').addEventListener('click', async () => {
      const text = toYaml(this._draft);
      try { await navigator.clipboard.writeText(text); } catch {
        /* http utan säker kontext saknar clipboard-API */
        const t = document.createElement('textarea');
        t.value = text; this.shadowRoot.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
      }
      $('#status').textContent = P.copied;
    });
    $('#dash').addEventListener('change', () => this._loadViews(main, P));
    $('#add').addEventListener('click', () => (this._edit ? this._saveEdit(main, P) : this._addToDashboard(main, P)));
    if (!this._edit) this._loadDashboards(main, P);
  }

  async _dashboards(P) {
    let list = [];
    try { list = await this._hass.callWS({ type: 'lovelace/dashboards/list' }); } catch { /* saknar behörighet */ }
    const options = list.map((d) => [d.url_path, d.title || d.url_path]);
    if (!options.some(([u]) => u === 'lovelace')) options.unshift(['', P.def]);
    return options;
  }

  async _loadDashboards(main, P) {
    const options = await this._dashboards(P);
    main.querySelector('#dash').innerHTML = options.map(([u, t]) => `<option value="${esc(u)}">${esc(t)}</option>`).join('');
    this._loadViews(main, P);
  }

  _dashConfig(url) { return this._hass.callWS({ type: 'lovelace/config', url_path: url || null, force: true }); }

  async _loadViews(main, P) {
    const url = main.querySelector('#dash').value, view = main.querySelector('#view'), status = main.querySelector('#status'), add = main.querySelector('#add');
    view.innerHTML = ''; add.disabled = true;
    try {
      const config = await this._dashConfig(url);
      if (url !== main.querySelector('#dash').value) return;
      if (!config.views?.length) { status.textContent = config.strategy ? P.auto : P.noview; return; }
      view.innerHTML = config.views.map((v, i) => `<option value="${i}">${esc(v.title || v.path || i + 1)}</option>`).join('');
      status.textContent = P.newsec; add.disabled = false;
    } catch (err) { status.textContent = err.code === 'config_not_found' ? P.auto : P.yaml; }
  }

  async _addToDashboard(main, P) {
    const url = main.querySelector('#dash').value, index = Number(main.querySelector('#view').value);
    const status = main.querySelector('#status'), add = main.querySelector('#add');
    if (!this._draft.entities?.length) { status.textContent = P.noent; return; }
    add.disabled = true;
    try {
      /* hämta färsk konfiguration precis före sparning */
      const config = await this._dashConfig(url);
      if (!config.views?.[index] || config.views[index].strategy) { status.textContent = P.auto; return; }
      await this._hass.callWS({ type: 'lovelace/config/save', url_path: url || null, config: appendCard(config, index, clone(this._draft)) });
      const path = `/${url || 'lovelace'}/${config.views[index].path || index}`;
      status.innerHTML = `✓ ${P.done} <a href="${esc(path)}">${P.open}</a>`;
    } catch (err) {
      status.textContent = `${P.yaml} (${err.message || err.code})`;
    } finally { add.disabled = false; }
  }
}

Object.assign(NavetGraphPanel.prototype, {
  async _renderMine(main, P) {
    main.innerHTML = `<p id="info">${P.searching}</p><div class="gallery"></div>`;
    const grid = main.querySelector('.gallery'), info = main.querySelector('#info');
    let count = 0;
    for (const [url, title] of await this._dashboards(P)) {
      let config;
      try { config = await this._dashConfig(url); } catch { continue; }
      if (!grid.isConnected) return;
      for (const { path, card } of findCards(config.views || [], ['views'])) {
        count++;
        const view = config.views[path[1]];
        const item = document.createElement('div');
        item.className = 'item';
        item.innerHTML = `<h3>${esc(title)} › ${esc(view.title || view.path || path[1] + 1)}</h3><div class="slot"></div><div class="cover"></div>`;
        try { item.querySelector('.slot').appendChild(this._card({ ...card, show: { ...card.show, menu: false } })); } catch (err) { item.querySelector('.slot').textContent = err.message; }
        item.addEventListener('click', () => {
          this._edit = { url, path, original: clone(card) };
          this._draft = clone(card);
          this._render(); window.scrollTo(0, 0);
        });
        grid.appendChild(item);
      }
    }
    info.textContent = count ? `${count} · ${P.edit}` : P.nocards;
  },

  async _saveEdit(main, P) {
    const status = main.querySelector('#status'), add = main.querySelector('#add');
    const { url, path, original } = this._edit;
    add.disabled = true;
    try {
      const config = await this._dashConfig(url);
      if (JSON.stringify(atPath(config, path)) !== JSON.stringify(original)) { status.textContent = P.changed; return; }
      const card = clone(this._draft);
      await this._hass.callWS({ type: 'lovelace/config/save', url_path: url || null, config: replaceAt(config, path, card) });
      this._edit.original = card;
      status.textContent = `✓ ${P.saved}`;
    } catch (err) {
      status.textContent = `${P.yaml} (${err.message || err.code})`;
    } finally { add.disabled = false; }
  },

  _alarms() {
    return Object.values(this._hass.states).filter((s) => s.entity_id.startsWith('automation.') && String(s.attributes.id || '').startsWith(ALARM_PREFIX));
  },

  _renderAlarms(main, lang, P) {
    const services = Object.keys(this._hass.services?.notify || {}).filter((k) => k !== 'send_message')
      .sort((a, b) => b.startsWith('mobile_app_') - a.startsWith('mobile_app_')).map((k) => [`notify.${k}`, k.replace('mobile_app_', '📱 ')]);
    services.push(['persistent_notification.create', P.persistent]);
    const a = this._alarm;
    const ids = Object.keys(this._hass.states).filter((id) => /^(sensor|number|input_number)\./.test(id)).sort();
    main.innerHTML = `<div class="builder"><div class="how"><h3>${P.newalarm}</h3><div class="form">
      <label>${P.entity}<input id="entity" list="alarmids" value="${esc(a.entity || '')}"></label>
      <label>${P.when}<select id="direction"><option value="above">${P.above}</option><option value="below" ${a.direction === 'below' ? 'selected' : ''}>${P.below}</option></select></label>
      <label>${P.value}<input id="value" type="number" step="any" value="${esc(a.value ?? '')}"></label>
      <label>${P.minutes}<input id="minutes" type="number" min="0" value="${esc(a.minutes ?? 0)}"></label>
      <label>${P.notify}<select id="service">${services.map(([v, t]) => `<option value="${esc(v)}" ${a.service === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>${P.message}<input id="message" value="${esc(a.message || '')}"></label>
      </div><div class="row"><button class="btn" id="make">${P.createAlarm}</button><button class="ghost" id="test">${P.test}</button></div>
      <p class="status" id="status"></p><datalist id="alarmids">${ids.map((id) => `<option value="${esc(id)}">${esc(this._hass.states[id].attributes.friendly_name || '')}</option>`).join('')}</datalist></div>
      <div class="how"><h3>${P.existing}</h3><div id="list"></div></div></div>`;
    const $ = (q) => main.querySelector(q);
    const read = () => {
      for (const k of ['entity', 'direction', 'value', 'minutes', 'service', 'message']) this._alarm[k] = $(`#${k}`).value.trim();
      return { ...this._alarm, lang };
    };
    $('.form').addEventListener('change', read);
    $('#make').addEventListener('click', async () => {
      const v = read(), st = this._hass.states[v.entity];
      if (!st || v.value === '' || !v.service) { $('#status').textContent = P.missing; return; }
      const config = alarmConfig(v, st.attributes.friendly_name || v.entity, st.attributes.unit_of_measurement || '');
      $('#make').disabled = true;
      try {
        await this._hass.callApi('POST', `config/automation/config/${ALARM_PREFIX}${Date.now()}`, config);
        $('#status').textContent = `✓ ${P.created}`;
      } catch (err) { $('#status').textContent = `${P.failed}: ${err.body?.message || err.message || err.error}`; }
      $('#make').disabled = false;
    });
    $('#test').addEventListener('click', async () => {
      const v = read();
      const [domain, service] = v.service.split('.');
      try {
        await this._hass.callService(domain, service, { title: 'Navet Graph', message: v.message && !v.message.includes('{') ? v.message : 'Test' });
        $('#status').textContent = `✓ ${P.tested}`;
      } catch (err) { $('#status').textContent = `${P.failed}: ${err.message}`; }
    });
    this._renderAlarmList();
  },

  _renderAlarmList() {
    const box = this.shadowRoot.querySelector('#list');
    if (!box) return;
    const P = PT[uiLang(this._hass)];
    const list = this._alarms();
    this._alarmSig = list.map((a) => a.entity_id + a.state).join();
    box.innerHTML = list.length ? list.map((a) => `<div class="row alarm"><span>${a.state === 'on' ? '🔔' : '🔕'} ${esc(a.attributes.friendly_name || a.entity_id)}</span><button class="ghost" data-id="${esc(a.attributes.id)}">${P.del}</button></div>`).join('') : `<p>${P.noalarms}</p>`;
    box.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', async () => {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = P.sure; return; }
      try { await this._hass.callApi('DELETE', `config/automation/config/${b.dataset.id}`); b.closest('.alarm').remove(); } catch (err) { b.textContent = `${P.failed}: ${err.message || err.error}`; }
    }));
  },
});

if (!customElements.get('navet-graph-panel')) customElements.define('navet-graph-panel', NavetGraphPanel);
registerTypeCards();
registerExtraCards();
/* ---------- inbyggd guide (svenska och engelska) ---------- */
const gTable = (head, rows) => `<div class="scroll"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const gCode = (s) => `<pre>${esc(s)}</pre>`;

const GUIDE = {
  sv: [
    ['Så hänger allt ihop', `
<p>Navet Graph består av två delar:</p>
<ul>
<li><b>Integrationen</b> (<code>custom_components/navet_graph</code>) laddar in koden i Home Assistant och lägger till sidan <b>Navet Graph</b> i sidomenyn.</li>
<li><b>Kortet</b> är det som syns på dina dashboards. Det läser entiteternas värden och historik direkt från Home Assistant och ritar själv.</li>
</ul>
<p>Flödet är: <b>entitet → serie → diagramtyp → kort på en dashboard</b>. En <i>serie</i> är en datakälla i kortet, oftast en entitet. Ett kort kan ha flera serier.</p>
<p>Dina inställningar sparas i kortets konfiguration på dashboarden. Gemini-nyckeln och språkvalet på den här sidan sparas bara i webbläsaren. Bilder du laddar upp sparas i Home Assistant.</p>
<p>Sidan i sidomenyn visas bara för administratörer. Korten syns för alla.</p>`],
    ['Installera och uppgradera', `
<ol>
<li>Kopiera mappen <code>custom_components/navet_graph</code> till <code>/config/custom_components/</code>.</li>
<li>Starta om Home Assistant.</li>
<li>Inställningar → Enheter och tjänster → Lägg till integration → <b>Navet Graph</b> (bara första gången).</li>
<li>Ladda om webbläsaren (Ctrl+F5). I appen: stäng den helt och öppna igen.</li>
</ol>
<p><b>Uppgradera:</b> skriv över mappen, starta om och ladda om. Befintliga kort och bilder påverkas inte.</p>`],
    ['Lägga till och ändra kort', `
<h4>Från den här sidan</h4>
<ol>
<li>Fliken <b>Skapa</b>: tryck på en diagramtyp.</li>
<li>Ställ in kortet. Förhandsvisningen följer med.</li>
<li>Välj dashboard och vy och tryck <b>Lägg till på dashboard</b>. Kortet läggs sist i vyn.</li>
</ol>
<p>Översikten som Home Assistant skapar automatiskt måste du först ta över kontrollen över. Dashboards i YAML-läge kan inte ändras härifrån, använd då <b>Kopiera YAML</b>.</p>
<h4>Från en dashboard</h4>
<p>Pennan → <b>Lägg till kort</b> → sök <b>Navet</b>. Varje diagramtyp finns som eget kort, plus Väderprognos och Elkostnad per dag. Ingen YAML behövs.</p>
<h4>Ändra</h4>
<p>Fliken <b>Mina kort</b> visar alla Navet-kort på dina dashboards. Tryck på ett, ändra och tryck <b>Spara ändringar</b>. Du kan också redigera direkt i dashboarden.</p>`],
    ['Editorns flikar', gTable(['Flik', 'Vad du gör där'], [
      ['Mallar', 'Färdiga uppsättningar: väder, elkostnad, elpris, energi, CO₂, batterier med mera. Dina entiteter behålls.'],
      ['Diagram', 'Diagramtyp, rubrik, ikon, period, datakälla, gruppering, beräkning, jämförelse och språk.'],
      ['Serier', 'Lägg till, sortera och ta bort entiteter. Tryck på namnet för färg, axel, kurva, enhet, omräkning, väder och elpris.'],
      ['Bild', 'Visas bara för levande diagram: min/max, rörelser, hastighet, egna bilder och Gemini.'],
      ['Händelser', 'Markera i grafen när något hände.'],
      ['Utseende', '12 teman, höjd, färger och vad som ska visas.'],
      ['Axlar & trösklar', 'Axlarnas gränser, mätarens skala, trösklar och larmblink.'],
    ])],
    ['Alla diagramtyper', `
<h4>Över tid</h4>${gTable(['Typ', 'Bra till'], [
      ['Linje, Yta', 'Temperatur, effekt, allt som ändras löpande'], ['Staplar', 'Förbrukning per timme, dag eller månad. Kan staplas.'], ['Punkter', 'Enskilda mätningar'], ['Ljusstakar', 'Första, högsta, lägsta och sista per period'], ['Minikurva', 'Liten kurva utan axlar'], ['Nyckeltal', 'Stort värde med liten kurva och förändring'],
    ])}
<h4>Nuläge</h4>${gTable(['Typ', 'Bra till'], [
      ['Mätare', 'Ett värde på en båge, med nål om du vill'], ['Ringar', 'Några värden mot ett max'], ['Tank', 'Nivåer'], ['Radar', 'Jämför minst 3 värden'], ['Målstapel', 'Värde mot ett mål, med trösklar som zoner'],
    ])}
<h4>Fördelning</h4>${gTable(['Typ', 'Bra till'], [
      ['Cirkel, Munk, Rosdiagram', 'Andelar, till exempel energi per apparat'], ['Topplista', 'Sorterade värden, till exempel batterier'], ['Trädkarta', 'Andelar som rutor'], ['Vattenfall', 'Hur delarna bygger upp en summa'],
    ])}
<h4>Mönster</h4>${gTable(['Typ', 'Bra till'], [
      ['Värmekarta', 'Timme för timme över flera dagar'], ['Kalender', 'Ett värde per dag över lång tid'], ['Dygnsklocka', 'Hur dygnet ser ut'], ['Tidslinje', 'När något var på eller av'], ['Histogram', 'Hur ofta olika värden förekommer'], ['Samband X/Y', 'Två entiteter mot varandra (första är X, andra Y)'],
    ])}
<h4>Flöden, vind och spridning</h4>${gTable(['Typ', 'Bra till'], [
      ['Flöden (Sankey)', 'Vart energin går. Varje entitet är ett band.'], ['Vindros', 'Hur ofta det blåst från olika håll, och hur hårt'], ['Kompass', 'Vindriktning och hastighet just nu'], ['År mot år', 'Samma månad jämförd mellan 2 till 6 år'], ['Dygnsprofil', 'Hur ett typiskt dygn ser ut, timme för timme'], ['Lådagram', 'Spridning per dag: lägsta, median, högsta'],
    ])}
<p><b>Flöden</b> i flera steg: ange <code>flow_from</code> och <code>flow_to</code> per entitet.</p>
${gCode(`chart_type: sankey
hours_to_show: 24
source: statistics
period: hour
entities:
  - {entity: sensor.sol_energi, flow_from: Sol, flow_to: Huset}
  - {entity: sensor.kopt_energi, flow_from: Elnätet, flow_to: Huset}
  - {entity: sensor.varmepump_energi, flow_from: Huset, flow_to: Värmepump}
  - {entity: sensor.laddbox_energi, flow_from: Huset, flow_to: Bilen}`)}
<p><b>Vind:</b> första entiteten är riktningen (grader eller väderstreck), den andra hastigheten. En <code>weather.</code>-entitet räcker ensam. <b>År mot år</b> kräver att entiteten har långtidsstatistik.</p>`],
    ['Levande diagram', `
<p>Dessa följer värdet med animation. Ställ <b>Värde vid tomt/lägst</b> och <b>Värde vid fullt/högst</b> under fliken <b>Bild</b>. Standard är 0 och 100, för termometern −30 till 40 °C.</p>
${gTable(['Typ', 'Vad som händer'], [
      ['Ölglas', 'Nivå, skum och bubblor. 11 drycker att välja på.'], ['Termometer', 'Pelaren följer värdet. Snö vid 0 °C och kallare, värmedaller från 25 °C.'], ['Trädgren', 'Grenen hänger mer ju högre värdet är.'], ['Batteri', 'Nivå i grönt, gult eller rött. Blixt när värdet stiger.'], ['Planta', 'Frisk eller slokande. Droppar när värdet stiger.'], ['Glödlampa', 'Lyser starkare med värdet.'], ['Vindkraftverk', 'Snurrar efter värdet.'], ['Egen bild', 'Din egen eller Geminis bild, animerad av kortet.'],
    ])}
<p><b>Vänd skalan</b> gör att högt värde ger tomt. Tryckåtgärder ställs in under fliken <b>Diagram</b>. <b>Testa värde</b> i byggaren (på den här sidan) låter dig dra ett reglage och se resultatet.</p>`],
    ['Gränser från entiteter', `
<p>Lägsta och högsta värde, mål och larmgränser kan vara en siffra <b>eller en entitet</b>. Ändras entiteten följer kortet med.</p>
${gCode(`min: input_number.apple_min
max: sensor.huset_toppeffekt
alert_above: input_number.larmgrans
entities:
  - sensor.effekt
  - entity: sensor.spa_effekt
    max: climate.spa.max_temp    # entitet.attribut`)}
<p>Gränser per serie sätts under <b>Serier</b> och går före kortets gemensamma. Är gräns-entiteten otillgänglig används standardvärdet.</p>`],
    ['Rörelser och hastighet', `
${gTable(['Inställning (YAML)', 'Betydelse', 'Standard'], [
      ['Rörelser (<code>motion</code>)', 'Fulla, lugna (<code>calm</code>) eller av (<code>off</code>)', 'Fulla'],
      ['Varv/min vid lägsta (<code>rpm_min</code>)', 'Fart strax över lägsta värdet', '0'],
      ['Varv/min vid högsta (<code>rpm_max</code>)', 'Fart vid högsta värdet, högst 1500', '62 vindkraftverk, 76 egen bild'],
      ['Snurra moturs (<code>spin_reverse</code>)', 'Byter riktning', 'nej'],
      ['Animationsfart (<code>anim_speed</code>)', 'Vågor, bubblor och gungning, i %', '100'],
      ['Rörelsens styrka (<code>anim_strength</code>)', 'Hur stora rörelserna är, i %', '100'],
      ['Mängd bubblor (<code>anim_bubbles</code>)', 'I %', '100'],
      ['Reaktion (<code>anim_response</code>)', 'Hur snabbt ett nytt värde slår igenom, i %', '100'],
    ])}
<p>Vid lägsta värdet står rotorn stilla. Vid hög fart suddas bladen ut. Om enheten har inställningen <i>minska rörelser</i> påslagen står allt stilla.</p>
<p><b>Fläkt:</b> för en <code>fan.</code>-entitet, öppna <b>Serier</b> och sätt <b>Attribut</b> till <code>percentage</code>.</p>`],
    ['Egen bild', `
<p>Välj diagramtypen <b>Egen bild</b> och öppna fliken <b>Bild</b>. Gemini och uppladdning finns bara för den typen.</p>
${gTable(['Animation', 'Bilder du behöver', 'Ställ in'], [
      ['Fyll nedifrån', 'Tom och full (full är valfri)', 'Område som fylls'],
      ['Animerad vätska i bilden', 'Ett tomt kärl', 'Område, smalare i botten, täckning, dryck'],
      ['Vinkla (hänger ner)', 'En bild, till exempel en gren', 'Vridpunkt och vinklar'],
      ['Visarnål', 'En urtavla utan nål', 'Vridpunkt, vinklar, nålens längd'],
      ['Rotera', 'Rotorn, och ev. stativ', 'Vridpunkt och varvtal'],
      ['Väx', 'En bild', '-'],
      ['Tona mellan flera bilder', '2 till 6 bilder, från lägst till högst', '-'],
    ])}
<p>Med en enda bild i <b>Fyll nedifrån</b> läggs bilden i första rutan. Delen över nivån blir blek och grå. Halvfulla bilder behövs aldrig.</p>
<p><b>Stativ + rotor:</b> lägg stativet i <b>Bild</b> och rotorn i <b>Roterande del</b>. Båda bilderna ska ha samma storlek och passa ihop.</p>
<p>Mått anges i procent av bilden: 0 från vänster är vänsterkanten, 50 är mitten. Wobblar en rotor ska vridpunkten justeras, oftast <b>Från toppen</b>.</p>
<p><b>Ta bort enfärgad bakgrund</b> läser färgen i hörnen och gör den genomskinlig. Höj eller sänk <b>Känslighet</b> om kanter blir kvar eller motivet försvinner.</p>`],
    ['Skapa bilder med Gemini', `
<ol>
<li>Skapa en API-nyckel i <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</li>
<li>Under <b>Skapa bild med Gemini</b>: klistra in nyckeln.</li>
<li>Välj <b>Motiv</b>. Det ställer in rätt animation och fyller i en prompt.</li>
<li>Ändra prompten fritt. Det som står i rutan är det som skickas.</li>
<li>Välj <b>Spara som</b> (vilken bildruta) och tryck <b>Skapa bild</b>.</li>
</ol>
<p><b>Tips för prompten:</b> be om rakt framifrån, centrerat, bara motivet, och en helt slät magenta bakgrund (#FF00FF) utan skugga eller text. Exempel på en fläkt:</p>
${gCode('Photorealistic metal fan rotor with exactly 3 identical blades spaced 120 degrees apart, seen exactly from the front. The center hub is exactly in the center of a square image. Only the rotor: no stand, no cage, no motion blur. Plain solid pure magenta (#FF00FF) background, no shadow, no text.')}
<p>För en full bild som matchar den tomma: bocka i <b>Skicka med nuvarande bild som förlaga</b>.</p>
<p><b>Bra att veta:</b> anropen kostar på din nyckel. Nyckeln sparas bara i den webbläsare där du skrev in den. Sparade bilder kan öppnas av alla som har länken. Du kan också ladda upp bilder du gjort på annat sätt.</p>`],
    ['Data, perioder och beräkningar', `
<ul>
<li><b>Period:</b> rullande antal timmar, eller idag, igår, imorgon, vecka, månad, år. <b>Timmar framåt</b> ger plats för prognoser.</li>
<li><b>Datakälla:</b> <i>Historik</i> är detaljerad men sparas normalt 10 dagar. <i>Långtidsstatistik</i> går långt bakåt men kräver att entiteten har statistik.</li>
<li><b>Gruppering:</b> 5 min, 15 min, timme, dag, vecka eller månad.</li>
<li><b>Beräkning:</b> medel, min, max, median, första, sista, summa, antal eller <i>förbrukning</i> (skillnaden i en räknande mätare).</li>
<li><b>Jämför med:</b> föregående period, dagen, veckan eller året före (diagram över tid).</li>
</ul>
<h4>Per serie</h4>
<p><b>Rita som</b> blandar till exempel linje och staplar. <b>Y-axel: höger</b> ger en andra skala. <b>Attribut</b> läser ett attribut i stället för tillståndet. <b>Multiplicera</b>, <b>Addera</b> och <b>Omräkning</b> (till exempel <code>x / 1000</code>) räknar om värdet.</p>
<h4>Formel</h4>${gCode(`entities:
  - name: Netto
    unit: W
    formula: sol - hus
    vars: { sol: sensor.solceller, hus: sensor.husets_effekt }`)}
<h4>Priser och prognoser i attribut</h4>${gCode(`entities:
  - entity: sensor.ditt_elpris
    data_attribute: [raw_today, raw_tomorrow]`)}`],
    ['Väderprognos', `
<p>Lägg till en <code>weather.</code>-entitet som serie. Välj <b>Prognosvärde</b> (temperatur, lägsta, nederbörd, regnrisk, vind, byvind, fukt, molnighet, tryck, UV) och <b>Prognostyp</b>.</p>
${gCode(`entities:
  - { entity: weather.hemma, forecast: temperature }
  - { entity: weather.hemma, forecast: precipitation, type: bar, axis: right }`)}`],
    ['Elkostnad', `
<p>Kortet räknar kWh × pris, timme för timme. Energimätaren måste ha långtidsstatistik.</p>
${gCode(`chart_type: bar
period: day
hours_to_show: 336
entities:
  - entity: sensor.husets_energi
    price: sensor.ditt_elpris   # eller fast pris, t.ex. 1.25
    price_add: 0.75             # nät och skatt per kWh
    price_vat: 0                # 25 om priserna är utan moms`)}
<p>Priset tas ur långtidsstatistik, annars ur historiken. Timmar utan pris räknas inte med, och kortet säger hur många. Momsen läggs på både pris och påslag.</p>`],
    ['Händelser', `
<p>Visar när något hände, i <b>alla diagramtyper</b>. Lägg till under fliken <b>Händelser</b>.</p>
<p>I linje-, yt-, stapel-, punkt- och ljusstaksdiagram ritas händelserna i grafen. I övriga visas en <b>händelserad</b> under diagrammet med när de inträffade, antal och om de är aktiva nu. Den visar minst det senaste dygnet; ändra med <code>events_hours</code>. Tryck på en rad för mer information.</p>
${gCode(`events:
  - { entity: binary_sensor.ytterdorr, name: Dörr }
  - { entity: climate.varmepump, attribute: hvac_action, state: heating }
  - { entity: automation.kvallsbelysning }`)}`],
    ['Utseende och trösklar', `
<p><b>Teman:</b> Följ Home Assistant, Aurora, Neon, Glas, Midnatt, Solnedgång, Hav, Skog, Retro, Stål, Papper och Svartvit.</p>
<p><b>Visa:</b> rubrik, värden, förklaring, periodknappar, meny, verktygstips, rutnät, axlar, min/medel/max, förändring i %, topp/botten, medellinje, trendlinje, min–max-band, punkter, stapelvärden, nu-linje, tonad passerad tid, nattskugga, glöd och pulserande punkt.</p>
<p><b>Trösklar</b> är gränsvärden med färg. Slå på <b>Färga efter trösklar</b> för att färga diagrammet efter dem.</p>
<p><b>Larmblink:</b> fyll i <b>När värdet är över</b> eller <b>under</b> så blinkar kortet rött. Det skickar ingen notis.</p>`],
    ['Larm med notis', `
<p>Fliken <b>Larm</b> skapar en vanlig Home Assistant-automation.</p>
<ol><li>Välj entitet, över eller under, gränsvärde och eventuell fördröjning.</li><li>Välj mottagare, till exempel din telefon.</li><li><b>Skicka testnotis</b> för att prova, sedan <b>Skapa larm</b>.</li></ol>
<p>Larmet går när värdet <i>passerar</i> gränsen, inte om det redan ligger över när du skapar det. Kräver <code>automation: !include automations.yaml</code>, vilket är standard.</p>`],
    ['Använda kortet', `
<ul>
<li>Peka eller tryck för att se exakta värden.</li>
<li><b>Zooma</b> (diagram med tidsaxel): nyp med två fingrar, dra med musen eller håll Ctrl och rulla. Dra med ett finger för att flytta i en inzoomad graf.</li>
<li>Dubbeltryck eller knappen <b>Återställ zoom</b> visar hela perioden igen.</li>
<li>Tryck på förklaringen för att dölja eller visa en serie.</li>
<li>Menyn ⋮: uppdatera, exportera CSV, spara som bild, helskärm.</li>
</ul>`],
    ['Kontroller: knappar och reglage', `
<p>Lägg på/av-knappar, reglage och knappar <b>ovanpå diagrammet</b>, på alla korttyper. Läget anges i procent av ytan (<code>x</code> från vänster, <code>y</code> uppifrån). Ställ in under fliken <b>Kontroller</b>: <b>dra</b> kontrollerna på ytan för att placera dem och välj åtgärd för knappar i rullgardiner.</p>
${gTable(['Typ', 'Fungerar med'], [
      ['toggle', 'Lampor, brytare, fläktar, lås, input_boolean med mera. Visar läget.'], ['slider', 'input_number, number, light (ljusstyrka), fan (hastighet), cover (läge), media_player (volym), climate (temperatur)'], ['button', 'button, script, scene, automation, eller valfri åtgärd med <code>tap_action</code>'],
    ])}
${gCode(`type: custom:navet-graph-card
chart_type: picture
entities: [sensor.effekt]
visual: {mode: spin, src: /api/image/serve/abc/original}
controls:
  - {type: toggle, entity: switch.flakt, x: 85, y: 12}
  - {type: slider, entity: fan.vardagsrum, x: 50, y: 92, width: 60}
  - type: button
    name: Boost
    x: 15
    y: 12
    tap_action: {action: perform-action, perform_action: script.boost}`)}
<p>Reglaget skickar värdet när du släpper det. Gränserna hämtas från entiteten men kan ändras med <code>min</code>, <code>max</code> och <code>step</code>.</p>`],
    ['Tryckåtgärder och card-mod', `
<p>Ställ in under fliken <b>Diagram</b> → <b>Åtgärder och zoom</b>, eller i YAML som i Home Assistants egna kort. Bekräftelse och <code>perform-action</code> fungerar i YAML.</p>
${gCode(`tap_action: {action: more-info}
hold_action: {action: navigate, navigation_path: /lovelace/energi}
double_tap_action:
  action: perform-action
  perform_action: switch.toggle
  target: {entity_id: switch.varmare}
  confirmation: true`)}
<p>Utan inställning visar levande diagram information vid tryck, och övriga diagram verktygstips. Är grafen inzoomad återställer dubbeltryck zoomen först.</p>
<p><b>card-mod:</b> lägg <code>card_mod:</code> direkt på kortet. Färgerna kan ändras med <code>--ng-text</code>, <code>--ng-muted</code>, <code>--ng-grid</code> och <code>--ng-accent</code>.</p>
${gCode(`card_mod:
  style: |
    ha-card {
      background: #101820;
      border-radius: 4px;
      --ng-text: #ffffff;
      --ng-muted: #8fa3b8;
    }
    .title { color: orange; }`)}`],
    ['Flytta från ApexCharts', `
<p>Byt bara <code>type: custom:apexcharts-card</code> till <code>type: custom:navet-graph-card</code>.</p>
<p><b>Översätts:</b> series, graph_span, header.title, span.start, group_by, column/line/area, curve, stroke_width, transform, invert, statistics, now, yaxis min/max, data_generator.</p>
<p><b>Stöds inte:</b> apex_config, color_threshold, offset, experimental, all_series_config. <code>data_generator</code> får inte <code>moment</code>.</p>
<p>Redigerar du ett gammalt kort visuellt skrivs YAML om. Spara en kopia först.</p>`],
    ['Felsökning', gTable(['Problem', 'Prova'], [
      ['Nya funktioner syns inte', 'Starta om HA och tvångsladda (Ctrl+F5), eller stäng appen helt.'],
      ['Gemini eller egen bild saknas', 'Diagramtypen måste vara <b>Egen bild</b>. Svep flikraden i sidled.'],
      ['Ingen data för perioden', 'Kontrollera entiteten. För längre perioder: välj Långtidsstatistik.'],
      ['Elkostnaden är tom', 'Energimätaren saknar långtidsstatistik, eller priset saknas för perioden.'],
      ['Gemini ger fel', 'Läs felmeddelandet under knappen. Kontrollera nyckel, modellnamn och betalning hos Google.'],
      ['Bakgrunden blir kvar', 'Be om slät magenta bakgrund, eller höj Känslighet.'],
      ['Kan inte lägga till på dashboard', 'Ta över kontrollen över dashboarden, eller använd Kopiera YAML.'],
      ['Kortet finns två gånger eller beter sig konstigt', 'Ta bort en eventuell gammal resurs <code>/local/navet-graph.js</code> om du använder integrationen.'],
    ])],
  ],
  en: [
    ['How it all fits together', `
<p>Navet Graph has two parts:</p>
<ul>
<li><b>The integration</b> (<code>custom_components/navet_graph</code>) loads the code into Home Assistant and adds the <b>Navet Graph</b> page to the sidebar.</li>
<li><b>The card</b> is what you see on your dashboards. It reads entity values and history straight from Home Assistant and draws them itself.</li>
</ul>
<p>The flow is: <b>entity → series → chart type → card on a dashboard</b>. A <i>series</i> is one data source in a card, usually an entity. A card can have several.</p>
<p>Your settings are saved in the card configuration on the dashboard. The Gemini key and the language choice on this page are stored in the browser only. Uploaded images are stored in Home Assistant.</p>
<p>The sidebar page is for administrators only. Cards are visible to everyone.</p>`],
    ['Install and upgrade', `
<ol>
<li>Copy the folder <code>custom_components/navet_graph</code> to <code>/config/custom_components/</code>.</li>
<li>Restart Home Assistant.</li>
<li>Settings → Devices &amp; services → Add integration → <b>Navet Graph</b> (first time only).</li>
<li>Reload the browser (Ctrl+F5). In the app: close it completely and reopen.</li>
</ol>
<p><b>Upgrade:</b> overwrite the folder, restart and reload. Existing cards and images are not affected.</p>`],
    ['Adding and editing cards', `
<h4>From this page</h4>
<ol>
<li><b>Create</b> tab: tap a chart type.</li>
<li>Set up the card. The preview follows along.</li>
<li>Pick dashboard and view and press <b>Add to dashboard</b>. The card is placed last in the view.</li>
</ol>
<p>For the automatically generated Overview you must first take control of it. Dashboards in YAML mode cannot be changed from here; use <b>Copy YAML</b>.</p>
<h4>From a dashboard</h4>
<p>Pencil → <b>Add card</b> → search <b>Navet</b>. Every chart type is its own card, plus Weather forecast and Electricity cost per day. No YAML needed.</p>
<h4>Editing</h4>
<p>The <b>My cards</b> tab lists every Navet card on your dashboards. Tap one, change it and press <b>Save changes</b>. You can also edit directly in the dashboard.</p>`],
    ['The editor tabs', gTable(['Tab', 'What you do there'], [
      ['Presets', 'Ready-made setups: weather, electricity cost and price, energy, CO₂, batteries and more. Your entities are kept.'],
      ['Chart', 'Chart type, title, icon, period, data source, grouping, aggregation, comparison and language.'],
      ['Series', 'Add, sort and remove entities. Tap the name for color, axis, curve, unit, conversion, weather and price.'],
      ['Image', 'Only for living charts: min/max, motion, speed, own images and Gemini.'],
      ['Events', 'Mark in the chart when something happened.'],
      ['Style', '12 themes, height, colors and what to show.'],
      ['Axes & thresholds', 'Axis limits, gauge scale, thresholds and alert flashing.'],
    ])],
    ['All chart types', `
<h4>Over time</h4>${gTable(['Type', 'Good for'], [
      ['Line, Area', 'Temperature, power, anything that changes continuously'], ['Bar', 'Consumption per hour, day or month. Can be stacked.'], ['Scatter', 'Individual readings'], ['Candlestick', 'First, highest, lowest and last per period'], ['Sparkline', 'Small curve without axes'], ['Stat', 'Big number with a small curve and change'],
    ])}
<h4>Current value</h4>${gTable(['Type', 'Good for'], [
      ['Gauge', 'One value on an arc, optionally with a needle'], ['Rings', 'A few values against a maximum'], ['Tank', 'Levels'], ['Radar', 'Compare 3 or more values'], ['Bullet', 'Value against a target, thresholds as zones'],
    ])}
<h4>Distribution</h4>${gTable(['Type', 'Good for'], [
      ['Pie, Donut, Rose', 'Shares, such as energy per appliance'], ['Ranking', 'Sorted values, such as batteries'], ['Treemap', 'Shares as boxes'], ['Waterfall', 'How parts add up to a total'],
    ])}
<h4>Patterns</h4>${gTable(['Type', 'Good for'], [
      ['Heatmap', 'Hour by hour over several days'], ['Calendar', 'One value per day over a long time'], ['24h clock', 'What a day looks like'], ['Timeline', 'When something was on or off'], ['Histogram', 'How often values occur'], ['X/Y correlation', 'Two entities against each other (first is X, second Y)'],
    ])}
<h4>Flows, wind and spread</h4>${gTable(['Type', 'Good for'], [
      ['Sankey (flows)', 'Where the energy goes. Each entity is a band.'], ['Wind rose', 'How often the wind came from each direction, and how hard'], ['Compass', 'Wind direction and speed right now'], ['Year over year', 'The same month compared across 2 to 6 years'], ['Daily profile', 'What a typical day looks like, hour by hour'], ['Box plot', 'Spread per day: lowest, median, highest'],
    ])}
<p><b>Sankey</b> with several steps: set <code>flow_from</code> and <code>flow_to</code> per entity.</p>
${gCode(`chart_type: sankey
hours_to_show: 24
source: statistics
period: hour
entities:
  - {entity: sensor.solar_energy, flow_from: Solar, flow_to: House}
  - {entity: sensor.grid_energy, flow_from: Grid, flow_to: House}
  - {entity: sensor.heatpump_energy, flow_from: House, flow_to: Heat pump}
  - {entity: sensor.charger_energy, flow_from: House, flow_to: Car}`)}
<p><b>Wind:</b> the first entity is direction (degrees or compass point), the second speed. A <code>weather.</code> entity is enough on its own. <b>Year over year</b> needs an entity with long-term statistics.</p>`],
    ['Living charts', `
<p>These follow the value with animation. Set <b>Value at empty/lowest</b> and <b>Value at full/highest</b> on the <b>Image</b> tab. Default is 0 and 100; the thermometer uses −30 to 40 °C.</p>
${gTable(['Type', 'What happens'], [
      ['Beer glass', 'Level, foam and bubbles. 11 drinks to choose from.'], ['Thermometer', 'The column follows the value. Snow at 0 °C and below, heat shimmer from 25 °C.'], ['Tree branch', 'Droops more the higher the value.'], ['Battery', 'Level in green, yellow or red. Bolt while rising.'], ['Plant', 'Healthy or wilting. Drops while rising.'], ['Light bulb', 'Glows brighter with the value.'], ['Wind turbine', 'Spins by value.'], ['Own picture', 'Your own or Gemini image, animated by the card.'],
    ])}
<p><b>Reverse scale</b> makes a high value empty. Tap actions are set on the <b>Chart</b> tab. <b>Try a value</b> in the builder (on this page) lets you drag a slider and see the result.</p>`],
    ['Limits from entities', `
<p>Lowest and highest value, target and alert limits can be a number <b>or an entity</b>. When the entity changes, the card follows.</p>
${gCode(`min: input_number.apple_min
max: sensor.house_peak_power
alert_above: input_number.alarm_limit
entities:
  - sensor.power
  - entity: sensor.spa_power
    max: climate.spa.max_temp    # entity.attribute`)}
<p>Per-series limits are set under <b>Series</b> and override the shared ones. If a limit entity is unavailable, the default is used.</p>`],
    ['Motion and speed', `
${gTable(['Setting (YAML)', 'Meaning', 'Default'], [
      ['Motion (<code>motion</code>)', 'Full, calm (<code>calm</code>) or off (<code>off</code>)', 'Full'],
      ['RPM at lowest (<code>rpm_min</code>)', 'Speed just above the lowest value', '0'],
      ['RPM at highest (<code>rpm_max</code>)', 'Speed at the highest value, max 1500', '62 wind turbine, 76 own picture'],
      ['Counter-clockwise (<code>spin_reverse</code>)', 'Changes direction', 'no'],
      ['Animation speed (<code>anim_speed</code>)', 'Waves, bubbles and sway, in %', '100'],
      ['Movement strength (<code>anim_strength</code>)', 'How large movements are, in %', '100'],
      ['Amount of bubbles (<code>anim_bubbles</code>)', 'In %', '100'],
      ['Response (<code>anim_response</code>)', 'How fast a new value takes effect, in %', '100'],
    ])}
<p>At the lowest value the rotor stands still. At high speed the blades blur. If the device has <i>reduce motion</i> turned on, everything stands still.</p>
<p><b>Fans:</b> for a <code>fan.</code> entity, open <b>Series</b> and set <b>Attribute</b> to <code>percentage</code>.</p>`],
    ['Own picture', `
<p>Choose the chart type <b>Own picture</b> and open the <b>Image</b> tab. Gemini and upload exist only for this type.</p>
${gTable(['Animation', 'Images needed', 'Adjust'], [
      ['Fill from bottom', 'Empty and full (full is optional)', 'Fill area'],
      ['Animated liquid in image', 'An empty vessel', 'Area, narrower at bottom, opacity, drink'],
      ['Bend (droops)', 'One image, such as a branch', 'Pivot and angles'],
      ['Needle', 'A dial without needle', 'Pivot, angles, needle length'],
      ['Spin', 'The rotor, optionally a stand', 'Pivot and RPM'],
      ['Grow', 'One image', '-'],
      ['Fade between images', '2 to 6 images, lowest to highest', '-'],
    ])}
<p>With a single image in <b>Fill from bottom</b>, put it in the first slot. The part above the level turns pale and grey. Half-full images are never needed.</p>
<p><b>Stand + rotor:</b> put the stand in <b>Image</b> and the rotor in <b>Rotating part</b>. Both images must have the same size and line up.</p>
<p>Positions are percentages of the image: 0 from left is the left edge, 50 the middle. If a rotor wobbles, adjust the pivot, usually <b>From top</b>.</p>
<p><b>Remove solid background</b> samples the corners and makes that color transparent. Raise or lower <b>Background tolerance</b> if edges remain or the subject disappears.</p>`],
    ['Creating images with Gemini', `
<ol>
<li>Create an API key in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</li>
<li>Under <b>Create image with Gemini</b>, paste the key.</li>
<li>Pick a <b>Subject</b>. It sets the right animation and fills in a prompt.</li>
<li>Edit the prompt freely. What is in the box is what gets sent.</li>
<li>Choose <b>Save as</b> (which slot) and press <b>Create image</b>.</li>
</ol>
<p><b>Prompt tips:</b> ask for a straight front view, centered, only the subject, and a completely flat magenta background (#FF00FF) with no shadow or text. A fan, for example:</p>
${gCode('Photorealistic metal fan rotor with exactly 3 identical blades spaced 120 degrees apart, seen exactly from the front. The center hub is exactly in the center of a square image. Only the rotor: no stand, no cage, no motion blur. Plain solid pure magenta (#FF00FF) background, no shadow, no text.')}
<p>For a full image that matches the empty one, tick <b>Send current image as reference</b>.</p>
<p><b>Good to know:</b> calls are billed to your key. The key is stored only in the browser where you typed it. Saved images can be opened by anyone with the link. You can also upload images made elsewhere.</p>`],
    ['Data, periods and calculations', `
<ul>
<li><b>Period:</b> rolling hours, or today, yesterday, tomorrow, week, month, year. <b>Hours ahead</b> makes room for forecasts.</li>
<li><b>Data source:</b> <i>History</i> is detailed but normally kept 10 days. <i>Long-term statistics</i> goes far back but the entity must have statistics.</li>
<li><b>Group by:</b> 5 min, 15 min, hour, day, week or month.</li>
<li><b>Aggregation:</b> mean, min, max, median, first, last, sum, count or <i>consumption</i> (the difference of a counting meter).</li>
<li><b>Compare with:</b> previous period, day, week or year before (charts over time).</li>
</ul>
<h4>Per series</h4>
<p><b>Draw as</b> mixes, say, line and bars. <b>Y axis: right</b> adds a second scale. <b>Attribute</b> reads an attribute instead of the state. <b>Multiply</b>, <b>Add</b> and <b>Transform</b> (such as <code>x / 1000</code>) convert the value.</p>
<h4>Formula</h4>${gCode(`entities:
  - name: Net
    unit: W
    formula: solar - house
    vars: { solar: sensor.solar_power, house: sensor.house_power }`)}
<h4>Prices and forecasts in attributes</h4>${gCode(`entities:
  - entity: sensor.your_price
    data_attribute: [raw_today, raw_tomorrow]`)}`],
    ['Weather forecast', `
<p>Add a <code>weather.</code> entity as a series. Pick <b>Forecast value</b> (temperature, low, precipitation, rain probability, wind, gust, humidity, cloud cover, pressure, UV) and <b>Forecast type</b>.</p>
${gCode(`entities:
  - { entity: weather.home, forecast: temperature }
  - { entity: weather.home, forecast: precipitation, type: bar, axis: right }`)}`],
    ['Electricity cost', `
<p>The card computes kWh × price, hour by hour. The energy meter needs long-term statistics.</p>
${gCode(`chart_type: bar
period: day
hours_to_show: 336
entities:
  - entity: sensor.house_energy
    price: sensor.your_price    # or a fixed price, e.g. 1.25
    price_add: 0.75             # grid fee and tax per kWh
    price_vat: 0                # 25 if prices exclude VAT`)}
<p>The price comes from long-term statistics, otherwise from history. Hours without a price are left out and the card says how many. VAT applies to both price and extra.</p>`],
    ['Events', `
<p>Shows when something happened, in <b>every chart type</b>. Add on the <b>Events</b> tab.</p>
<p>In line, area, bar, scatter and candlestick charts events are drawn in the chart. Other types show an <b>event strip</b> below, with when they happened, how many and whether they are active now. It covers at least the last 24 hours; change it with <code>events_hours</code>. Tap a row for more information.</p>
${gCode(`events:
  - { entity: binary_sensor.front_door, name: Door }
  - { entity: climate.heat_pump, attribute: hvac_action, state: heating }
  - { entity: automation.evening_lights }`)}`],
    ['Style and thresholds', `
<p><b>Themes:</b> Follow Home Assistant, Aurora, Neon, Glass, Midnight, Sunset, Ocean, Forest, Retro, Steel, Paper and Monochrome.</p>
<p><b>Show:</b> title, values, legend, range buttons, menu, tooltip, grid, axes, min/avg/max, change in %, mark min/max, average line, trend line, min–max band, points, bar values, now line, dim past, night shading, glow and pulsing dot.</p>
<p><b>Thresholds</b> are limits with a color. Turn on <b>Color by thresholds</b> to color the chart by them.</p>
<p><b>Alert flashing:</b> fill in <b>When value is above</b> or <b>below</b> and the card flashes red. It sends no notification.</p>`],
    ['Alarms with notification', `
<p>The <b>Alarms</b> tab creates a normal Home Assistant automation.</p>
<ol><li>Choose entity, above or below, threshold and optional delay.</li><li>Choose a recipient, such as your phone.</li><li><b>Send test notification</b> to try it, then <b>Create alarm</b>.</li></ol>
<p>The alarm fires when the value <i>crosses</i> the limit, not if it is already past it when you create it. Requires <code>automation: !include automations.yaml</code>, which is the default.</p>`],
    ['Using a card', `
<ul>
<li>Hover or tap to see exact values.</li>
<li><b>Zoom</b> (charts with a time axis): pinch with two fingers, drag with the mouse or hold Ctrl while scrolling. Drag with one finger to move around a zoomed chart.</li>
<li>Double tap or the <b>Reset zoom</b> button shows the whole period again.</li>
<li>Tap the legend to hide or show a series.</li>
<li>Menu ⋮: refresh, export CSV, save as image, fullscreen.</li>
</ul>`],
    ['Controls: buttons and sliders', `
<p>Place on/off switches, sliders and buttons <b>on top of the chart</b>, on every card type. Position is in percent of the area (<code>x</code> from the left, <code>y</code> from the top). Set them on the <b>Controls</b> tab: <b>drag</b> the controls on the area to place them and pick a button action from dropdowns.</p>
${gTable(['Type', 'Works with'], [
      ['toggle', 'Lights, switches, fans, locks, input_boolean and more. Shows the state.'], ['slider', 'input_number, number, light (brightness), fan (speed), cover (position), media_player (volume), climate (temperature)'], ['button', 'button, script, scene, automation, or any action with <code>tap_action</code>'],
    ])}
${gCode(`type: custom:navet-graph-card
chart_type: picture
entities: [sensor.power]
visual: {mode: spin, src: /api/image/serve/abc/original}
controls:
  - {type: toggle, entity: switch.fan, x: 85, y: 12}
  - {type: slider, entity: fan.living_room, x: 50, y: 92, width: 60}
  - type: button
    name: Boost
    x: 15
    y: 12
    tap_action: {action: perform-action, perform_action: script.boost}`)}
<p>The slider sends its value when you let go. Limits come from the entity but can be changed with <code>min</code>, <code>max</code> and <code>step</code>.</p>`],
    ['Tap actions and card-mod', `
<p>Set them on the <b>Chart</b> tab → <b>Actions and zoom</b>, or in YAML as in the built-in Home Assistant cards. Confirmation and <code>perform-action</code> work in YAML.</p>
${gCode(`tap_action: {action: more-info}
hold_action: {action: navigate, navigation_path: /lovelace/energy}
double_tap_action:
  action: perform-action
  perform_action: switch.toggle
  target: {entity_id: switch.heater}
  confirmation: true`)}
<p>Without settings, living charts show info on tap and other charts show a tooltip. On a zoomed chart a double tap resets the zoom first.</p>
<p><b>card-mod:</b> put <code>card_mod:</code> straight on the card. Colors can be changed with <code>--ng-text</code>, <code>--ng-muted</code>, <code>--ng-grid</code> and <code>--ng-accent</code>.</p>
${gCode(`card_mod:
  style: |
    ha-card {
      background: #101820;
      border-radius: 4px;
      --ng-text: #ffffff;
      --ng-muted: #8fa3b8;
    }
    .title { color: orange; }`)}`],
    ['Moving from ApexCharts', `
<p>Just change <code>type: custom:apexcharts-card</code> to <code>type: custom:navet-graph-card</code>.</p>
<p><b>Translated:</b> series, graph_span, header.title, span.start, group_by, column/line/area, curve, stroke_width, transform, invert, statistics, now, yaxis min/max, data_generator.</p>
<p><b>Not supported:</b> apex_config, color_threshold, offset, experimental, all_series_config. <code>data_generator</code> does not get <code>moment</code>.</p>
<p>Editing an old card visually rewrites its YAML. Keep a copy first.</p>`],
    ['Troubleshooting', gTable(['Problem', 'Try'], [
      ['New features missing', 'Restart HA and force reload (Ctrl+F5), or close the app completely.'],
      ['Gemini or own picture missing', 'The chart type must be <b>Own picture</b>. Swipe the tab row sideways.'],
      ['No data for this period', 'Check the entity. For longer periods choose Long-term statistics.'],
      ['Electricity cost is empty', 'The energy meter has no long-term statistics, or there is no price for the period.'],
      ['Gemini returns an error', 'Read the message under the button. Check key, model name and billing at Google.'],
      ['Background remains', 'Ask for a flat magenta background, or raise the tolerance.'],
      ['Cannot add to dashboard', 'Take control of the dashboard, or use Copy YAML.'],
      ['Card appears twice or acts oddly', 'Remove any old <code>/local/navet-graph.js</code> resource if you use the integration.'],
    ])],
  ],
};

const GCSS = `
.guide{max-width:820px;margin:0 auto;line-height:1.6}
.guide .bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.guide .bar input{flex:1;min-width:160px;font:inherit;padding:9px 12px;border-radius:99px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)}
.guide .bar button.on{background:var(--primary-color);color:var(--text-primary-color,#fff);border-color:var(--primary-color)}
.guide details{border:1px solid var(--divider-color);background:var(--card-background-color);border-radius:14px;margin-bottom:8px;padding:0 16px}
.guide summary{cursor:pointer;padding:13px 0;font-weight:600}
.guide details[open]{padding-bottom:12px}
.guide h4{margin:14px 0 6px}
.guide li{margin:4px 0}
.guide a{color:var(--primary-color)}
.guide code{background:var(--primary-background-color);border-radius:5px;padding:1px 5px;font-size:.9em;overflow-wrap:anywhere}
.guide pre{background:var(--primary-background-color);white-space:pre;overflow-x:auto;line-height:1.45}
.guide .scroll{overflow-x:auto}
.guide table{border-collapse:collapse;width:100%;font-size:14px}
.guide td code{white-space:nowrap;overflow-wrap:normal;font-size:12px;padding:1px 3px}
.guide th,.guide td{text-align:left;vertical-align:top;padding:6px 10px 6px 0;border-bottom:1px solid var(--divider-color)}
`;

Object.assign(NavetGraphPanel.prototype, {
  _renderGuide(main, lang) {
    const use = this._guideLang || lang;
    const text = use === 'en' ? { search: 'Search the guide…', all: 'Open all', none: 'No matches.' } : { search: 'Sök i guiden…', all: 'Öppna alla', none: 'Inga träffar.' };
    main.innerHTML = `<style>${GCSS}</style><div class="guide"><div class="bar">${[['sv', 'Svenska'], ['en', 'English']].map(([k, t]) => `<button class="ghost ${k === use ? 'on' : ''}" data-gl="${k}">${t}</button>`).join('')}
      <input type="search" placeholder="${text.search}"><button class="ghost" data-all>${text.all}</button></div>
      ${GUIDE[use].map(([title, html], i) => `<details ${i ? '' : 'open'}><summary>${i + 1}. ${title}</summary>${html}</details>`).join('')}<p class="empty" hidden>${text.none}</p></div>`;
    const sections = [...main.querySelectorAll('details')];
    main.querySelectorAll('[data-gl]').forEach((b) => b.addEventListener('click', () => { this._guideLang = b.dataset.gl; this._renderGuide(main, lang); }));
    main.querySelector('[data-all]').addEventListener('click', () => sections.forEach((d) => { d.open = true; }));
    main.querySelector('input').addEventListener('input', (ev) => {
      const q = ev.target.value.trim().toLowerCase();
      sections.forEach((d, i) => { d.hidden = !!q && !d.textContent.toLowerCase().includes(q); d.open = q ? !d.hidden : i === 0; });
      main.querySelector('.empty').hidden = sections.some((d) => !d.hidden);
    });
  },
});
})();
