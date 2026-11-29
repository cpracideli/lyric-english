<script>
  import { app } from '../lib/engine.svelte.js';
</script>

<div id="lyrics" class="lyrics">
  {#if app.lyricsState === 'empty'}<div class="empty">Escolha uma música no Início para ver a letra sincronizada.</div>
  {:else if app.lyricsState === 'loading'}<div class="empty">Carregando letra…</div>
  {:else if app.lyricsState === 'missing'}<div class="empty">Não encontrei letra sincronizada para esta música.</div>
  {:else}
    {#each app.lines as ln, i (i + ':' + ln.t)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="line" class:cur={i === app.idx} class:past={i < app.idx} class:waiting={i === app.waitLine} data-i={i}
        onclick={(e) => { if (e.target.closest('input, button')) return; app.clickLine(i); }}>
        {#each ln.tokens as tk, ti}{#if tk.gap}{tk.pre}<input class="gap {tk.status}" data-li={i} data-ti={ti} style="--n:{tk.n}" readonly={tk.done} aria-readonly={tk.done}
              bind:value={tk.value} oninput={() => app.onGapInput(i, ti)} onkeydown={(e) => app.onGapKey(e, i, ti)} onblur={() => app.judgeWrong(i, ti)}
              autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="palavra" />{tk.post}{:else}{tk.w}{/if}{/each}
        {#if app.mode === 'follow'}
          {#if ln.pt}<span class="pt">{ln.pt}</span>
          {:else}<button class="tr" aria-label="Traduzir linha" onclick={() => app.translateLine(i)}>{ln.trBusy ? '…' : 'PT'}</button>{/if}
        {/if}
      </div>
    {/each}
  {/if}
</div>
