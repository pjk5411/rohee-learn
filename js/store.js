/* 저장: 모든 기록은 이 기기 안에만 있어요.
   - 설정·진도·증거: localStorage (작은 글자 데이터)
   - 목소리 녹음: IndexedDB (큰 파일)
   공개 저장소에는 아이 이름이나 기록이 들어가지 않아요. 이름은 부모 화면에서 기기에만 저장해요. */
'use strict';
const KEY = 'gungeum.v1';
const PROFILE_COLORS = ['#e8577a', '#3b8fe0', '#2fa36b', '#7a5ac8'];

function freshData() {
  return { stars: 0, evidence: [], mastery: {}, runs: [], questions: [], lastActive: 0 };
}
function freshState() {
  return {
    v: 1,
    profiles: [],              // { id, name, color }
    active: null,
    set: { voice: true, sfx: true, newPerDay: 1 },
    data: {},                  // profileId -> freshData()
  };
}

const Store = {
  S: null,
  load() {
    try { this.S = JSON.parse(localStorage.getItem(KEY)) || freshState(); } catch (e) { this.S = freshState(); }
    const base = freshState();
    this.S = Object.assign(base, this.S);
    this.S.set = Object.assign(freshState().set, this.S.set);
    for (const p of this.S.profiles) this.S.data[p.id] = Object.assign(freshData(), this.S.data[p.id]);
    Voice.on = this.S.set.voice; Sfx.on = this.S.set.sfx;
    return this.S;
  },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { toast('저장 공간이 부족해요. 부모 화면에서 오래된 녹음을 지워 주세요.', 4000); }
  },
  get profile() { return this.S.profiles.find(p => p.id === this.S.active) || null; },
  get d() { return this.profile ? this.S.data[this.profile.id] : null; },
  addProfile(name) {
    const id = 'p' + Date.now().toString(36);
    const color = PROFILE_COLORS[this.S.profiles.length % PROFILE_COLORS.length];
    this.S.profiles.push({ id, name: name.trim().slice(0, 12), color });
    this.S.data[id] = freshData();
    this.save(); return id;
  },
  removeProfile(id) {
    this.S.profiles = this.S.profiles.filter(p => p.id !== id);
    const runs = (this.S.data[id] || {}).evidence || [];
    runs.filter(e => e.audio).forEach(e => Audio_.del(e.audio));
    delete this.S.data[id];
    if (this.S.active === id) this.S.active = null;
    this.save();
  },
};

/* ---------- 녹음 보관 (IndexedDB) ---------- */
const Audio_ = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('gungeum-audio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('clips');
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async put(blob) {
    const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const db = await this.open();
    await new Promise((res, rej) => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    return id;
  },
  async get(id) {
    const db = await this.open();
    return new Promise((res, rej) => { const r = db.transaction('clips').objectStore('clips').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); });
  },
  async del(id) {
    try { const db = await this.open(); db.transaction('clips', 'readwrite').objectStore('clips').delete(id); } catch (e) { }
  },
};
