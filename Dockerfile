# build: Svelte 5 + Vite com Bun
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# runtime: Bun serve o dist/ e a rota /api/videos (busca de vídeos alternativos)
FROM oven/bun:1-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY server.ts ./
ENV PORT=80
EXPOSE 80
CMD ["bun", "server.ts"]
