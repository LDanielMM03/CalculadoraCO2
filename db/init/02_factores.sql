-- =============================================================================
-- 02_factores.sql - Factores de emisión
-- -----------------------------------------------------------------------------
-- Fórmula usada en el navegador:  emisión (kg CO2e) = actividad x valor
--
-- Regla del proyecto:
--   * Solo los factores con fuente oficial verificable (SEMARNAT, INECC, IPCC)
--     llevan "fuente" y "anio".
--   * Los demás tienen un valor PROVISIONAL y "fuente" vacía (NULL). La
--     aplicación los muestra como provisionales. El equipo debe investigarlos
--     y actualizarlos.
--
-- ON CONFLICT permite volver a ejecutar el script sin duplicar registros.
-- =============================================================================

INSERT INTO factores_emision (categoria, clave, valor, unidad, fuente, anio) VALUES

-- -----------------------------------------------------------------------------
-- TRANSPORTE (kg CO2e por kilómetro recorrido por la persona)
-- Caminar y bicicleta no están aquí: no queman combustible, su emisión directa
-- es cero y así se trata en el cálculo.
-- -----------------------------------------------------------------------------
('transporte', 'camion_urbano_pkm', 0.100000, 'kg CO2e/pasajero-km', NULL, NULL),
('transporte', 'taxi_colectivo_pkm', 0.060000, 'kg CO2e/pasajero-km', NULL, NULL),
('transporte', 'taxi_pkm',           0.200000, 'kg CO2e/pasajero-km', NULL, NULL),
('transporte', 'mototaxi_pkm',       0.080000, 'kg CO2e/pasajero-km', NULL, NULL),
('transporte', 'motocicleta_km',     0.100000, 'kg CO2e/km',          NULL, NULL),
('transporte', 'auto_km',            0.200000, 'kg CO2e/km',          NULL, NULL),

-- -----------------------------------------------------------------------------
-- ENERGÍA
-- -----------------------------------------------------------------------------
-- Factor de emisión del Sistema Eléctrico Nacional para el año 2024:
-- 0.444 tCO2e/MWh = 0.444 kg CO2e/kWh. Determinado por la CRE y publicado
-- por SEMARNAT mediante aviso del 28 de febrero de 2025.
('energia', 'electricidad_kwh', 0.444000, 'kg CO2e/kWh',
 'SEMARNAT, aviso del 28/02/2025: factor de emisión del Sistema Eléctrico Nacional 2024 (determinado por la CRE)', 2024),

-- Gas LP, combustión residencial. Cálculo con valores por defecto del IPCC 2006
-- (Directrices para inventarios nacionales de GEI, Vol. 2 Energía):
--   Cap. 2, Tabla 2.5 (residencial): CO2 63 100 kg/TJ, CH4 5 kg/TJ, N2O 0.1 kg/TJ
--   Cap. 1, Tabla 1.2: poder calorífico neto 47.3 TJ/Gg = 0.0000473 TJ/kg
--   Potenciales de calentamiento (IPCC AR5): CH4 = 28, N2O = 265
--   (63 100 + 5 x 28 + 0.1 x 265) x 0.0000473 = 2.992505 kg CO2e/kg
('energia', 'gas_lp_kg', 2.992505, 'kg CO2e/kg',
 'IPCC 2006, Vol. 2, Cap. 2 Tabla 2.5 y Cap. 1 Tabla 1.2 (residencial); GWP del AR5', 2006),

-- -----------------------------------------------------------------------------
-- ALIMENTACIÓN
-- Modelo de sustitución (ver frontend/src/logica/calculo.js): se cuentan 14
-- comidas principales a la semana; las que llevan res, cerdo o pollo usan el
-- factor de esa carne y las demás el de "comida a base de plantas". El huevo
-- y los lácteos se suman aparte, y el resto de la dieta es una base anual.
--
-- Todos son PROVISIONALES (fuente vacía): no hay factores de SEMARNAT, INECC
-- o IPCC por porción de alimento. Los tres nuevos (cerdo, huevo y base) se
-- estimaron así, para que el equipo pueda verificarlos:
--   cerdo_porcion: porción de 150 g x 12.31 kg CO2e/kg de carne de cerdo
--     (Poore y Nemecek 2018, Science 360: 987-992; media publicada por Our
--     World in Data). Es la misma porción que implica pollo_porcion
--     (0.15 kg x 9.87 kg CO2e/kg de pollo = 1.48).
--   huevo_porcion: porción de 2 huevos (unos 100 g) x 4.67 kg CO2e/kg
--     (misma fuente).
--   base_dieta_anual: López-Olmedo et al. 2022, "Greenhouse Gas Emissions
--     Associated With the Mexican Diet", Frontiers in Nutrition 9 (datos de
--     ENSANUT 2018), Tabla 1. Suma de los grupos que el cuestionario no
--     pregunta, en kg CO2e por persona al día:
--       tortillas 0.08 + granos y tubérculos 0.08 + bebidas 0.41
--       + botanas, dulces y postres 0.22 + carnes procesadas 0.11
--       + fruta 0.11 + misceláneos 0.05 = 1.06 kg/día x 365 = 386.9 kg/año
--     Quedan fuera las carnes, el huevo, los lácteos, las verduras y las
--     leguminosas (ya se preguntan o son las comidas de plantas) y los
--     platillos mixtos (productos de maíz, sopas y cremas, comida rápida),
--     cuya emisión viene sobre todo de la carne y el queso que ya se cuentan.
-- -----------------------------------------------------------------------------
('alimentacion', 'res_porcion',      7.000000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'cerdo_porcion',    1.850000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'pollo_porcion',    1.500000,   'kg CO2e/porción',     NULL, NULL),
-- Comida principal a base de plantas: frijol, lenteja o verdura como centro
-- del plato (la tortilla y el arroz están en la base anual).
('alimentacion', 'vegetal_porcion',  0.400000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'huevo_porcion',    0.470000,   'kg CO2e/porción',     NULL, NULL),
('alimentacion', 'lacteos_porcion',  0.800000,   'kg CO2e/porción',     NULL, NULL),
-- Base fija por el resto de la dieta: la misma para todas las personas.
('alimentacion', 'base_dieta_anual', 386.900000, 'kg CO2e/persona-año', NULL, NULL),

-- -----------------------------------------------------------------------------
-- CONSUMO
-- La luz que usan los dispositivos ya se cuenta en el recibo de CFE; por eso
-- "internet_hora" representa solo las emisiones de redes y centros de datos.
-- -----------------------------------------------------------------------------
('consumo', 'internet_hora',      0.050000,   'kg CO2e/hora de uso', NULL, NULL),
('consumo', 'celular_unidad',     70.000000,  'kg CO2e/equipo nuevo', NULL, NULL),
('consumo', 'computadora_unidad', 300.000000, 'kg CO2e/equipo nuevo', NULL, NULL),
('consumo', 'ropa_prenda',        10.000000,  'kg CO2e/prenda',       NULL, NULL)

ON CONFLICT (clave) DO NOTHING;
