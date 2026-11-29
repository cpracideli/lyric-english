<script>
  import { onMount } from 'svelte';
  import { app } from '../lib/engine.svelte.js';
  import { prefs } from '../lib/db.svelte.js';
  import { gradFor, initials } from '../lib/util.js';
  import Icon from '../lib/Icon.svelte';
  import Lyrics from './Lyrics.svelte';

  let host, videoBox, ytUrl = $state('');
  let gap = $derived(app.mode === 'gap');
  let s = $derived(app.sess);
  onMount(() => {
    app.initYT(host);
    const io = new IntersectionObserver(([e]) => (app.playerVisible = e.isIntersecting), { threshold: 0, rootMargin: '-40px 0px 0px 0px' });
    io.observe(videoBox);
    return () => io.disconnect();
  });
  const ytSearch = $derived(app.cur ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent(app.cur.artist + ' ' + app.cur.title + ' lyrics') : '#');
</script>

<div class="player-wrap">
  <div class="video" bind:this={videoBox}>
    <div class="yt-host"><div bind:this={host}></div></div>
    {#if app.videoStatus}<div class="video-status">{app.videoStatus}</div>{/if}
  </div>
  <div class="np">
    <div class="cover" style="--g:{app.cur ? gradFor(app.cur.title) : ''}">{#if app.cur}{initials(app.cur)}{:else}<Icon name="music" size={20} />{/if}</div>
    <div class="meta"><b id="npTitle">{app.cur?.title || 'Nenhuma música'}</b><span>{app.cur?.artist || 'Escolha uma música no Início'}</span></div>
    <button class="icon-btn" id="btnFav" class:fav-on={app.favCur} aria-pressed={app.favCur} aria-label={app.favCur ? 'Remover das favoritas' : 'Favoritar'}
      onclick={() => (app.cur ? app.toggleFav(app.cur) : app.toast('Escolha uma música primeiro'))}><Icon name="heart" size={22} fill={app.favCur} /></button>
  </div>
  {#if gap}
    <div class="phrase-bar">
      <button class="btn big" id="btnReplay" title="Atalho: Esc ou Ctrl+Enter no campo" onclick={() => app.replayPhrase()}><Icon name="replay" /><span>Repetir frase</span></button>
      <button class="chip" class:on={prefs.pausePhrase} id="btnPause" aria-pressed={prefs.pausePhrase} onclick={() => app.togglePause()}>
        <Icon name={prefs.pausePhrase ? 'pause' : 'play'} /><span>{prefs.pausePhrase ? 'Pausar por frase' : 'Sem pausa'}</span>
      </button>
    </div>
  {/if}
  {#if app.waitLine >= 0}
    <div class="wait-bar" id="waitBar">
      <span><Icon name="pause" />Complete a frase para continuar</span>
      <button class="chip" id="btnSkip" onclick={() => app.skipPhrase()}><span>Pular</span><Icon name="skip" /></button>
    </div>
  {/if}
  {#if gap && s}
    <div class="scorebar">
      <span>{s.ok}/{s.total} acertos</span><div class="track"><div class="fill" style="width:{s.total ? (100 * s.ok) / s.total : 0}%"></div></div>
      <span class="muted">{s.err} erro{s.err === 1 ? '' : 's'}</span>
    </div>
  {/if}
</div>
<div class="controls">
  <div class="seg" style="flex:1">
    <button class:on={!gap} data-mode="follow" onclick={() => app.setMode('follow')}><Icon name="headphones" />Acompanhar</button>
    <button class:on={gap} data-mode="gap" onclick={() => app.setMode('gap')}><Icon name="pencil" />Lacunas</button>
  </div>
</div>
<div class="controls">
  <button class="chip" class:on={app.loop} id="btnLoop" onclick={() => app.toggleLoop()}><Icon name="repeat" /><span>Repetir linha</span></button>
  <button class="chip" class:on={app.rate !== 1} id="btnSpeed" aria-label="Velocidade" onclick={() => app.cycleSpeed()}><Icon name="gauge" /><span>{app.rate}x</span></button>
  {#if gap}<button class="chip on" id="btnDiff" onclick={() => app.cycleDiff()}><Icon name="level" /><span>Nível: {app.diffLabel}</span></button>{/if}
  <span class="spacer"></span>
  {#if gap}<button class="chip" id="btnReveal" onclick={() => app.revealAll()}><Icon name="bulb" /><span>Revelar</span></button>{/if}
</div>
{#if app.showYtBox}
  <div class="ytbox" id="ytBox">
    <input placeholder="Cole o link do YouTube desta música" inputmode="url" bind:value={ytUrl} />
    <button class="btn sm" onclick={() => app.useLink(ytUrl)}>Usar</button>
    <a class="btn ghost sm" href={ytSearch} target="_blank" rel="noopener"><span>Buscar</span><Icon name="external" /></a>
  </div>
{/if}
<Lyrics />
{#if app.endInfo}
  {@const e = app.endInfo}
  <div class="result-end card" id="endCard">
    <h2><Icon name={e.pct >= 80 ? 'trophy' : e.pct >= 50 ? 'thumbs' : 'target'} size={22} /> {e.pct >= 80 ? 'Mandou bem!' : e.pct >= 50 ? 'Boa!' : 'Continue praticando'}</h2>
    <div class="stats">
      <div class="stat"><b>{Math.round(e.pct)}%</b><span>de primeira</span></div>
      <div class="stat"><b>{e.ok}/{e.total}</b><span>acertos</span></div>
      <div class="stat"><b>{e.err}</b><span>erros</span></div>
      <div class="stat"><b>{Math.round(e.best)}%</b><span>{e.isBest ? 'novo recorde!' : 'melhor nota'}</span></div>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn" id="again" onclick={() => app.tryAgain()}>Tentar de novo</button><button class="btn ghost" onclick={() => app.go('prog')}>Ver progresso</button></div>
  </div>
{/if}
