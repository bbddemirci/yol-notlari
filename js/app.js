/* Yol Notları — Danimarka & Almanya seyahat defteri (PWA) */
(() => {
'use strict';

// ---------- sabitler ----------
const CATS = ['Gezi','Foto','Yemek','Kafe','Alışveriş','Müze','Ulaşım','Konaklama'];
const PRIS = ['Plan','Opsiyonel'];
const TKINDS = ['Ulaşım','Konaklama','Giriş','Diğer'];
const TCOLOR = { 'Ulaşım':'#4A1C22','Konaklama':'#7E7552','Giriş':'#8C4A2F','Diğer':'#5E6B3C' };
const XCATS = ['Yemek','Ulaşım','Giriş','Alışveriş','Konaklama','Diğer'];
const CURS = ['DKK','EUR','TRY'];
const EUR_DKK = 7.46; // DKK, euroya sabit kura bağlı (yaklaşık)
const MON = ['OCA','ŞUB','MAR','NİS','MAY','HAZ','TEM','AĞU','EYL','EKİ','KAS','ARA'];
const MONL = ['OCAK','ŞUBAT','MART','NİSAN','MAYIS','HAZİRAN','TEMMUZ','AĞUSTOS','EYLÜL','EKİM','KASIM','ARALIK'];
const WD = ['PAZ','PZT','SAL','ÇAR','PER','CUM','CMT'];
const SLOT = { 'sabah':9*60, 'öğle':12*60, 'öğleden sonra':14*60+30, 'akşam':18*60 };
const PAPER_COLORS = ['#7E7552','#9E6B5A','#8F8A5C','#C2A878','#B89B78','#5E6B3C'];

const I = {
  pin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  go:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  cam:'<svg viewBox="0 0 24 24" aria-hidden="true" style="width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  gear:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  target:'<svg viewBox="0 0 24 24" aria-hidden="true" style="width:34px;height:34px;fill:none;stroke:#7B2D34;stroke-width:1.6"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3 3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg>',
  up:'▲', down:'▼', x:'×'
};

// ---------- durum ----------
const S = { trips:[], places:[], tickets:[], expenses:[], board:[], polaroids:[], meta:{} };
const TRIP_STORES = ['places','tickets','expenses','board','polaroids'];
const ui = { selMode:false, sel:new Set(), tripId:null, day:null, city:null, cat:'TÜMÜ', sort:'near', boardView:'board', polFilter:'TÜMÜ', here:null, draft:{} };
const blobUrls = new Map();

// ---------- yardımcılar ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) * 10) / 10;
function dayInfo(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return { d: String(d).padStart(2,'0'), m: MON[m-1], wd: WD[dt.getDay()], long: WD[dt.getDay()] + ' ' + d + ' ' + MONL[m-1], short: d + ' ' + MON[m-1], n: days().indexOf(iso) + 1 };
}
function toast(msg, ms = 2400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
function hav(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat/2)**2 + Math.cos(a.lat*r) * Math.cos(b.lat*r) * Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const hasLL = (p) => p && typeof p.lat === 'number' && typeof p.lng === 'number' && !isNaN(p.lat) && !isNaN(p.lng);
const fmtDist = (m) => m < 1000 ? (Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
const walkMin = (m) => Math.max(1, Math.round(m * 1.3 / 80));
const fmtMoney = (n) => Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
function timeVal(t) {
  if (!t) return 24 * 60;
  const m = String(t).match(/^(\d{1,2})[:.](\d{2})/);
  if (m) return +m[1] * 60 + +m[2];
  return SLOT[String(t).toLocaleLowerCase('tr')] ?? 24 * 60;
}
const isClock = (t) => /^\d{1,2}[:.]\d{2}/.test(t || '');
const mapsDir = (p) => hasLL(p) ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' ' + (p.city || ''))}`;
const defaultDay = () => { const ds = days(); return ds.includes(todayISO()) ? todayISO() : ds[0] || null; };
const place = (id) => S.places.find((p) => p.id === id);
const trip = () => S.trips.find((t) => t.id === ui.tripId) || null;
const cur = (store) => S[store].filter((o) => o.tripId === ui.tripId);
function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d + n)); return dt.toISOString().slice(0, 10); }
function tripDays(t) { if (!t || !t.start || !t.end) return []; const out = []; for (let d = t.start; d <= t.end && out.length < 90; d = addDays(d, 1)) out.push(d); return out; }
const days = () => tripDays(trip());
function cityOf(day) {
  const t = trip(); if (!t || !day) return null;
  const segs = (t.cities || []).filter((c) => c.start <= day && day <= c.end).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  return segs.length ? segs[0].name : null;
}
function cities() {
  const t = trip(); const out = [];
  (t ? t.cities || [] : []).slice().sort((a, b) => (a.start || '').localeCompare(b.start || '')).forEach((c) => { if (c.name && !out.includes(c.name)) out.push(c.name); });
  cur('places').forEach((p) => { if (p.city && !out.includes(p.city)) out.push(p.city); });
  return out;
}
const bases = () => (trip() && trip().bases) || {};
const code3 = (c) => (c || '').toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜÆØÅÄ]/g, '').slice(0, 3);

// ---------- veri ----------
async function save(store, obj) { await DB.put(store, obj); }
async function remove(store, id) { await DB.del(store, id); S[store] = S[store].filter((o) => o.id !== id); }
async function setMeta(key, value) { S.meta[key] = value; await DB.put('meta', { id: key, value }); }
function upsert(store, obj) { if (TRIP_STORES.includes(store) && !obj.tripId) obj.tripId = ui.tripId; const i = S[store].findIndex((o) => o.id === obj.id); if (i >= 0) S[store][i] = obj; else S[store].push(obj); return save(store, obj); }

async function load() {
  await DB.open();
  const meta = await DB.all('meta');
  meta.forEach((m) => { S.meta[m.id] = m.value; });
  if (!S.meta.seeded) await setMeta('seeded', SEED.version);
  for (const s of ['trips', ...TRIP_STORES]) S[s] = await DB.all(s);
  // eski sürümden geçiş: gezisiz kayıtları ilk geziye bağla
  const orphan = TRIP_STORES.some((st) => S[st].some((o) => !o.tripId));
  if (!S.trips.length && orphan) {
    const ds = TRIP_STORES.flatMap((st) => S[st].map((o) => o.day || o.date)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '')).sort();
    const cs = [...new Set(S.places.map((p) => p.city).filter(Boolean))];
    const t = { id: 'trip-' + Date.now(), name: 'Gezim', start: ds[0] || todayISO(), end: ds[ds.length - 1] || todayISO(), cities: [], bases: S.meta.bases || {}, createdAt: Date.now() };
    t.cities = cs.map((c) => ({ name: c, start: t.start, end: t.end }));
    await DB.put('trips', t); S.trips.push(t);
  }
  if (orphan) {
    const tid = S.trips[0].id;
    for (const st of TRIP_STORES) { const fix = S[st].filter((o) => !o.tripId); fix.forEach((o) => { o.tripId = tid; }); if (fix.length) await DB.putMany(st, fix); }
  }
  // eski sürümlerin yüklediği örnek gezi ve biletleri bir kez temizle (kullanıcının eklediklerine dokunmadan)
  if (!S.meta.seedCleanup) {
    const SEED_TRIP = 'trip-dkde';
    for (const id of ['t1', 't2', 't3', 't4', 't5']) {
      const t = S.tickets.find((x) => x.id === id && x.tripId === SEED_TRIP);
      if (t && !(t.files && t.files.length)) { await DB.del('tickets', id); S.tickets = S.tickets.filter((x) => x !== t); }
    }
    if (S.trips.some((t) => t.id === SEED_TRIP) && !TRIP_STORES.some((st) => S[st].some((o) => o.tripId === SEED_TRIP))) {
      await DB.del('trips', SEED_TRIP); S.trips = S.trips.filter((t) => t.id !== SEED_TRIP);
    }
    await setMeta('seedCleanup', 1);
  }
  ui.tripId = S.meta.currentTrip && S.trips.some((t) => t.id === S.meta.currentTrip) ? S.meta.currentTrip : null;
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
}

// ---------- görseller ----------
async function fileToImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode(); return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
async function resize(fileOrBlob, max = 1600, type = 'image/jpeg', q = 0.86) {
  const img = await fileToImage(fileOrBlob);
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, type, q));
}
async function hasTransparency(file) {
  if (!/png|webp/.test(file.type)) return false;
  const img = await fileToImage(file);
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data;
  let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) t++;
  return t > 64 * 64 * 0.05;
}
async function opaqueShare(blob) {
  const img = await fileToImage(blob);
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data; let o = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 128) o++;
  return o / (64 * 64);
}
async function storeBlob(blob) {
  const id = uid(); await DB.put('blobs', { id, blob, type: blob.type }); return id;
}
async function storeImage(file, opts = {}) {
  const blob = opts.png ? await resize(file, opts.max || 1200, 'image/png') : await resize(file, opts.max || 1600);
  return storeBlob(blob);
}
async function blobURL(id) {
  if (blobUrls.has(id)) return blobUrls.get(id);
  const r = await DB.get('blobs', id); if (!r) return null;
  const u = URL.createObjectURL(r.blob); blobUrls.set(id, u); return u;
}
function hydrate(root = document) {
  $$('img[data-blob]', root).forEach(async (img) => { const u = await blobURL(img.dataset.blob); if (u) img.src = u; });
  $$('a[data-blob-href]', root).forEach(async (a) => { const u = await blobURL(a.dataset.blobHref); if (u) a.href = u; });
}
let bgLib = null;
async function removeBackground(file) {
  const small = await resize(file, 1024, 'image/png');
  const sources = ['https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/+esm', 'https://esm.sh/@imgly/background-removal@1.4.5'];
  if (!bgLib) {
    for (const src of sources) { try { bgLib = await import(src); break; } catch (e) { console.warn('bg lib', src, e); } }
  }
  if (!bgLib) throw new Error('lib');
  const fn = bgLib.removeBackground || (bgLib.default && bgLib.default.removeBackground) || bgLib.default;
  return fn(small);
}

// ---------- konum ----------
function locate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Bu cihaz konum vermiyor'));
    navigator.geolocation.getCurrentPosition(
      (p) => { ui.here = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() }; res(ui.here); },
      (e) => rej(e), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
}
function refPoint(city) {
  if (ui.here && Date.now() - ui.here.at < 20 * 60000) {
    const b = bases()[city];
    if (!b || hav(ui.here, b) < 40000) return { ...ui.here, label: 'KONUMUNA GÖRE', live: true };
  }
  const b = bases()[city];
  return b ? { ...b, label: (b.name || 'ÜS').toLocaleUpperCase('tr') + "'E GÖRE" } : null;
}

// ---------- rota hesapları ----------
function dayStops(day) {
  return cur('places').filter((p) => p.day === day).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || timeVal(a.time) - timeVal(b.time));
}
const WALK_MAX = 2500;
function walkLen(arr) { let d = 0; for (let i = 1; i < arr.length; i++) { const m = hav(arr[i - 1], arr[i]); if (m <= WALK_MAX) d += m; } return d; }
function pathLen(start, arr) { let d = 0, prev = start; for (const p of arr) { if (prev) d += hav(prev, p); prev = p; } return d; }
function bestOrder(start, pts) {
  if (pts.length <= 1) return pts.slice();
  if (pts.length <= 7) {
    let best = null, bestD = Infinity;
    const perm = (arr, l) => {
      if (l === arr.length) { const d = pathLen(start, arr); if (d < bestD) { bestD = d; best = arr.slice(); } return; }
      for (let i = l; i < arr.length; i++) { [arr[l], arr[i]] = [arr[i], arr[l]]; perm(arr, l + 1); [arr[l], arr[i]] = [arr[i], arr[l]]; }
    };
    perm(pts.slice(), 0); return best;
  }
  const left = pts.slice(), out = []; let cur = start || left[0];
  while (left.length) { left.sort((a, b) => hav(cur, a) - hav(cur, b)); cur = left.shift(); out.push(cur); }
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < out.length - 1; i++) for (let k = i + 1; k < out.length; k++) {
      const c = out.slice(0, i).concat(out.slice(i, k + 1).reverse(), out.slice(k + 1));
      if (pathLen(start, c) + 1 < pathLen(start, out)) { out.splice(0, out.length, ...c); improved = true; }
    }
  }
  return out;
}
async function optimizeDay(day) {
  const stops = dayStops(day);
  const anchors = stops.filter((p) => isClock(p.time) || !hasLL(p));
  const flex = stops.filter((p) => !anchors.includes(p));
  const before = anchors.filter((p) => timeVal(p.time) < 16 * 60).sort((a, b) => timeVal(a.time) - timeVal(b.time));
  const after = anchors.filter((p) => timeVal(p.time) >= 16 * 60).sort((a, b) => timeVal(a.time) - timeVal(b.time));
  const city = cityOf(day);
  const lastBefore = [...before].reverse().find(hasLL);
  const start = lastBefore || refPoint(city);
  const ordered = before.concat(bestOrder(start, flex), after);
  const oldLen = pathLen(null, stops.filter(hasLL)), newLen = pathLen(null, ordered.filter(hasLL));
  ordered.forEach((p, i) => { p.order = i; });
  await DB.putMany('places', ordered);
  toast(newLen + 50 < oldLen ? `Yeni sıra: ${fmtDist(oldLen - newLen)} daha az yürüyüş` : 'Sıra zaten en kısaya yakın');
}
function routeLink(stops) {
  const pts = stops.filter(hasLL); if (pts.length < 2) return null;
  const ll = (p) => p.lat + ',' + p.lng;
  const mid = pts.slice(1, -1).slice(0, 8);
  let u = `https://www.google.com/maps/dir/?api=1&origin=${ll(pts[0])}&destination=${ll(pts[pts.length - 1])}&travelmode=walking`;
  if (mid.length) u += '&waypoints=' + mid.map(ll).join('%7C');
  return { url: u, cut: pts.length - 2 > 8 };
}

// ---------- ekranlar ----------
function tabs(active) { $$('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === active)); }

function progress(day) {
  const t = trip(); const segs = (t.cities || []).filter((c) => c.name).slice().sort((a, b) => (a.start || '').localeCompare(b.start || ''));
  if (!segs.length) return '<span class="dash"></span>';
  return segs.map((c, i) => `${i ? `<span class="dash ${c.start <= day ? '' : 'off'}"></span>` : ''}<span class="dot ${c.start <= day ? 'fill' : 'off'}"></span><span class="${c.start <= day ? '' : 'muted'}">${esc(code3(c.name))}</span>`).join('');
}
function screenRota() {
  const day = ui.day || (ui.day = defaultDay());
  const t = trip(); const ds = days();
  if (!ds.length) return `<div class="topline"><a href="#geziler" style="text-decoration:none">← GEZİLER</a></div><div class="empty"><p class="hand">bu gezinin tarihleri yok</p><button class="btn line" data-act="tripForm" data-id="${t.id}" style="display:inline-flex">TARİHLERİ EKLE</button></div>`;
  if (!ds.includes(day)) { ui.day = defaultDay(); return screenRota(); }
  const di = dayInfo(day), city = cityOf(day);
  const stops = dayStops(day);
  const tks = cur('tickets').filter((x) => x.date === day).sort((a, b) => timeVal(a.time) - timeVal(b.time));
  const planned = cur('places').filter((p) => p.day), visited = planned.filter((p) => p.visited).length;
  const pct = planned.length ? Math.round(visited / planned.length * 100) : 0;
  const total = walkLen(stops.filter(hasLL));
  const rl = routeLink(stops);
  const dayBtns = ds.map((d) => `<button type="button" data-act="day" data-day="${d}" class="${d === day ? 'on' : ''} ${d === todayISO() ? 'today' : ''}" aria-pressed="${d === day}">${d.slice(8)}</button>`).join('');
  let rows = '', prev = null, k = 0;
  for (const p of stops) {
    if (prev && hasLL(prev) && hasLL(p)) { const m = hav(prev, p); rows += `<div class="leg"><i></i><span>~${fmtDist(m).toUpperCase()} · ${m > WALK_MAX ? 'TOPLU TAŞIMA' : walkMin(m) + ' DK YÜRÜYÜŞ'}</span></div>`; }
    k++;
    rows += `<div class="row ${p.visited ? 'done' : ''}">
      <span class="n">${String(k).padStart(2,'0')}</span>
      <a class="main" href="#mekan/${p.id}"><span class="title">${esc(p.name)}</span><span class="meta">${esc(p.cat)}${p.time ? ' · ' + esc(p.time) : ''}${p.pri === 'Opsiyonel' ? ' · OPSİYONEL' : ''}</span></a>
      <span class="updown"><button class="mini" data-act="move" data-id="${p.id}" data-dir="-1" aria-label="Yukarı taşı">${I.up}</button><button class="mini" data-act="move" data-id="${p.id}" data-dir="1" aria-label="Aşağı taşı">${I.down}</button></span>
      <a class="circ" href="${mapsDir(p)}" target="_blank" rel="noopener" aria-label="Google Maps'te yol tarifi">${I.pin}</a>
    </div>`;
    prev = p;
  }
  const tkHtml = tks.length ? `<div class="chips" style="padding-top:10px">${tks.map((t) => `<a class="chip" href="#cuzdan" style="text-decoration:none;border-color:${TCOLOR[t.kind] || '#4A1C22'}">${esc(t.time || '')} ${esc(t.title)}</a>`).join('')}</div>` : '';
  return `
  <div class="topline"><a href="#geziler" style="text-decoration:none;min-height:44px;display:flex;align-items:center">← GEZİLER</a><span style="flex:1;text-align:right;padding-right:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis" class="muted">${esc(t.name.toLocaleUpperCase('tr'))}</span><button class="iconbtn plain" data-act="settings" aria-label="Ayarlar ve yedek">${I.gear}</button></div>
  <section class="head" style="padding-top:6px">
    <p class="kicker">GÜN ${String(di.n).padStart(2,'0')} · ${di.long}</p>
    <h1 class="h1"><span class="num">${String(di.n).padStart(2,'0')}</span> · ${esc(city || t.name)}</h1>
  </section>
  <nav class="daytabs" aria-label="Günler">${dayBtns}</nav>
  <div class="progress" aria-label="Rota ilerlemesi">${progress(day)}<span style="margin-left:6px;color:var(--wine);flex:none">ROTA · %${pct}</span></div>
  ${tkHtml}
  <section class="list" aria-label="Günün durakları">${rows || `<div class="empty"><p class="hand">bu gün için henüz durak yok</p><a class="btn ghost" href="#mekanlar" style="display:inline-flex;margin-top:8px">MEKANLARDAN GÜN ATA</a></div>`}</section>
  ${stops.length ? `
  <div style="padding:14px 20px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;font:400 10px var(--mono);letter-spacing:.14em">
    <span>YÜRÜYÜŞ · <span style="color:var(--wine)">${fmtDist(total).toUpperCase()} · ~${walkMin(total)} DK</span></span>
    <button class="btn ghost" data-act="optimize">⇅ EN KISA SIRA</button>
  </div>
  ${rl ? `<div style="padding:10px 20px 0"><a class="btn dark" href="${rl.url}" target="_blank" rel="noopener">${I.pin}GÜNÜN ROTASI · MAPS'TE AÇ ↗</a>${rl.cut ? '<p class="hint" style="margin-top:6px">Google Maps en fazla 10 durak alıyor, ilk 10 durak gönderildi.</p>' : ''}</div>` : ''}` : ''}`;
}

function screenMekanlar() {
  const cs = cities(); if (!cs.includes(ui.city)) ui.city = cityOf(ui.day || defaultDay()) || cs[0] || null;
  const city = ui.city;
  const ref = refPoint(city);
  let list = cur('places').filter((p) => (!city || p.city === city) && (ui.cat === 'TÜMÜ' || p.cat.toLocaleUpperCase('tr') === ui.cat));
  list.forEach((p) => { p._d = ref && hasLL(p) ? hav(ref, p) : null; });
  const row = (p) => ui.selMode ? `<label class="row selrow ${ui.sel.has(p.id) ? 'picked' : ''}" style="cursor:pointer">
    <input type="checkbox" data-change="pick" data-id="${p.id}" ${ui.sel.has(p.id) ? 'checked' : ''} style="width:24px;height:24px;accent-color:#7B2D34;margin:0 16px 0 4px;flex:none">
    <span class="main"><span class="title">${esc(p.name)}</span><span class="meta">${esc(p.cat)} · ${p.day ? dayInfo(p.day).short : 'BİR GÜN…'}</span></span></label>` : `<div class="row ${p.visited ? 'done' : ''}">
    <span class="dist">${p._d != null ? `<b>${fmtDist(p._d)}</b><span>~${walkMin(p._d)} DK</span>` : '<span>—</span>'}</span>
    <a class="main" href="#mekan/${p.id}"><span class="title">${esc(p.name)}</span><span class="meta">${esc(p.cat)} · ${p.day ? dayInfo(p.day).short : 'BİR GÜN…'}${p.visited ? ' · GİTTİM' : ''}</span></a>
    <a class="circ" href="${mapsDir(p)}" target="_blank" rel="noopener" aria-label="Google Maps'te yol tarifi">${I.go}</a></div>`;
  let body = '';
  if (ui.sort === 'near') {
    list.sort((a, b) => (a._d ?? 1e12) - (b._d ?? 1e12));
    body = list.map(row).join('');
  } else {
    const groups = {};
    list.forEach((p) => { (groups[p.day || 'z'] = groups[p.day || 'z'] || []).push(p); });
    Object.keys(groups).sort().forEach((d) => {
      body += `<p class="group-title">${d === 'z' ? 'BİR GÜN…' : dayInfo(d).long}</p>` + groups[d].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(row).join('');
    });
  }
  const cats = ['TÜMÜ','GEZİ','FOTO','YEMEK','KAFE','ALIŞVERİŞ','MÜZE','ULAŞIM'];
  return `
  <section class="head">
    <p class="kicker">KAYDEDİLENLER · ${cur('places').length} MEKAN</p>
    <h1 class="h1">Mekanlar</h1>
    ${ui.selMode ? '' : `<button class="fab" data-act="placeForm" aria-label="Yeni mekan ekle">${I.plus}</button>`}
    <button class="btn ${ui.selMode ? 'dark' : 'line'}" data-act="selMode" style="position:absolute;right:${ui.selMode ? 20 : 84}px;top:32px;min-height:40px;padding:0 14px">${ui.selMode ? 'VAZGEÇ' : 'SEÇ'}</button>
  </section>
  ${cs.length > 3 ? `<div class="chips" role="group" aria-label="Şehir" style="padding-top:0">${cs.map((c) => `<button type="button" class="chip dark ${c === city ? 'on' : ''}" data-act="city" data-city="${esc(c)}">${esc(c.toLocaleUpperCase('tr'))}</button>`).join('')}</div>` :
    cs.length ? `<div class="seg" role="group" aria-label="Şehir">${cs.map((c) => `<button type="button" data-act="city" data-city="${esc(c)}" class="${c === city ? 'on' : ''}">${esc(c.toLocaleUpperCase('tr'))}</button>`).join('')}</div>` : ''}
  <div class="kraft">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div style="min-width:0">
        <span class="mono small muted">${ref && ref.live ? 'ŞU AN BURADASIN' : 'MESAFELER'}</span>
        <div style="font:400 24px/1.1 var(--serif)">${ref ? (ref.live ? 'Konumun alındı' + (ref.acc ? ` <span class="mono small muted">±${Math.round(ref.acc)} M</span>` : '') : esc(ref.label.toLocaleLowerCase('tr'))) : 'Konum yok'}</div>
      </div>
      <button class="iconbtn plain" data-act="locate" aria-label="Konumumu al">${I.target}</button>
    </div>
    <div class="seg" role="group" aria-label="Sıralama" style="margin:12px 0 0">
      <button type="button" data-act="sort" data-sort="near" class="${ui.sort === 'near' ? 'on' : ''}">◎ YAKINIMDA</button>
      <button type="button" data-act="sort" data-sort="day" class="${ui.sort === 'day' ? 'on' : ''}">GÜNE GÖRE</button>
    </div>
    <p class="hand muted" style="margin:8px 0 0;font-size:19px">mesafeler kuş uçuşu, internetsiz hesaplanır</p>
  </div>
  <div class="chips" role="group" aria-label="Kategori">${cats.map((c) => `<button type="button" class="chip ${ui.cat === c ? 'on' : ''}" data-act="cat" data-cat="${c}">${c}</button>`).join('')}</div>
  <section class="list" aria-label="Mekan listesi">${body || '<div class="empty"><p class="hand">bu filtrede mekan yok</p></div>'}</section>
  ${ui.selMode ? `<div class="selbar" role="toolbar" aria-label="Seçili mekanlar">
    <button class="btn line" data-act="selAll" data-ids="${list.map((p) => p.id).join(',')}">${list.length && list.every((p) => ui.sel.has(p.id)) ? 'HİÇBİRİ' : 'TÜMÜ'}</button>
    <select class="input" data-change="selDay" aria-label="Seçilenleri bir güne taşı" ${ui.sel.size ? '' : 'disabled'} style="flex:1;min-width:0"><option value="">GÜNE TAŞI…</option><option value="none">Bir gün…</option>${days().map((d) => `<option value="${d}">${dayInfo(d).long}</option>`).join('')}</select>
    <button class="btn wine" data-act="selDelete" ${ui.sel.size ? '' : 'disabled'}>SİL (${ui.sel.size})</button>
  </div>` : ''}`;
}

function screenMekan(id) {
  const p = place(id);
  if (!p) return `<div class="empty"><p class="hand">bu mekan bulunamadı</p><a class="btn line" href="#mekanlar">MEKANLARA DÖN</a></div>`;
  const pol = S.polaroids.filter((x) => x.placeId === id).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  const idx = cur('places').filter((x) => x.city === p.city).indexOf(p) + 1;
  const notes = (p.notes || []).map((n, i) => `<div class="lined" style="transform:rotate(${i % 2 ? 1 : -1}deg);margin-top:${i ? 12 : 0}px">
      ${i === 0 ? '<div class="tape stripe" style="left:auto;right:22px;margin:0;width:56px;height:18px"></div>' : ''}
      <p>${esc(n.text)}</p><button class="mini" data-act="delNote" data-id="${p.id}" data-i="${i}" aria-label="Notu sil" style="position:absolute;right:2px;top:2px">${I.x}</button></div>`).join('');
  const dayOpts = `<option value="">Bir gün…</option>` + days().map((d) => `<option value="${d}" ${p.day === d ? 'selected' : ''}>${dayInfo(d).long}${cityOf(d) ? ' · ' + esc(cityOf(d)) : ''}</option>`).join('');
  return `
  <div class="topline" style="padding:10px 12px 0"><a href="#mekanlar" style="min-height:44px;padding:0 8px;display:flex;align-items:center;text-decoration:none">← MEKANLAR</a><span class="muted" style="padding:0 8px">${String(idx).padStart(2,'0')} / ${cur('places').filter((x) => x.city === p.city).length}</span></div>
  <div class="kraft" style="margin-top:6px;display:flex;justify-content:center;padding:22px 0 18px">
    <figure class="polaroid" style="margin:0;transform:rotate(-3deg);width:250px">
      <div class="tape"></div>
      ${pol ? `<img class="ph" data-blob="${pol.blob}" alt="${esc(p.name)}" style="aspect-ratio:4/3">` : `<div class="ph" style="aspect-ratio:4/3;background:${PAPER_COLORS[idx % PAPER_COLORS.length]};display:flex;align-items:center;justify-content:center;color:#EFE6D4;font:400 22px var(--serif);text-align:center;padding:10px">${esc(p.name)}</div>`}
      <figcaption class="mono small" style="font-family:var(--mono);font-size:10px;letter-spacing:.14em">${esc((p.city || '').toLocaleUpperCase('tr'))} · ${esc(p.cat.toLocaleUpperCase('tr'))}</figcaption>
    </figure>
    ${p.visited ? `<div class="stamp-badge" style="right:14px;bottom:14px">GİTTİM<br>${p.visitedAt ? esc(p.visitedAt.slice(8,10) + '·' + p.visitedAt.slice(5,7)) : '★'}</div>` : ''}
  </div>
  <section style="padding:14px 20px 0">
    <p class="kicker">${esc(p.cat)} · ${p.pri === 'Opsiyonel' ? 'OPSİYONEL · ' : ''}${p.day ? dayInfo(p.day).long : 'BİR GÜN…'}${p.time ? ' · ' + esc(p.time) : ''}</p>
    <h1 style="margin:0;font:400 40px/1 var(--serif)">${esc(p.name)}</h1>
  </section>
  <div class="btnrow">
    <a class="btn dark" href="${mapsDir(p)}" target="_blank" rel="noopener">${I.pin}MAPS'TE AÇ</a>
    <button class="btn stamp ${p.visited ? 'on' : ''}" data-act="visit" data-id="${p.id}" aria-pressed="${!!p.visited}" style="flex:none">${p.visited ? '✓ GİTTİM' : 'GİTTİM'}</button>
  </div>
  <label class="field" style="padding:14px 20px 0">GÜN<select class="input" data-change="placeDay" data-id="${p.id}">${dayOpts}</select></label>
  <section aria-label="Notlarım" style="padding:16px 20px 0">
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
      <h2 style="margin:0;font-family:var(--hand);font-weight:600;font-size:30px;color:var(--rust)">Notlarım</h2>
      <span class="mono small muted">${(p.notes || []).length} NOT</span>
    </div>
    ${notes}
    <label class="field" for="newnote" style="margin-top:14px">YENİ NOT</label>
    <div style="display:flex;gap:8px;margin-top:6px">
      <textarea id="newnote" rows="2" class="input handin" placeholder="aklına geleni yaz…" style="flex:1;min-height:60px"></textarea>
      <button class="btn wine" data-act="addNote" data-id="${p.id}" aria-label="Notu kaydet" style="flex:none;width:52px;padding:0;border-radius:4px">✓</button>
    </div>
  </section>
  <div class="btnrow" style="padding-top:20px">
    <button class="btn line" data-act="placeForm" data-id="${p.id}">DÜZENLE</button>
    <button class="btn line" data-act="polForm" data-place="${p.id}">${I.cam.replace('24px','16px').replace('24px','16px')}POLAROID</button>
  </div>`;
}

function screenBiletler() {
  const list = cur('tickets').sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || timeVal(a.time) - timeVal(b.time));
  const upcoming = list.find((t) => !t.used && (t.date || '') >= todayISO());
  const html = list.map((t, i) => {
    const di = t.date ? dayInfo(t.date) : null;
    const rot = [-1.2, 1, -0.6, 0.8, -1][i % 5];
    const col = TCOLOR[t.kind] || '#4A1C22';
    return `<article class="ticket ${t.todo ? 'todo' : ''}" data-act="ticket" data-id="${t.id}" style="border-top-color:${col};transform:rotate(${rot}deg)" tabindex="0" role="button" aria-label="${esc(t.title)}">
      ${i % 2 === 0 ? '<div class="tape" style="left:26px;margin:0;top:-9px;width:58px;height:18px;transform:rotate(-5deg)"></div>' : ''}
      <div class="body"><span class="kind" style="color:${col}">${esc(t.label || t.kind.toLocaleUpperCase('tr'))}${t.todo && !(t.label || '').includes('ALINACAK') ? ' · ALINACAK' : ''}</span><span class="t">${esc(t.title)}</span>${t.sub ? `<span class="sub">${esc(t.sub)}</span>` : ''}${t.note ? `<span class="hand" style="font-size:19px;color:var(--rust)">${esc(t.note)}</span>` : ''}</div>
      <div class="stub"><span class="l">${di ? di.wd : 'TARİH'}</span><span class="d">${di ? di.d : '—'}</span><span class="l" style="color:var(--ink)">${esc(t.time || (di ? di.m : ''))}</span><span class="l" style="color:var(--wine)">${(t.files || []).length ? (t.files.length + ' DOSYA ↗') : '+ DOSYA'}</span></div>
      ${t.used ? '<div class="stamp-badge">KULLANILDI<br>★</div>' : ''}
    </article>`;
  }).join('');
  return walletHead('biletler', `CÜZDAN · ${cur('tickets').length} BİLET${upcoming ? ' · SIRADAKİ ' + dayInfo(upcoming.date).short : ''}`, 'ticketForm') +
    `<div class="tickets">${html}</div><button class="addslot" data-act="ticketForm"><span class="mono small">+ BİLET EKLE</span><span class="hand" style="font-size:20px">ekran görüntüsü, PDF ya da QR</span></button>`;
}
function walletHead(tab, kicker, act) {
  return `<section class="head"><p class="kicker">${kicker}</p><h1 class="h1">${tab === 'biletler' ? 'Biletler' : 'Harcamalar'}</h1>
    <button class="fab" data-act="${act}" aria-label="Ekle">${I.plus}</button></section>
    <nav class="seg" aria-label="Cüzdan"><a href="#cuzdan" class="${tab === 'biletler' ? 'on' : ''}">BİLETLER</a><a href="#cuzdan/harcamalar" class="${tab === 'harcamalar' ? 'on' : ''}">HARCAMALAR</a></nav>`;
}

function toDKK(x) { return x.cur === 'DKK' ? x.amount : x.cur === 'EUR' ? x.amount * EUR_DKK : (S.meta.rates && S.meta.rates.DKK_TRY ? x.amount / S.meta.rates.DKK_TRY : 0); }
function toTRY(x) {
  const r = S.meta.rates; if (!r) return null;
  if (x.cur === 'TRY') return x.amount;
  if (x.cur === 'DKK' && r.DKK_TRY) return x.amount * r.DKK_TRY;
  if (x.cur === 'EUR' && r.EUR_TRY) return x.amount * r.EUR_TRY;
  return null;
}
function screenHarcamalar() {
  const xs = cur('expenses').sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
  const byCur = {}; xs.forEach((x) => { byCur[x.cur] = (byCur[x.cur] || 0) + x.amount; });
  const dkkTotal = xs.reduce((s, x) => s + toDKK(x), 0);
  const tryVals = xs.map(toTRY); const tryOk = xs.length && tryVals.every((v) => v != null);
  const tryTotal = tryOk ? tryVals.reduce((a, b) => a + b, 0) : null;
  const catSum = {}; xs.forEach((x) => { catSum[x.cat] = (catSum[x.cat] || 0) + toDKK(x); });
  const maxCat = Math.max(1, ...Object.values(catSum));
  const days = [...new Set(xs.map((x) => x.date))];
  const nonStay = xs.filter((x) => x.cat !== 'Konaklama').reduce((s, x) => s + toDKK(x), 0);
  const avg = days.length ? nonStay / days.length : 0;
  const groups = {}; xs.forEach((x) => { (groups[x.date] = groups[x.date] || []).push(x); });
  const receipt = Object.keys(groups).sort().reverse().map((d) => {
    const g = groups[d]; const di = dayInfo(d);
    const tot = g.reduce((s, x) => s + toDKK(x), 0);
    return `<div class="rhead"><span>${di ? di.wd + ' ' + di.short : esc(d)}</span><span>${fmtMoney(Math.round(tot))} DKK</span></div>` +
      g.map((x) => `<div class="ritem" data-act="expenseForm" data-id="${x.id}" role="button" tabindex="0"><span style="flex:1;min-width:0;display:flex;flex-direction:column"><span class="t">${esc(x.note || x.cat)}</span><span class="mono" style="font-size:9px;color:var(--muted)">${esc(x.cat.toLocaleUpperCase('tr'))} · ${esc((x.pay || '').toLocaleUpperCase('tr'))}${x.receipt ? ' · FİŞ' : ''}</span></span><span class="amt">${fmtMoney(x.amount)} ${x.cur}</span></div>`).join('');
  }).join('');
  const rates = S.meta.rates;
  return walletHead('harcamalar', `CÜZDAN · ${xs.length} HARCAMA · ${days.length} GÜN`, 'expenseForm') + `
  <section class="kraft" aria-label="Özet">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px">
      <div><span class="mono small muted">TOPLAM</span><p style="margin:2px 0 0;font:400 40px/1 var(--serif)">${fmtMoney(Math.round(dkkTotal))} <span style="font-size:22px">DKK</span></p></div>
      <div class="mono small muted" style="text-align:right;line-height:1.6">${tryTotal != null ? '≈ ' + fmtMoney(Math.round(tryTotal)) + ' ₺' : '<button class="chip" data-act="settings" style="padding:6px 10px">₺ KUR EKLE</button>'}<br>${Object.entries(byCur).map(([c, v]) => fmtMoney(v) + ' ' + c).join(' + ') || '—'}</div>
    </div>
    <p class="hand muted" style="margin:6px 0 4px;font-size:19px">${xs.length ? `konaklama hariç günde ~${fmtMoney(Math.round(avg))} DKK` : 'henüz harcama yok'}</p>
    <div class="bars">${Object.entries(catSum).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="bar"><span class="lab">${esc(c.toLocaleUpperCase('tr'))}</span><span class="track"><i style="width:${Math.max(2, Math.round(v / maxCat * 100))}%"></i></span><span class="val">${fmtMoney(Math.round(v))}</span></div>`).join('')}</div>
    ${rates ? `<p class="mono" style="margin:8px 0 0;font-size:9px;color:var(--muted)">KUR · 1 EUR = ${fmtMoney(rates.EUR_TRY)} ₺ · 1 DKK = ${fmtMoney(rates.DKK_TRY)} ₺ · ${esc(rates.date || '')}</p>` : ''}
  </section>
  ${xs.length ? `<div class="receipt">${receipt}<p class="mono" style="margin:10px 0 8px;text-align:center;font-size:9px;letter-spacing:.2em;color:#8C7A66">* * * TEŞEKKÜRLER * * *</p></div><div class="zig" aria-hidden="true"></div>` :
    `<div class="empty"><p class="hand">ilk harcamayı + ile ekle</p></div>`}`;
}

function screenPano() {
  const items = cur('board').sort((a, b) => (a.at || 0) - (b.at || 0));
  const done = items.filter((x) => x.bought).length;
  const tiles = items.map((x) => {
    const rot = x.rot ?? 0;
    const stamp = x.bought ? '<div class="stamp-badge bought">ALINDI</div>' : '';
    if (!x.blob) return `<div class="item" data-act="boardItem" data-id="${x.id}" role="button" tabindex="0" style="transform:rotate(${rot}deg)"><div class="lined"><p>${esc(x.label)}</p></div><span class="where">${esc(x.where || '')}</span>${stamp}</div>`;
    if (x.style === 'cut') return `<div class="item sticker" data-act="boardItem" data-id="${x.id}" role="button" tabindex="0" style="transform:rotate(${rot}deg)"><img data-blob="${x.blob}" alt="${esc(x.label)}" class="${x.boxed ? 'boxed' : ''}"><span class="label-strip">${esc(x.label)}</span><span class="where">${esc(x.where || '')}</span>${stamp}</div>`;
    return `<figure class="item polaroid" data-act="boardItem" data-id="${x.id}" role="button" tabindex="0" style="margin:0;transform:rotate(${rot}deg)">${x.tape ? '<div class="tape"></div>' : ''}<img class="ph" data-blob="${x.blob}" alt="${esc(x.label)}"><figcaption>${esc(x.label)}</figcaption><span class="cap">${esc(x.where || '')}</span>${stamp}</figure>`;
  }).join('');
  const listRows = items.map((x) => `<label class="row" style="min-height:52px;cursor:pointer"><input type="checkbox" data-change="bought" data-id="${x.id}" ${x.bought ? 'checked' : ''} style="width:22px;height:22px;accent-color:#7B2D34;margin:0"><span class="main" style="cursor:pointer"><span class="title" style="${x.bought ? 'text-decoration:line-through;color:#8C7A66' : ''}">${esc(x.label)}</span><span class="meta">${esc(x.where || '')}</span></span></label>`).join('');
  return `
  <section class="head" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px">
    <div><p class="kicker">ALIŞVERİŞ · ${done} / ${items.length} ALINDI</p><h1 class="h1">Pano</h1></div>
    <div class="seg" role="group" aria-label="Görünüm" style="margin:0;grid-auto-columns:auto"><button type="button" data-act="boardView" data-v="board" class="${ui.boardView === 'board' ? 'on' : ''}" style="padding:12px">PANO</button><button type="button" data-act="boardView" data-v="list" class="${ui.boardView === 'list' ? 'on' : ''}" style="padding:12px">LİSTE</button></div>
  </section>
  ${ui.boardView === 'board' ? `<div class="board">${tiles}<button class="addtile" data-act="boardForm" aria-label="Panoya ekle">${I.cam}FOTO EKLE</button>
    <div class="lined note" style="transform:rotate(-2deg)"><p style="color:var(--wine);font-size:20px">dönüşte sadece 3 kg çanta! kabin bagajı ekle</p></div></div>` :
    `<section class="list">${listRows || '<div class="empty"><p class="hand">liste boş</p></div>'}<div class="btnrow" style="padding:16px 0 0"><button class="btn ghost" data-act="boardForm">+ EKLE</button></div></section>`}`;
}

function stampWord() { const w = (trip().name || '').split(/[\s&,·-]+/).filter(Boolean)[0] || 'YOL'; return w.toLocaleUpperCase('tr').slice(0, 11); }
function screenPolaroid() {
  const all = cur('polaroids').sort((a, b) => (a.day || '').localeCompare(b.day || '') || (a.at || 0) - (b.at || 0));
  const days = [...new Set(all.map((p) => p.day).filter(Boolean))];
  const f = ui.polFilter;
  const list = all.filter((p) => f === 'TÜMÜ' || p.day === f || p.city === f);
  const cities = [...new Set(all.map((p) => p.city).filter(Boolean))];
  const chips = ['TÜMÜ', ...days].map((d) => `<button type="button" class="chip dark ${f === d ? 'on' : ''}" data-act="polFilter" data-f="${d}">${d === 'TÜMÜ' ? d : dayInfo(d).short}</button>`).join('');
  return `
  <section class="head">
    <p class="kicker">ANILAR · ${all.length} KARE · ${cities.length} ŞEHİR</p>
    <h1 class="h1">Polaroid<i>ler</i></h1>
    <div class="stamp-badge" style="right:22px;top:16px;width:72px;height:72px;background:none">${esc(stampWord())}<br>★<br>${esc((trip().start || '').slice(0, 4))}</div>
  </section>
  <div class="chips" role="group" aria-label="Gün filtresi">${chips}</div>
  <section class="wall" aria-label="Polaroidler">
    ${list.map((p) => `<figure class="polaroid" data-act="polItem" data-id="${p.id}" role="button" tabindex="0" style="margin:0;transform:rotate(${p.rot ?? 0}deg)">${p.tape ? '<div class="tape"></div>' : ''}<img class="ph" data-blob="${p.blob}" alt="${esc(p.note || p.placeName || '')}" style="aspect-ratio:${p.tall ? '4/5' : '1/1'}"><figcaption>${esc(p.note || '')}</figcaption><span class="cap">${[(p.placeName || '').toLocaleUpperCase('tr'), p.day ? dayInfo(p.day).short : ''].filter(Boolean).map(esc).join(' · ')}</span></figure>`).join('')}
    <button class="addtile" data-act="polForm" style="all:unset;cursor:pointer;min-height:160px;border:2px dashed #8C7A66;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--muted);font:400 10px var(--mono);letter-spacing:.14em">${I.cam}YENİ POLAROID</button>
  </section>`;
}


function tripStatus(t) {
  const td = todayISO();
  if (!t.start) return 'TARİHSİZ';
  if (td < t.start) { const n = Math.round((Date.parse(t.start) - Date.parse(td)) / 864e5); return `YAKLAŞAN · ${n} GÜN KALDI`; }
  if (td <= (t.end || t.start)) return `ŞU AN · GÜN ${tripDays(t).indexOf(td) + 1}`;
  return 'ANI';
}
function screenGeziler() {
  const list = S.trips.slice().sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const cards = list.map((t, i) => {
    const pols = S.polaroids.filter((x) => x.tripId === t.id).sort((a, b) => (a.at || 0) - (b.at || 0));
    const nP = S.places.filter((x) => x.tripId === t.id).length;
    const cs = [...new Set((t.cities || []).slice().sort((a, b) => (a.start || '').localeCompare(b.start || '')).map((c) => c.name).filter(Boolean))];
    const a = t.start ? dayInfo(t.start) : null, b = t.end ? dayInfo(t.end) : null;
    const rot = [-2.5, 2, -1.5, 2.5][i % 4];
    return `<article class="tripcard" style="transform:rotate(${rot}deg)">
      <a class="tripcard-main" href="#gezi/${t.id}" aria-label="${esc(t.name)} gezisini aç">
        <div class="tape"></div>
        ${pols.length ? `<img class="ph" data-blob="${pols[0].blob}" alt="">` : `<div class="ph" style="background:${t.color || PAPER_COLORS[i % PAPER_COLORS.length]};display:flex;align-items:flex-end;padding:14px;color:#EFE6D4;font:400 13px var(--mono);letter-spacing:.14em">${esc(cs.map(code3).join(' → ') || '✈')}</div>`}
        <div style="padding:10px 4px 2px">
          <span class="mono small" style="color:var(--wine)">${esc(tripStatus(t))}</span>
          <h2 style="margin:4px 0 2px;font:400 34px/1 var(--serif)">${esc(t.name)}</h2>
          <span class="mono small muted">${a ? a.short + (b && t.end !== t.start ? ' – ' + b.short : '') + ' ' + t.start.slice(0, 4) : ''}${cs.length ? ' · ' + esc(cs.join(' · ').toLocaleUpperCase('tr')) : ''}</span>
          <p class="hand muted" style="margin:6px 0 0;font-size:19px">${nP} mekan · ${pols.length} polaroid</p>
        </div>
      </a>
      <button class="mini" data-act="tripForm" data-id="${t.id}" aria-label="Geziyi düzenle" style="position:absolute;right:6px;top:6px;width:40px;height:40px;background:rgba(251,246,236,.9);border-radius:50%">⋯</button>
    </article>`;
  }).join('');
  return `
  <div class="topline"><span>YOL NOTLARI</span><button class="iconbtn plain" data-act="settings" aria-label="Ayarlar ve yedek">${I.gear}</button></div>
  <section class="head" style="padding-top:6px">
    <p class="kicker">SEYAHAT DEFTERİ · ${S.trips.length} GEZİ</p>
    <h1 class="h1">Geziler</h1>
    <p class="hand muted" style="margin:8px 0 0">her yolculuğa bir defter</p>
    <button class="fab" data-act="tripForm" aria-label="Yeni gezi" style="top:44px">${I.plus}</button>
  </section>
  ${S.trips.length ? '' : '<p class="hand muted" style="text-align:center;margin:30px 20px 0;font-size:24px">henüz bir gezi yok, ilkini oluştur ✦</p>'}
  <section class="trips" aria-label="Gezilerim">${cards}
    <button class="addtile tripadd" data-act="tripForm">${I.cam.replace(/24px/g, '22px')}<span>+ YENİ GEZİ</span></button>
  </section>`;
}

function cityRow(c = {}) {
  return `<div class="cityrow" style="display:grid;grid-template-columns:1.3fr 1fr 1fr 32px;gap:6px;align-items:end">
    <label class="field">ŞEHİR<input class="input" name="cname" value="${esc(c.name || '')}" placeholder="Kopenhag"></label>
    <label class="field">İLK GÜN<input class="input" type="date" name="cstart" value="${esc(c.start || '')}" style="padding:0 4px;font-size:13px"></label>
    <label class="field">SON GÜN<input class="input" type="date" name="cend" value="${esc(c.end || '')}" style="padding:0 4px;font-size:13px"></label>
    <button type="button" class="mini" data-act="delCityRow" aria-label="Şehri kaldır" style="height:44px">${I.x}</button>
  </div>`;
}
function tripForm(id) {
  const t = id ? S.trips.find((x) => x.id === id) : { cities: [{}] };
  openSheet(id ? 'Geziyi düzenle' : 'Yeni gezi', `
  <form data-form="trip" data-id="${id || ''}" style="display:flex;flex-direction:column;gap:10px">
    <label class="field">GEZİNİN ADI<input class="input" name="name" required value="${esc(t.name || '')}" placeholder="örn. Lizbon & Porto"></label>
    <div class="grid2">
      <label class="field">BAŞLANGIÇ<input class="input" type="date" name="start" required value="${esc(t.start || '')}"></label>
      <label class="field">BİTİŞ<input class="input" type="date" name="end" required value="${esc(t.end || '')}"></label>
    </div>
    <p class="mono small muted" style="margin:6px 0 0">HANGİ GÜNLER HANGİ ŞEHİRDE?</p>
    <p class="hint">Günübirlik bir şehir (örn. bir günlük Hamburg) başka bir şehrin tarihleriyle çakışabilir, o gün için kısa olan geçerli sayılır.</p>
    <div data-cities style="display:flex;flex-direction:column;gap:8px">${(t.cities && t.cities.length ? t.cities : [{}]).map(cityRow).join('')}</div>
    <button type="button" class="btn ghost" data-act="addCityRow">+ ŞEHİR EKLE</button>
    <button class="btn dark" type="submit">${id ? 'KAYDET' : 'GEZİYİ OLUŞTUR'}</button>
    ${id ? `<button class="btn danger" type="button" data-act="delTrip" data-id="${id}">GEZİYİ SİL</button>` : ''}
  </form>`);
}

// ---------- sayfa formları (alt pencere) ----------
function openSheet(title, inner, onMount) {
  $('#sheet-root').innerHTML = `<div class="backdrop" data-act="closeSheet"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="top"><h2>${esc(title)}</h2><button class="iconbtn" data-act="closeSheet" aria-label="Kapat">${I.x}</button></div>${inner}</section>`;
  hydrate($('#sheet-root'));
  if (onMount) onMount($('#sheet-root .sheet'));
}
function closeSheet() { $('#sheet-root').innerHTML = ''; ui.draft = {}; }
const opt = (arr, cur) => arr.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
const dayOptions = (sel, blank = 'Bir gün…') => `<option value="">${blank}</option>` + days().map((d) => `<option value="${d}" ${sel === d ? 'selected' : ''}>${dayInfo(d).long}</option>`).join('');
function photoPicker(name, label, accept = 'image/*') {
  return `<label class="picker" data-picker="${name}"><input type="file" name="${name}" accept="${accept}"><span>${I.cam} ${label}</span></label>`;
}
function bindPicker(sheet, name, onFile) {
  const box = $(`[data-picker="${name}"]`, sheet); if (!box) return;
  $('input', box).addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    ui.draft[name] = f;
    const span = $('span', box);
    if (f.type.startsWith('image/')) { const u = URL.createObjectURL(f); span.innerHTML = `<img src="${u}" alt="Seçilen görsel">`; }
    else span.textContent = f.name;
    onFile && onFile(f);
  });
}
function parseLL(s) {
  s = (s || '').trim();
  const pats = [/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/, /^(-?\d+\.\d+)\s*[,; ]\s*(-?\d+\.\d+)$/];
  for (const re of pats) { const m = s.match(re); if (m) return { lat: +m[1], lng: +m[2] }; }
  return null;
}

function placeForm(id) {
  const p = id ? place(id) : { city: ui.city || cityOf(ui.day || defaultDay()) || '', cat: 'Gezi', pri: 'Plan', day: '', time: '' };
  openSheet(id ? 'Mekanı düzenle' : 'Yeni mekan', `
  <form data-form="place" data-id="${id || ''}" style="display:flex;flex-direction:column;gap:10px">
    <label class="field">MEKAN ADI<input class="input" name="name" required value="${esc(p.name || '')}" placeholder="örn. Designmuseum Danmark"></label>
    <div class="grid2">
      <label class="field">ŞEHİR<input class="input" name="city" required list="citylist" value="${esc(p.city || '')}" placeholder="örn. Kopenhag"><datalist id="citylist">${cities().map((c) => `<option>${esc(c)}</option>`).join('')}</datalist></label>
      <label class="field">KATEGORİ<select class="input" name="cat">${opt(CATS, p.cat)}</select></label>
    </div>
    <div class="grid2">
      <label class="field">GÜN<select class="input" name="day">${dayOptions(p.day)}</select></label>
      <label class="field">ZAMAN<input class="input" name="time" value="${esc(p.time || '')}" placeholder="Sabah / 14:00" list="slots"><datalist id="slots"><option>Sabah</option><option>Öğle</option><option>Öğleden sonra</option><option>Akşam</option></datalist></label>
    </div>
    <label class="field">ÖNCELİK<select class="input" name="pri">${opt(PRIS, p.pri)}</select></label>
    <label class="field">KONUM · MAPS LİNKİ YA DA ENLEM,BOYLAM<input class="input" name="ll" value="${hasLL(p) ? p.lat + ', ' + p.lng : ''}" placeholder="google.com/maps/…@55.68,12.58 ya da 55.68, 12.58"></label>
    <div class="grid2">
      <button type="button" class="btn line" data-act="llHere">◎ KONUMUM</button>
      <button type="button" class="btn line" data-act="llSearch">ADA GÖRE ARA</button>
    </div>
    <div data-results></div>
    <p class="hint">Kısa paylaşım linkleri (maps.app.goo.gl) okunamıyor. Linki tarayıcıda açıp adres çubuğundaki uzun linki yapıştır ya da "Ada göre ara"yı kullan (internet gerekir).</p>
    ${id ? '' : '<label class="field">NOT<textarea class="input handin" name="note" placeholder="neden gitmek istiyorum…"></textarea></label>'}
    <button class="btn dark" type="submit">${id ? 'KAYDET' : 'MEKANLARA EKLE'}</button>
    ${id ? `<button class="btn danger" type="button" data-act="delPlace" data-id="${id}">MEKANI SİL</button>` : ''}
  </form>`);
}

function ticketForm(id) {
  const t = id ? S.tickets.find((x) => x.id === id) : { kind: 'Giriş', date: ui.day || '', todo: false };
  openSheet(id ? 'Bileti düzenle' : 'Yeni bilet', `
  <form data-form="ticket" data-id="${id || ''}" style="display:flex;flex-direction:column;gap:10px">
    <div class="grid2">
      <label class="field">TÜR<select class="input" name="kind">${opt(TKINDS, t.kind)}</select></label>
      <label class="field">ETİKET<input class="input" name="label" value="${esc(t.label || '')}" placeholder="örn. GİRİŞ · MÜZE"></label>
    </div>
    <label class="field">BAŞLIK<input class="input" name="title" required value="${esc(t.title || '')}" placeholder="örn. Louisiana Müzesi"></label>
    <label class="field">DETAY<input class="input" name="sub" value="${esc(t.sub || '')}" placeholder="saat, peron, koltuk…"></label>
    <div class="grid2">
      <label class="field">TARİH<input class="input" type="date" name="date" value="${esc(t.date || '')}"></label>
      <label class="field">SAAT<input class="input" type="time" name="time" value="${isClock(t.time) ? esc(t.time) : ''}"></label>
    </div>
    <label class="field">NOT<input class="input handin" name="note" value="${esc(t.note || '')}" placeholder="kendine hatırlatma"></label>
    <label style="display:flex;gap:10px;align-items:center;font:400 12px var(--mono);letter-spacing:.1em"><input type="checkbox" name="todo" ${t.todo ? 'checked' : ''} style="width:22px;height:22px;accent-color:#7B2D34"> HENÜZ ALINMADI</label>
    ${photoPicker('file', 'BİLET GÖRSELİ / PDF EKLE', 'image/*,application/pdf')}
    ${id ? '' : `<p class="mono small muted" style="margin:4px 0 0">ÜCRETLİYSE HARCAMAYA DA EKLE (İSTEĞE BAĞLI)</p>
    <div class="grid2"><input class="input" name="amount" type="number" step="0.01" inputmode="decimal" placeholder="tutar"><select class="input" name="cur">${opt(CURS, 'DKK')}</select></div>`}
    <button class="btn dark" type="submit">${id ? 'KAYDET' : 'CÜZDANA EKLE'}</button>
  </form>`, (sh) => bindPicker(sh, 'file'));
}
function ticketDetail(id) {
  const t = S.tickets.find((x) => x.id === id); if (!t) return;
  const files = (t.files || []).map((f, i) => f.type && f.type.startsWith('image/') ?
    `<a data-blob-href="${f.id}" target="_blank" rel="noopener" style="display:block"><img data-blob="${f.id}" alt="Bilet ${i + 1}" style="max-width:100%;border-radius:4px;box-shadow:0 4px 10px rgba(46,31,23,.2)"></a>` :
    `<a class="btn line" data-blob-href="${f.id}" target="_blank" rel="noopener">📄 ${esc(f.name || 'DOSYA ' + (i + 1))} AÇ</a>`).join('');
  openSheet(t.title, `
    <p class="kicker" style="margin:0">${esc(t.label || t.kind)} · ${t.date ? dayInfo(t.date).long : 'TARİHSİZ'}${t.time ? ' · ' + esc(t.time) : ''}</p>
    ${t.sub ? `<p class="mono small">${esc(t.sub)}</p>` : ''}
    ${t.note ? `<p class="hand" style="margin:0;color:var(--rust)">${esc(t.note)}</p>` : ''}
    <div style="display:flex;flex-direction:column;gap:10px">${files || '<p class="hint">Henüz dosya eklenmedi.</p>'}</div>
    <label class="picker" data-picker="more"><input type="file" accept="image/*,application/pdf" data-change="ticketFile" data-id="${t.id}"><span>+ DOSYA EKLE</span></label>
    <div class="grid2">
      <button class="btn stamp ${t.used ? 'on' : ''}" data-act="ticketUsed" data-id="${t.id}">${t.used ? '✓ KULLANILDI' : 'KULLANILDI'}</button>
      ${t.todo ? `<button class="btn wine" data-act="ticketBought" data-id="${t.id}">ALDIM</button>` : `<button class="btn line" data-act="ticketForm" data-id="${t.id}">DÜZENLE</button>`}
    </div>
    ${t.todo ? `<button class="btn line" data-act="ticketForm" data-id="${t.id}">DÜZENLE</button>` : ''}
    <button class="btn danger" data-act="delTicket" data-id="${t.id}">BİLETİ SİL</button>`);
}

function expenseForm(id) {
  const x = id ? S.expenses.find((e) => e.id === id) : { cur: ui.lastCur || 'DKK', cat: 'Yemek', pay: 'Kart', date: days().includes(todayISO()) ? todayISO() : (ui.day || days()[0] || todayISO()) };
  openSheet(id ? 'Harcamayı düzenle' : 'Yeni harcama', `
  <form data-form="expense" data-id="${id || ''}" style="display:flex;flex-direction:column;gap:10px">
    <div style="display:flex;gap:8px">
      <input class="input" name="amount" type="number" step="0.01" inputmode="decimal" required placeholder="0" value="${x.amount ?? ''}" aria-label="Tutar" style="flex:1;min-height:56px;font:400 34px var(--serif)">
      <select class="input" name="cur" aria-label="Para birimi" style="width:96px;min-height:56px;font:400 14px var(--mono)">${opt(CURS, x.cur)}</select>
    </div>
    <div class="chips" role="group" aria-label="Kategori" style="padding:0;flex-wrap:wrap">${XCATS.map((c) => `<label class="chip ${x.cat === c ? 'on' : ''}" style="position:relative"><input type="radio" name="cat" value="${c}" ${x.cat === c ? 'checked' : ''} style="position:absolute;opacity:0" data-change="radioChip">${c.toLocaleUpperCase('tr')}</label>`).join('')}</div>
    <label class="field">NE İÇİN?<input class="input handin" name="note" value="${esc(x.note || '')}" placeholder="örn. Torvehallerne, smørrebrød"></label>
    <div class="grid2">
      <label class="field">TARİH<input class="input" type="date" name="date" value="${esc(x.date || '')}"></label>
      <label class="field">ÖDEME<select class="input" name="pay">${opt(['Kart','Nakit'], x.pay)}</select></label>
    </div>
    ${x.receipt ? `<img data-blob="${x.receipt}" alt="Fiş" style="max-height:160px;object-fit:contain">` : ''}
    ${photoPicker('receipt', x.receipt ? 'FİŞİ DEĞİŞTİR' : '+ FİŞ FOTOĞRAFI')}
    <button class="btn dark" type="submit">${id ? 'KAYDET' : 'FİŞE EKLE'}</button>
    ${id ? `<button class="btn danger" type="button" data-act="delExpense" data-id="${id}">HARCAMAYI SİL</button>` : ''}
  </form>`, (sh) => bindPicker(sh, 'receipt'));
}

function boardForm() {
  ui.draft.style = 'cut';
  openSheet('Panoya ekle', `
  <form data-form="board" style="display:flex;flex-direction:column;gap:10px">
    ${photoPicker('photo', 'GALERİDEN SEÇ YA DA ÇEK')}
    <span class="mono small muted">NASIL GÖRÜNSÜN?</span>
    <div class="grid2" role="group" aria-label="Görünüm">
      <label class="chip" style="text-align:center;padding:14px 0;border-radius:6px" data-style="pol"><input type="radio" name="style" value="pol" style="position:absolute;opacity:0" data-change="radioChip">POLAROİD</label>
      <label class="chip on" style="text-align:center;padding:14px 0;border-radius:6px" data-style="cut"><input type="radio" name="style" value="cut" checked style="position:absolute;opacity:0" data-change="radioChip">STICKER · KES</label>
    </div>
    <p class="hand muted" style="margin:0;font-size:19px">sticker seçersen arka plan silinir, etrafına beyaz kenar eklenir. fotoğrafsız da ekleyebilirsin, not kartı olur.</p>
    <label class="field">ETİKET<input class="input handin" name="label" required placeholder="örn. kupa, 2 tane"></label>
    <label class="field">NEREDEN<input class="input" name="where" placeholder="örn. HAY House · Kopenhag"></label>
    <button class="btn dark" type="submit">PANOYA YAPIŞTIR</button>
  </form>`, (sh) => bindPicker(sh, 'photo'));
}
function boardItem(id) {
  const x = S.board.find((b) => b.id === id); if (!x) return;
  openSheet(x.label, `
    ${x.blob ? `<img data-blob="${x.blob}" alt="${esc(x.label)}" style="max-height:260px;object-fit:contain">` : ''}
    <form data-form="boardEdit" data-id="${x.id}" style="display:flex;flex-direction:column;gap:10px">
      <label class="field">ETİKET<input class="input handin" name="label" value="${esc(x.label)}"></label>
      <label class="field">NEREDEN<input class="input" name="where" value="${esc(x.where || '')}"></label>
      <div class="grid2"><button type="button" class="btn stamp ${x.bought ? 'on' : ''}" data-act="toggleBought" data-id="${x.id}">${x.bought ? '✓ ALINDI' : 'ALDIM'}</button><button class="btn dark" type="submit">KAYDET</button></div>
      ${x.blob && x.style === 'cut' ? `<button type="button" class="btn line" data-act="recut" data-id="${x.id}">ARKA PLANI YENİDEN SİL</button>` : ''}
      <button type="button" class="btn danger" data-act="delBoard" data-id="${x.id}">PANODAN KALDIR</button>
    </form>`);
}

function polForm(placeId) {
  const day = days().includes(todayISO()) ? todayISO() : (ui.day || days()[0] || '');
  const p = placeId ? place(placeId) : null;
  const city = p ? p.city : cityOf(day);
  const nearby = cur('places').filter((x) => !city || x.city === city);
  openSheet('Yeni polaroid', `
  <form data-form="pol" style="display:flex;flex-direction:column;gap:10px">
    ${photoPicker('photo', 'FOTO ÇEK / GALERİDEN SEÇ')}
    <div class="grid2">
      <label class="field">MEKAN<select class="input" name="placeId"><option value="">— serbest —</option>${nearby.map((x) => `<option value="${x.id}" ${p && p.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label class="field">GÜN<select class="input" name="day">${dayOptions(p && p.day ? p.day : day, 'Tarihsiz')}</select></label>
    </div>
    <label class="field">YER ADI (LİSTEDE YOKSA)<input class="input" name="placeName" placeholder="örn. bir sokak kafesi"></label>
    <label class="field">NOT<input class="input handin" name="note" placeholder="bu anı bir cümleyle…"></label>
    <button class="btn dark" type="submit">DUVARA AS</button>
  </form>`, (sh) => bindPicker(sh, 'photo'));
}
function polItem(id) {
  const x = S.polaroids.find((p) => p.id === id); if (!x) return;
  openSheet(x.placeName || 'Polaroid', `
    <figure class="polaroid" style="margin:0 auto;transform:rotate(-1.5deg);max-width:340px"><img class="ph" data-blob="${x.blob}" alt="${esc(x.note || '')}" style="aspect-ratio:auto"><figcaption>${esc(x.note || '')}</figcaption><span class="cap">${esc((x.placeName || '').toLocaleUpperCase('tr'))}${x.day ? ' · ' + dayInfo(x.day).short : ''}</span></figure>
    <form data-form="polEdit" data-id="${x.id}" style="display:flex;flex-direction:column;gap:10px">
      <label class="field">NOT<input class="input handin" name="note" value="${esc(x.note || '')}"></label>
      <div class="grid2"><a class="btn line" data-blob-href="${x.blob}" download="polaroid-${esc(x.day || 'yol')}.jpg">İNDİR</a><button class="btn dark" type="submit">KAYDET</button></div>
      <button type="button" class="btn danger" data-act="delPol" data-id="${x.id}">POLAROİDİ SİL</button>
    </form>`);
}

function settingsSheet() {
  const r = S.meta.rates;
  openSheet('Ayarlar & yedek', `
    <p class="mono small muted" style="margin:0">YEDEK</p>
    <p class="hint">Her şey bu telefonda saklanıyor. Tarayıcı verisi silinirse kaybolmasın diye seyahatte her akşam bir yedek al. Yedek dosyası fotoğrafları da içerir.</p>
    <div class="grid2"><button class="btn dark" data-act="exportData">YEDEK AL</button><label class="btn line" style="position:relative">GERİ YÜKLE<input type="file" accept="application/json,.json" data-change="importData" style="position:absolute;inset:0;opacity:0"></label></div>
    <p class="mono small muted" style="margin:10px 0 0">KUR (TL KARŞILIĞI İÇİN)</p>
    <div class="grid2">
      <label class="field">1 EUR = ₺<input class="input" type="number" step="0.01" data-change="rate" data-k="EUR_TRY" value="${r && r.EUR_TRY ? r.EUR_TRY : ''}"></label>
      <label class="field">1 DKK = ₺<input class="input" type="number" step="0.01" data-change="rate" data-k="DKK_TRY" value="${r && r.DKK_TRY ? r.DKK_TRY : ''}"></label>
    </div>
    <button class="btn line" data-act="fetchRates">GÜNCEL KURU ÇEK (İNTERNET)</button>
    <p class="mono small muted" style="margin:10px 0 0">MESAFE ÜSLERİ</p>
    <p class="hint">Konum izni yokken mesafeler bu noktalara göre hesaplanır: ${Object.entries(bases()).map(([c, b]) => esc(c) + ' → ' + esc(b.name)).join(' · ')}.</p>
    <button class="btn line" data-act="setBaseHere">ŞU ANKİ KONUMU BU ŞEHRİN ÜSSÜ YAP</button>
    <p class="mono small muted" style="margin:10px 0 0">MEKANLAR</p>
    <p class="hint">Bu gezideki bütün mekanları ve mekan notlarını siler. Biletler, harcamalar, pano ve polaroidler kalır.</p>
    <button class="btn danger" data-act="clearPlaces">BU GEZİNİN MEKANLARINI SİL (${cur('places').length})</button>
    <p class="mono small muted" style="margin:10px 0 0">SIFIRLA</p>
    <button class="btn danger" data-act="resetAll">HER ŞEYİ SİL, İLK LİSTEYİ YÜKLE</button>
    <p class="mono" style="font-size:9px;color:var(--muted);margin:6px 0 0">YOL NOTLARI · v2</p>`);
}

// ---------- yönlendirme ----------
function route() {
  const h = location.hash.replace(/^#/, '') || 'geziler';
  const [name, arg] = h.split('/');
  if (name === 'gezi') { if (S.trips.some((t) => t.id === arg)) { if (ui.tripId !== arg) { ui.tripId = arg; ui.day = null; ui.city = null; ui.polFilter = 'TÜMÜ'; setMeta('currentTrip', arg); } location.replace('#rota'); } else location.replace('#geziler'); return; }
  const home = name === 'geziler' || !trip();
  $('.tabbar').hidden = home;
  let html = '', tab = name;
  if (home) { html = screenGeziler(); tab = ''; if (name !== 'geziler') history.replaceState(null, '', '#geziler'); }
  else if (name === 'rota') html = screenRota();
  else if (name === 'mekanlar') html = screenMekanlar();
  else if (name === 'mekan') { html = screenMekan(arg); tab = 'mekanlar'; }
  else if (name === 'cuzdan') { html = arg === 'harcamalar' ? screenHarcamalar() : screenBiletler(); }
  else if (name === 'pano') html = screenPano();
  else if (name === 'polaroid') html = screenPolaroid();
  else html = screenRota(), tab = 'rota';
  $('#view').innerHTML = html;
  tabs(tab);
  hydrate($('#view'));
}
function rerender(keepScroll = true) { const y = window.scrollY; route(); if (keepScroll) window.scrollTo(0, y); }

// ---------- eylemler ----------
const A = {
  closeSheet,
  day: (d) => { ui.day = d.day; rerender(false); },
  city: (d) => { ui.city = d.city; rerender(); },
  selMode: () => { ui.selMode = !ui.selMode; ui.sel = new Set(); rerender(); },
  selAll: (d) => { const ids = d.ids ? d.ids.split(',') : []; const all = ids.length && ids.every((i) => ui.sel.has(i)); ids.forEach((i) => all ? ui.sel.delete(i) : ui.sel.add(i)); rerender(); },
  selDelete: async () => {
    const ids = [...ui.sel]; if (!ids.length) return;
    if (!confirm(ids.length + ' mekan ve notları silinecek. Devam edilsin mi?')) return;
    for (const id of ids) await remove('places', id);
    ui.sel = new Set(); ui.selMode = false; rerender(); toast(ids.length + ' mekan silindi');
  },
  cat: (d) => { ui.cat = d.cat; rerender(); },
  sort: async (d) => { ui.sort = d.sort; if (d.sort === 'near' && !ui.here) { try { await locate(); } catch (e) { toast('Konum alınamadı, otele göre hesaplanıyor'); } } rerender(); },
  locate: async () => { toast('Konum alınıyor…'); try { await locate(); ui.sort = 'near'; toast('Konum alındı'); } catch (e) { toast('Konum izni verilmedi'); } rerender(); },
  move: async (d) => {
    const p = place(d.id); const stops = dayStops(p.day); const i = stops.indexOf(p), j = i + +d.dir;
    if (j < 0 || j >= stops.length) return;
    stops.forEach((s, k) => { s.order = k; });
    [stops[i].order, stops[j].order] = [stops[j].order, stops[i].order];
    await DB.putMany('places', stops); rerender();
  },
  optimize: async () => { await optimizeDay(ui.day); rerender(); },
  placeForm: (d) => placeForm(d.id),
  visit: async (d) => { const p = place(d.id); p.visited = !p.visited; p.visitedAt = p.visited ? todayISO() : null; await save('places', p); rerender(); },
  addNote: async (d) => {
    const t = $('#newnote').value.trim(); if (!t) return;
    const p = place(d.id); p.notes = p.notes || []; p.notes.push({ text: t, at: todayISO() }); await save('places', p); rerender();
  },
  delNote: async (d) => { const p = place(d.id); if (!confirm('Bu not silinsin mi?')) return; p.notes.splice(+d.i, 1); await save('places', p); rerender(); },
  delPlace: async (d) => { if (!confirm('Bu mekan silinsin mi? Notları da silinir.')) return; await remove('places', d.id); closeSheet(); location.hash = '#mekanlar'; },
  llHere: async () => { try { const h = await locate(); $('[name=ll]').value = h.lat.toFixed(5) + ', ' + h.lng.toFixed(5); toast('Konum eklendi'); } catch (e) { toast('Konum alınamadı'); } },
  llSearch: async () => {
    const f = $('[data-form=place]'); const q = f.name.value.trim(); if (!q) return toast('Önce mekan adını yaz');
    const box = $('[data-results]', f); box.innerHTML = '<span class="spin"></span>';
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=tr&q=${encodeURIComponent(q + ', ' + f.city.value)}`);
      const js = await r.json();
      box.innerHTML = js.length ? js.map((x) => `<button type="button" class="row" data-act="pickLL" data-ll="${x.lat},${x.lon}" style="all:unset;cursor:pointer;display:block;padding:8px 0;border-bottom:1px solid rgba(46,31,23,.15);font-size:13px">${esc(x.display_name)}</button>`).join('') : '<p class="hint">Sonuç yok. Adı farklı yazmayı dene.</p>';
    } catch (e) { box.innerHTML = '<p class="hint">Arama için internet gerekiyor.</p>'; }
  },
  pickLL: (d) => { $('[name=ll]').value = d.ll.replace(',', ', '); $('[data-results]').innerHTML = ''; toast('Konum seçildi'); },
  ticket: (d) => ticketDetail(d.id),
  ticketForm: (d) => ticketForm(d.id),
  ticketUsed: async (d) => { const t = S.tickets.find((x) => x.id === d.id); t.used = !t.used; await save('tickets', t); closeSheet(); rerender(); },
  ticketBought: async (d) => { const t = S.tickets.find((x) => x.id === d.id); t.todo = false; if (t.label) t.label = t.label.replace(' · ALINACAK', ''); await save('tickets', t); closeSheet(); rerender(); toast('Bilet alındı olarak işaretlendi'); },
  delTicket: async (d) => { if (!confirm('Bilet silinsin mi?')) return; await remove('tickets', d.id); closeSheet(); rerender(); },
  expenseForm: (d) => expenseForm(d.id),
  delExpense: async (d) => { if (!confirm('Harcama silinsin mi?')) return; await remove('expenses', d.id); closeSheet(); rerender(); },
  boardView: (d) => { ui.boardView = d.v; rerender(); },
  boardForm: () => boardForm(),
  boardItem: (d) => boardItem(d.id),
  toggleBought: async (d) => { const x = S.board.find((b) => b.id === d.id); x.bought = !x.bought; await save('board', x); closeSheet(); rerender(); },
  delBoard: async (d) => { if (!confirm('Panodan kaldırılsın mı?')) return; await remove('board', d.id); closeSheet(); rerender(); },
  recut: async (d) => {
    const x = S.board.find((b) => b.id === d.id); const r = await DB.get('blobs', x.blob); if (!r) return;
    toast('Arka plan siliniyor…', 60000);
    try { const out = await removeBackground(r.blob); x.blob = await storeBlob(out); x.boxed = false; await save('board', x); toast('Hazır'); }
    catch (e) { toast('Arka plan silinemedi (internet gerekebilir)'); }
    closeSheet(); rerender();
  },
  polForm: (d) => polForm(d.place),
  polItem: (d) => polItem(d.id),
  polFilter: (d) => { ui.polFilter = d.f; rerender(); },
  delPol: async (d) => { if (!confirm('Polaroid silinsin mi?')) return; await remove('polaroids', d.id); closeSheet(); rerender(); },
  settings: () => settingsSheet(),
  tripForm: (d) => tripForm(d.id),
  addCityRow: () => { $('[data-cities]').insertAdjacentHTML('beforeend', cityRow()); },
  delCityRow: (d, el) => { el.closest('.cityrow').remove(); },
  delTrip: async (d) => {
    const t = S.trips.find((x) => x.id === d.id);
    if (!confirm(`"${t.name}" gezisi ve içindeki her şey (mekanlar, biletler, harcamalar, pano, polaroidler) silinecek. Devam?`)) return;
    if (!confirm('Emin misin? Bu geri alınamaz.')) return;
    for (const st of TRIP_STORES) { for (const o of S[st].filter((x) => x.tripId === t.id)) await DB.del(st, o.id); S[st] = S[st].filter((x) => x.tripId !== t.id); }
    await DB.del('trips', t.id); S.trips = S.trips.filter((x) => x.id !== t.id);
    if (ui.tripId === t.id) { ui.tripId = null; await setMeta('currentTrip', null); }
    closeSheet(); location.hash = '#geziler'; rerender(); toast('Gezi silindi');
  },
  exportData: async () => {
    toast('Yedek hazırlanıyor…', 20000);
    const out = { app: 'yol-notlari', v: 1, at: new Date().toISOString() };
    for (const s of ['trips','places','tickets','expenses','board','polaroids','meta']) out[s] = await DB.all(s);
    const blobs = await DB.all('blobs');
    out.blobs = await Promise.all(blobs.map((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res({ id: b.id, type: b.type, data: fr.result }); fr.readAsDataURL(b.blob); })));
    const file = new Blob([JSON.stringify(out)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = `yol-notlari-yedek-${todayISO()}.json`; document.body.appendChild(a); a.click(); a.remove();
    toast('Yedek indirildi');
  },
  fetchRates: async () => {
    const sources = [
      async () => { const js = await (await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=TRY,DKK')).json(); return { TRY: js.rates.TRY, DKK: js.rates.DKK, date: js.date }; },
      async () => { const js = await (await fetch('https://open.er-api.com/v6/latest/EUR')).json(); return { TRY: js.rates.TRY, DKK: js.rates.DKK, date: (js.time_last_update_utc || '').slice(5, 16) }; },
    ];
    for (const src of sources) {
      try {
        const r = await src(); if (!r.TRY || !r.DKK) continue;
        const rates = { EUR_TRY: Math.round(r.TRY * 100) / 100, DKK_TRY: Math.round(r.TRY / r.DKK * 100) / 100, date: r.date };
        await setMeta('rates', rates); toast('Kur güncellendi · ' + r.date); closeSheet(); rerender(); return;
      } catch (e) { console.warn('kur', e); }
    }
    toast('Kur çekilemedi, elle girebilirsin');
  },
  setBaseHere: async () => {
    try { const h = await locate(); const t = trip(); const city = cityOf(ui.day || defaultDay()) || ui.city; if (!city) return toast('Önce gezine şehir ekle'); t.bases = { ...(t.bases || {}) }; t.bases[city] = { name: 'Kaydettiğin nokta', lat: h.lat, lng: h.lng }; await save('trips', t); toast(city + ' için üs güncellendi'); closeSheet(); rerender(); }
    catch (e) { toast('Konum alınamadı'); }
  },
  clearPlaces: async () => {
    const mine = cur('places'); if (!mine.length) return toast('Mekan listesi zaten boş');
    if (!confirm(mine.length + ' mekan ve notları silinecek. Devam edilsin mi?')) return;
    for (const p of mine) await DB.del('places', p.id);
    S.places = S.places.filter((p) => p.tripId !== ui.tripId); closeSheet(); rerender(); toast('Mekan listesi boşaltıldı');
  },
  resetAll: async () => {
    if (!confirm('Bütün notlar, fotoğraflar, biletler ve harcamalar silinecek. Önce yedek aldın mı?')) return;
    if (!confirm('Emin misin? Bu geri alınamaz.')) return;
    for (const s of DB.STORES) await DB.clear(s);
    location.reload();
  },
};

const CHANGE = {
  pick: (el) => { el.checked ? ui.sel.add(el.dataset.id) : ui.sel.delete(el.dataset.id); rerender(); },
  selDay: async (el) => {
    const v = el.value; if (!v) return; const ids = [...ui.sel];
    for (const id of ids) { const p = place(id); p.day = v === 'none' ? null : v; p.order = 999; await save('places', p); }
    ui.sel = new Set(); ui.selMode = false; rerender(); toast(ids.length + ' mekan ' + (v === 'none' ? '"Bir gün…" listesine' : dayInfo(v).long + ' gününe') + ' taşındı');
  },
  placeDay: async (el) => { const p = place(el.dataset.id); p.day = el.value || null; p.order = 999; await save('places', p); toast(p.day ? dayInfo(p.day).long + ' rotasına eklendi' : 'Bir gün… listesine taşındı'); rerender(); },
  bought: async (el) => { const x = S.board.find((b) => b.id === el.dataset.id); x.bought = el.checked; await save('board', x); rerender(); },
  radioChip: (el) => { $$(`input[name="${el.name}"]`, el.form).forEach((r) => r.closest('.chip').classList.toggle('on', r.checked)); },
  ticketFile: async (el) => {
    const f = el.files[0]; if (!f) return; const t = S.tickets.find((x) => x.id === el.dataset.id);
    const id = f.type.startsWith('image/') ? await storeImage(f, { max: 2000 }) : await storeBlob(f);
    t.files = t.files || []; t.files.push({ id, type: f.type.startsWith('image/') ? 'image/jpeg' : f.type, name: f.name });
    await save('tickets', t); ticketDetail(t.id); rerender(); toast('Dosya eklendi');
  },
  rate: async (el) => { const r = { ...(S.meta.rates || {}) }; r[el.dataset.k] = parseFloat(el.value) || null; r.date = 'elle · ' + todayISO(); await setMeta('rates', r); rerender(); },
  importData: async (el) => {
    const f = el.files[0]; if (!f) return;
    try {
      const js = JSON.parse(await f.text()); if (js.app !== 'yol-notlari') throw new Error('format');
      if (!confirm('Bu yedek yüklenecek ve şu anki veriler değişecek. Devam?')) return;
      for (const s of DB.STORES) await DB.clear(s);
      for (const s of ['trips','places','tickets','expenses','board','polaroids','meta']) if (js[s]) await DB.putMany(s, js[s]);
      for (const b of js.blobs || []) { const blob = await (await fetch(b.data)).blob(); await DB.put('blobs', { id: b.id, blob, type: b.type }); }
      location.reload();
    } catch (e) { toast('Bu dosya okunamadı'); }
  },
};

const FORMS = {
  trip: async (f) => {
    const id = f.dataset.id; const t = id ? S.trips.find((x) => x.id === id) : { id: uid(), bases: {}, createdAt: Date.now(), color: PAPER_COLORS[S.trips.length % PAPER_COLORS.length] };
    t.name = f.name.value.trim(); t.start = f.start.value; t.end = f.end.value;
    if (t.end < t.start) return toast('Bitiş tarihi başlangıçtan önce olamaz');
    t.cities = $$('.cityrow', f).map((r) => ({ name: $('[name=cname]', r).value.trim(), start: $('[name=cstart]', r).value || t.start, end: $('[name=cend]', r).value || t.end })).filter((c) => c.name);
    await upsert('trips', t); closeSheet();
    if (id) { rerender(); toast('Gezi güncellendi'); } else { toast('Gezi oluşturuldu'); location.hash = '#gezi/' + t.id; }
  },
  place: async (f) => {
    const id = f.dataset.id; const p = id ? place(id) : { id: uid(), notes: [], visited: false, order: 999 };
    p.name = f.name.value.trim(); p.city = f.city.value; p.cat = f.cat.value; p.day = f.day.value || null; p.time = f.time.value.trim() || null; p.pri = f.pri.value;
    const ll = parseLL(f.ll.value);
    if (f.ll.value.trim() && !ll) return toast('Konum okunamadı: enlem, boylam ya da uzun Maps linki gir');
    if (ll) { p.lat = ll.lat; p.lng = ll.lng; } else if (!f.ll.value.trim()) { delete p.lat; delete p.lng; }
    if (!id && f.note && f.note.value.trim()) p.notes.push({ text: f.note.value.trim(), at: todayISO() });
    await upsert('places', p); closeSheet(); toast(id ? 'Kaydedildi' : 'Mekan eklendi');
    if (!id) location.hash = '#mekan/' + p.id; else rerender();
  },
  ticket: async (f) => {
    const id = f.dataset.id; const t = id ? S.tickets.find((x) => x.id === id) : { id: uid(), files: [], used: false };
    t.kind = f.kind.value; t.label = f.label.value.trim().toLocaleUpperCase('tr'); t.title = f.title.value.trim(); t.sub = f.sub.value.trim();
    t.date = f.date.value || null; t.time = f.time.value || (id ? t.time : ''); t.note = f.note.value.trim(); t.todo = f.todo.checked;
    const file = ui.draft.file;
    if (file) { const bid = file.type.startsWith('image/') ? await storeImage(file, { max: 2000 }) : await storeBlob(file); t.files.push({ id: bid, type: file.type.startsWith('image/') ? 'image/jpeg' : file.type, name: file.name }); }
    await upsert('tickets', t);
    if (!id && f.amount && parseFloat(f.amount.value) > 0) {
      const cat = t.kind === 'Ulaşım' ? 'Ulaşım' : t.kind === 'Konaklama' ? 'Konaklama' : t.kind === 'Giriş' ? 'Giriş' : 'Diğer';
      await upsert('expenses', { id: uid(), amount: parseFloat(f.amount.value), cur: f.cur.value, cat, note: t.title, date: t.date || todayISO(), pay: 'Kart', at: Date.now() });
    }
    closeSheet(); rerender(); toast(id ? 'Kaydedildi' : 'Cüzdana eklendi');
  },
  expense: async (f) => {
    const id = f.dataset.id; const x = id ? S.expenses.find((e) => e.id === id) : { id: uid(), at: Date.now() };
    x.amount = parseFloat(f.amount.value); x.cur = f.cur.value; ui.lastCur = x.cur;
    x.cat = (f.querySelector('input[name=cat]:checked') || {}).value || 'Diğer'; x.note = f.note.value.trim(); x.date = f.date.value || todayISO(); x.pay = f.pay.value;
    if (ui.draft.receipt) x.receipt = await storeImage(ui.draft.receipt, { max: 1600 });
    await upsert('expenses', x); closeSheet(); rerender(); toast(id ? 'Kaydedildi' : 'Fişe eklendi');
  },
  board: async (f) => {
    const style = (f.querySelector('input[name=style]:checked') || {}).value || 'cut';
    const x = { id: uid(), label: f.label.value.trim(), where: f.where.value.trim(), style, bought: false, at: Date.now(), rot: rnd(-6, 6), tape: Math.random() > .5 };
    const file = ui.draft.photo;
    const btn = f.querySelector('[type=submit]');
    if (file) {
      if (style === 'cut') {
        btn.innerHTML = '<span class="spin"></span> ARKA PLAN SİLİNİYOR…'; btn.disabled = true;
        try {
          if (await hasTransparency(file)) x.blob = await storeImage(file, { png: true });
          else { const out = await removeBackground(file); if (await opaqueShare(out) < 0.03) throw new Error('empty'); x.blob = await storeBlob(out); }
        } catch (e) {
          console.warn(e); x.blob = await storeImage(file, { max: 1000 }); x.boxed = true;
          toast('Arka plan silinemedi, kenarlı sticker yapıldı. İnternet varken "yeniden sil"i dene.', 4000);
        }
      } else x.blob = await storeImage(file, { max: 1400 });
    }
    await upsert('board', x); closeSheet(); rerender(); if (!x.boxed) toast('Panoya yapıştırıldı');
  },
  boardEdit: async (f) => { const x = S.board.find((b) => b.id === f.dataset.id); x.label = f.label.value.trim(); x.where = f.where.value.trim(); await save('board', x); closeSheet(); rerender(); },
  pol: async (f) => {
    const file = ui.draft.photo; if (!file) return toast('Önce bir fotoğraf seç');
    const p = f.placeId.value ? place(f.placeId.value) : null;
    const img = await fileToImage(file);
    const x = { id: uid(), blob: await storeImage(file, { max: 1600 }), placeId: p ? p.id : null, placeName: p ? p.name : f.placeName.value.trim(), city: p ? p.city : cityOf(f.day.value) || null, day: f.day.value || null, note: f.note.value.trim(), at: Date.now(), rot: rnd(-4, 4), tape: Math.random() > .5, tall: img.naturalHeight > img.naturalWidth };
    await upsert('polaroids', x); closeSheet(); toast('Duvara asıldı');
    if (location.hash !== '#polaroid') location.hash = '#polaroid'; else rerender();
  },
  polEdit: async (f) => { const x = S.polaroids.find((p) => p.id === f.dataset.id); x.note = f.note.value.trim(); await save('polaroids', x); closeSheet(); rerender(); },
};

// ---------- olay bağlama ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = A[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault();
  if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || el.classList.contains('backdrop')) e.preventDefault();
  fn(el.dataset, el);
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet();
});
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el); });
document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); FORMS[f.dataset.form](f); });
window.addEventListener('hashchange', () => { closeSheet(); ui.selMode = false; ui.sel = new Set(); route(); window.scrollTo(0, 0); });

// ---------- başlat ----------
load().then(route).catch((e) => { console.error(e); $('#view').innerHTML = '<div class="empty"><p class="hand">Uygulama açılamadı. Sayfayı yenile.</p></div>'; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
