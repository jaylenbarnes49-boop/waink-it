import { settings, saveSettings, scans } from './store.js';
import { recognize, isDemo } from './recognition.js';

const $ = s => document.querySelector(s);
const scanner = $('#scanner'), video = $('#video'), still = $('#still'), sheet = $('#sheet'), body = $('#body');
const VERSION = '1.2';
let lastOutcome = null;
let mode = 'vehicle', stream, job, cameraStarting = false, stillImage = null;

// Builds DOM with text nodes only, so model output is never parsed as HTML.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(Boolean));
  return n;
}
const button = (label, onclick, cls = '') => el('button', { type: 'button', className: `btn ${cls}`, onclick }, label);
const field = (label, input) => el('label', { className: 'field' }, label, input);
const para = (t, cls = '') => el('p', { className: cls }, t);

function show(title, ...nodes) {
  $('#sheet-title').textContent = title;
  body.replaceChildren(...nodes.flat().filter(Boolean));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function fail(message) { show('Something went wrong', para(message)); }
const setStatus = t => { $('#status').textContent = t; };

/* ---------- feedback ---------- */
let audio;
function feedback(kind) {
  if (settings.haptics) navigator.vibrate?.(kind === 'success' ? [30, 40, 30] : 15);
  if (!settings.sound) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const notes = kind === 'success' ? [660, 990] : [440];
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + 0.1);
    });
  } catch {}
}

/* ---------- camera ---------- */
function ready() {
  scanner.classList.remove('busy', 'locked');
  $('#cancel').hidden = true;
  $('#hint').hidden = false;
  $('#scan').disabled = false;
  if (stillImage) setStatus('Photo loaded. Scan it');
  else if (!stream) setStatus('Camera off');
  else setStatus(!navigator.onLine && !isDemo() ? 'Offline. Recognition unavailable' : 'Ready to scan');
}

async function startCamera() {
  if (stream || cameraStarting || document.hidden) return;
  cameraStarting = true;
  $('#enable').hidden = true;
  setStatus('Camera initializing');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    video.srcObject = stream;
    await video.play().catch(() => {});
    stream.getVideoTracks()[0].onended = () => { stopCamera(); $('#enable').hidden = false; ready(); };
    ready();
  } catch (err) {
    stopCamera();
    $('#enable').hidden = false;
    setStatus(err.name === 'NotAllowedError' ? 'Camera permission denied. See Settings, or use Photo' : 'Camera unavailable. Use Photo instead');
  } finally { cameraStarting = false; }
}
function stopCamera() {
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  video.srcObject = null;
}

function draw(source, sx, sy, sw, sh, max, quality) {
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = el('canvas', { width: Math.round(sw * k), height: Math.round(sh * k) });
  c.getContext('2d').drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

// Captures only the part of the video that is visible on screen.
function capture() {
  if (stillImage) return stillImage;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw) return null;
  const k = Math.max(video.clientWidth / vw, video.clientHeight / vh);
  const w = video.clientWidth / k, h = video.clientHeight / k;
  return draw(video, (vw - w) / 2, (vh - h) / 2, w, h, 1280, 0.85);
}
const thumbnail = src => new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(draw(img, 0, 0, img.width, img.height, 480, 0.75));
  img.onerror = () => resolve(undefined);
  img.src = src;
});

$('#file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    stillImage = draw(img, 0, 0, img.naturalWidth, img.naturalHeight, 1280, 0.85);
    still.src = stillImage;
    still.hidden = false;
    $('#enable').hidden = true;
    stopCamera();
    $('#badge').textContent = 'Back to camera';
    ready();
  } catch { fail('That file could not be read as an image.'); }
  URL.revokeObjectURL(url);
});
function clearStill() {
  stillImage = null;
  still.hidden = true;
  updateBadge();
  startCamera();
}

function updateBadge() {
  const b = $('#badge');
  b.textContent = stillImage ? 'Back to camera' : isDemo() ? 'Demo mode' : 'Live';
  b.classList.toggle('demo', isDemo() && !stillImage);
}
$('#badge').onclick = () => (stillImage ? clearStill() : openSettings());

/* ---------- scanning ---------- */
function unfreeze() {
  if (stillImage) return;
  still.hidden = true;
  still.classList.remove('frozen');
}
const getCoords = () => new Promise(resolve => {
  if (!settings.location || !navigator.geolocation) return resolve(null);
  navigator.geolocation.getCurrentPosition(
    p => resolve({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
    () => resolve(null), { timeout: 5000, maximumAge: 300000 });
});

function askConsent() {
  show('Before your first scan',
    el('h3', {}, 'Your photo goes to Google'),
    para('Live recognition sends the frame you scan to the Google Gemini API using your own key, only when you scan. If Places location is on, a rounded position (about 1 km) goes with it.'),
    para('On the free tier, Google may use what you send to improve its products, and people may review it. Avoid faces, license plates and anything private.'),
    button('I agree', () => { saveSettings({ consent: true }); sheet.close(); setStatus('Ready. Scan again'); }, 'primary'),
    button('Not now', () => sheet.close()));
}

async function scan() {
  if (job || sheet.open) return;
  if (!isDemo() && !settings.consent) return askConsent();
  if (!isDemo() && !navigator.onLine) return fail('You are offline. Live recognition needs a connection. Saved scans and manual search entry still work.');
  const image = capture();
  // Demo mode works without a camera so the whole flow can be tried anywhere.
  if (!image && !isDemo()) return fail('No camera image yet. Enable the camera or choose a photo.');
  const controller = job = new AbortController();
  // Freeze the captured frame so the phone can be lowered while waiting.
  if (image && !stillImage) { still.src = image; still.hidden = false; still.classList.add('frozen'); }
  const started = Date.now();
  let model = '';
  const tick = () => setStatus(`Scanning ${Math.round((Date.now() - started) / 1000)}s${image ? '. You can lower your phone' : ''}${model ? ` · ${model}` : ''}`);
  const timer = setInterval(tick, 1000);
  const scanMode = mode;
  scanner.classList.add('busy');
  $('#cancel').hidden = false;
  $('#hint').hidden = true;
  $('#scan').disabled = true;
  tick();
  feedback('start');
  try {
    const coords = scanMode === 'place' ? await getCoords() : null;
    controller.signal.throwIfAborted();
    const result = await recognize({ mode: scanMode, image, coords, signal: controller.signal, onModel: m => { model = m; tick(); } });
    controller.signal.throwIfAborted();
    clearInterval(timer);
    scanner.classList.remove('busy');
    scanner.classList.add('locked');
    setStatus(result.category === 'unknown' ? 'No subject found' : 'Scan successful');
    feedback('success');
    present(() => showResult(result, { image, coords, mode: scanMode }));
  } catch (err) {
    if (controller.byUser) return;
    let why = err.name === 'TimeoutError' ? 'Google did not reply in time. Try again, and check your signal.'
      : err.name === 'AbortError' ? 'The scan was interrupted, usually because the app went into the background. Scan again.'
      : err.status === 429 ? 'You have hit the free limit for now. Wait a minute, or try again tomorrow.'
      : [400, 401, 403].includes(err.status) ? `Google rejected the request. Check your key in Settings. (${err.message})`
      : `Recognition unavailable. (${err.message})`;
    if (err.tried) why += ` Tried: ${err.tried}`;
    setStatus('Scan failed');
    present(() => show('Scan failed', para(why), button('Close', () => sheet.close()), button('Enter it manually', () => openSearch(scanMode), 'primary')), why);
  } finally {
    clearInterval(timer);
    if (!sheet.open && (job === controller || job === null)) unfreeze();
    if (job === controller) job = null;
    scanner.classList.remove('busy');
    $('#cancel').hidden = true;
    $('#hint').hidden = false;
    $('#scan').disabled = false;
  }
}
function cancelScan() { unfreeze(); if (job) job.byUser = true; job?.abort(); job = null; }
$('#cancel').onclick = () => { cancelScan(); ready(); setStatus('Scan cancelled'); };

/* press and hold */
const scanBtn = $('#scan');
let holdTimer;
const release = () => { clearTimeout(holdTimer); holdTimer = null; scanBtn.classList.remove('holding'); };
scanBtn.addEventListener('pointerdown', e => {
  if (settings.tapToScan || e.button || job) return;
  try { audio ||= new AudioContext(); audio.resume(); } catch {}
  scanBtn.classList.add('holding');
  holdTimer = setTimeout(() => { release(); scan(); }, 600);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) scanBtn.addEventListener(ev, release);
scanBtn.addEventListener('click', e => {
  // detail 0 means keyboard or screen reader activation.
  if (settings.tapToScan || e.detail === 0) scan();
  else if (!job && !sheet.open) setStatus('Hold the button to scan');
});
scanBtn.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- results ---------- */
// Every finished scan must be visible: keep it for reopening, and fall back to a plain alert.
function present(render, fallback) {
  lastOutcome = render;
  $('#last').hidden = false;
  try {
    render();
    const box = sheet.getBoundingClientRect();
    if (!sheet.open || box.height < 60 || box.top >= innerHeight) throw new Error('the result panel did not appear');
  } catch (err) {
    alert(`${fallback || $('#body h3')?.textContent || 'Scan finished'}\n\nDisplay problem: ${err.message}`);
  }
}
$('#last').onclick = () => present(lastOutcome);

const years = id => id.year ? String(id.year) : id.yearRange ? `${id.yearRange[0]} to ${id.yearRange[1]} (approx.)` : '';
const vehicleName = id => [id.make, id.model].filter(Boolean).join(' ');

function titleFor(r) {
  const level = r.confidence.level, id = r.identification;
  if (r.category === 'unknown') return "Couldn't identify this subject";
  if (r.source.provider === 'manual') return r.category === 'vehicle' ? vehicleName(id) : id.placeName;
  const name = r.category === 'vehicle' ? vehicleName(id) : id.placeName;
  const generic = r.category === 'vehicle' ? `Unconfirmed ${(id.vehicleType || 'vehicle').toLowerCase()}` : 'Unconfirmed place';
  if (level === 'low' || level === 'unknown' || !name) return generic;
  return level === 'medium' ? `Likely ${name}` : name;
}

function rows(category, id, confidence, source) {
  // Low confidence guesses are withheld rather than shown as fact.
  const weak = source?.provider !== 'manual' && ['low', 'unknown'].includes(confidence.level);
  const na = 'Not available';
  const pairs = category === 'vehicle'
    ? [['Make', weak ? '' : id.make], ['Model', weak ? '' : id.model], ['Year / era', weak ? '' : years(id)], ['Vehicle type', id.vehicleType], ['Body style', id.bodyStyle]]
    : [['Name', weak ? '' : id.placeName], ['Category', id.placeType]];
  pairs.push(['Source', source?.label]);
  return el('dl', {}, pairs.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v || na))));
}

const CONF = { high: 'High confidence', medium: 'Medium: possible match', low: 'Low: not a confirmed match', unknown: 'Unknown' };
function badge(confidence, source) {
  const manual = source?.provider === 'manual';
  return el('span', { className: `conf ${manual ? 'unknown' : confidence.level}` }, manual ? 'User-selected' : CONF[confidence.level]);
}

function showResult(result, ctx) {
  const unknown = result.category === 'unknown';
  const manual = result.source.provider === 'manual';
  const demo = result.source.provider === 'demo';
  const again = button('Scan again', () => sheet.close());
  const correct = button(unknown ? 'Enter manually' : manual ? 'Edit' : 'Correct it', () => openSearch(ctx.mode, ctx, result));

  const save = button('Save', async () => {
    save.disabled = true;
    const now = new Date().toISOString();
    const id = result.identification;
    const record = {
      id: crypto.randomUUID(), category: result.category, title: titleFor(result),
      subtitle: result.category === 'vehicle' ? years(id) : id.placeType,
      identification: id, confidence: result.confidence, source: result.source,
      description: result.description, isFavorite: false, createdAt: now, updatedAt: now,
    };
    if (ctx.image) record.thumbnailUri = await thumbnail(ctx.image);
    if (ctx.coords) record.location = ctx.coords;
    try {
      await scans.put(record);
      navigator.storage?.persist?.();
      save.textContent = 'Saved';
    } catch { save.disabled = false; save.textContent = 'Save failed. Try again'; }
  }, 'primary');

  show(ctx.mode === 'vehicle' ? 'Vehicle scan' : 'Place scan',
    demo && para('DEMO: this is made-up sample data, not what your camera sees. Add a free key in Settings for real scans.', 'note'),
    ctx.image && el('img', { className: 'thumb', src: ctx.image, alt: 'Scanned subject' }),
    el('h3', {}, titleFor(result)),
    !unknown && badge(result.confidence, result.source),
    result.refused && para('People, private homes and sensitive sites are not identified.', 'dim'),
    result.confidence.explanation && !['low', 'unknown'].includes(result.confidence.level) && para(result.confidence.explanation, 'dim'),
    ['low'].includes(result.confidence.level) && !manual && para('Not enough to name it. Try another angle or search manually.', 'dim'),
    result.description && result.confidence.level !== 'low' && para(result.description),
    !unknown && rows(result.category, result.identification, result.confidence, result.source),
    el('div', { className: 'row' }, !unknown && save, again, correct));
}

/* ---------- manual search ---------- */
const MAKES = 'Acura,Alfa Romeo,Aston Martin,Audi,Bentley,BMW,Buick,Cadillac,Chevrolet,Chrysler,Dodge,Ducati,Ferrari,Fiat,Ford,Genesis,GMC,Harley-Davidson,Honda,Hyundai,Infiniti,Jaguar,Jeep,Kawasaki,Kia,Lamborghini,Land Rover,Lexus,Lincoln,Lotus,Lucid,Maserati,Mazda,McLaren,Mercedes-Benz,Mini,Mitsubishi,Nissan,Polestar,Pontiac,Porsche,Ram,Rivian,Rolls-Royce,Saab,Saturn,Scion,Subaru,Suzuki,Tesla,Toyota,Triumph,Volkswagen,Volvo,Yamaha'.split(',');

function openSearch(kind = mode, ctx = { mode: kind }, previous) {
  const old = previous?.identification || {};
  const manualResult = identification => ({
    category: kind, identification,
    confidence: { level: 'unknown', explanation: 'Entered by you, not identified by the camera.' },
    source: { provider: 'manual', label: 'User-selected' },
  });
  const context = { ...ctx, mode: kind };

  if (kind === 'place') {
    const name = el('input', { value: old.placeName || '', maxLength: 80, required: true });
    const type = el('select', {}, ['Landmark', 'Public art', 'Architecture', 'Nature', 'Other'].map(o => el('option', {}, o)));
    show('Enter a place',
      el('form', { onsubmit: e => { e.preventDefault(); if (name.value.trim()) showResult(manualResult({ placeName: name.value.trim(), placeType: type.value }), context); } },
        field('Title', name), field('Category', type), el('button', { className: 'btn primary' }, 'Use this')));
    body.firstChild.id = 'form';
    return;
  }

  const make = el('input', { value: old.make || '', required: true, maxLength: 40, autocomplete: 'off' });
  make.setAttribute('list', 'makes');
  const yr = el('input', { type: 'number', inputMode: 'numeric', min: 1950, max: new Date().getFullYear() + 1, value: old.year || '' });
  const model = el('input', { value: old.model || '', maxLength: 60, autocomplete: 'off' });
  const results = el('div', { className: 'grid list', 'aria-live': 'polite' });
  const pick = name => showResult(manualResult({ make: make.value.trim(), model: name, ...(yr.value && { year: +yr.value }) }), context);

  const submit = async e => {
    e.preventDefault();
    const mk = make.value.trim(), q = model.value.trim();
    if (!mk) return;
    results.replaceChildren(para('Searching', 'dim'));
    const option = (name, label = name) => el('button', { type: 'button', className: 'item', onclick: () => pick(name) }, el('span', {}, label));
    const typed = q ? [option(q, `Use "${mk} ${q}" as typed`)] : [];
    try {
      const path = yr.value ? `GetModelsForMakeYear/make/${encodeURIComponent(mk)}/modelyear/${+yr.value}` : `getmodelsformake/${encodeURIComponent(mk)}`;
      const res = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/${path}?format=json`, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const names = [...new Set(data.Results.filter(r => r.Make_Name.toLowerCase() === mk.toLowerCase()).map(r => r.Model_Name))]
        .filter(n => n.toLowerCase().includes(q.toLowerCase())).sort();
      results.replaceChildren(...typed, ...names.slice(0, 60).map(n => option(n)));
      if (!names.length) results.append(para('No matches. Check the spelling, or type a model and search again.', 'dim'));
    } catch {
      results.replaceChildren(...typed, para('The model list is unreachable. Type a model and search again to use it as typed.', 'dim'));
    }
  };

  show('Vehicle search',
    el('form', { id: 'form', onsubmit: submit },
      field('Make', make), field('Model (optional)', model), field('Year (optional)', yr),
      el('button', { className: 'btn primary' }, 'Search')),
    el('datalist', { id: 'makes' }, MAKES.map(m => el('option', { value: m }))),
    para('Model list from the free US NHTSA vPIC database.', 'dim'),
    results);
}

/* ---------- collection ---------- */
const filters = { q: '', cat: 'all', fav: false };
const thumbNode = r => r.thumbnailUri ? el('img', { src: r.thumbnailUri, alt: '' }) : el('div', { className: 'noimg' }, 'No image');
const dateText = iso => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
const catName = c => (c === 'vehicle' ? 'Vehicle' : 'Place');

async function openCollection() {
  let all;
  try { all = await scans.all(); } catch { return fail('Local storage is unavailable. Private browsing can block it.'); }
  const grid = el('div');
  const render = () => {
    grid.className = `grid ${settings.layout === 'list' ? 'list' : ''}`;
    const q = filters.q.toLowerCase();
    const list = all.filter(r =>
      (filters.cat === 'all' || r.category === filters.cat) && (!filters.fav || r.isFavorite) &&
      [r.title, r.identification.make, r.identification.model, r.category, r.identification.placeType].join(' ').toLowerCase().includes(q));
    grid.replaceChildren(...list.map(r => el('button', { type: 'button', className: 'item', onclick: () => openDetail(r.id) },
      thumbNode(r),
      el('span', {}, `${r.isFavorite ? '★ ' : ''}${r.title}`, el('small', {}, `${catName(r.category)} · ${dateText(r.createdAt)}${r.source?.provider === 'demo' ? ' · DEMO' : ''}`)))));
    if (!list.length) grid.replaceChildren(para(all.length ? 'Nothing matches.' : 'No saved scans yet. Run a scan, then tap Save.', 'dim'));
  };
  const search = el('input', { type: 'search', value: filters.q, oninput: e => { filters.q = e.target.value; render(); } });
  const cat = el('select', { onchange: e => { filters.cat = e.target.value; render(); } },
    [['all', 'All'], ['vehicle', 'Vehicles'], ['place', 'Places']].map(([v, t]) => el('option', { value: v }, t)));
  cat.value = filters.cat;
  const toggleBtn = (label, on, flip) => {
    const b = button(label(), () => { flip(); b.textContent = label(); b.setAttribute('aria-pressed', on()); render(); });
    b.setAttribute('aria-pressed', on());
    return b;
  };
  show('Collection',
    field('Search', search), field('Show', cat),
    el('div', { className: 'row' },
      toggleBtn(() => (filters.fav ? '★ Favorites only' : '☆ Favorites'), () => filters.fav, () => { filters.fav = !filters.fav; }),
      toggleBtn(() => (settings.layout === 'list' ? 'Grid view' : 'List view'), () => settings.layout === 'list', () => saveSettings({ layout: settings.layout === 'list' ? 'grid' : 'list' }))),
    grid);
  render();
}

async function openDetail(id) {
  const r = await scans.get(id);
  if (!r) return openCollection();
  const update = async patch => { Object.assign(r, patch, { updatedAt: new Date().toISOString() }); await scans.put(r); };
  const title = el('input', { value: r.title, maxLength: 80 });
  const note = el('textarea', { value: r.userNote || '', rows: 3, maxLength: 2000 });
  const saveBtn = button('Save changes', async () => {
    await update({ title: title.value.trim() || r.title, userNote: note.value });
    saveBtn.textContent = 'Saved';
  }, 'primary');
  const fav = button(r.isFavorite ? '★ Favorited' : '☆ Favorite', async () => {
    await update({ isFavorite: !r.isFavorite });
    fav.textContent = r.isFavorite ? '★ Favorited' : '☆ Favorite';
  });
  let armed = false;
  const del = button('Delete', async () => {
    if (!armed) { armed = true; del.textContent = 'Tap again to delete'; return; }
    await scans.remove(r.id);
    openCollection();
  }, 'danger');
  show('Saved scan',
    button('‹ Collection', openCollection),
    r.thumbnailUri && el('img', { className: 'thumb', src: r.thumbnailUri, alt: r.title }),
    r.source?.provider === 'demo' && para('DEMO sample, not a real identification.', 'note'),
    field('Title', title),
    badge(r.confidence, r.source),
    r.description && para(r.description),
    rows(r.category, r.identification, r.confidence, r.source),
    para(`Saved ${new Date(r.createdAt).toLocaleString()}`, 'dim'),
    r.location && para(`Approximate location: ${r.location.lat}, ${r.location.lon}`, 'dim'),
    field('Your note', note),
    saveBtn,
    el('div', { className: 'row' }, fav, button('Export', () => exportScans('json', [r])), del));
}

/* ---------- export ---------- */
async function exportScans(format, list) {
  list ||= await scans.all();
  let content;
  if (format === 'json') content = JSON.stringify(list, null, 2);
  else {
    const cols = ['title', 'category', 'make', 'model', 'year', 'confidence', 'source', 'note', 'favorite', 'created'];
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
    content = [cols, ...list.map(r => [r.title, r.category, r.identification.make, r.identification.model, years(r.identification), r.confidence.level, r.source?.label, r.userNote, r.isFavorite, r.createdAt])]
      .map(row => row.map(cell).join(',')).join('\r\n');
  }
  const file = new File([content], `waink-scans.${format}`, { type: format === 'json' ? 'application/json' : 'text/csv' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  el('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ---------- settings ---------- */
const toggle = (label, key, after) => el('label', { className: 'toggle' }, label,
  el('input', { type: 'checkbox', checked: settings[key], onchange: e => { saveSettings({ [key]: e.target.checked }); after?.(e.target); } }));

async function permission(name) {
  try { return (await navigator.permissions.query({ name })).state; } catch { return 'unknown'; }
}

async function openSettings() {
  const cam = stream ? 'granted' : await permission('camera');
  const loc = await permission('geolocation');
  const key = el('input', { type: 'password', value: settings.apiKey, autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
  const model = el('input', { value: settings.model, placeholder: 'Automatic', autocapitalize: 'off', spellcheck: false });
  let armed = false;
  const clear = button('Clear scan history', async () => {
    if (!armed) { armed = true; clear.textContent = 'Tap again to delete everything'; return; }
    await scans.clear();
    clear.textContent = 'All scans deleted';
    clear.disabled = true;
  }, 'danger');

  show('Settings',
    el('h4', {}, 'App experience'),
    toggle('Haptics (iPhone does not allow web apps to vibrate)', 'haptics'),
    toggle('Sound effects', 'sound'),
    toggle('Tap to scan instead of hold', 'tapToScan', updateHint),
    el('h4', {}, 'Recognition'),
    para(isDemo() ? 'Demo mode: results are samples. Paste a free Google AI Studio key to scan for real.' : 'Live recognition is on.', 'dim'),
    field('Gemini API key (stays on this device)', key),
    field('Model (leave blank for automatic)', model),
    el('div', { className: 'row' },
      button('Save', () => { saveSettings({ apiKey: key.value.trim(), model: model.value.trim() }); updateBadge(); ready(); openSettings(); }, 'primary'),
      button('Remove key', () => { saveSettings({ apiKey: '', model: '', consent: false }); updateBadge(); ready(); openSettings(); })),
    el('h4', {}, 'Permissions'),
    para(`Camera: ${cam}`),
    para(`Location: ${loc}`),
    toggle('Use approximate location for Places', 'location', async box => {
      if (box.checked && !(await getCoords())) { saveSettings({ location: false }); box.checked = false; }
    }),
    para('To change permissions on iPhone, open the Settings app, then Apps, Safari, and Camera or Location. Web apps cannot open that screen for you.', 'dim'),
    el('h4', {}, 'Data'),
    el('div', { className: 'row' }, button('Export JSON', () => exportScans('json')), button('Export CSV', () => exportScans('csv'))),
    clear,
    el('h4', {}, 'About'),
    el('div', { className: 'row' }, button('Privacy', openPrivacy), button('About and credits', openAbout)),
    para(`Version ${VERSION}`, 'dim'));
}

function openPrivacy() {
  show('Privacy', button('‹ Settings', openSettings),
    para('No account, no analytics, no server of our own. Saved scans, notes, thumbnails and your API key stay in this app on this device.'),
    para('Camera frames are never kept unless you tap Save, and then only a small thumbnail.'),
    para('With a key added, the frame you scan is sent to Google (Gemini API). On the free tier Google may use it to improve its products and people may review it.'),
    para('Manual search sends the make and year you type to the US NHTSA database.'),
    para('GitHub Pages, which serves the app, logs ordinary web requests such as your IP address.'),
    para('To erase everything: Clear scan history, then Remove key. Deleting the home screen icon also removes its data.'));
}
function openAbout() {
  show('About and credits', button('‹ Settings', openSettings),
    el('h3', {}, 'WAINK IT'),
    para('An unofficial fan-made concept. Not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.'),
    para('It uses original artwork, sounds and interface. It cannot detect locks, alarms, trackers, ownership or theft risk, and it never tries to.'),
    para('Recognition: Google Gemini API (with your key). Vehicle model list: NHTSA vPIC. Results are visual estimates and can be wrong.', 'dim'));
}

/* ---------- wiring ---------- */
function updateHint() {
  $('#hint').textContent = settings.tapToScan ? 'Tap to scan' : 'Press and hold to scan';
  scanBtn.setAttribute('aria-label', settings.tapToScan ? 'Scan' : 'Scan. Press and hold.');
}
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
const open = { collection: openCollection, search: () => openSearch(), settings: openSettings };
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { cancelScan(); open[b.dataset.open](); });
$('#close').onclick = () => sheet.close();
sheet.addEventListener('close', () => { if (!job) unfreeze(); ready(); });
$('#enable').onclick = startCamera;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { job?.abort(); release(); stopCamera(); }
  else if (!stillImage) startCamera();
});
addEventListener('online', ready);
addEventListener('offline', ready);

updateBadge();
updateHint();
startCamera();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
