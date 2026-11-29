<script>
  import { app } from '../lib/engine.svelte.js';
  import { db, isFav } from '../lib/db.svelte.js';
  import { keyOf, gradFor, initials, pctClass } from '../lib/util.js';
  import Icon from '../lib/Icon.svelte';
  let { song, sub = '', badge = true } = $props();
  let rec = $derived(db.songs[keyOf(song)]);
  let fav = $derived(isFav(song) && db.favs.length >= 0);
</script>

<div class="song" role="button" tabindex="0" onclick={() => app.play(song)} onkeydown={(e) => e.key === 'Enter' && app.play(song)}>
  <span class="cover" style="--g:{gradFor(song.title)}">{initials(song)}</span>
  <span class="meta"><b>{song.title}</b><span>{song.artist}{sub ? ' · ' + sub : ''}</span></span>
  {#if badge && rec?.best != null}<span class="badge {pctClass(rec.best)}">{Math.round(rec.best)}%</span>{/if}
  <button class="icon-btn" class:fav-on={fav} aria-label={fav ? 'Remover das favoritas' : 'Favoritar'} aria-pressed={fav}
    onclick={(e) => { e.stopPropagation(); app.toggleFav(song); }}><Icon name="heart" size={22} fill={fav} /></button>
</div>
