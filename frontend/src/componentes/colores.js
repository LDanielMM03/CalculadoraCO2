// Color fijo de cada categoría en las gráficas (dona, barras de desglose,
// tapete, gráfica de actividades, simulador y sus leyendas). El color sigue a
// la categoría, no a su lugar en el ranking, para que se reconozca igual en
// todas las vistas del sistema EcoTrack Campus (Stitch).
// Las clases van escritas completas porque Tailwind solo genera las que
// encuentra tal cual en el código.

/** Clase de fondo de cada categoría. */
export const FONDO_CATEGORIA = {
  transporte: 'bg-cat-transporte',
  alimentacion: 'bg-cat-alimentacion',
  energia: 'bg-cat-energia',
  consumo: 'bg-cat-consumo',
};

/** Clase de color de texto / trazo SVG de cada categoría. */
export const TEXTO_CATEGORIA = {
  transporte: 'text-cat-transporte',
  alimentacion: 'text-cat-alimentacion',
  energia: 'text-cat-energia',
  consumo: 'text-cat-consumo',
};

/** Variable CSS de cada categoría, para quien pinta en un <canvas> (Chart.js). */
export const TOKEN_CATEGORIA = {
  transporte: '--cat-transporte',
  alimentacion: '--cat-alimentacion',
  energia: '--cat-energia',
  consumo: '--cat-consumo',
};
