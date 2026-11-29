<script>
  let { sessions } = $props();
  const W = 600, H = 160, P = { l: 30, r: 10, t: 10, b: 22 };
  let S = $derived(sessions);
  const x = (i, n) => P.l + (i / (n - 1)) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - v / 100) * (H - P.t - P.b);
  let pts = $derived(S.map((s, i) => `${x(i, S.length)},${y(s.pct)}`).join(' '));
  let area = $derived(S.length > 1 ? `M${x(0, S.length)},${y(0)} L` + S.map((s, i) => `${x(i, S.length)},${y(s.pct)}`).join(' L') + ` L${x(S.length - 1, S.length)},${y(0)} Z` : '');
</script>

{#if S.length < 2}
  <div class="empty">Complete pelo menos 2 sessões no modo Lacunas para ver o gráfico.</div>
{:else}
  <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-label="Evolução das notas">
    <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7C5CFF" stop-opacity=".45" /><stop offset="1" stop-color="#7C5CFF" stop-opacity="0" /></linearGradient></defs>
    {#each [0, 50, 100] as v}<line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.08)" /><text x={P.l - 6} y={y(v) + 4} fill="#6f6b8c" font-size="11" text-anchor="end">{v}</text>{/each}
    <path d={area} fill="url(#g)" />
    <polyline points={pts} fill="none" stroke="#D7FF5A" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
    {#each S as s, i}<circle cx={x(i, S.length)} cy={y(s.pct)} r="3.5" fill="#FF6B5A"><title>{s.title} — {Math.round(s.pct)}%</title></circle>{/each}
  </svg>
{/if}
