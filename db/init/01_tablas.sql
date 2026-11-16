-- =============================================================================
-- 01_tablas.sql - Creación de tablas
-- -----------------------------------------------------------------------------
-- PostgreSQL ejecuta este script automáticamente SOLO la primera vez que se
-- crea el volumen de datos. Para volver a ejecutarlo hay que reiniciar la base
-- desde cero (ver README: "docker compose down -v").
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tabla: factores_emision
-- Guarda los factores que convierten una actividad en kg de CO2 equivalente.
-- Fórmula usada en el navegador:  emisión = actividad x valor
-- -----------------------------------------------------------------------------
CREATE TABLE factores_emision (
    id          SERIAL        PRIMARY KEY,
    -- Una de las cuatro categorías del cuestionario
    categoria   VARCHAR(20)   NOT NULL
                CHECK (categoria IN ('transporte', 'energia', 'alimentacion', 'consumo')),
    -- Identificador corto y único que usa el código (ej. 'autobus_km')
    clave       VARCHAR(60)   NOT NULL UNIQUE,
    -- Valor del factor; no puede ser negativo
    valor       NUMERIC(12,6) NOT NULL CHECK (valor >= 0),
    -- Unidad del factor (ej. 'kg CO2e/km')
    unidad      VARCHAR(40)   NOT NULL,
    -- Origen del dato (SEMARNAT, INECC, IPCC). Vacío (NULL) = valor provisional
    -- que todavía no tiene una fuente oficial verificada.
    fuente      TEXT,
    -- Año de publicación del factor; puede quedar vacío si está por verificar
    anio        SMALLINT      CHECK (anio BETWEEN 1990 AND 2100)
);

-- -----------------------------------------------------------------------------
-- Tabla: respuestas
-- Una fila por cuestionario contestado. Es ANÓNIMA: no se guarda nombre,
-- número de control, correo ni dirección IP.
-- -----------------------------------------------------------------------------
CREATE TABLE respuestas (
    id               SERIAL        PRIMARY KEY,
    -- Carrera: solo se aceptan las carreras del Instituto Tecnológico de Oaxaca
    carrera          VARCHAR(80)   NOT NULL
                     CHECK (carrera IN (
                         'Ingeniería Civil',
                         'Ingeniería Eléctrica',
                         'Ingeniería Electrónica',
                         'Ingeniería Industrial',
                         'Ingeniería Mecánica',
                         'Ingeniería Química',
                         'Ingeniería en Sistemas Computacionales',
                         'Ingeniería en Gestión Empresarial',
                         'Licenciatura en Administración',
                         'Licenciatura en Contaduría'
                     )),
    -- Semestre entre 1 y 12
    semestre         SMALLINT      NOT NULL CHECK (semestre BETWEEN 1 AND 12),
    -- Solo el día (sin hora) para dificultar la identificación de personas
    fecha            DATE          NOT NULL DEFAULT CURRENT_DATE,
    -- Emisiones anuales por categoría, en kg de CO2e
    transporte_kg    NUMERIC(10,2) NOT NULL CHECK (transporte_kg   >= 0),
    energia_kg       NUMERIC(10,2) NOT NULL CHECK (energia_kg      >= 0),
    alimentacion_kg  NUMERIC(10,2) NOT NULL CHECK (alimentacion_kg >= 0),
    consumo_kg       NUMERIC(10,2) NOT NULL CHECK (consumo_kg      >= 0),
    -- Suma de las cuatro categorías
    total_kg         NUMERIC(10,2) NOT NULL CHECK (total_kg        >= 0),
    -- Respuestas detalladas del cuestionario en formato JSON
    detalle          JSONB         NOT NULL DEFAULT '{}'::jsonb,
    -- Versión del método de cálculo con que se obtuvieron los kg (ver
    -- VERSION_CALCULO en backend/src/calculo.js). Las estadísticas solo
    -- promedian la versión vigente. Sin valor por omisión: cada respuesta
    -- nueva debe decir su versión de forma explícita.
    version_calculo  SMALLINT      NOT NULL CHECK (version_calculo >= 1)
);

-- Índice para acelerar las consultas filtradas por carrera y semestre
CREATE INDEX idx_respuestas_carrera_semestre ON respuestas (carrera, semestre);
