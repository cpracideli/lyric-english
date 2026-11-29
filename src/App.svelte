<script>
  import { onMount } from 'svelte';
  import { app } from './lib/engine.svelte.js';
  import { streak } from './lib/db.svelte.js';
  import Icon from './lib/Icon.svelte';
  import Home from './components/Home.svelte';
  import PlayerView from './components/PlayerView.svelte';
  import Progress from './components/Progress.svelte';
  import MiniPlayer from './components/MiniPlayer.svelte';

  const TABS = [['home', 'home', 'Início'], ['play', 'playCircle', 'Tocar'], ['prog', 'trending', 'Progresso']];
  let n = $derived(streak());
  onMount(() => app.start());
</script>

<div class="app">
  <header class="top">
    <div class="brand"><img src="/brand/icon.svg" alt="" /><span>Lyric<em>English</em></span></div>
    <span class="streak-pill" title="Dias seguidos praticando"><Icon name="flame" />{n} {n === 1 ? 'dia' : 'dias'}</span>
  </header>

  <section class="view" class:on={app.tab === 'home'}><Home /></section>
  <section class="view" class:on={app.tab === 'play'}>
    <MiniPlayer />
    <PlayerView />
  </section>
  <section class="view" class:on={app.tab === 'prog'}>{#if app.tab === 'prog'}<Progress />{/if}</section>
</div>

<nav class="tabs" aria-label="Navegação">
  {#each TABS as [k, ic, label]}
    <button class:on={app.tab === k} data-tab={k} onclick={() => app.go(k)}><i><Icon name={ic} size={22} /></i>{label}</button>
  {/each}
</nav>
<button class="follow-btn" id="followBtn" hidden={app.follow || app.tab !== 'play' || !app.lines.length} onclick={() => app.setFollow(true)}>
  <Icon name="target" /><span>Voltar à letra</span>
</button>
<div class="toast" class:show={app.toastOn} class:err={app.toastErr} role="status">{app.toastMsg}</div>
