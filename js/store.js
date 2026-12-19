// Data store. Local (IndexedDB on this phone) until family sync is connected,
// then Firestore under families/{code}/{collection}.

const DB_NAME = "yatra-local";
const COLS = ["journal", "expenses", "packing", "contacts", "members", "picks", "checkins"];

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 3);
    r.onupgradeneeded = () => { COLS.forEach(c => { if (!r.result.objectStoreNames.contains(c)) r.result.createObjectStore(c, { keyPath: "id" }); }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

class LocalStore {
  constructor() { this.kind = "local"; this.subs = {}; this.dbp = idb(); }
  async _all(col) {
    const db = await this.dbp;
    return new Promise((res, rej) => {
      const q = db.transaction(col).objectStore(col).getAll();
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
  }
  async _emit(col) { const rows = await this._all(col); (this.subs[col] || []).forEach(cb => cb(rows)); }
  subscribe(col, cb) {
    (this.subs[col] = this.subs[col] || []).push(cb);
    this._all(col).then(cb);
    return () => { this.subs[col] = this.subs[col].filter(x => x !== cb); };
  }
  async set(col, id, data) {
    const db = await this.dbp;
    await new Promise((res, rej) => {
      const tx = db.transaction(col, "readwrite");
      tx.objectStore(col).put({ ...data, id });
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    this._emit(col);
  }
  async remove(col, id) {
    const db = await this.dbp;
    await new Promise((res, rej) => {
      const tx = db.transaction(col, "readwrite");
      tx.objectStore(col).delete(id);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    this._emit(col);
  }
  async dumpAll() { const out = {}; for (const c of COLS) out[c] = await this._all(c); return out; }
}

const FB = "https://www.gstatic.com/firebasejs/10.12.2/";

class CloudStore {
  constructor(fs, db, code, uid) { this.kind = "cloud"; this.fs = fs; this.db = db; this.code = code; this.uid = uid; }
  _col(col) { return this.fs.collection(this.db, "families", this.code, col); }
  subscribe(col, cb) {
    return this.fs.onSnapshot(this._col(col), snap => {
      cb(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, err => { console.warn("sync error", col, err); });
  }
  set(col, id, data) { return this.fs.setDoc(this.fs.doc(this._col(col), id), data); }
  remove(col, id) { return this.fs.deleteDoc(this.fs.doc(this._col(col), id)); }
}

export async function openCloud(config, code) {
  const app = await import(FB + "firebase-app.js");
  const auth = await import(FB + "firebase-auth.js");
  const fs = await import(FB + "firebase-firestore.js");
  const fapp = app.getApps().length ? app.getApp() : app.initializeApp(config);
  const a = auth.getAuth(fapp);
  const cred = a.currentUser ? { user: a.currentUser } : await auth.signInAnonymously(a);
  let db;
  try {
    db = fs.initializeFirestore(fapp, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentSingleTabManager() }) });
  } catch (e) {
    db = fs.getFirestore(fapp);
  }
  return new CloudStore(fs, db, code, cred.user.uid);
}

export const local = new LocalStore();

// Parse whatever the user pastes from the Firebase console: either JSON or the JS snippet.
export function parseConfig(text) {
  if (!text) return null;
  const t = text.trim();
  try { const j = JSON.parse(t); if (j.apiKey && j.projectId) return j; } catch (e) { /* not JSON */ }
  const out = {};
  const re = /(\w+)\s*:\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(t))) out[m[1]] = m[2];
  return out.apiKey && out.projectId ? out : null;
}
