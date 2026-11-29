<script>
  import { app } from '../lib/engine.svelte.js';
  import { db, streak, reset } from '../lib/db.svelte.js';
  import Icon from '../lib/Icon.svelte';
  import SongRow from './SongRow.svelte';
  import Chart from './Chart.svelte';

  let S = $derived(db.sessions);
  let totOk = $derived(S.reduce((a, s) => a + s.ok, 0));
  let totErr = $derived(S.reduce((a, s) => a + s.err, 0));
  let avg = $derived(S.length ? S.slice(-10).reduce((a, s) => a + s.pct, 0) / Math.min(10, S.length) : null);
  let learned = $derived(Object.entries(db.words).filter(([, w]) => w.ok > 0 && w.err === 0).sort((a, b) => b[1].last - a[1].last));
  let review = $derived(Object.entries(db.words).filter(([, w]) => w.err > 0 && w.err >= w.ok).sort((a, b) => b[1].err - a[1].err));
  let songs = $derived(Object.values(db.songs).sort((a, b) => b.lastAt - a.lastAt));
  let stats = $derived([
    [streak(), 'dias seguidos', true], [S.length, 'sessões de lacunas'], [avg == null ? '—' : Math.round(avg) + '%', 'média (últimas 10)'], [learned.length, 'palavras aprendidas'],
    [totOk, 'acertos no total'], [totErr, 'erros no total'], [Object.keys(db.songs).length, 'músicas tocadas'], [db.favs.length, 'favoritas'],
  ]);
  const subOf = (s) => { const acc = s.ok + s.err ? (100 * s.ok) / (s.ok + s.err) : null; return `${s.plays}× · ${s.sessions} sessões${acc != null ? ' · ' + Math.round(acc) + '% acertos' : ''} · melhor ${s.best != null ? Math.round(s.best) + '%' : '—'}`; };
  function doReset() { if (confirm('Apagar favoritas, histórico e estatísticas deste aparelho?')) { reset(); app.toast('Progresso apagado'); } }
</script>

<div class="stack">
  <div class="stats" id="statGrid">
    {#each stats as [v, l, flame]}<div class="stat"><b>{#if flame}<Icon name="flame" size={22} />{/if}{v}</b><span>{l}</span></div>{/each}
  </div>
  <div class="card chart"><h2><Icon name="trending" />Evolução <small>% de acertos por sessão</small></h2><Chart sessions={S.slice(-20)} /></div>
  <div class="card"><h2><Icon name="book" />Para revisar <small>palavras que você errou</small></h2>
    <div class="words">{#each review.slice(0, 40) as [w, s]}<span class="word bad">{w}<small><Icon name="x" size={13} />{s.err}</small></span>{:else}<div class="empty">Nada para revisar ainda. Pratique no modo Lacunas!</div>{/each}</div>
  </div>
  <div class="card"><h2><Icon name="check" />Palavras aprendidas <small>acertadas sem erro</small></h2>
    <div class="words">{#each learned.slice(0, 60) as [w, s]}<span class="word good">{w}<small><Icon name="check" size={13} />{s.ok}</small></span>{:else}<div class="empty">As palavras que você acertar de primeira aparecem aqui.</div>{/each}</div>
  </div>
  <div class="card"><h2><Icon name="clock" />Histórico <small>músicas tocadas</small></h2>
    <div class="songs">{#each songs as s (s.title + s.artist)}<SongRow song={s} sub={subOf(s)} />{:else}<div class="empty">Nenhuma música tocada ainda.</div>{/each}</div>
  </div>
  <button class="btn ghost sm" style="align-self:center" onclick={doReset}><Icon name="trash" /><span>Apagar meu progresso</span></button>
</div>
