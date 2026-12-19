// Data store. Local (IndexedDB on this phone) until family sync is connected,
// then Firestore under families/{code}/{collection}.

const DB_NAME = "yatra-local";
const COLS = ["journal", "expenses", "packing", "contacts", "members", "picks", "checkins", "locs"];

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 4);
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

// ---------- No-setup family sync ----------
// Every phone keeps the full data in IndexedDB. Changes are end-to-end encrypted (AES-GCM, key only in the
// family's invite link) and passed between phones through a free public relay (ntfy.sh, no account).
// The relay only ever sees scrambled text and keeps it for 12 hours, so each phone also re-sends its whole
// copy every few hours. Rows carry _t (time) and _by (device); newest wins; deletes are kept as markers.
const RELAY = () => localStorage.getItem("relay") || "https://ntfy.sh";
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}
const CAN_ZIP = typeof CompressionStream === "function" && typeof DecompressionStream === "function";
export function newFamilySecret() { return b64u(crypto.getRandomValues(new Uint8Array(18))); }

const MAX_BODY = 3800;            // ntfy.sh turns bodies over 4,096 bytes into attachments
const SNAP_EVERY = 5 * 3600e3;    // re-send my whole copy at most every 5 h (relay keeps 12 h)
const DAY_CAP = 140;              // ntfy.sh allows 250 a day per connection; the native app may use up to 90 in the background
const LOC_CAP = 80;               // of which locations may use this many

class SyncStore extends LocalStore {
  constructor(secret, device) {
    super();
    this.kind = "cloud"; this.via = "relay"; this.secret = secret; this.device = device;
    this.out = []; this.outT = null; this.seen = new Set(JSON.parse(localStorage.getItem("syncSeen") || "[]"));
    this.status = "connecting"; this.onStatus = null; this.lastMsg = +localStorage.getItem("syncLast") || 0;
    this.ready = this._init();
  }
  async _init() {
    const raw = unb64u(this.secret);
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array([...new TextEncoder().encode("dy27-topic:"), ...raw])));
    this.topic = "dy27" + [...h.slice(0, 12)].map(b => b.toString(16).padStart(2, "0")).join("");
    this.key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", raw), "AES-GCM", false, ["encrypt", "decrypt"]);
    this._listen();
    window.addEventListener("online", () => { this._flush(); this._listen(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { this._listen(); this._flush(); this._maybeSnap(); } });
    setTimeout(() => this._maybeSnap(), 4000);
  }
  _setStatus(s) { if (this.status !== s) { this.status = s; this.onStatus && this.onStatus(s); } }
  async _all(col) { return (await super._all(col)).filter(r => !r._del); }
  async _raw(col) { return super._all(col); }
  async _put(col, row) {
    const db = await this.dbp;
    await new Promise((res, rej) => { const tx = db.transaction(col, "readwrite"); tx.objectStore(col).put(row); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  }
  async _get(col, id) {
    const db = await this.dbp;
    return new Promise((res, rej) => { const q = db.transaction(col).objectStore(col).get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  }
  async set(col, id, data) { const row = { ...data, id, _t: Date.now(), _by: this.device }; await this._put(col, row); this._emit(col); this._send(col, row); }
  async remove(col, id) { const row = { id, _del: 1, _t: Date.now(), _by: this.device }; await this._put(col, row); this._emit(col); this._send(col, row); }
  // Newest change wins; ties broken by device id so every phone picks the same row.
  async _apply(col, row) {
    if (!COLS.includes(col) || !row || !row.id) return false;
    const cur = await this._get(col, row.id);
    const newer = !cur || (row._t || 0) > (cur._t || 0) || ((row._t || 0) === (cur._t || 0) && String(row._by || "") > String(cur._by || ""));
    if (!newer || (cur && JSON.stringify(cur) === JSON.stringify(row))) return false;
    await this._put(col, row); return true;
  }
  // ---- sending ----
  _count(kind) {
    const d = new Date().toDateString(), c = JSON.parse(localStorage.getItem("syncCount") || "{}");
    if (c.d !== d) { c.d = d; c.all = 0; c.loc = 0; }
    return { c, ok: c.all < DAY_CAP && (kind !== "loc" || c.loc < LOC_CAP), bump: () => { c.all++; if (kind === "loc") c.loc++; localStorage.setItem("syncCount", JSON.stringify(c)); } };
  }
  _send(col, row) {
    if (col === "locs") { // locations: only the latest one matters, never queued for later
      const k = this._count("loc"); if (!k.ok) return;
      this._post({ k: "op", ops: [[col, row]] }, true).then(ok => ok && k.bump());
      return;
    }
    this.out = this.out.filter(([c, r]) => !(c === col && r.id === row.id)); this.out.push([col, row]);
    this._saveQ(); clearTimeout(this.outT); this.outT = setTimeout(() => this._flush(), 1200); // batch quick taps into one message
  }
  _saveQ() { localStorage.setItem("syncQ", JSON.stringify(this.out)); }
  async _flush() {
    if (this.flushing) return; this.flushing = true;
    try {
      if (!this.out.length) this.out = JSON.parse(localStorage.getItem("syncQ") || "[]");
      while (this.out.length) {
        const batch = await this._pack(this.out, "op");
        const k = this._count("op"); if (!k.ok) break;
        if (!(await this._post(batch.msg))) break;
        k.bump(); this.out = this.out.slice(batch.n); this._saveQ();
      }
    } finally { this.flushing = false; }
    this.pending = this.out.length; this.onStatus && this.onStatus(this.status);
  }
  // Fit as many rows as possible into one relay message.
  async _pack(rows, k, extra) {
    let n = rows.length, body;
    for (;;) {
      const msg = { k, ops: rows.slice(0, n), ...(extra || {}) };
      body = await this._seal(msg);
      if (body.length <= MAX_BODY || n === 1) return { msg, n, body };
      n = Math.max(1, Math.floor(n * MAX_BODY / body.length * 0.9));
    }
  }
  async _seal(msg) {
    let bytes = new TextEncoder().encode(JSON.stringify({ ...msg, d: this.device, v: 1 }));
    let z = 0; if (CAN_ZIP) { bytes = await pipe(bytes, new CompressionStream("deflate-raw")); z = 1; }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.key, bytes));
    return "y" + z + b64u(new Uint8Array([...iv, ...ct]));
  }
  async _open(body) {
    if (typeof body !== "string" || body[0] !== "y") return null;
    const all = unb64u(body.slice(2));
    let bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, this.key, all.slice(12)));
    if (body[1] === "1") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async _post(msg, live) {
    try {
      const body = typeof msg === "string" ? msg : await this._seal(msg);
      const r = await fetch(RELAY() + "/" + this.topic, { method: "POST", body });
      if (r.ok) return true;
      if (r.status === 429) this._setStatus("busy");
      return false;
    } catch (e) { if (!live) this._setStatus("offline"); return false; }
  }
  // ---- whole copy ("snapshot") ----
  async snapshot(force) {
    const rows = [];
    for (const c of COLS) for (const r of await this._raw(c)) {
      if (c === "locs" && Date.now() - (r.at || 0) > 3 * 3600e3) continue; // old positions are useless
      rows.push([c, r]);
    }
    if (!rows.length) return 0;
    let i = 0, sent = 0;
    while (i < rows.length) {
      const k = this._count("snap"); if (!k.ok) break;
      const p = await this._pack(rows.slice(i), "snap");
      if (!(await this._post(p.body))) break;
      k.bump(); sent++; i += p.n;
    }
    if (i >= rows.length) localStorage.setItem("syncSnap", String(Date.now()));
    return sent;
  }
  _maybeSnap() {
    if (document.hidden) return;
    if (Date.now() - (+localStorage.getItem("syncSnap") || 0) > SNAP_EVERY) this.snapshot();
  }
  hello() { return this._post({ k: "hello" }); }
  // ---- receiving ----
  _listen() {
    if (this.es && this.es.readyState !== 2) return;
    const since = this.lastMsg ? Math.max(0, this.lastMsg - 120) : "12h";
    try { this.es = new EventSource(`${RELAY()}/${this.topic}/sse?since=${since}`); }
    catch (e) { this._setStatus("offline"); return; }
    this.es.addEventListener("open", () => { this._setStatus("live"); this.retry = 0; });
    this.es.onmessage = e => this._onEvent(e.data);
    this.es.onerror = () => {
      if (this.es.readyState === 2) { // closed for good: retry with back-off
        this._setStatus(navigator.onLine === false ? "offline" : "connecting");
        clearTimeout(this.retryT); this.retry = Math.min((this.retry || 0) + 1, 6);
        this.retryT = setTimeout(() => this._listen(), 1000 * 2 ** this.retry);
      } else this._setStatus("connecting");
    };
  }
  async _onEvent(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (m.event && m.event !== "message") return;
    this._setStatus("live");
    if (this.seen.has(m.id)) return;
    this.seen.add(m.id); if (this.seen.size > 600) this.seen = new Set([...this.seen].slice(-400));
    localStorage.setItem("syncSeen", JSON.stringify([...this.seen].slice(-400)));
    if (m.time > this.lastMsg) { this.lastMsg = m.time; localStorage.setItem("syncLast", String(m.time)); }
    let msg; try { msg = await this._open(m.message); } catch (e) { return; } // not ours / wrong key
    if (!msg || msg.d === this.device) return;
    if (msg.k === "hello") { // a phone just joined: one of us sends it everything
      clearTimeout(this.helloT); this.helloT = setTimeout(() => this.snapshot(true), 1500 + Math.random() * 6000);
      return;
    }
    if (msg.k === "snap") clearTimeout(this.helloT); // someone else already answered
    const changed = new Set();
    for (const [c, r] of msg.ops || []) if (await this._apply(c, r)) changed.add(c);
    changed.forEach(c => this._emit(c));
  }
}

export function openRelay(secret, device) { return new SyncStore(secret, device); }
