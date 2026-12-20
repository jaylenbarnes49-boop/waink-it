// Recognition providers. Each returns a RecognitionResult (SPEC.md section 8.1).
// The UI only calls recognize(); swap vendors here.
import { settings } from './store.js';

export const ATTEMPT_MS = 30000;
const API = 'https://generativelanguage.googleapis.com/v1beta';
const LEVELS = ['high', 'medium', 'low', 'unknown'];

const SAMPLES = {
  vehicle: [
    { identification: { make: 'Mazda', model: 'MX-5 Miata', yearRange: [2016, 2023], vehicleType: 'Roadster', bodyStyle: 'Convertible' }, confidence: { level: 'high' } },
    { identification: { make: 'Ford', model: 'F-150', yearRange: [2015, 2020], vehicleType: 'Pickup', bodyStyle: 'Crew cab' }, confidence: { level: 'medium' } },
    { identification: { vehicleType: 'Sedan' }, confidence: { level: 'low' } },
  ],
  place: [
    { identification: { placeName: 'Sample Mural', placeType: 'Public art' }, description: 'A made-up mural used to show how a place card looks.', confidence: { level: 'high' } },
    { identification: { placeName: 'Sample Clock Tower', placeType: 'Architecture' }, description: 'A made-up tower used to show a possible match.', confidence: { level: 'medium' } },
  ],
};
let demoCount = 0;

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason); }, { once: true });
});

async function demo(mode, signal) {
  await wait(1400, signal);
  const list = SAMPLES[mode];
  const sample = structuredClone(list[demoCount++ % list.length]);
  sample.confidence.explanation = 'Sample data. Your image was not analyzed.';
  return { category: mode, ...sample, source: { provider: 'demo', label: 'Demo sample (not a real identification)' } };
}

const PROMPTS = {
  vehicle: `Identify the main vehicle in this photo using only what is visible.
Reply with JSON: {"found":boolean,"make":string,"model":string,"yearStart":number,"yearEnd":number,"vehicleType":string,"bodyStyle":string,"confidence":"high"|"medium"|"low"|"unknown","explanation":string}
"found" is false if there is no vehicle. Give the year span of the visible generation. Leave a field as "" or 0 rather than guessing.
Use "high" only if badges or unmistakable design features settle it. "explanation" is one short sentence about the visual clues.
Never read or mention license plates, people, ownership, locks, alarms, trackers, security or theft.`,
  place: `Identify the landmark, artwork, building or natural feature in this photo.
Reply with JSON: {"found":boolean,"refused":boolean,"placeName":string,"placeType":"landmark"|"public art"|"architecture"|"nature"|"other","description":string,"confidence":"high"|"medium"|"low"|"unknown","explanation":string}
Set "refused" true and leave the rest empty if the subject is mainly a person, a private home, or a sensitive site.
"found" is false if there is nothing notable. Never invent a name. "description" is at most two sentences.
Never identify people or read license plates.`,
};

const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const year = v => (Number.isInteger(v) && v > 1885 && v < 2100 ? v : 0);

export function normalize(mode, raw) {
  const level = LEVELS.includes(raw?.confidence) ? raw.confidence : 'unknown';
  const out = { category: mode, identification: {}, confidence: { level, explanation: text(raw?.explanation, 240) } };
  const id = out.identification;
  if (!raw?.found || raw.refused) {
    out.category = 'unknown';
    out.confidence.level = 'unknown';
    out.refused = !!raw?.refused;
    return out;
  }
  if (mode === 'vehicle') {
    Object.assign(id, { make: text(raw.make), model: text(raw.model), vehicleType: text(raw.vehicleType), bodyStyle: text(raw.bodyStyle) });
    const a = year(raw.yearStart), b = year(raw.yearEnd);
    if (a && b && b > a) id.yearRange = [a, b];
    else if (a || b) id.year = a || b;
  } else {
    Object.assign(id, { placeName: text(raw.placeName), placeType: text(raw.placeType) });
    out.description = text(raw.description, 400);
  }
  return out;
}

async function request(path, options) {
  const res = await fetch(`${API}/${path}`, { ...options, headers: { 'x-goog-api-key': settings.apiKey, 'content-type': 'application/json' } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// Google renames and retires models often, so ask which Flash models exist.
let models;
async function candidates(signal) {
  if (settings.model) return [settings.model];
  if (!models) {
    const data = await request('models?pageSize=200', { signal });
    const rank = m => parseFloat(m.split('-')[1]) + (m.endsWith('lite') ? 100 : 0);
    models = data.models
      .filter(m => m.supportedGenerationMethods?.includes('generateContent'))
      .map(m => m.name.replace('models/', ''))
      .filter(m => /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(m))
      .sort((a, b) => rank(b) - rank(a));
  }
  return models.slice(0, 4);
}

// One model gets a limited time, so a stalled one does not use up the whole scan.
async function attempt(path, options, signal, ms) {
  const own = new AbortController();
  let timedOut = false;
  const stop = () => own.abort();
  const timer = setTimeout(() => { timedOut = true; own.abort(); }, ms);
  signal.addEventListener('abort', stop, { once: true });
  try {
    signal.throwIfAborted();
    return await request(path, { ...options, signal: own.signal });
  } catch (err) {
    if (timedOut) throw Object.assign(new Error('no reply in time'), { name: 'TimeoutError' });
    throw err;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}

async function gemini(mode, image, coords, signal, onModel) {
  let prompt = PROMPTS[mode];
  if (coords && mode === 'place') prompt += `\nThe photo was taken near latitude ${coords.lat}, longitude ${coords.lon}.`;
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: image.split(',')[1] } }] }],
    generationConfig: { responseMimeType: 'application/json' },
  });
  let lastError = new Error('No compatible model found');
  const tried = [];
  for (const model of await candidates(signal)) {
    try {
      onModel?.(model);
      const data = await attempt(`models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', body }, signal, settings.model ? ATTEMPT_MS * 2 : ATTEMPT_MS);
      const reply = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') || '';
      let raw = JSON.parse(reply.replace(/^```(json)?|```$/g, '').trim());
      if (Array.isArray(raw)) raw = raw[0];
      return { ...normalize(mode, raw), source: { provider: 'gemini', label: `Visual estimate (Google ${model})`, retrievedAt: new Date().toISOString() } };
    } catch (err) {
      // Retry another model only when this one is unavailable or out of quota.
      tried.push(`${model}: ${err.status || err.message}`);
      lastError = err;
      if (err.name !== 'TimeoutError' && ![403, 404, 429, 500, 503].includes(err.status)) break;
    }
  }
  lastError.tried = tried.join('; ');
  throw lastError;
}

export const isDemo = () => !settings.apiKey;

export function recognize({ mode, image, coords, signal, onModel }) {
  return isDemo() ? demo(mode, signal) : gemini(mode, image, coords, signal, onModel);
}
