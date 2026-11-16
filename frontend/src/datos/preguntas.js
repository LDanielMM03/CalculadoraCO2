// =============================================================================
// preguntas.js - Definición del cuestionario
// -----------------------------------------------------------------------------
// Cada paso agrupa las preguntas de una categoría. Los componentes de React
// dibujan el formulario a partir de esta lista, así que para cambiar una
// pregunta solo se edita este archivo.
//
// Tipos de pregunta:
//   'opciones'   -> tarjetas de opción única (con ícono)
//   'segmentos'  -> botones en fila de opción única (frecuencias, días)
//   'numero'     -> campo numérico con mínimo y máximo
//   'seleccion'  -> lista desplegable
//
// IMPORTANTE: los rangos y opciones deben coincidir con la validación del
// servidor en backend/src/validacion.js. Si cambias uno, cambia el otro.
// =============================================================================

import { CARRERAS, SEMESTRES } from './carreras';

// Opciones de frecuencia compartidas por las preguntas de alimentación.
const FRECUENCIAS = [
  { valor: 'nunca', texto: 'Nunca' },
  { valor: '1-2', texto: '1 a 2 por semana' },
  { valor: '3-4', texto: '3 a 4 por semana' },
  { valor: '5-6', texto: '5 a 6 por semana' },
  { valor: 'diario', texto: 'Diario' },
  { valor: 'varias-al-dia', texto: 'Varias al día' },
];

// Opciones de renovación compartidas por celular y computadora.
const renovacion = (sinEquipo) => [
  { valor: '1', texto: 'Cada año' },
  { valor: '2', texto: 'Cada 2 años' },
  { valor: '3', texto: 'Cada 3 años' },
  { valor: '4+', texto: 'Cada 4 años o más' },
  { valor: 'no-tengo', texto: sinEquipo },
];

export const PASOS = [
  {
    id: 'transporte',
    titulo: 'Transporte',
    descripcion: 'Cómo llegas al Tec en un día normal de clases.',
    preguntas: [
      {
        id: 'medio',
        tipo: 'opciones',
        etiqueta: '¿Cómo llegas al Tec la mayoría de los días?',
        opciones: [
          { valor: 'a_pie_bici', texto: 'A pie o en bici', icono: 'PersonSimpleBike' },
          { valor: 'camion_urbano', texto: 'Camión urbano', icono: 'Bus' },
          { valor: 'taxi_colectivo', texto: 'Taxi colectivo', icono: 'Van' },
          { valor: 'mototaxi', texto: 'Mototaxi', icono: 'Moped' },
          { valor: 'taxi', texto: 'Taxi', icono: 'Taxi' },
          { valor: 'motocicleta', texto: 'Motocicleta', icono: 'Motorcycle' },
          { valor: 'auto', texto: 'Auto', icono: 'Car' },
        ],
      },
      {
        id: 'distanciaKm',
        tipo: 'numero',
        etiqueta: '¿Cuántos kilómetros hay de tu casa al Tec?',
        ayuda: 'Solo de ida. Si no lo sabes, usa un mapa en tu celular.',
        unidad: 'km',
        min: 0,
        max: 200,
        paso: 0.1,
      },
      {
        id: 'diasSemana',
        tipo: 'segmentos',
        etiqueta: '¿Cuántos días a la semana vas al Tec?',
        opciones: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ valor: String(n), texto: String(n) })),
      },
    ],
  },
  {
    id: 'energia',
    titulo: 'Energía',
    descripcion: 'La luz y el gas de tu casa, divididos entre quienes viven ahí.',
    preguntas: [
      {
        id: 'kwhBimestre',
        tipo: 'numero',
        etiqueta: '¿Cuántos kWh marca el recibo de luz de tu casa?',
        ayuda: 'Está en el recibo bimestral de CFE, como "Consumo" o "Total kWh".',
        unidad: 'kWh',
        min: 0,
        max: 5000,
        paso: 1,
      },
      {
        id: 'habitantes',
        tipo: 'numero',
        etiqueta: '¿Cuántas personas viven en tu casa, contándote?',
        unidad: 'personas',
        min: 1,
        max: 20,
        paso: 1,
        entero: true,
      },
      {
        id: 'tipoGas',
        tipo: 'segmentos',
        etiqueta: '¿Qué gas usan para cocinar o calentar agua?',
        opciones: [
          { valor: 'cilindro', texto: 'Gas LP de cilindro' },
          { valor: 'estacionario', texto: 'Gas LP estacionario' },
          { valor: 'ninguno', texto: 'No usamos gas' },
        ],
      },
      {
        id: 'gasKgMes',
        tipo: 'numero',
        etiqueta: '¿Cuántos kilos de gas usan al mes?',
        ayuda: 'Un cilindro chico tiene 20 kg y uno grande 30 kg. Si es estacionario, 1 litro pesa cerca de medio kilo.',
        unidad: 'kg',
        min: 0,
        max: 300,
        paso: 1,
        // Solo se pregunta si la casa usa gas.
        mostrarSi: (r) => r.tipoGas && r.tipoGas !== 'ninguno',
      },
    ],
  },
  {
    id: 'alimentacion',
    titulo: 'Alimentación',
    // Las comidas a base de plantas no se preguntan: son las comidas
    // principales que quedan sin carne (ver logica/calculo.js).
    descripcion:
      'Cuántas veces comes cada tipo de alimento. Las comidas y cenas sin carne se cuentan como comidas a base de plantas.',
    preguntas: [
      { id: 'res', tipo: 'segmentos', etiqueta: '¿Con qué frecuencia comes carne de res?', opciones: FRECUENCIAS },
      {
        id: 'cerdo',
        tipo: 'segmentos',
        etiqueta: '¿Y carne de cerdo, como carnitas, chuleta o al pastor?',
        opciones: FRECUENCIAS,
      },
      { id: 'pollo', tipo: 'segmentos', etiqueta: '¿Y pollo?', opciones: FRECUENCIAS },
      { id: 'huevo', tipo: 'segmentos', etiqueta: '¿Y huevo?', opciones: FRECUENCIAS },
      { id: 'lacteos', tipo: 'segmentos', etiqueta: '¿Y lácteos, como leche, queso o yogur?', opciones: FRECUENCIAS },
    ],
  },
  {
    id: 'consumo',
    titulo: 'Consumo',
    descripcion: 'Tus dispositivos y lo que compras.',
    preguntas: [
      {
        id: 'horasInternet',
        tipo: 'numero',
        etiqueta: '¿Cuántas horas al día usas dispositivos conectados a internet?',
        ayuda: 'Suma celular, computadora, tableta y televisión.',
        unidad: 'horas',
        min: 0,
        max: 24,
        paso: 0.5,
      },
      { id: 'celular', tipo: 'segmentos', etiqueta: '¿Cada cuánto cambias de celular?', opciones: renovacion('No tengo celular') },
      {
        id: 'computadora',
        tipo: 'segmentos',
        etiqueta: '¿Cada cuánto cambias de computadora?',
        opciones: renovacion('No tengo computadora'),
      },
      {
        id: 'prendasAnio',
        tipo: 'numero',
        etiqueta: '¿Cuántas prendas de ropa nueva compras al año?',
        ayuda: 'Cuenta playeras, pantalones, sudaderas y zapatos.',
        unidad: 'prendas',
        min: 0,
        max: 200,
        paso: 1,
        entero: true,
      },
    ],
  },
  {
    id: 'datos',
    titulo: 'Tus datos',
    descripcion: 'Solo para las estadísticas anónimas por carrera y semestre.',
    preguntas: [
      {
        id: 'carrera',
        tipo: 'seleccion',
        etiqueta: 'Carrera',
        marcador: 'Elige tu carrera',
        opciones: CARRERAS.map((c) => ({ valor: c, texto: c })),
      },
      {
        id: 'semestre',
        tipo: 'seleccion',
        etiqueta: 'Semestre',
        marcador: 'Elige tu semestre',
        opciones: SEMESTRES.map((s) => ({ valor: String(s), texto: `${s}.º semestre` })),
      },
    ],
  },
];

/** Preguntas visibles de un paso según las respuestas actuales. */
export function preguntasVisibles(paso, respuestas) {
  return paso.preguntas.filter((p) => !p.mostrarSi || p.mostrarSi(respuestas));
}

/** true si todas las preguntas visibles de un paso tienen una respuesta válida. */
export function pasoCompleto(paso, respuestas) {
  return preguntasVisibles(paso, respuestas).every((pregunta) => validar(pregunta, respuestas[pregunta.id]) === null);
}

/**
 * Índice del primer paso al que le faltan respuestas, o PASOS.length si ya
 * está todo contestado. Es el paso más lejano al que se puede ir: el riel
 * permite saltar hasta ahí y nunca se llega a resultados con preguntas vacías.
 */
export function primerPasoIncompleto(respuestas) {
  const indice = PASOS.findIndex((paso) => !pasoCompleto(paso, respuestas));
  return indice === -1 ? PASOS.length : indice;
}

/**
 * Revisa una respuesta. Devuelve un mensaje de error en español o null si es
 * válida. Los mensajes dicen el problema y cómo corregirlo.
 */
export function validar(pregunta, valor) {
  if (valor === undefined || valor === null || valor === '') {
    return pregunta.tipo === 'numero' ? 'Escribe un número para continuar.' : 'Elige una opción para continuar.';
  }
  if (pregunta.tipo === 'numero') {
    const n = Number(valor);
    if (!Number.isFinite(n)) return 'Escribe solo números, por ejemplo 12.5.';
    if (pregunta.entero && !Number.isInteger(n)) return 'Escribe un número entero, sin decimales.';
    if (n < pregunta.min || n > pregunta.max) {
      return `Escribe un valor entre ${pregunta.min} y ${pregunta.max} ${pregunta.unidad}.`;
    }
  }
  return null;
}
