// =============================================================================
// validacion.js - Validación de una respuesta anónima antes de guardarla
// -----------------------------------------------------------------------------
// Revisa tipos y rangos de cada campo. Devuelve una lista de errores en
// español; si la lista está vacía, la respuesta es válida.
//
// IMPORTANTE: estas reglas deben coincidir con las del cuestionario en
// frontend/src/datos/preguntas.js (rangos y opciones) y con la lista de
// carreras de db/init/01_tablas.sql. Si cambias una, cambia las otras.
// =============================================================================

const CARRERAS = [
  'Ingeniería Civil',
  'Ingeniería Eléctrica',
  'Ingeniería Electrónica',
  'Ingeniería Industrial',
  'Ingeniería Mecánica',
  'Ingeniería Química',
  'Ingeniería en Sistemas Computacionales',
  'Ingeniería en Gestión Empresarial',
  'Licenciatura en Administración',
  'Licenciatura en Contaduría',
];

const FRECUENCIAS = ['nunca', '1-2', '3-4', '5-6', 'diario', 'varias-al-dia'];
const RENOVACION = ['1', '2', '3', '4+', 'no-tengo'];

// Reglas de cada respuesta del cuestionario (campo "detalle").
//   tipo 'numero': min, max y, si aplica, entero
//   tipo 'opcion': lista de valores permitidos
const REGLAS_DETALLE = {
  // Transporte
  medio: {
    tipo: 'opcion',
    opciones: ['a_pie_bici', 'camion_urbano', 'taxi_colectivo', 'mototaxi', 'taxi', 'motocicleta', 'auto'],
  },
  distanciaKm: { tipo: 'numero', min: 0, max: 200 },
  diasSemana: { tipo: 'numero', min: 1, max: 7, entero: true },
  // Energía
  kwhBimestre: { tipo: 'numero', min: 0, max: 5000 },
  habitantes: { tipo: 'numero', min: 1, max: 20, entero: true },
  tipoGas: { tipo: 'opcion', opciones: ['cilindro', 'estacionario', 'ninguno'] },
  gasKgMes: { tipo: 'numero', min: 0, max: 300, opcional: true }, // Solo si la casa usa gas
  // Alimentación (las comidas a base de plantas no se preguntan: se calculan)
  res: { tipo: 'opcion', opciones: FRECUENCIAS },
  cerdo: { tipo: 'opcion', opciones: FRECUENCIAS },
  pollo: { tipo: 'opcion', opciones: FRECUENCIAS },
  huevo: { tipo: 'opcion', opciones: FRECUENCIAS },
  lacteos: { tipo: 'opcion', opciones: FRECUENCIAS },
  // Consumo
  horasInternet: { tipo: 'numero', min: 0, max: 24 },
  celular: { tipo: 'opcion', opciones: RENOVACION },
  computadora: { tipo: 'opcion', opciones: RENOVACION },
  prendasAnio: { tipo: 'numero', min: 0, max: 200, entero: true },
};

const CATEGORIAS = ['transporte', 'energia', 'alimentacion', 'consumo'];

// Tope por categoría en kg de CO2e. Con los factores actuales el máximo
// posible ronda los 24 000 kg (energía); se deja margen por si cambian.
const MAX_KG_CATEGORIA = 100000;

// Diferencia permitida entre total_kg y la suma de categorías (redondeo).
const TOLERANCIA_TOTAL = 0.05;

const esObjeto = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);

/** Agrega un error por cada clave que no esté en la lista permitida. */
function revisarClavesExtra(objeto, permitidas, prefijo, errores) {
  for (const clave of Object.keys(objeto)) {
    if (!permitidas.includes(clave)) errores.push(`El campo "${prefijo}${clave}" no está permitido.`);
  }
}

/** Revisa un número contra su regla (tipo, entero y rango). */
function revisarNumero(nombre, valor, regla, errores) {
  if (!esNumero(valor)) {
    errores.push(`"${nombre}" debe ser un número.`);
  } else if (regla.entero && !Number.isInteger(valor)) {
    errores.push(`"${nombre}" debe ser un número entero.`);
  } else if (valor < regla.min || valor > regla.max) {
    errores.push(`"${nombre}" debe estar entre ${regla.min} y ${regla.max}.`);
  }
}

/**
 * Valida el cuerpo de POST /api/respuestas.
 * @param {unknown} cuerpo  Lo que llegó en la petición
 * @returns {string[]} Lista de errores (vacía si todo es válido)
 */
function validarRespuesta(cuerpo) {
  const errores = [];

  if (!esObjeto(cuerpo)) return ['El cuerpo de la petición debe ser un objeto JSON.'];
  revisarClavesExtra(cuerpo, ['carrera', 'semestre', 'kg', 'total_kg', 'detalle'], '', errores);

  // --- Carrera y semestre ---------------------------------------------------
  if (!CARRERAS.includes(cuerpo.carrera)) errores.push('"carrera" debe ser una de las carreras del ITO.');
  revisarNumero('semestre', cuerpo.semestre, { min: 1, max: 12, entero: true }, errores);

  // --- kg por categoría y total ---------------------------------------------
  if (!esObjeto(cuerpo.kg)) {
    errores.push('"kg" debe ser un objeto con las cuatro categorías.');
  } else {
    revisarClavesExtra(cuerpo.kg, CATEGORIAS, 'kg.', errores);
    for (const categoria of CATEGORIAS) {
      revisarNumero(`kg.${categoria}`, cuerpo.kg[categoria], { min: 0, max: MAX_KG_CATEGORIA }, errores);
    }
  }
  revisarNumero('total_kg', cuerpo.total_kg, { min: 0, max: MAX_KG_CATEGORIA * CATEGORIAS.length }, errores);

  // El total debe ser la suma de las categorías (solo si todo lo anterior es numérico).
  if (esObjeto(cuerpo.kg) && esNumero(cuerpo.total_kg) && CATEGORIAS.every((c) => esNumero(cuerpo.kg[c]))) {
    const suma = CATEGORIAS.reduce((acumulado, c) => acumulado + cuerpo.kg[c], 0);
    if (Math.abs(suma - cuerpo.total_kg) > TOLERANCIA_TOTAL) {
      errores.push('"total_kg" no coincide con la suma de las categorías.');
    }
  }

  // --- Detalle del cuestionario ---------------------------------------------
  if (!esObjeto(cuerpo.detalle)) {
    errores.push('"detalle" debe ser un objeto con las respuestas del cuestionario.');
    return errores;
  }
  const detalle = cuerpo.detalle;
  revisarClavesExtra(detalle, Object.keys(REGLAS_DETALLE), 'detalle.', errores);

  const usaGas = detalle.tipoGas === 'cilindro' || detalle.tipoGas === 'estacionario';

  for (const [clave, regla] of Object.entries(REGLAS_DETALLE)) {
    const valor = detalle[clave];
    const nombre = `detalle.${clave}`;

    // gasKgMes: obligatorio si la casa usa gas; no debe venir si no lo usa.
    if (clave === 'gasKgMes') {
      if (!usaGas) {
        if (valor !== undefined) errores.push(`"${nombre}" no debe enviarse si la casa no usa gas.`);
        continue;
      }
    }

    if (valor === undefined) {
      errores.push(`Falta "${nombre}".`);
    } else if (regla.tipo === 'opcion') {
      if (!regla.opciones.includes(valor)) errores.push(`"${nombre}" tiene un valor no permitido.`);
    } else {
      revisarNumero(nombre, valor, regla, errores);
    }
  }

  return errores;
}

// CARRERAS también la usa routes/estadisticas.js para validar el filtro.
module.exports = { validarRespuesta, CARRERAS };
