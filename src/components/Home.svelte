<script>
  import { app } from '../lib/engine.svelte.js';
  import { db } from '../lib/db.svelte.js';
  import { lrcSearch } from '../lib/api.js';
  import { PRESETS, gradFor, ago } from '../lib/util.js';
  import Icon from '../lib/Icon.svelte';
  import SongRow from './SongRow.svelte';

  let q = $state(''), results = $state([]), status = $state('');
  let recent = $derived(Object.values(db.songs).filter((s) => s.lastAt).sort((a, b) => b.lastAt - a.lastAt).slice(0, 3));

  async function search() {
    const term = q.trim(); if (!term) return;
    status = 'loading'; results = [];
    try {
      const list = await lrcSearch(term);
      results = list.slice(0, 8).map((it) => ({ song: { title: it.trackName, artist: it.artistName, lrcId: it.id, _lrc: it }, sub: it.albumName || '' }));
      status = results.length ? '' : 'none';
    } catch { status = 'error'; }
  }
</script>

<div class="stack">
  <div class="search">
    <input id="q" type="search" placeholder="Buscar música ou artista…" autocomplete="off" enterkeyhint="search" bind:value={q} onkeydown={(e) => e.key === 'Enter' && search()} />
    <button class="btn" id="btnSearch" onclick={search}>Buscar</button>
  </div>
  <div id="results" class="songs">
    {#if status === 'loading'}<div class="empty">Buscando letras sincronizadas…</div>
    {:else if status === 'none'}<div class="empty">Nenhuma letra sincronizada para “{q}”. Tente “artista música”.</div>
    {:else if status === 'error'}<div class="empty">Erro ao buscar no LRCLIB. Tente novamente.</div>{/if}
    {#each results as r}<SongRow song={r.song} sub={r.sub} />{/each}
  </div>

  {#if recent.length}
    <div class="card">
      <h2><Icon name="history" />Continuar</h2>
      <div class="songs">{#each recent as s (s.title + s.artist)}<SongRow song={s} sub={'há ' + ago(s.lastAt)} />{/each}</div>
    </div>
  {/if}

  <div class="card">
    <h2><Icon name="heart" />Favoritas <small>{db.favs.length || ''}</small></h2>
    <div id="favList" class="songs">
      {#each db.favs as f (f.title + f.artist)}<SongRow song={f} />{:else}<div class="empty">Toque no coração de uma música para guardar aqui.</div>{/each}
    </div>
  </div>

  <div class="card">
    <h2><Icon name="sparkles" />Começar agora <small>1 toque</small></h2>
    <div class="tiles">
      {#each PRESETS as p}<button class="tile" style="--g:{gradFor(p.title)}" onclick={() => app.play(p)}><b>{p.title}</b><span>{p.artist}</span></button>{/each}
    </div>
  </div>
</div>
