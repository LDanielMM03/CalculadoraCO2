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
-- ALIMENTACIÓN (kg CO2e por porción consumida)
-- -----------------------------------------------------------------------------
('alimentacion', 'res_porcion',     7.000000, 'kg CO2e/porción', NULL, NULL),
('alimentacion', 'pollo_porcion',   1.500000, 'kg CO2e/porción', NULL, NULL),
('alimentacion', 'lacteos_porcion', 0.800000, 'kg CO2e/porción', NULL, NULL),
('alimentacion', 'vegetal_porcion', 0.400000, 'kg CO2e/porción', NULL, NULL),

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
