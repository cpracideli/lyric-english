# LyricEnglish — Guia de marca (v1)

**Conceito:** aprender inglês *cantando*. O ícone une um **balão de fala** (idioma/conversa) a uma **nota musical** (música), com uma linha de letra destacada — o momento do karaokê em que a palavra "acende".

**Tom:** caloroso, enérgico, sem cara de escola. Frases curtas, em PT-BR, encorajando ("Cante junto", "Mais uma?").

## Nome e wordmark
- Nome: **LyricEnglish** (uma palavra, L e E maiúsculos). Abreviação/ícone: o próprio símbolo, sem "LE".
- Wordmark: `public/brand/wordmark.svg` — "Lyric" na cor do texto (`currentColor`) + "English" no gradiente da marca. Fonte: Bricolage Grotesque 800, tracking −2.
- Área de respiro mínima: altura do "L" ao redor. Tamanho mínimo: ícone 16px, wordmark 96px de largura.
- Não: esticar, trocar cores do gradiente, contornar, pôr sombra pesada, usar sobre fotos sem véu escuro.

## Paleta
- **Coral** `#FF6B5A` — CTA, botão play, ações primárias.
- **Violeta** `#7C5CFF` — música, estados ativos, links secundários.
- **Lima** `#D7FF5A` — SÓ para destacar a palavra/linha cantada agora e o foco de teclado. Texto sobre lima: sempre Ink.
- **Ink** `#0E0B1F` — fundo padrão (tema escuro).
- **Paper** `#F7F5FF` — texto sobre Ink / fundo do tema claro.
- Gradiente da marca: `135deg, Coral → Violeta` (ícone, wordmark, hero; nunca em texto corrido).
- Contraste (WCAG): Paper/Ink 18:1 · Muted `#A9A3C9`/Ink 7.6:1 · Ink/Lima 17:1 · Ink/Coral 7:1 (texto em botão coral = Ink, não branco).

## Tipografia
- Display/títulos: **Bricolage Grotesque** 600/800.
- Texto e UI: **Inter** 400/500/600.
- Letras das músicas: Inter 500, `--fs-lyric` (20→28px fluido), entrelinha 1.45; tradução abaixo em `--text-muted`, 0.875em.
- Timestamps/tempo: JetBrains Mono 500.

## Tokens
Todos em `public/brand/tokens.css` (CSS variables `--le-*`, superfícies, tipografia, espaços 4/8/12/16/24/32/48, raios 10/16/24/pill, sombras, motion 140/220/360ms com `--ease-out`; respeita `prefers-reduced-motion`). Alvos de toque ≥ `--tap` (44px).

## Arquivos
- `public/brand/icon.svg` — símbolo (fonte); `public/favicon.svg`
- `public/brand/wordmark.svg` — logo horizontal
- `public/brand/icons/` — `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180), `favicon-32.png`
- `public/manifest.webmanifest` — PWA (theme/background `#0E0B1F`)

## Integração no `index.html` (para o Frontend)
```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/brand/icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/brand/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0E0B1F">
<link rel="stylesheet" href="/brand/tokens.css">
```
Depois, mapear as variáveis antigas (`--accent` azul, `--accent-2` índigo, `--bg` #070b14) para os tokens novos. A palavra ativa no karaokê usa `background: var(--highlight); color: var(--on-highlight)`.
