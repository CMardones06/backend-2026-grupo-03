
FROM node:22-bookworm-slim

WORKDIR /app

# Herramientas necesarias para compilar dependencias nativas
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias usando el lockfile
COPY package*.json ./
RUN npm ci

# Copiar el código y compilar NestJS
COPY . .
RUN npm run build

# Eliminar dependencias de desarrollo para la ejecución
RUN npm prune --omit=dev

# Directorio de base de datos SQLite
RUN mkdir -p /app/data \
    && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_DATABASE=/app/data/database.sqlite

EXPOSE 3000

USER node

CMD ["node", "dist/main.js"]
