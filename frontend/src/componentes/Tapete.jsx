// =============================================================================
// Tapete.jsx - Visualización proporcional por categorías
// -----------------------------------------------------------------------------
// Dibuja la huella como una banda proporcional por categoría entre dos cenefas
// de greca, armonizada con la paleta clara EcoTrack Campus de Stitch.
//   - cada franja lleva encima una pestaña del mismo ancho con su nombre y kg;
//   - cada escalón de la cenefa equivale a una cantidad fija de kg;
//   - el tapete se despliega de izquierda a derecha al aparecer.
// =============================================================================

import { motion, useReducedMotion } from 'motion/react';
import { ICONOS_CATEGORIA } from './iconos';
import { FONDO_CATEGORIA } from './colores';
import { NOMBRES_CATEGORIA, formatearKg } from '../logica/calculo';

// Contraste óptimo para el texto sobre cada color de categoría en tema claro.
const TINTA_CATEGORIA = {
  transporte: 'text-white',
  alimentacion: 'text-on-secondary-fixed',
  energia: 'text-tertiary',
  consumo: 'text-white',
};

const color = (categoria) => `${FONDO_CATEGORIA[categoria]} ${TINTA_CATEGORIA[categoria]}`;

// Desde qué ancho de su pestaña cabe COMPLETO el nombre de cada categoría (y
// después también los kg). Un nombre nunca se corta: si no cabe, solo se ve
// el ícono. Van escritas completas porque Tailwind solo genera las clases que
// encuentra tal cual en el código.
const CABE = {
  alimentacion: { alinear: '@[168px]:justify-start', nombre: '@[168px]:inline', kg: '@[244px]:inline' },
  transporte: { alinear: '@[152px]:justify-start', nombre: '@[152px]:inline', kg: '@[228px]:inline' },
  energia: { alinear: '@[124px]:justify-start', nombre: '@[124px]:inline', kg: '@[200px]:inline' },
  consumo: { alinear: '@[128px]:justify-start', nombre: '@[128px]:inline', kg: '@[204px]:inline' },
};

// Textura sutil de trama horizontal sobre las franjas de color.
const TRAMA = {
  backgroundImage:
    'repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.1) 0 2px, transparent 2px 6px)',
};

/** Elige cuántos kg vale un escalón de la greca para que se puedan contar. */
export function kgPorEscalon(total) {
  if (total <= 6000) return 100;
  if (total <= 30000) return 500;
  return 1000;
}

/**
 * @param {Array<{categoria: string, kg: number}>} datos  Ordenados de mayor a menor
 * @param {boolean} grande     Versión extendida: más alta, con pestañas y greca que mide
 * @param {boolean} tejer      Anima el despliegue al aparecer
 * @param {boolean} leyenda    Muestra la lista con kg y porcentaje debajo
 * @param {number}  columnas   1 o 2 columnas para la leyenda
 */
export default function Tapete({ datos, grande = false, tejer = false, leyenda = true, columnas = 2 }) {
  const reducir = useReducedMotion();
  const total = datos.reduce((suma, d) => suma + d.kg, 0);
  const porcentaje = (kg) => (total > 0 ? (kg / total) * 100 : 0);
  const visibles = datos.filter((d) => d.kg > 0);

  // En versión grande, la greca mide: N escalones = total / kg por escalón.
  const escalon = kgPorEscalon(total);
  const estiloGreca =
    grande && total > 0
      ? { WebkitMaskSize: `calc(100% / ${total / escalon}) 10px`, maskSize: `calc(100% / ${total / escalon}) 10px` }
      : undefined;

  const animacion = tejer
    ? {
        initial: reducir ? { opacity: 0 } : { clipPath: 'inset(0 100% 0 0)' },
        animate: reducir ? { opacity: 1 } : { clipPath: 'inset(0 0% 0 0)' },
        transition: { duration: reducir ? 0.2 : 0.85, ease: [0.23, 1, 0.32, 1] },
      }
    : {};

  return (
    <div className="w-full">
      {/* Pestañas del mismo ancho que cada franja (solo en versión grande).
          Cada pestaña es un "container": decide qué mostrar según su propio
          ancho (ícono siempre; el nombre y luego los kg solo cuando caben
          completos, ver CABE). */}
      {grande && total > 0 && (
        <div className="flex gap-1" aria-hidden="true">
          {visibles.map((d) => {
            const Icono = ICONOS_CATEGORIA[d.categoria];
            return (
              <div key={d.categoria} className="@container min-w-[28px]" style={{ flexGrow: d.kg, flexBasis: 0 }}>
                <div
                  className={`flex h-9 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-t-xl px-2.5 ${CABE[d.categoria].alinear} ${color(d.categoria)}`}
                  title={`${NOMBRES_CATEGORIA[d.categoria]}: ${formatearKg(d.kg)} kg`}
                >
                  <Icono size={17} weight="bold" className="shrink-0" />
                  <span className={`etiqueta hidden tracking-[0.06em] ${CABE[d.categoria].nombre}`}>
                    {NOMBRES_CATEGORIA[d.categoria]}
                  </span>
                  <span className={`cifra ml-auto hidden shrink-0 text-xs font-bold ${CABE[d.categoria].kg}`}>
                    {formatearKg(d.kg)} kg
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <motion.div {...animacion} aria-hidden="true">
        <div className="greca text-primary/30" style={estiloGreca} />
        <div className={`my-1 flex gap-1 ${grande ? 'h-20 sm:h-24' : 'h-16 sm:h-20'}`}>
          {total > 0 ? (
            visibles.map((d) => (
              <div
                key={d.categoria}
                // Sin padding en la franja: así su ancho coincide exactamente con su pestaña.
                className={`flex min-w-[28px] items-end overflow-hidden rounded-xl shadow-2xs ${color(d.categoria)}`}
                style={{ flexGrow: d.kg, flexBasis: 0, ...TRAMA }}
              >
                {!grande && porcentaje(d.kg) >= 18 && (
                  <span
                    className={`whitespace-nowrap p-2.5 text-xs font-bold leading-tight sm:p-3 ${
                      porcentaje(d.kg) >= 40 ? '' : 'hidden md:inline'
                    }`}
                  >
                    {NOMBRES_CATEGORIA[d.categoria]}
                  </span>
                )}
              </div>
            ))
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-xl bg-surface-container-low text-sm text-on-surface-variant">
              Sin emisiones en estas categorías
            </div>
          )}
        </div>
        <div className="greca greca-invertida text-primary/30" style={estiloGreca} />
      </motion.div>

      {grande && total > 0 && (
        <p className="mt-2 text-xs font-medium text-on-surface-variant">
          Cada escalón de la cenefa equivale a <span className="cifra font-semibold text-primary">{formatearKg(escalon)} kg</span>.
        </p>
      )}

      {leyenda && (
        <ol
          className={`mt-4 grid grid-cols-1 gap-2.5 ${
            // Por renglones: de izquierda a derecha se lee el ranking (1 2 / 3 4).
            columnas === 2 ? 'sm:grid-cols-2' : ''
          }`}
        >
          {datos.map((d) => (
            <li
              key={d.categoria}
              className="flex items-center gap-3 rounded-xl bg-surface-container-low px-3.5 py-2.5 text-sm transition-colors hover:bg-surface-container"
            >
              <span className={`size-3 shrink-0 rounded-full ${FONDO_CATEGORIA[d.categoria]}`} aria-hidden="true" />
              <span className="flex-1 font-semibold text-on-surface">{NOMBRES_CATEGORIA[d.categoria]}</span>
              <span className="cifra text-xs font-semibold text-on-surface-variant">
                ({Math.round(porcentaje(d.kg))}%)
              </span>
              <span className="cifra min-w-[4.75rem] whitespace-nowrap text-right font-bold text-primary">
                {formatearKg(d.kg)} kg
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
