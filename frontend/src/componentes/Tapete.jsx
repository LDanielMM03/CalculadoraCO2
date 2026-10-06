// =============================================================================
// Tapete.jsx - La firma visual de la app
// -----------------------------------------------------------------------------
// Dibuja la huella como un tapete de Teotitlán: una franja por categoría,
// con un ancho proporcional a sus kg, entre dos cenefas de greca.
// En resultados:
//   - cada franja lleva encima una pestaña del mismo ancho con su nombre y kg;
//   - cada escalón de la cenefa equivale a una cantidad fija de kg;
//   - el tapete se "teje" de izquierda a derecha al aparecer.
// =============================================================================

import { motion, useReducedMotion } from 'motion/react';
import { Bus, Lightning, ForkKnife, TShirt } from '@phosphor-icons/react';
import { NOMBRES_CATEGORIA, formatearKg } from '../logica/calculo';

// Clases de color por posición: la categoría que más pesa usa el verde más intenso.
const COLORES = [
  'bg-franja-1 text-sobre-franja-1',
  'bg-franja-2 text-sobre-franja-2',
  'bg-franja-3 text-sobre-franja-3',
  'bg-franja-4 text-sobre-franja-4',
];
const MUESTRAS = ['bg-franja-1', 'bg-franja-2', 'bg-franja-3', 'bg-franja-4'];
const ICONOS = { transporte: Bus, energia: Lightning, alimentacion: ForkKnife, consumo: TShirt };

// Textura sutil de trama: líneas horizontales finas, como hilos de lana.
const TRAMA = {
  backgroundImage: 'repeating-linear-gradient(0deg, rgb(255 255 255 / 0.07) 0 2px, transparent 2px 5px)',
};

/** Elige cuántos kg vale un escalón de la greca para que se puedan contar. */
export function kgPorEscalon(total) {
  if (total <= 6000) return 100;
  if (total <= 30000) return 500;
  return 1000;
}

/**
 * @param {Array<{categoria: string, kg: number}>} datos  Ordenados de mayor a menor
 * @param {boolean} grande     Versión de resultados: más alta, con pestañas y greca que mide
 * @param {boolean} tejer      Anima el tejido al aparecer
 * @param {boolean} leyenda    Muestra la lista con kg y porcentaje debajo
 * @param {number}  columnas   1 o 2 columnas para la leyenda
 */
export default function Tapete({ datos, grande = false, tejer = false, leyenda = true, columnas = 2 }) {
  const reducir = useReducedMotion();
  const total = datos.reduce((suma, d) => suma + d.kg, 0);
  const porcentaje = (kg) => (total > 0 ? (kg / total) * 100 : 0);
  const visibles = datos.filter((d) => d.kg > 0);

  // En resultados, la greca mide: N escalones = total / kg por escalón.
  const escalon = kgPorEscalon(total);
  const estiloGreca =
    grande && total > 0
      ? { WebkitMaskSize: `calc(100% / ${total / escalon}) 10px`, maskSize: `calc(100% / ${total / escalon}) 10px` }
      : undefined;

  const animacion = tejer
    ? {
        initial: reducir ? { opacity: 0 } : { clipPath: 'inset(0 100% 0 0)' },
        animate: reducir ? { opacity: 1 } : { clipPath: 'inset(0 0% 0 0)' },
        transition: { duration: reducir ? 0.2 : 0.9, ease: [0.23, 1, 0.32, 1] },
      }
    : {};

  return (
    <div className="w-full">
      {/* Pestañas del mismo ancho que cada franja (solo en resultados).
          Cada pestaña es un "container": decide qué mostrar según su propio
          ancho (ícono siempre, nombre desde 90px, kg desde 160px). */}
      {grande && total > 0 && (
        <div className="flex gap-[3px]" aria-hidden="true">
          {visibles.map((d) => {
            const Icono = ICONOS[d.categoria];
            return (
              <div key={d.categoria} className="@container min-w-[28px]" style={{ flexGrow: d.kg, flexBasis: 0 }}>
                <div
                  className={`flex h-9 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-t-[6px] px-2 text-sm @[90px]:justify-start ${COLORES[datos.indexOf(d)]}`}
                  title={`${NOMBRES_CATEGORIA[d.categoria]}: ${formatearKg(d.kg)} kg`}
                >
                  <Icono size={18} className="shrink-0" />
                  <span className="hidden font-medium @[90px]:inline">{NOMBRES_CATEGORIA[d.categoria]}</span>
                  <span className="cifra hidden opacity-80 @[160px]:inline">{formatearKg(d.kg)} kg</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <motion.div {...animacion} aria-hidden="true">
        <div className="greca text-franja-1" style={estiloGreca} />
        <div className={`my-1 flex gap-[3px] ${grande ? 'h-28 sm:h-36' : 'h-20 sm:h-24'}`}>
          {total > 0 ? (
            visibles.map((d, i) => (
              <div
                key={d.categoria}
                // Sin padding en la franja: así su ancho coincide exactamente con su pestaña.
                className={`flex min-w-[28px] items-end overflow-hidden rounded-[3px] ${COLORES[datos.indexOf(d)]}`}
                style={{ flexGrow: d.kg, flexBasis: 0, ...TRAMA }}
              >
                {/* Sin pestañas (inicio), se rotulan las franjas anchas. */}
                {!grande && porcentaje(d.kg) >= 18 && (
                  <span
                    className={`whitespace-nowrap p-2 text-sm font-medium leading-tight sm:p-3 ${
                      porcentaje(d.kg) >= 40 ? '' : 'hidden md:inline'
                    }`}
                  >
                    {NOMBRES_CATEGORIA[d.categoria]}
                  </span>
                )}
              </div>
            ))
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-[3px] bg-seleccion text-sm text-texto-2">
              Sin emisiones en estas categorías
            </div>
          )}
        </div>
        <div className="greca greca-invertida text-franja-1" style={estiloGreca} />
      </motion.div>

      {grande && total > 0 && (
        <p className="mt-2 text-sm text-texto-2">Cada escalón de la cenefa equivale a {formatearKg(escalon)} kg.</p>
      )}

      {leyenda && (
        <ol
          className={`mt-5 grid grid-cols-1 gap-x-10 gap-y-3 ${
            columnas === 2 ? 'sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-2' : ''
          }`}
        >
          {datos.map((d, i) => (
            <li key={d.categoria} className="flex items-baseline gap-3">
              <span className={`size-3 shrink-0 translate-y-[1px] rounded-[2px] ${MUESTRAS[i]}`} aria-hidden="true" />
              <span className="flex-1 font-medium">{NOMBRES_CATEGORIA[d.categoria]}</span>
              <span className="cifra text-sm text-texto-2">{Math.round(porcentaje(d.kg))}%</span>
              <span className="cifra min-w-[5.5rem] whitespace-nowrap text-right">{formatearKg(d.kg)} kg</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
