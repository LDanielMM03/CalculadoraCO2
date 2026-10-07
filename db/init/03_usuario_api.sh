#!/bin/sh
# =============================================================================
# 03_usuario_api.sh - Usuario de PostgreSQL con permisos mínimos para la API
# -----------------------------------------------------------------------------
# El usuario POSTGRES_USER que crea la imagen oficial es SUPERUSUARIO: puede
# borrar tablas, crear usuarios e incluso ejecutar comandos en el contenedor.
# La API no necesita nada de eso, así que se conecta con otro usuario que
# solo puede:
#   - leer los factores de emisión;
#   - leer y AGREGAR respuestas (no puede modificarlas ni borrarlas).
# Si algún día la API tuviera un fallo, el daño posible queda acotado.
#
# Igual que los .sql de esta carpeta, se ejecuta SOLO la primera vez (cuando
# el volumen de datos está vacío) y después de 01_tablas.sql.
# El nombre y la contraseña llegan desde .env (API_DB_USER y API_DB_PASSWORD).
# Si más adelante se agrega una tabla que la API deba usar, hay que darle
# permiso aquí también.
# =============================================================================

set -e

# psql recibe el nombre y la contraseña como variables (:"usuario" y :'clave'),
# así los escapa él mismo y ningún carácter de la contraseña rompe el SQL.
psql -v ON_ERROR_STOP=1 \
     -v usuario="$API_DB_USER" \
     -v clave="$API_DB_PASSWORD" \
     -v base="$POSTGRES_DB" \
     --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE :"usuario" LOGIN PASSWORD :'clave';

-- Conectarse a la base y usar el esquema donde están las tablas.
GRANT CONNECT ON DATABASE :"base" TO :"usuario";
GRANT USAGE ON SCHEMA public TO :"usuario";

-- Factores de emisión: solo lectura.
GRANT SELECT ON factores_emision TO :"usuario";

-- Respuestas: leer (estadísticas) y agregar (envío anónimo). Sin UPDATE ni DELETE.
GRANT SELECT, INSERT ON respuestas TO :"usuario";
-- Para que INSERT pueda tomar el siguiente id automático.
GRANT USAGE ON SEQUENCE respuestas_id_seq TO :"usuario";
SQL

echo "Usuario de la API \"$API_DB_USER\" creado con permisos mínimos."
