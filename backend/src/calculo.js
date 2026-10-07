// =============================================================================
// calculo.js - Cálculo de la huella en el servidor
// -----------------------------------------------------------------------------
// Repite en el servidor el MISMO cálculo que hace el navegador
// (frontend/src/logica/calculo.js). Así la API no confía en los kg que llegan
// en la petición: los vuelve a calcular a partir de las respuestas del
// cuestionario ("detalle") y de los factores de la base, y guarda su propio
// resultado. Nadie puede inventar cifras con una petición hecha a mano.
//
// IMPORTANTE: si cambia una fórmula en frontend/src/logica/calculo.js o un
// supuesto en frontend/src/datos/supuestos.js, hay que cambiarlo aquí también.
// Las operaciones van en el mismo orden que en el navegador para que ambos
// den exactamente el mismo número.
//
// Funciones "puras": reciben datos y devuelven un resultado, sin tocar la base.
// =============================================================================

// --- Supuestos de cálculo (iguales a frontend/src/datos/supuestos.js) --------
const SEMANAS_CLASE = 32; // Semanas de clase al año (traslado al Tec)
const SEMANAS_ANIO = 52;
const MESES_ANIO = 12;
const BIMESTRES_ANIO = 6; // El recibo de CFE para casa habitación es bimestral
const DIAS_ANIO = 365;

// Porciones por semana de cada frecuencia (punto medio de cada rango).
const PORCIONES_POR_SEMANA = {
  nunca: 0,
  '1-2': 1.5,
  '3-4': 3.5,
  '5-6': 5.5,
  diario: 7,
  'varias-al-dia': 14,
};

// Años entre cambios de equipo. "no-tengo" significa que no se suma nada.
const ANIOS_RENOVACION = { '1': 1, '2': 2, '3': 3, '4+': 4, 'no-tengo': null };

// Qué factor usa cada medio de transporte. Caminar y bici no emiten.
const FACTOR_POR_MEDIO = {
  a_pie_bici: null,
  camion_urbano: 'camion_urbano_pkm',
  taxi_colectivo: 'taxi_colectivo_pkm',
  mototaxi: 'mototaxi_pkm',
  taxi: 'taxi_pkm',
  motocicleta: 'motocicleta_km',
  auto: 'auto_km',
};

const CATEGORIAS = ['transporte', 'energia', 'alimentacion', 'consumo'];

/** Redondea a 2 decimales, igual que la columna NUMERIC(10,2) de la base. */
const redondear = (n) => Math.round(n * 100) / 100;

/**
 * Calcula los kg de CO2e anuales de cada categoría (sin redondear).
 * @param {object} d         "detalle" ya validado (números como números)
 * @param {object} factores  { clave: valor } con los factores de la base
 * @returns {{ transporte: number, energia: number, alimentacion: number, consumo: number }}
 * @throws {Error} si falta un factor en la base
 */
function calcularKg(d, factores) {
  const f = (clave) => {
    if (!(clave in factores)) throw new Error(`Falta el factor de emisión "${clave}"`);
    return factores[clave];
  };

  // --- Transporte: ida y vuelta, solo en semanas de clase ---------------------
  let transporte = 0;
  const claveMedio = FACTOR_POR_MEDIO[d.medio];
  if (claveMedio) {
    const kmAnuales = d.distanciaKm * 2 * d.diasSemana * SEMANAS_CLASE;
    transporte = kmAnuales * f(claveMedio);
  }

  // --- Energía: consumo del hogar dividido entre sus habitantes ---------------
  const kwhAnuales = d.kwhBimestre * BIMESTRES_ANIO;
  let energia = (kwhAnuales * f('electricidad_kwh')) / d.habitantes;
  if (d.tipoGas && d.tipoGas !== 'ninguno') {
    const kgGasAnuales = d.gasKgMes * MESES_ANIO;
    energia += (kgGasAnuales * f('gas_lp_kg')) / d.habitantes;
  }

  // --- Alimentación: porciones por semana durante todo el año -----------------
  const porcionesAnuales = (frecuencia) => PORCIONES_POR_SEMANA[frecuencia] * SEMANAS_ANIO;
  const alimentacion =
    porcionesAnuales(d.res) * f('res_porcion') +
    porcionesAnuales(d.pollo) * f('pollo_porcion') +
    porcionesAnuales(d.lacteos) * f('lacteos_porcion') +
    porcionesAnuales(d.vegetal) * f('vegetal_porcion');

  // --- Consumo -----------------------------------------------------------------
  let consumo = d.horasInternet * DIAS_ANIO * f('internet_hora');
  const aniosCelular = ANIOS_RENOVACION[d.celular];
  if (aniosCelular) consumo += f('celular_unidad') / aniosCelular;
  const aniosComputadora = ANIOS_RENOVACION[d.computadora];
  if (aniosComputadora) consumo += f('computadora_unidad') / aniosComputadora;
  consumo += d.prendasAnio * f('ropa_prenda');

  return { transporte, energia, alimentacion, consumo };
}

/**
 * Lo que se guarda en la base: kg por categoría redondeados y el total como
 * suma de los valores ya redondeados (igual que hace el navegador al enviar).
 */
function kgParaGuardar(detalle, factores) {
  const kg = calcularKg(detalle, factores);
  const redondeados = Object.fromEntries(CATEGORIAS.map((c) => [c, redondear(kg[c])]));
  const total = redondear(CATEGORIAS.reduce((suma, c) => suma + redondeados[c], 0));
  return { kg: redondeados, total };
}

module.exports = { calcularKg, kgParaGuardar, redondear, CATEGORIAS };
