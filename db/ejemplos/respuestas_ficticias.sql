-- =============================================================================
-- respuestas_ficticias.sql - DATOS FICTICIOS para demostrar las estadísticas
-- -----------------------------------------------------------------------------
-- ¡ATENCIÓN! ESTAS NO SON RESPUESTAS REALES. Son datos inventados para que las
-- estadísticas tengan algo que mostrar en una demostración o en la exposición.
--
-- - Está FUERA de db/init/, así que nunca se ejecuta solo: hay que correrlo a
--   mano (ver README, sección "Datos de ejemplo").
-- - Cada fila lleva {"ficticio": true} en la columna "detalle"; así se pueden
--   distinguir y borrar sin tocar las respuestas reales.
-- - Se puede ejecutar varias veces: primero borra las ficticias anteriores y
--   luego inserta las nuevas, todo dentro de una transacción.
-- - Los números son fijos (setseed): cada vez salen los mismos promedios.
-- - Se guardan con la versión VIGENTE del método de cálculo (2, ver
--   VERSION_CALCULO en backend/src/calculo.js) para que aparezcan en las
--   estadísticas, que solo promedian esa versión. Sus rangos imitan los
--   resultados del método vigente.
--
-- Cargar:  docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/respuestas_ficticias.sql
-- Borrar:  docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/borrar_ficticias.sql
-- =============================================================================

BEGIN;

-- 1. Quitar las respuestas ficticias de una carga anterior.
DELETE FROM respuestas WHERE detalle->>'ficticio' = 'true';

-- 2. Semilla fija para que random() dé siempre la misma secuencia.
SELECT setseed(0.42);

-- 3. Insertar las respuestas ficticias.
--    Cada carrera tiene "n" respuestas: la primera mitad en el semestre s1 y
--    el resto en s2. Así algunos grupos de carrera + semestre llegan a 5
--    respuestas y otros no, para demostrar la regla del anonimato.
--    "f" sube o baja un poco el transporte y la alimentación de cada carrera
--    para que sus promedios sean distintos.
--    Rangos aproximados por persona al año (kg de CO2e): transporte 0 a 1,000,
--    energía 150 a 700, alimentación 900 a 3,300 (incluye la base anual de la
--    dieta y las comidas a base de plantas) y consumo 120 a 570.
INSERT INTO respuestas
    (carrera, semestre, fecha, transporte_kg, energia_kg, alimentacion_kg, consumo_kg, total_kg, detalle,
     version_calculo)
SELECT carrera, semestre, fecha, t, e, a, k, t + e + a + k, '{"ficticio": true}'::jsonb,
       2  -- version_calculo: la versión vigente del método
  FROM (
    SELECT c.carrera,
           CASE WHEN g.i <= ceil(c.n / 2.0) THEN c.s1 ELSE c.s2 END AS semestre,
           -- Fechas repartidas en las últimas 6 semanas (solo el día, sin hora).
           CURRENT_DATE - (random() * 42)::int                AS fecha,
           round((random() * 900 * c.f)::numeric, 2)         AS t,
           round((150 + random() * 550)::numeric, 2)         AS e,
           round((900 + random() * 2100 * c.f)::numeric, 2)  AS a,
           round((120 + random() * 450)::numeric, 2)         AS k
      FROM (VALUES
        ('Ingeniería Civil',                       12, 3, 5, 1.10),
        ('Ingeniería Eléctrica',                    9, 5, 7, 1.00),
        ('Ingeniería Electrónica',                  8, 3, 7, 0.95),
        ('Ingeniería Industrial',                  11, 1, 5, 1.05),
        ('Ingeniería Mecánica',                    10, 5, 9, 1.15),
        ('Ingeniería Química',                      7, 3, 5, 0.90),
        ('Ingeniería en Sistemas Computacionales', 15, 1, 5, 0.85),
        ('Ingeniería en Gestión Empresarial',       9, 3, 7, 1.00),
        ('Licenciatura en Administración',          8, 1, 3, 0.95),
        ('Licenciatura en Contaduría',              6, 5, 7, 0.90)
      ) AS c(carrera, n, s1, s2, f)
      CROSS JOIN LATERAL generate_series(1, c.n) AS g(i)
  ) AS filas;

COMMIT;

-- 4. Resumen de lo que quedó en la base.
SELECT count(*) FILTER (WHERE detalle->>'ficticio' = 'true') AS ficticias,
       count(*) FILTER (WHERE detalle->>'ficticio' IS NULL)  AS reales
  FROM respuestas;
