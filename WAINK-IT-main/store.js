// Local persistence: scans in IndexedDB, preferences in localStorage.
const DEFAULTS = { haptics: true, sound: true, tapToScan: false, location: false, consent: false, apiKey: '', model: '', layout: 'grid' };

export const settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(localStorage.getItem('waink-settings')) || {}); } catch {}

export function saveSettings(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem('waink-settings', JSON.stringify(settings)); } catch {}
}

let dbPromise;
function db() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('waink', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('scans', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

async function run(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('scans', mode);
    const req = fn(tx.objectStore('scans'));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const scans = {
  all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  get: id => run('readonly', s => s.get(id)),
  put: record => run('readwrite', s => s.put(record)),
  remove: id => run('readwrite', s => s.delete(id)),
  clear: () => run('readwrite', s => s.clear()),
};
