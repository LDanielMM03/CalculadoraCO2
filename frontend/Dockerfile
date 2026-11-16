# =============================================================================
# Imagen del servidor web, en dos etapas
# -----------------------------------------------------------------------------
# 1. "construccion": Node.js compila el frontend de React con Vite (npm run build).
# 2. Imagen final: solo Nginx con los archivos estáticos ya compilados (dist/).
#    Node.js no queda en la imagen final; Nginx sigue sirviendo archivos estáticos.
# =============================================================================

# --- Etapa 1: compilación -----------------------------------------------------
FROM node:24.21-alpine AS construccion
WORKDIR /app

# Dependencias primero, para aprovechar la caché de Docker.
COPY package.json package-lock.json ./
RUN npm ci

# Código fuente, recursos estáticos y compilación.
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

# --- Etapa 2: servidor web ----------------------------------------------------
# Nginx 1.30 es la rama estable vigente. Variante "alpine" = imagen ligera.
FROM nginx:1.30-alpine

# Reemplaza la configuración por defecto con la nuestra.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia solo el resultado de la compilación.
COPY --from=construccion /app/dist /usr/share/nginx/html

EXPOSE 80
