# =============================================================================
# Imagen de la API (Node.js + Express)
# =============================================================================

# Node.js 24 es la versión LTS vigente. Variante "alpine" = imagen ligera.
FROM node:24.21-alpine

# Modo producción: algunas librerías (como Express) se optimizan con esto.
ENV NODE_ENV=production

WORKDIR /app

# Primero copiamos solo los archivos de dependencias. Así Docker reutiliza
# esta capa en caché mientras package.json no cambie.
COPY package.json package-lock.json ./

# "npm ci" instala exactamente las versiones de package-lock.json.
# --omit=dev: no instala dependencias de desarrollo.
RUN npm ci --omit=dev && npm cache clean --force

# Después copiamos el código fuente.
COPY src ./src

# Por seguridad, no se ejecuta como root sino con el usuario "node"
# que ya trae la imagen oficial.
USER node

# Puerto interno (no se publica al host; solo Nginx accede a él).
EXPOSE 3000

CMD ["node", "src/server.js"]
