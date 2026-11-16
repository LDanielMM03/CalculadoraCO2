-- =============================================================================
-- 001_alimentacion_v2.sql - Migración al método de cálculo versión 2
-- -----------------------------------------------------------------------------
-- La versión 2 cambia la categoría Alimentación: modelo de sustitución de las
-- comidas principales, preguntas nuevas de cerdo y huevo, y una base anual por
-- el resto de la dieta. Esta migración prepara una base que YA EXISTE:
--
--   1. Agrega la columna "version_calculo" a "respuestas". Las respuestas que
--      ya están guardadas quedan con 1 (método anterior). NO se borra ninguna
--      respuesta ni se cambia ningún kg guardado.
--   2. Agrega los factores nuevos: cerdo, huevo y la base anual de la dieta
--      (mismos valores y explicación que db/init/02_factores.sql).
--
-- - Todo ocurre en una transacción: o se aplica completa o no se aplica nada.
-- - Se puede ejecutar más de una vez sin efecto extra (IF NOT EXISTS y
--   ON CONFLICT DO NOTHING); tampoco sobrescribe un factor que el equipo ya
--   haya corregido.
-- - Una base nueva (creada con "docker compose down -v") no la necesita:
--   db/init/ ya incluye estos cambios.
--
-- Ejecutar UNA vez desde la carpeta del proyecto, con la base encendida, y
-- ANTES de reconstruir la API y el frontend (ver README, "Migraciones"):
--   docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/migraciones/001_alimentacion_v2.sql
-- =============================================================================

BEGIN;

-- 1. Versión del método de cálculo de cada respuesta.
--    El DEFAULT 1 solo sirve para marcar las respuestas que ya existen.
--    Después se quita, para que cada respuesta nueva diga su versión de forma
--    explícita (la API guarda la versión vigente).
ALTER TABLE respuestas
    ADD COLUMN IF NOT EXISTS version_calculo SMALLINT NOT NULL DEFAULT 1
        CHECK (version_calculo >= 1);
ALTER TABLE respuestas ALTER COLUMN version_calculo DROP DEFAULT;

-- 2. Factores nuevos de alimentación. Son PROVISIONALES (fuente vacía); la
--    explicación de cada valor está en db/init/02_factores.sql.
INSERT INTO factores_emision (categoria, clave, valor, unidad, fuente, anio) VALUES
('alimentacion', 'cerdo_porcion',    1.850000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'huevo_porcion',    0.470000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'base_dieta_anual', 386.900000, 'kg CO2e/persona-año', NULL, NULL)
ON CONFLICT (clave) DO NOTHING;

COMMIT;

-- Resumen: cuántas respuestas hay de cada versión y los factores de alimentación.
SELECT version_calculo, count(*) AS respuestas
  FROM respuestas
 GROUP BY version_calculo
 ORDER BY version_calculo;

SELECT clave, valor, unidad
  FROM factores_emision
 WHERE categoria = 'alimentacion'
 ORDER BY clave;
