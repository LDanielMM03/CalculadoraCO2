// =============================================================================
// simulador.js - Controles del simulador de escenarios
// -----------------------------------------------------------------------------
// Cada control cambia UNA respuesta del cuestionario (o, en transporte, cómo
// se reparten los días) para ver cuánto cambiaría la huella. Igual que en
// preguntas.js, la pantalla se dibuja a partir de esta lista.
//
// Campos de cada control:
//   id          identificador del control
//   categoria   transporte | energia | alimentacion | consumo
//   actividad   la actividad del desglose que cambia (traslado, luz, res...);
//               sirve para mostrar su ahorro y para enlazar recomendaciones
//   ahorroDe    (opcional) actividades cuyo cambio JUNTO se muestra como
//               ahorro; si no está, solo la de "actividad"
//   prefijoAhorro (opcional) texto antes del ahorro, para aclarar de qué es
//   tipo        'deslizador' (número) | 'segmentos' (botones) | 'seleccion' (lista)
//   inicial(r)  valor de partida según las respuestas de la persona
//   mostrarSi   (opcional) condición para mostrar el control
//
// Decisión del equipo: los deslizadores van de 0 al valor actual, porque el
// simulador sirve para explorar reducciones.
// =============================================================================

import { PASOS } from './preguntas';

// Toma las opciones de una pregunta del cuestionario para no repetirlas aquí.
const opcionesDe = (id) => PASOS.flatMap((paso) => paso.preguntas).find((p) => p.id === id).opciones;

const motorizado = (r) => r.medio !== 'a_pie_bici';
const usaGas = (r) => r.tipoGas && r.tipoGas !== 'ninguno';
const numero = (valor) => Number(valor) || 0;

// Actividades de las comidas principales: las tres carnes y las comidas de
// plantas que ocupan su lugar (ver logica/calculo.js).
const COMIDAS_PRINCIPALES = ['res', 'cerdo', 'pollo', 'vegetal'];
const PREFIJO_CARNES = 'Res, cerdo y pollo';

export const CONTROLES = [
  // ===== Transporte ==========================================================
  {
    id: 'diasActivos',
    categoria: 'transporte',
    actividad: 'traslado',
    tipo: 'deslizador',
    etiqueta: 'Días que irías a pie o en bici',
    unidad: (n) => (n === 1 ? 'día' : 'días'),
    min: 0,
    max: (r) => numero(r.diasSemana),
    paso: 1,
    inicial: () => 0,
    mostrarSi: motorizado,
  },
  {
    id: 'medio',
    categoria: 'transporte',
    actividad: 'traslado',
    tipo: 'seleccion',
    etiqueta: 'Cómo llegarías los demás días',
    // Todos los medios menos "a pie o en bici", que ya tiene su control.
    opciones: opcionesDe('medio').filter((op) => op.valor !== 'a_pie_bici'),
    inicial: (r) => r.medio,
    // Si todos los días son a pie o en bici, no hay "demás días".
    mostrarSi: (r, valores) => motorizado(r) && valores.diasActivos < numero(r.diasSemana),
  },

  // ===== Energía ===============================================================
  {
    id: 'kwhBimestre',
    categoria: 'energia',
    actividad: 'luz',
    tipo: 'deslizador',
    etiqueta: 'kWh del recibo de luz (bimestral)',
    unidad: () => 'kWh',
    min: 0,
    max: (r) => numero(r.kwhBimestre),
    paso: 1,
    inicial: (r) => numero(r.kwhBimestre),
    mostrarSi: (r) => numero(r.kwhBimestre) > 0,
  },
  {
    id: 'gasKgMes',
    categoria: 'energia',
    actividad: 'gas',
    tipo: 'deslizador',
    etiqueta: 'Kilos de gas al mes',
    unidad: () => 'kg',
    min: 0,
    max: (r) => numero(r.gasKgMes),
    paso: 1,
    inicial: (r) => numero(r.gasKgMes),
    mostrarSi: (r) => usaGas(r) && numero(r.gasKgMes) > 0,
  },

  // ===== Alimentación ==========================================================
  // Las tres carnes comparten las comidas principales de la semana: si bajas
  // una, esas comidas pasan a contarse como comidas de plantas. Por eso su
  // ahorro se muestra junto, una sola vez, y ya descuenta las comidas de
  // plantas que las reemplazan (mostrar solo la barra de la carne exageraría
  // el ahorro).
  {
    id: 'res',
    categoria: 'alimentacion',
    actividad: 'res',
    ahorroDe: COMIDAS_PRINCIPALES,
    prefijoAhorro: PREFIJO_CARNES,
    tipo: 'segmentos',
    etiqueta: 'Carne de res',
    opciones: opcionesDe('res'),
    inicial: (r) => r.res,
  },
  {
    id: 'cerdo',
    categoria: 'alimentacion',
    actividad: 'cerdo',
    ahorroDe: COMIDAS_PRINCIPALES,
    prefijoAhorro: PREFIJO_CARNES,
    tipo: 'segmentos',
    etiqueta: 'Carne de cerdo',
    opciones: opcionesDe('cerdo'),
    inicial: (r) => r.cerdo,
  },
  {
    id: 'pollo',
    categoria: 'alimentacion',
    actividad: 'pollo',
    ahorroDe: COMIDAS_PRINCIPALES,
    prefijoAhorro: PREFIJO_CARNES,
    tipo: 'segmentos',
    etiqueta: 'Pollo',
    opciones: opcionesDe('pollo'),
    inicial: (r) => r.pollo,
  },
  // El huevo y los lácteos se suman aparte: cada uno muestra su propio ahorro.
  {
    id: 'huevo',
    categoria: 'alimentacion',
    actividad: 'huevo',
    tipo: 'segmentos',
    etiqueta: 'Huevo',
    opciones: opcionesDe('huevo'),
    inicial: (r) => r.huevo,
  },
  {
    id: 'lacteos',
    categoria: 'alimentacion',
    actividad: 'lacteos',
    tipo: 'segmentos',
    etiqueta: 'Lácteos',
    opciones: opcionesDe('lacteos'),
    inicial: (r) => r.lacteos,
  },

  // ===== Consumo ===============================================================
  {
    id: 'horasInternet',
    categoria: 'consumo',
    actividad: 'internet',
    tipo: 'deslizador',
    etiqueta: 'Horas al día de dispositivos con internet',
    unidad: (n) => (n === 1 ? 'hora' : 'horas'),
    min: 0,
    max: (r) => numero(r.horasInternet),
    paso: 0.5,
    inicial: (r) => numero(r.horasInternet),
    mostrarSi: (r) => numero(r.horasInternet) > 0,
  },
  {
    id: 'celular',
    categoria: 'consumo',
    actividad: 'celular',
    tipo: 'segmentos',
    etiqueta: 'Cada cuánto cambiarías de celular',
    // Solo frecuencias de cambio: "no tengo celular" no es un hábito a simular.
    opciones: opcionesDe('celular').filter((op) => op.valor !== 'no-tengo'),
    inicial: (r) => r.celular,
    mostrarSi: (r) => r.celular !== 'no-tengo',
  },
  {
    id: 'prendasAnio',
    categoria: 'consumo',
    actividad: 'ropa',
    tipo: 'deslizador',
    etiqueta: 'Prendas de ropa nueva al año',
    unidad: (n) => (n === 1 ? 'prenda' : 'prendas'),
    min: 0,
    max: (r) => numero(r.prendasAnio),
    paso: 1,
    inicial: (r) => numero(r.prendasAnio),
    mostrarSi: (r) => numero(r.prendasAnio) > 0,
  },
];

// Qué decir cuando una categoría no tiene nada que simular.
export const SIN_CONTROLES = {
  transporte: 'Ya llegas a pie o en bici: tu traslado no genera emisiones.',
  energia: 'No hay consumo de luz ni de gas que reducir.',
  alimentacion: '',
  consumo: 'No hay consumo que reducir en esta categoría.',
};
