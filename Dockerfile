# Imagem de producao do front-end (RNF12). NEXT_PUBLIC_* sao gravadas no codigo na construcao.
FROM node:24-slim AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-slim AS construcao
WORKDIR /app
ARG NEXT_PUBLIC_URL_API
ARG NEXT_PUBLIC_URL_SITE
ARG NEXT_PUBLIC_URL_PAINEL_ERROS
ARG NEXT_PUBLIC_MAPA_URL_TILES
ARG NEXT_PUBLIC_MAPA_ATRIBUICAO
ENV NEXT_PUBLIC_URL_API=$NEXT_PUBLIC_URL_API \
    NEXT_PUBLIC_URL_SITE=$NEXT_PUBLIC_URL_SITE \
    NEXT_PUBLIC_URL_PAINEL_ERROS=$NEXT_PUBLIC_URL_PAINEL_ERROS \
    NEXT_PUBLIC_MAPA_URL_TILES=$NEXT_PUBLIC_MAPA_URL_TILES \
    NEXT_PUBLIC_MAPA_ATRIBUICAO=$NEXT_PUBLIC_MAPA_ATRIBUICAO \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=dependencias /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24-slim AS execucao
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=construcao --chown=node:node /app/.next/standalone ./
COPY --from=construcao --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
