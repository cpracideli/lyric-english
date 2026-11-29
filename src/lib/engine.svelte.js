/* Estado e lógica do app: navegação, player do YouTube, letra/lacunas, pausa por frase,
   seguir a letra, teclado (visualViewport) e sessões. Os componentes só leem este estado. */
import { tick } from 'svelte';
import { db, prefs, save, savePrefs, markDay, songRec, wordStat, isFav } from './db.svelte.js';
import { keyOf, STOP, DIFFS, extractYtId } from './util.js';
import { lrcSearch, lrcGet, translate as apiTranslate, videoCandidates } from './api.js';

const qs = (s) => document.querySelector(s);
const BLOCKED = [2, 5, 100, 101, 150, 153]; // erros do IFrame API em que vale tentar outro vídeo

class Engine {
  /* navegação / UI */
  tab = $state('home');
  toastMsg = $state(''); toastErr = $state(false); toastOn = $state(false);
  /* música atual */
  cur = $state(null);
  lyricsState = $state('empty'); // empty | loading | ready | missing
  lines = $state([]); // {t, text, tokens:[{w}|{gap,...}], pt, trBusy}
  idx = $state(-1);
  mode = $state('follow');
  ratio = $state(0.15);
  loop = $state(false);
  rate = $state(1);
  sess = $state(null);
  endInfo = $state(null);
  waitLine = $state(-1);
  allowLine = -1;
  autoPausing = false;
  /* player */
  player = null;
  playerReady = false;
  pendingVideo = null;
  isPlaying = $state(false);
  time = $state(0);
  duration = $state(0);
  videoStatus = $state(''); // texto sobre o vídeo (buscando/tentando outro)
  showYtBox = $state(false);
  candidates = []; // fila de vídeos alternativos da música atual
  triedQueries = 0;
  currentVid = '';
  /* rolagem / teclado */
  follow = $state(true);
  kbOpen = $state(false);
  playerVisible = $state(true);
  toastT = 0; scrollT = 0;
  playToken = 0;

  get favCur() { return isFav(this.cur); }
  get diffLabel() { return (DIFFS.find((d) => d[0] === this.ratio) || DIFFS[0])[1]; }
  get miniShow() { return this.tab === 'play' && !!this.cur && (this.kbOpen || !this.playerVisible); }

  toast(msg, err = false) { this.toastMsg = msg; this.toastErr = err; this.toastOn = true; clearTimeout(this.toastT); this.toastT = setTimeout(() => (this.toastOn = false), 2600); }

  go(name) { this.tab = name; window.scrollTo({ top: 0 }); }

  /* ---------------- favoritos ---------------- */
  toggleFav(t) {
    if (!t) return;
    if (isFav(t)) { db.favs = db.favs.filter((f) => keyOf(f) !== keyOf(t)); this.toast('Removida das favoritas'); }
    else { db.favs.unshift({ title: t.title, artist: t.artist, ytId: t.ytId || songRec(t).ytId || '', lrcId: t.lrcId || null }); this.toast('Adicionada às favoritas'); }
    save();
  }

  /* ---------------- YouTube ---------------- */
  initYT(el) {
    const create = () => {
      this.player = new YT.Player(el, {
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
        events: {
          onReady: () => { this.playerReady = true; if (this.pendingVideo) { this.player.loadVideoById(this.pendingVideo); this.pendingVideo = null; } },
          onError: (e) => this.onVideoError(e.data),
          onStateChange: (e) => this.onState(e.data),
        },
      });
    };
    if (window.YT?.Player) return create();
    window.onYouTubeIframeAPIReady = create;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => this.toast('Falha ao carregar o YouTube. Verifique a conexão.', true);
    document.head.appendChild(s);
  }
  onState(st) {
    if (st === 1) {
      this.setPlaying(true); this.videoStatus = '';
      if (this.waitLine >= 0 && !this.autoPausing) { this.allowLine = this.waitLine; this.setWaiting(-1); }
      if (this.cur && this.currentVid) { // vídeo funcionou: guarda para as próximas vezes
        const r = songRec(this.cur);
        if (r.ytId !== this.currentVid) { r.ytId = this.currentVid; db.favs.forEach((f) => { if (keyOf(f) === keyOf(this.cur)) f.ytId = this.currentVid; }); }
        markDay(); save();
      }
    } else if (st === 2 || st === 0) this.setPlaying(false);
  }
  setPlaying(v) { this.isPlaying = v; }
  loadVideo(id) {
    this.currentVid = id; this.videoStatus = '';
    if (this.player && this.playerReady) this.player.loadVideoById(id); else this.pendingVideo = id;
  }
  stopVideo() { this.pendingVideo = null; this.currentVid = ''; try { this.player?.stopVideo?.(); } catch {} this.setPlaying(false); }
  /* Vídeo bloqueado para incorporação (101/150/153), removido (100) ou inválido (2/5): tenta o próximo candidato. */
  async onVideoError(code) {
    if (!this.cur) return;
    const token = this.playToken, bad = this.currentVid;
    if (bad) { const r = songRec(this.cur); if (!r.badIds.includes(bad)) r.badIds.push(bad); if (r.ytId === bad) r.ytId = ''; save(); }
    if (!BLOCKED.includes(code)) { this.toast('Não foi possível carregar o vídeo (' + code + ').', true); this.showYtBox = true; return; }
    this.videoStatus = 'Este vídeo não pode tocar aqui. Procurando outra versão…';
    await this.nextCandidate(token);
  }
  async nextCandidate(token) {
    const rec = songRec(this.cur);
    const queries = [`${this.cur.artist} ${this.cur.title}`, `${this.cur.artist} ${this.cur.title} lyrics`, `${this.cur.artist} ${this.cur.title} audio`];
    for (;;) {
      const next = this.candidates.find((c) => !rec.badIds.includes(c.id) && c.id !== this.currentVid);
      if (next) { this.candidates = this.candidates.filter((c) => c !== next); if (token === this.playToken) this.loadVideo(next.id); return true; }
      if (this.triedQueries >= queries.length) break;
      const list = await videoCandidates(queries[this.triedQueries++]);
      if (token !== this.playToken) return false;
      const seen = new Set(this.candidates.map((c) => c.id));
      this.candidates.push(...list.filter((c) => !seen.has(c.id)));
    }
    if (token !== this.playToken) return false;
    this.videoStatus = ''; this.stopVideo(); this.showYtBox = true;
    this.toast('Não encontrei um vídeo que toque aqui. Cole um link do YouTube.', true);
    return false;
  }
  useLink(url) {
    const id = extractYtId(url); if (!id) return this.toast('Link do YouTube inválido', true);
    const r = songRec(this.cur); r.badIds = r.badIds.filter((x) => x !== id); r.ytId = id; save();
    this.loadVideo(id); this.showYtBox = false; this.toast('Vídeo salvo para esta música');
  }

  /* ---------------- tocar uma música ---------------- */
  resetPlayback() {
    this.setWaiting(-1); this.allowLine = -1; this.idx = -1; this.lines = []; this.sess = null; this.endInfo = null;
    this.loop = false; this.candidates = []; this.triedQueries = 0; this.videoStatus = '';
  }
  async play(t) {
    this.finishSession(false);
    const token = ++this.playToken;
    this.resetPlayback(); this.setFollow(true, false);
    this.cur = { title: t.title, artist: t.artist, ytId: t.ytId || '', lrcId: t.lrcId || null };
    const rec = songRec(this.cur);
    if (rec.ytId && !rec.badIds.includes(rec.ytId)) this.cur.ytId = rec.ytId;
    if (this.cur.ytId && rec.badIds.includes(this.cur.ytId)) this.cur.ytId = '';
    if (!this.cur.lrcId && rec.lrcId) this.cur.lrcId = rec.lrcId;
    rec.plays++; rec.lastAt = Date.now(); markDay(); save();
    this.go('play'); this.lyricsState = 'loading'; this.showYtBox = false;
    if (this.cur.ytId) this.loadVideo(this.cur.ytId);
    else { this.stopVideo(); this.videoStatus = 'Procurando o vídeo…'; this.nextCandidate(token); }
    try {
      let lrc = t._lrc;
      if (!lrc && this.cur.lrcId) lrc = await lrcGet(this.cur.lrcId);
      if (!lrc) { const r = await lrcSearch(this.cur.artist + ' ' + this.cur.title); lrc = r[0]; }
      if (token !== this.playToken) return; // resposta de uma música anterior: ignora
      if (!lrc) throw new Error('sem letra');
      this.cur.lrcId = lrc.id; songRec(this.cur).lrcId = lrc.id; save();
      this.parseLrc(lrc.syncedLyrics); this.renderLyrics();
    } catch { if (token === this.playToken) this.lyricsState = 'missing'; }
  }
  parseLrc(text) {
    const out = [];
    for (const raw of (text || '').split('\n')) {
      const m = raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/); if (!m) continue;
      const s = m[3].trim(); if (s) out.push({ t: +m[1] * 60 + parseFloat(m[2]), text: s, tokens: [], pt: null, trBusy: false });
    }
    this.lines = out; this.idx = -1;
  }
  /* (re)monta a letra; no modo Lacunas sorteia as lacunas */
  renderLyrics() {
    this.endInfo = null; this.waitLine = -1; this.allowLine = -1;
    if (!this.lines.length) { this.lyricsState = this.cur ? 'missing' : 'empty'; return; }
    this.lyricsState = 'ready';
    if (this.mode === 'gap') {
      let total = 0;
      for (const ln of this.lines) {
        ln.tokens = ln.text.split(/(\s+)/).map((w) => {
          const clean = w.replace(/[^A-Za-z']/g, ''); const lw = clean.toLowerCase();
          if (clean.length >= 3 && !STOP.has(lw) && Math.random() < this.ratio) {
            total++; const p = w.indexOf(clean);
            return { gap: true, ans: lw, pre: w.slice(0, p), post: w.slice(p + clean.length), n: clean.length, value: '', status: '', tried: false, done: false };
          }
          return { w };
        });
      }
      this.sess = { ok: 0, err: 0, total, done: false };
    } else {
      for (const ln of this.lines) ln.tokens = [{ w: ln.text }];
      this.sess = null;
    }
  }
  setMode(m) { this.finishSession(false); this.setWaiting(-1); this.mode = m; this.renderLyrics(); }
  cycleDiff() { this.finishSession(false); const k = (DIFFS.findIndex((d) => d[0] === this.ratio) + 1) % DIFFS.length; this.ratio = DIFFS[k][0]; this.renderLyrics(); }
  toggleLoop() { this.loop = !this.loop; this.toast(this.loop ? 'Repetindo a linha atual' : 'Repetição desligada'); }
  cycleSpeed() { this.rate = this.rate === 1 ? 0.75 : this.rate === 0.75 ? 0.5 : 1; if (this.player && this.playerReady) this.player.setPlaybackRate(this.rate); }
  togglePause() {
    prefs.pausePhrase = !prefs.pausePhrase; savePrefs();
    this.toast(prefs.pausePhrase ? 'Vai pausar no fim de cada frase com lacuna' : 'Pausa por frase desligada');
    if (!prefs.pausePhrase && this.waitLine >= 0) { this.setWaiting(-1); this.player?.playVideo(); }
  }
  async translateLine(i) {
    const ln = this.lines[i]; if (!ln || ln.pt || ln.trBusy) return;
    ln.trBusy = true;
    try { ln.pt = await apiTranslate(ln.text); } catch { this.toast('Tradução indisponível agora', true); } finally { ln.trBusy = false; }
  }
  clickLine(i) {
    this.idx = i; this.setFollow(true, false);
    if (this.player && this.playerReady) { this.player.seekTo(this.lines[i].t, true); this.player.playVideo(); }
  }

  /* ---------------- lacunas ---------------- */
  lineGaps(i) { return (this.lines[i]?.tokens || []).filter((t) => t.gap); }
  lineOpen(i) { return this.lineGaps(i).some((g) => !g.done); }
  allGaps() { return this.lines.flatMap((l, li) => l.tokens.map((t, ti) => (t.gap ? { li, ti, g: t } : null)).filter(Boolean)); }
  gapEl(li, ti) { return qs(`.gap[data-li="${li}"][data-ti="${ti}"]`); }
  focusNextGap(li, ti) {
    const all = this.allGaps(); const k = all.findIndex((x) => x.li === li && x.ti === ti);
    const n = all.slice(k + 1).find((x) => !x.g.done); if (n) this.gapEl(n.li, n.ti)?.focus();
  }
  onGapInput(li, ti) {
    const g = this.lines[li].tokens[ti]; if (g.done) return;
    if (g.status === 'bad') g.status = '';
    if (g.value.trim().toLowerCase() === g.ans) {
      g.status = 'ok'; g.done = true; this.sess.ok++;
      if (!g.tried) wordStat(g.ans, true); // acertou depois de errar: erro já registrado
      save();
      // foco síncrono: no iOS, mover o foco dentro do evento de input mantém o teclado aberto
      if (this.waitLine >= 0 && !this.lineOpen(this.waitLine)) this.resumeIfDone();
      else this.focusNextGap(li, ti);
      this.checkEnd();
    }
  }
  async judgeWrong(li, ti) {
    const g = this.lines[li]?.tokens[ti]; if (!g || g.done || !g.value.trim()) return;
    if (g.value.trim().toLowerCase() === g.ans) return;
    g.status = ''; await tick(); g.status = 'bad';
    if (!g.tried) { g.tried = true; this.sess.err++; wordStat(g.ans, false); save(); }
  }
  onGapKey(e, li, ti) {
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); this.replayPhrase(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault(); this.judgeWrong(li, ti); this.focusNextGap(li, ti);
  }
  revealGap(g) { if (g.done) return; g.value = g.ans; g.status = 'rev'; g.done = true; if (!g.tried) { this.sess.err++; wordStat(g.ans, false); } }
  revealAll() {
    let n = 0; for (const { g } of this.allGaps()) { if (!g.done) { this.revealGap(g); n++; } }
    save(); if (n) this.checkEnd(true);
    if (this.waitLine >= 0) this.resumeIfDone();
  }
  revealLine(i) { this.lineGaps(i).forEach((g) => this.revealGap(g)); save(); this.checkEnd(); }
  skipPhrase() {
    if (this.waitLine >= 0) { this.revealLine(this.waitLine); this.resumeIfDone(); }
    else if (this.lines[this.idx + 1] && this.player && this.playerReady) this.player.seekTo(this.lines[this.idx + 1].t, true);
  }
  checkEnd(force) { if (this.sess && !this.sess.done && (force || this.allGaps().every((x) => x.g.done))) this.finishSession(true); }
  finishSession(show) {
    const s = this.sess; if (!s || s.done || !this.cur || this.mode !== 'gap') return;
    if (!(s.ok + s.err)) return;
    s.done = true;
    const pct = s.total ? (100 * Math.max(0, s.total - s.err)) / s.total : 0; // acertos de primeira
    const rec = songRec(this.cur);
    rec.sessions++; rec.ok += s.ok; rec.err += s.err; rec.best = Math.max(rec.best ?? 0, pct); rec.lastPct = pct;
    db.sessions.push({ at: Date.now(), k: keyOf(this.cur), title: this.cur.title, artist: this.cur.artist, ok: s.ok, err: s.err, total: s.total, pct, diff: this.ratio });
    db.sessions = db.sessions.slice(-300); markDay(); save();
    if (show) {
      this.endInfo = { pct, ok: s.ok, total: s.total, err: s.err, best: rec.best, isBest: rec.best === pct };
      tick().then(() => qs('#endCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  }
  tryAgain() { this.renderLyrics(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  /* ---------------- pausa por frase ---------------- */
  setWaiting(i) {
    this.waitLine = i;
    if (i < 0) return;
    this.setFollow(true, false);
    tick().then(() => {
      const ln = this.lines[i]; const ti = ln?.tokens.findIndex((t) => t.gap && !t.done);
      const el = ti >= 0 ? this.gapEl(i, ti) : null;
      if (el) { el.focus({ preventScroll: true }); this.updateKb(); requestAnimationFrame(() => this.scrollToLine(qs(`.line[data-i="${i}"]`), false, true)); }
    });
  }
  pauseForPhrase(i) {
    const p = this.player; const next = this.lines[i + 1];
    this.autoPausing = true;
    try {
      // pausa no fim da frase: se o polling passou do início da próxima linha, volta um pouco
      if (next && typeof p?.getCurrentTime === 'function' && p.getCurrentTime() > next.t - 0.1) p.seekTo(Math.max(0, next.t - 0.3), true);
      p?.pauseVideo();
    } catch {}
    this.setPlaying(false);
    setTimeout(() => (this.autoPausing = false), 600);
    this.setWaiting(i);
  }
  resumeIfDone() {
    if (this.waitLine < 0 || this.lineOpen(this.waitLine)) return;
    const i = this.waitLine; this.setWaiting(-1); this.allowLine = i;
    if (this.player && this.playerReady) { this.player.playVideo(); this.setPlaying(true); }
  }
  replayPhrase() {
    if (!this.lines.length || !this.player || !this.playerReady) return;
    const i = this.waitLine >= 0 ? this.waitLine : Math.max(0, this.idx);
    this.idx = i; this.allowLine = -1; this.setWaiting(-1);
    this.player.seekTo(Math.max(0, this.lines[i].t - 0.1), true); this.player.playVideo(); this.setPlaying(true);
    tick().then(() => this.scrollToLine(qs(`.line[data-i="${i}"]`)));
  }
  miniToggle() {
    if (!this.player || !this.playerReady) return;
    if (this.isPlaying) { this.player.pauseVideo(); this.setPlaying(false); }
    else { if (this.waitLine >= 0) { this.allowLine = this.waitLine; this.setWaiting(-1); } this.player.playVideo(); this.setPlaying(true); }
  }

  /* ---------------- relógio (sincroniza letra com o vídeo) ---------------- */
  tickLoop() {
    const p = this.player;
    if (!p || !this.playerReady || typeof p.getCurrentTime !== 'function') return;
    const t = p.getCurrentTime() || 0; this.time = t;
    this.duration = p.getDuration?.() || (this.lines.length ? this.lines[this.lines.length - 1].t + 5 : 0);
    if (!this.lines.length || this.waitLine >= 0) return;
    const L = this.lines;
    if (this.loop && this.idx >= 0 && L[this.idx + 1] && t >= L[this.idx + 1].t - 0.05) { p.seekTo(L[this.idx].t, true); return; }
    let k = -1; for (let i = 0; i < L.length; i++) { if (L[i].t <= t + 0.2) k = i; else break; }
    if (this.mode === 'gap' && prefs.pausePhrase && this.idx >= 0 && k > this.idx && this.idx !== this.allowLine && this.lineOpen(this.idx)) { this.pauseForPhrase(this.idx); return; }
    if (k !== this.idx && k !== -1) {
      this.idx = k; if (k !== this.allowLine) this.allowLine = -1;
      const typing = document.activeElement?.classList?.contains('gap');
      // com o teclado aberto não puxa a página: evita a rolagem "sozinha" enquanto digita
      if (!typing && !this.kbOpen) tick().then(() => this.scrollToLine(qs(`.line[data-i="${k}"]`)));
    }
  }

  /* ---------------- seguir a letra x rolagem manual ---------------- */
  userScrolled() {
    if (this.tab !== 'play' || !this.lines.length || this.kbOpen) return;
    if (this.follow) this.follow = false;
  }
  setFollow(v, scroll = true) { this.follow = v; if (v && scroll) this.keepLineVisible(true); }

  /* ---------------- teclado / viewport visível ---------------- */
  vvBox() { const VV = window.visualViewport; return VV ? { top: VV.offsetTop, h: VV.height } : { top: 0, h: innerHeight }; }
  updateKb() {
    const VV = window.visualViewport;
    // teclado aberto = visualViewport encolheu. Focar uma lacuna por código não abre o teclado,
    // então usar o foco como sinal daria falso positivo (abas somem sem teclado na tela).
    const shrunk = VV ? innerHeight - VV.height > 150 : false;
    this.kbOpen = shrunk;
    document.body.classList.toggle('kb-open', this.kbOpen);
    document.documentElement.style.setProperty('--vv-top', (VV ? VV.offsetTop : 0) + 'px');
  }
  scrollToLine(el, smooth = true, force = false) {
    if (!el || this.tab !== 'play') return;
    if (!this.follow && !force) return; // usuário está rolando: não puxa a página de volta
    const { top, h } = this.vvBox();
    const narrow = innerWidth < 720;
    const topRes = narrow ? (qs('.mini')?.offsetHeight || 60) : (qs('.player-wrap')?.offsetHeight || 0);
    const botRes = this.kbOpen ? 8 : ((qs('nav.tabs')?.offsetHeight || 0) + 20);
    const avail = Math.max(80, h - topRes - botRes);
    const r = el.getBoundingClientRect();
    const want = topRes + Math.max(0, (avail - r.height) / 2);
    const delta = r.top - top - want;
    if (Math.abs(delta) < 24) return; // evita pulos pequenos
    window.scrollTo({ top: Math.max(0, scrollY + delta), behavior: smooth ? 'smooth' : 'auto' });
  }
  keepLineVisible(force = false) {
    const focused = document.activeElement?.closest?.('.line');
    this.scrollToLine(focused || qs(`.line[data-i="${this.waitLine >= 0 ? this.waitLine : this.idx}"]`), true, force || !!focused);
  }

  /* ---------------- listeners globais ---------------- */
  start() {
    setInterval(() => this.tickLoop(), 250);
    addEventListener('touchmove', () => this.userScrolled(), { passive: true });
    addEventListener('wheel', () => this.userScrolled(), { passive: true });
    addEventListener('keydown', (e) => { if (!e.target.closest?.('input') && ['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' '].includes(e.key)) this.userScrolled(); });
    const VV = window.visualViewport;
    if (VV) {
      VV.addEventListener('resize', () => {
        this.updateKb();
        // teclado abriu/fechou: se a lacuna focada ficou fora da área visível, recentraliza uma vez
        clearTimeout(this.scrollT);
        this.scrollT = setTimeout(() => {
          const el = document.activeElement?.closest?.('.line');
          if (!el) return;
          const r = el.getBoundingClientRect(); const { top, h } = this.vvBox();
          if (r.top < top + 56 || r.bottom > top + h - 8) this.scrollToLine(el, false, true);
        }, 160);
      });
      VV.addEventListener('scroll', () => this.updateKb());
    }
    document.addEventListener('focusin', () => this.updateKb());
    document.addEventListener('focusout', () => setTimeout(() => this.updateKb(), 50));
    addEventListener('pagehide', () => this.finishSession(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.finishSession(false); });
  }
}

export const app = new Engine();
if (typeof window !== 'undefined') window.__le = app; // usado pelos testes automatizados
