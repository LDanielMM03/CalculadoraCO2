// =============================================================================
// recomendaciones.js - Catálogo de recomendaciones personalizadas
// -----------------------------------------------------------------------------
// Cada recomendación tiene:
//   id         identificador único
//   categoria  transporte | energia | alimentacion | consumo
//   actividad  la actividad del desglose que ataca (traslado, luz, gas, res...)
//              o null si es general para la categoría
//   aplica(r)  condición según las respuestas; si no existe, siempre aplica
//   texto(r)   el texto, que puede usar los datos de la persona
//
// Dentro de una actividad, el ORDEN de esta lista es la prioridad: primero
// van las más específicas y al final las de respaldo. Tono: directo y
// motivador, sin culpar. No incluyen cifras de ahorro (eso será el simulador).
// =============================================================================

import {
  DISTANCIA_CAMINABLE_KM,
  DISTANCIA_BICI_KM,
  PORCIONES_POR_SEMANA,
  COMIDAS_PRINCIPALES_SEMANA,
} from './supuestos';

// --- Utilidades para redactar con los datos de la persona -------------------

const numero = (n, decimales = 1) =>
  new Intl.NumberFormat('es-MX', { maximumFractionDigits: decimales }).format(Number(n));

const FRECUENCIA_TEXTO = {
  '1-2': '1 a 2 veces por semana',
  '3-4': '3 a 4 veces por semana',
  '5-6': '5 a 6 veces por semana',
  diario: 'a diario',
  'varias-al-dia': 'varias veces al día',
};

const RENOVACION_TEXTO = { '1': 'cada año', '2': 'cada 2 años' };

const motorizado = (r) => r.medio !== 'a_pie_bici';
const km = (r) => Number(r.distanciaKm);
const usaGas = (r) => r.tipoGas && r.tipoGas !== 'ninguno' && Number(r.gasKgMes) > 0;
const alMenos = (frecuencia, opciones) => opciones.includes(frecuencia);
// Comidas con carne a la semana (res + cerdo + pollo), como en logica/calculo.js.
const comidasConCarne = (r) =>
  PORCIONES_POR_SEMANA[r.res] + PORCIONES_POR_SEMANA[r.cerdo] + PORCIONES_POR_SEMANA[r.pollo];

// --- Catálogo -----------------------------------------------------------------

export const RECOMENDACIONES = [
  // ===== Transporte (todas atacan el traslado al Tec) ========================
  {
    id: 'caminar',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => motorizado(r) && km(r) <= DISTANCIA_CAMINABLE_KM,
    texto: (r) => `Tu casa está a ${numero(km(r))} km del Tec: es una distancia que se camina. Pruébalo algunos días.`,
  },
  {
    id: 'bici',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => motorizado(r) && km(r) > DISTANCIA_CAMINABLE_KM && km(r) <= DISTANCIA_BICI_KM,
    texto: (r) => `A ${numero(km(r))} km, la bici es una opción real para llegar al Tec algunos días de la semana.`,
  },
  {
    id: 'auto-compartido',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => r.medio === 'auto',
    texto: () =>
      'Organiza viajes compartidos con compañeros de tu ruta: las emisiones del auto se reparten entre quienes viajan.',
  },
  {
    id: 'taxi-colectivo',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => r.medio === 'taxi' || r.medio === 'mototaxi',
    texto: () => 'En los trayectos que puedas, cambia a taxi colectivo o camión urbano: el viaje se reparte entre más personas.',
  },
  {
    id: 'moto-mantenimiento',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => r.medio === 'motocicleta',
    texto: () => 'Mantén tu moto afinada y con las llantas bien infladas: así gasta menos gasolina en cada viaje.',
  },
  {
    id: 'transporte-publico',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => r.medio === 'camion_urbano' || r.medio === 'taxi_colectivo',
    texto: (r) =>
      `Para tus ${numero(km(r))} km ya eliges una de las mejores opciones. Invita a alguien de tu ruta a hacer lo mismo.`,
  },
  {
    id: 'viajes-menos',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => motorizado(r) && km(r) > 0,
    texto: (r) =>
      `Cada día que no viajas son ${numero(km(r) * 2)} km menos, ida y vuelta. Aprovecha asesorías y trámites en línea cuando se pueda.`,
  },
  {
    id: 'ruta-publica',
    categoria: 'transporte',
    actividad: 'traslado',
    aplica: (r) => r.medio === 'auto' || r.medio === 'motocicleta',
    texto: () => 'Revisa si hay una ruta de camión o colectivo que te deje cerca del Tec y úsala algunos días.',
  },
  {
    id: 'agrupar-pendientes',
    categoria: 'transporte',
    actividad: 'traslado',
    texto: () => 'Junta tus pendientes fuera del Tec en un mismo viaje para salir menos veces.',
  },

  // ===== Energía ==============================================================
  {
    id: 'luz-espera',
    categoria: 'energia',
    actividad: 'luz',
    aplica: (r) => Number(r.kwhBimestre) > 0,
    texto: (r) =>
      `Tu casa usa ${numero(r.kwhBimestre, 0)} kWh cada bimestre: desconecta los aparatos que se quedan en espera y cambia a focos LED.`,
  },
  {
    id: 'gas-cocina',
    categoria: 'energia',
    actividad: 'gas',
    aplica: usaGas,
    texto: (r) => `En tu casa usan ${numero(r.gasKgMes, 0)} kg de gas al mes: tapa las ollas al cocinar y revisa que no haya fugas.`,
  },
  {
    id: 'gas-boiler',
    categoria: 'energia',
    actividad: 'gas',
    aplica: usaGas,
    texto: () => 'Si el gas también calienta el agua, prende el boiler solo cuando se vaya a usar o considera uno de paso.',
  },
  {
    id: 'luz-natural',
    categoria: 'energia',
    actividad: 'luz',
    texto: () => 'Aprovecha la luz natural durante el día y apaga lo que no estés usando.',
  },
  {
    id: 'refrigerador',
    categoria: 'energia',
    actividad: 'luz',
    texto: () => 'Revisa que el refrigerador cierre bien y no esté pegado a la pared: así gasta menos luz.',
  },

  // ===== Alimentación =========================================================
  {
    id: 'res-cambiar',
    categoria: 'alimentacion',
    actividad: 'res',
    aplica: (r) => alMenos(r.res, ['3-4', '5-6', 'diario', 'varias-al-dia']),
    texto: (r) => `Comes res ${FRECUENCIA_TEXTO[r.res]}: cambia algunas de esas comidas por pollo, frijol o lenteja.`,
  },
  {
    id: 'res-porcion',
    categoria: 'alimentacion',
    actividad: 'res',
    aplica: (r) => r.res === '1-2',
    texto: () => 'Ya comes poca res. Cuando la comas, prefiere porciones chicas.',
  },
  {
    id: 'cerdo',
    categoria: 'alimentacion',
    actividad: 'cerdo',
    aplica: (r) => alMenos(r.cerdo, ['3-4', '5-6', 'diario', 'varias-al-dia']),
    texto: (r) => `Comes cerdo ${FRECUENCIA_TEXTO[r.cerdo]}: cambia algunas de esas comidas por frijol, lenteja o verduras.`,
  },
  {
    id: 'lacteos',
    categoria: 'alimentacion',
    actividad: 'lacteos',
    aplica: (r) => alMenos(r.lacteos, ['diario', 'varias-al-dia']),
    texto: (r) => `Comes lácteos ${FRECUENCIA_TEXTO[r.lacteos]}: elige porciones más chicas algunos días.`,
  },
  {
    id: 'pollo',
    categoria: 'alimentacion',
    actividad: 'pollo',
    aplica: (r) => alMenos(r.pollo, ['5-6', 'diario', 'varias-al-dia']),
    texto: (r) => `Comes pollo ${FRECUENCIA_TEXTO[r.pollo]}: alterna algunas de esas comidas con frijol, lenteja o huevo.`,
  },
  // Generales de alimentación (sin actividad): van al final como respaldo.
  // "plantas" aplica si la mitad o más de las comidas principales llevan carne.
  {
    id: 'plantas',
    categoria: 'alimentacion',
    actividad: null,
    aplica: (r) => comidasConCarne(r) >= COMIDAS_PRINCIPALES_SEMANA / 2,
    texto: () =>
      'La mitad o más de tus comidas principales llevan carne: haz que el frijol, la lenteja y las verduras sean el centro de más comidas en la semana.',
  },
  {
    id: 'agua-simple',
    categoria: 'alimentacion',
    actividad: null,
    texto: () =>
      'Prefiere agua simple en lugar de refrescos y jugos embotellados: el azúcar y el envase también generan emisiones.',
  },
  {
    id: 'temporada',
    categoria: 'alimentacion',
    actividad: null,
    texto: () => 'Compra fruta y verdura de temporada en el mercado de tu colonia.',
  },
  {
    id: 'desperdicio',
    categoria: 'alimentacion',
    actividad: null,
    texto: () => 'Sirve porciones que sí te vayas a terminar para no tirar comida.',
  },

  // ===== Consumo ==============================================================
  {
    id: 'celular-mas-tiempo',
    categoria: 'consumo',
    actividad: 'celular',
    aplica: (r) => r.celular === '1' || r.celular === '2',
    texto: (r) =>
      `Cambias de celular ${RENOVACION_TEXTO[r.celular]}: usarlo un año más reparte sus emisiones en más tiempo.`,
  },
  {
    id: 'computadora-mas-tiempo',
    categoria: 'consumo',
    actividad: 'computadora',
    aplica: (r) => r.computadora === '1' || r.computadora === '2',
    texto: (r) =>
      `Cambias de computadora ${RENOVACION_TEXTO[r.computadora]}: usarla un año más reparte sus emisiones en más tiempo.`,
  },
  {
    id: 'ropa',
    categoria: 'consumo',
    actividad: 'ropa',
    aplica: (r) => Number(r.prendasAnio) > 0,
    texto: (r) =>
      `Compras ${numero(r.prendasAnio, 0)} prendas nuevas al año: prueba la ropa de segunda mano o los intercambios con tus amistades.`,
  },
  {
    id: 'internet',
    categoria: 'consumo',
    actividad: 'internet',
    aplica: (r) => Number(r.horasInternet) > 0,
    texto: (r) =>
      `Usas dispositivos ${numero(r.horasInternet)} horas al día: baja la calidad del video cuando no la necesites y cierra lo que no uses.`,
  },
  {
    id: 'reacondicionado',
    categoria: 'consumo',
    actividad: 'celular',
    aplica: (r) => r.celular === '3' || r.celular === '4+',
    texto: () => 'Cuando te toque cambiar de celular, considera uno reacondicionado.',
  },
  {
    id: 'reparar',
    categoria: 'consumo',
    actividad: null,
    texto: () => 'Repara antes de reemplazar: muchas fallas de celular o computadora tienen arreglo.',
  },
  {
    id: 'acopio',
    categoria: 'consumo',
    actividad: null,
    texto: () => 'Cuando ya no uses un aparato, llévalo a un centro de acopio de electrónicos.',
  },
];
