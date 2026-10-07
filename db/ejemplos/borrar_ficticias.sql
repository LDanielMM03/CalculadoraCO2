-- =============================================================================
-- borrar_ficticias.sql - Borra SOLO las respuestas ficticias
-- -----------------------------------------------------------------------------
-- Elimina las filas que cargó respuestas_ficticias.sql (las que tienen
-- {"ficticio": true} en "detalle"). Las respuestas reales no se tocan.
--
-- Uso:  docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/borrar_ficticias.sql
-- =============================================================================

DELETE FROM respuestas WHERE detalle->>'ficticio' = 'true';

-- Lo que queda en la base: solo respuestas reales.
SELECT count(*) AS respuestas_reales FROM respuestas;
