<script>
  import { ICON_PATHS } from './icons.js';
  let { name, size = 18, fill = false } = $props();
</script>

<svg class="ic" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
  stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html ICON_PATHS[name] || ''}</svg>
