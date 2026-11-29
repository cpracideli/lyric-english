<script>
  import { app } from '../lib/engine.svelte.js';
  import { fmt } from '../lib/util.js';
  import Icon from '../lib/Icon.svelte';
  let waiting = $derived(app.waitLine >= 0);
</script>

<div class="mini" class:show={app.miniShow} class:waiting aria-label="Mini player" aria-hidden={!app.miniShow}>
  <button class="icon-btn mini-play" id="miniPlay" aria-label={app.isPlaying ? 'Pausar' : 'Tocar'} onclick={() => app.miniToggle()}>
    <Icon name={app.isPlaying ? 'pause' : 'play'} size={20} fill />
  </button>
  <div class="mini-meta">
    <b>{app.cur ? app.cur.title + ' · ' + app.cur.artist : '—'}</b>
    <span>{waiting ? 'Complete a frase para continuar' : fmt(app.time) + (app.duration ? ' / ' + fmt(app.duration) : '')}</span>
  </div>
  <button class="icon-btn" id="miniReplay" aria-label="Repetir frase" onclick={() => app.replayPhrase()}><Icon name="replay" size={20} /></button>
  {#if app.mode === 'gap'}<button class="icon-btn" id="miniSkip" aria-label="Pular frase" onclick={() => app.skipPhrase()}><Icon name="skip" size={20} /></button>{/if}
  <div class="mini-bar"><div style="width:{app.duration ? Math.min(100, (100 * app.time) / app.duration) : 0}%"></div></div>
</div>
