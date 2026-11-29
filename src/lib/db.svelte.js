/* Persistência em localStorage — mesma chave e formato da versão anterior (lyricenglish.v2),
   então favoritas, histórico, sessões, dias e palavras são mantidos sem migração destrutiva. */
import { keyOf, ymd } from './util.js';

const KEY = 'lyricenglish.v2';
const PREF_KEY = 'lyricenglish.prefs';
const blank = () => ({ favs: [], songs: {}, sessions: [], days: [], words: {} });

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    const d = Object.assign(blank(), raw || {});
    // normaliza registros antigos (campos novos opcionais)
    for (const k in d.songs) d.songs[k].badIds = d.songs[k].badIds || [];
    return d;
  } catch { return blank(); }
}

export const db = $state(load());
export const prefs = $state((() => { try { return Object.assign({ pausePhrase: true }, JSON.parse(localStorage.getItem(PREF_KEY)) || {}); } catch { return { pausePhrase: true }; } })());

export function save() { try { localStorage.setItem(KEY, JSON.stringify($state.snapshot(db))); } catch {} }
export function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify($state.snapshot(prefs))); } catch {} }
export function reset() { const b = blank(); for (const k of Object.keys(db)) delete db[k]; Object.assign(db, b); save(); }

export function markDay() { const t = ymd(); if (!db.days.includes(t)) { db.days.push(t); db.days = db.days.slice(-400); } }
export function streak() {
  const set = new Set(db.days); let n = 0; const d = new Date();
  if (!set.has(ymd())) d.setDate(d.getDate() - 1); // ainda vale se praticou ontem
  for (;;) { if (!set.has(ymd(d))) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const isFav = (t) => !!t && db.favs.some((f) => keyOf(f) === keyOf(t));
export function songRec(t) {
  const k = keyOf(t);
  if (!db.songs[k]) db.songs[k] = { title: t.title, artist: t.artist, ytId: t.ytId || '', lrcId: t.lrcId || null, plays: 0, lastAt: 0, best: null, sessions: 0, ok: 0, err: 0, badIds: [] };
  const r = db.songs[k]; if (t.ytId) r.ytId = t.ytId; if (t.lrcId) r.lrcId = t.lrcId; if (!r.badIds) r.badIds = [];
  return r;
}
export function wordStat(w, ok) { const s = (db.words[w] = db.words[w] || { ok: 0, err: 0, last: 0 }); ok ? s.ok++ : s.err++; s.last = Date.now(); }
