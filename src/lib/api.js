export async function lrcSearch(q) {
  const r = await fetch('https://lrclib.net/api/search?q=' + encodeURIComponent(q));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (await r.json()).filter((x) => x.syncedLyrics);
}
export async function lrcGet(id) { const r = await fetch('https://lrclib.net/api/get/' + id); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
export async function translate(text) {
  const j = await (await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=en|pt-BR')).json();
  const t = j?.responseData?.translatedText; if (!t) throw new Error('sem tradução'); return t;
}
/* Candidatos de vídeo (busca no servidor do app, sem chave): [{id,title,channel,len}] */
export async function videoCandidates(q) {
  try { const r = await fetch('/api/videos?q=' + encodeURIComponent(q)); if (!r.ok) return []; return (await r.json()).items || []; } catch { return []; }
}
