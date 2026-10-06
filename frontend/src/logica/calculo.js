// =============================================================================
// calculo.js - Motor de cálculo de la huella de carbono
// -----------------------------------------------------------------------------
// Fórmula general:  emisión (kg CO2e) = actividad x factor de emisión
//
// Todas las funciones son "puras": reciben datos y devuelven un resultado sin
// modificar nada más. Así es fácil probarlas y explicarlas.
// =============================================================================

import {
  SEMANAS_CLASE,
  SEMANAS_ANIO,
  MESES_ANIO,
  BIMESTRES_ANIO,
  DIAS_ANIO,
  PORCIONES_POR_SEMANA,
  ANIOS_RENOVACION,
} from '../datos/supuestos';

export const CATEGORIAS = ['transporte', 'energia', 'alimentacion', 'consumo'];

export const NOMBRES_CATEGORIA = {
  transporte: 'Transporte',
  energia: 'Energía',
  alimentacion: 'Alimentación',
  consumo: 'Consumo',
};

// Qué factor usa cada medio de transporte. Caminar y bici no tienen factor:
// no queman combustible, así que su emisión directa es cero.
const FACTOR_POR_MEDIO = {
  a_pie_bici: null,
  camion_urbano: 'camion_urbano_pkm',
  taxi_colectivo: 'taxi_colectivo_pkm',
  mototaxi: 'mototaxi_pkm',
  taxi: 'taxi_pkm',
  motocicleta: 'motocicleta_km',
  auto: 'auto_km',
};

/** Convierte la lista de la API en un objeto { clave: factor } para buscar rápido. */
export function indexarFactores(lista) {
  return Object.fromEntries(lista.map((f) => [f.clave, f]));
}

/**
 * Calcula la huella anual.
 * @param {object} r         Respuestas del cuestionario
 * @param {object} factores  Factores indexados por clave (ver indexarFactores)
 * @returns {{ porCategoria: object, total: number, ordenadas: Array, actividades: Array, usados: Array }}
 */
export function calcularHuella(r, factores) {
  const usados = new Set(); // Claves de los factores que intervinieron
  const actividades = []; // Desglose: cuánto aporta cada actividad
  // id: identificador de la actividad (lo usan las recomendaciones)
  const sumar = (id, nombre, categoria, kg) => {
    if (kg > 0) actividades.push({ id, nombre, categoria, kg });
    return kg;
  };

  // Devuelve el valor de un factor y lo registra como usado.
  const f = (clave) => {
    const factor = factores[clave];
    if (!factor) throw new Error(`Falta el factor de emisión "${clave}"`);
    usados.add(clave);
    return factor.valor;
  };

  // --- Transporte: ida y vuelta, solo en semanas de clase -------------------
  let transporte = 0;
  const claveMedio = FACTOR_POR_MEDIO[r.medio];
  if (claveMedio) {
    const kmAnuales = Number(r.distanciaKm) * 2 * Number(r.diasSemana) * SEMANAS_CLASE;
    transporte = sumar('traslado', 'Traslado al Tec', 'transporte', kmAnuales * f(claveMedio));
  }

  // --- Energía: consumo del hogar dividido entre sus habitantes -------------
  const habitantes = Number(r.habitantes);
  const kwhAnuales = Number(r.kwhBimestre) * BIMESTRES_ANIO;
  let energia = sumar('luz', 'Luz de la casa', 'energia', (kwhAnuales * f('electricidad_kwh')) / habitantes);
  if (r.tipoGas && r.tipoGas !== 'ninguno') {
    const kgGasAnuales = Number(r.gasKgMes) * MESES_ANIO;
    energia += sumar('gas', 'Gas LP', 'energia', (kgGasAnuales * f('gas_lp_kg')) / habitantes);
  }

  // --- Alimentación: porciones por semana durante todo el año ---------------
  const porcionesAnuales = (frecuencia) => PORCIONES_POR_SEMANA[frecuencia] * SEMANAS_ANIO;
  const alimentacion =
    sumar('res', 'Res', 'alimentacion', porcionesAnuales(r.res) * f('res_porcion')) +
    sumar('pollo', 'Pollo', 'alimentacion', porcionesAnuales(r.pollo) * f('pollo_porcion')) +
    sumar('lacteos', 'Lácteos', 'alimentacion', porcionesAnuales(r.lacteos) * f('lacteos_porcion')) +
    sumar('vegetal', 'Comida de plantas', 'alimentacion', porcionesAnuales(r.vegetal) * f('vegetal_porcion'));

  // --- Consumo ---------------------------------------------------------------
  // Internet: solo redes y centros de datos (la luz ya está en el recibo).
  let consumo = sumar('internet', 'Internet', 'consumo', Number(r.horasInternet) * DIAS_ANIO * f('internet_hora'));
  // Equipo nuevo: sus emisiones se reparten entre los años que lo usas.
  const aniosCelular = ANIOS_RENOVACION[r.celular];
  if (aniosCelular) consumo += sumar('celular', 'Celular', 'consumo', f('celular_unidad') / aniosCelular);
  const aniosComputadora = ANIOS_RENOVACION[r.computadora];
  if (aniosComputadora) consumo += sumar('computadora', 'Computadora', 'consumo', f('computadora_unidad') / aniosComputadora);
  consumo += sumar('ropa', 'Ropa', 'consumo', Number(r.prendasAnio) * f('ropa_prenda'));

  const porCategoria = { transporte, energia, alimentacion, consumo };
  const total = transporte + energia + alimentacion + consumo;

  // Categorías de mayor a menor: la primera es la que más pesa.
  const ordenadas = CATEGORIAS.map((categoria) => ({ categoria, kg: porCategoria[categoria] })).sort(
    (a, b) => b.kg - a.kg
  );

  return {
    porCategoria,
    total,
    ordenadas,
    actividades: actividades.sort((a, b) => b.kg - a.kg),
    usados: [...usados].map((clave) => factores[clave]),
  };
}

/** Formatea kilogramos con separador de miles en español de México. */
export function formatearKg(kg) {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(kg);
}
