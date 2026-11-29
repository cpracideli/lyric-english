export const GRADS = ['linear-gradient(135deg,#FF6B5A,#7C5CFF)', 'linear-gradient(135deg,#06b6d4,#3b82f6)', 'linear-gradient(135deg,#f59e0b,#ef4444)', 'linear-gradient(135deg,#10b981,#06b6d4)', 'linear-gradient(135deg,#6366f1,#a855f7)', 'linear-gradient(135deg,#f43f5e,#f97316)'];
export const STOP = new Set("the and you your for are but not was with that this have from they what when where all can will just like its it's i'm don't can't our out who how get got one too now".split(' '));
export const PRESETS = [
  { title: 'Yellow', artist: 'Coldplay', ytId: 'yKNxeF4KMsY' },
  { title: 'Someone Like You', artist: 'Adele', ytId: 'hLQl3WQQoQ0' },
  { title: 'Perfect', artist: 'Ed Sheeran', ytId: '2Vv-BfVoq4g' },
  { title: 'Believer', artist: 'Imagine Dragons', ytId: '7wtfhZwyrcc' },
  { title: 'Let It Be', artist: 'The Beatles', ytId: 'QDYfEBY9NM4' },
];
export const DIFFS = [[0.15, 'Fácil'], [0.3, 'Médio'], [0.5, 'Difícil']];
export const keyOf = (t) => (t.artist + '|' + t.title).toLowerCase().trim();
export const gradFor = (s) => GRADS[[...(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % GRADS.length];
export const initials = (t) => ((t.title || '')[0] || 'L').toUpperCase();
export const ymd = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const ago = (ms) => { const s = (Date.now() - ms) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min'; if (s < 86400) return Math.round(s / 3600) + ' h'; return Math.round(s / 86400) + ' d'; };
export const fmt = (x) => { x = Math.max(0, Math.floor(x || 0)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
export const pctClass = (p) => (p >= 80 ? 'good' : p >= 50 ? 'mid' : 'bad');
export function extractYtId(s) { s = (s || '').trim(); if (/^[\w-]{11}$/.test(s)) return s; const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; }
