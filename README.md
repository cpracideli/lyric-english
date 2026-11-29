# LyricEnglish

Aprenda inglês com música: letras sincronizadas (LRCLIB), vídeo do YouTube, modo Lacunas com pausa por frase, tradução, favoritas e histórico com evolução.

## Stack
- Svelte 5 + Vite, gerenciado com Bun
- `server.ts` (Bun) serve o build e a rota `/api/videos`, que encontra versões alternativas do vídeo quando a oficial não pode ser incorporada

## Desenvolvimento
```sh
bun install
PORT=3001 bun server.ts   # API de vídeos (o Vite faz proxy de /api)
bun run dev
```

## Produção
```sh
bun run build
bun server.ts             # porta 80 por padrão (PORT para mudar)
```
Ou com Docker: `docker build -t lyric-english . && docker run -p 80:80 lyric-english`.

Os dados do usuário ficam no `localStorage` do navegador (chaves `lyricenglish.v2` e `lyricenglish.prefs`).
