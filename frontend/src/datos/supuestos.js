// =============================================================================
// supuestos.js - Supuestos de cálculo (NO son factores de emisión)
// -----------------------------------------------------------------------------
// Convierten las respuestas del cuestionario a cantidades anuales. Si el
// equipo decide cambiar alguno, solo se modifica aquí.
// =============================================================================

// Semanas de clase al año (acordado por el equipo): se usa para el traslado
// al campus, que solo ocurre en periodo escolar.
export const SEMANAS_CLASE = 32;

// Semanas, meses, bimestres y días de un año completo.
export const SEMANAS_ANIO = 52;
export const MESES_ANIO = 12;
export const BIMESTRES_ANIO = 6; // El recibo de CFE para casa habitación es bimestral.
export const DIAS_ANIO = 365;

// Equivalencia de cada opción de frecuencia a porciones por semana.
// Se toma el punto medio de cada rango.
export const PORCIONES_POR_SEMANA = {
  nunca: 0,
  '1-2': 1.5,
  '3-4': 3.5,
  '5-6': 5.5,
  diario: 7,
  'varias-al-dia': 14,
};

// Comidas principales por semana: comida y cena, los 7 días (supuesto del
// equipo). Las que no llevan res, cerdo ni pollo se cuentan como comidas a
// base de plantas. El desayuno queda cubierto por el huevo, los lácteos y la
// base anual de la dieta.
export const COMIDAS_PRINCIPALES_SEMANA = 14;

// Años entre cambios de equipo. "no-tengo" significa que no se suma nada.
export const ANIOS_RENOVACION = {
  '1': 1,
  '2': 2,
  '3': 3,
  '4+': 4,
  'no-tengo': null,
};

// Distancias de referencia para las recomendaciones de transporte (supuestos
// del equipo, no datos oficiales): hasta 3 km se considera caminable y hasta
// 8 km se considera razonable en bici.
export const DISTANCIA_CAMINABLE_KM = 3;
export const DISTANCIA_BICI_KM = 8;
