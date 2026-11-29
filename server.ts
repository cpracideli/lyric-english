/**
 * Servidor de produção (Bun): entrega o build estático (dist/) e a rota /api/videos,
 * que busca candidatos de vídeo no YouTube sem chave de API (lê o ytInitialData da página
 * de resultados) e descarta os que o oEmbed diz não estarem disponíveis para incorporação.
 */
const DIST = new URL('./dist/', import.meta.url).pathname;
const PORT = Number(process.env.PORT || 80);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const cache = new Map<string, { at: number; items: Video[] }>();
const TTL = 12 * 3600 * 1000;

type Video = { id: string; title: string; channel: string; len: string };

async function searchYouTube(q: string): Promise<Video[]> {
  const r = await fetch('https://www.youtube.com/results?hl=en&gl=US&search_query=' + encodeURIComponent(q), {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
  });
  const html = await r.text();
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return [];
  const out: Video[] = [];
  const walk = (o: any) => {
    if (!o || typeof o !== 'object' || out.length >= 12) return;
    const v = o.videoRenderer;
    if (v?.videoId) {
      out.push({ id: v.videoId, title: (v.title?.runs || []).map((x: any) => x.text).join(''), channel: v.ownerText?.runs?.[0]?.text || '', len: v.lengthText?.simpleText || '' });
      return;
    }
    for (const k in o) walk(o[k]);
  };
  walk(JSON.parse(m[1]));
  return out;
}

// oEmbed responde 401/403/404 para vídeos sem incorporação permitida, privados ou removidos
async function embeddable(id: string) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { signal: AbortSignal.timeout(4000) });
    return r.ok;
  } catch { return true; } // na dúvida, deixa o player decidir
}

// mantém a ordem do YouTube (oficial costuma vir primeiro) e empurra covers/ao vivo/remix para o fim
function rank(v: Video, q: string) {
  const t = v.title.toLowerCase();
  let s = 0;
  if (/live|ao vivo|cover|karaoke|reaction|tutorial|instrumental|8d|slowed|sped up|remix|nightcore/.test(t) && !/live/.test(q.toLowerCase())) s += 3;
  return s;
}

async function videos(q: string) {
  const key = q.toLowerCase().trim();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.items;
  const found = await searchYouTube(q);
  const checked = await Promise.all(found.slice(0, 10).map(async (v) => ((await embeddable(v.id)) ? v : null)));
  const items = (checked.filter(Boolean) as Video[]).map((v, i) => ({ v, i })).sort((a, b) => rank(a.v, q) - rank(b.v, q) || a.i - b.i).map((x) => x.v).slice(0, 8);
  cache.set(key, { at: Date.now(), items });
  return items;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } });

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/api/videos') {
      const q = (url.searchParams.get('q') || '').slice(0, 200);
      if (!q.trim()) return json({ items: [] }, 400);
      try { return json({ items: await videos(q) }); } catch (e) { return json({ items: [], error: String(e) }, 502); }
    }
    if (url.pathname === '/healthz') return new Response('ok');
    // arquivos estáticos; fallback para index.html
    let path = decodeURIComponent(url.pathname);
    if (path.includes('..')) return new Response('Bad Request', { status: 400 });
    if (path.endsWith('/')) path += 'index.html';
    let file = Bun.file(DIST + path.replace(/^\//, ''));
    if (!(await file.exists())) file = Bun.file(DIST + 'index.html');
    const immutable = path.startsWith('/assets/');
    return new Response(file, { headers: { 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache' } });
  },
});
console.log(`LyricEnglish em http://0.0.0.0:${PORT}`);
