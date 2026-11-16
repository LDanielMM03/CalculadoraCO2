// =============================================================================
// PromedioPorCarrera.jsx - Barras con la huella promedio de cada carrera
// -----------------------------------------------------------------------------
// Una fila por carrera con datos suficientes, de mayor a menor (la API ya las
// manda ordenadas). Todas las barras usan la misma escala:
//   - si se eligió una carrera en el filtro, se destaca en esmeralda;
//   - la carrera con menor huella promedio se distingue con tono menta;
//   - las carreras sin datos suficientes se listan aparte, sin promedio.
// Una línea vertical marca el promedio del grupo (cuando no hay filtro de
// carrera) para ver qué carreras quedan arriba o abajo de él.
// =============================================================================

import { Fragment } from 'react';
import { Leaf } from '@phosphor-icons/react';
import { formatearKg } from '../logica/calculo';
import Barra from './Barra';

const respuestasTexto = (n) => `${n} ${n === 1 ? 'respuesta' : 'respuestas'}`;

/**
 * @param {Array<{carrera, respuestas, suficientes, promedioTotal}>} carreras  Desde la API
 * @param {string} resaltada  Carrera elegida en el filtro ('' si ninguna)
 * @param {number} minimo     Respuestas necesarias para mostrar un promedio
 * @param {{kg: number, etiqueta: string}|null} referencia  Promedio que marca la línea (o null);
 *        etiqueta en minúsculas, para ir dentro de una oración ("promedio del Tec")
 */
export default function PromedioPorCarrera({ carreras, resaltada, minimo, referencia }) {
  const conDatos = carreras.filter((c) => c.suficientes);
  const sinDatos = carreras.filter((c) => !c.suficientes);
  // La escala incluye la referencia para que su línea nunca quede fuera.
  const escala = Math.max(...conDatos.map((c) => c.promedioTotal), referencia?.kg ?? 0, 1);
  const mostrarLinea = referencia && conDatos.length > 0;
  const menorPromedio = conDatos.length > 1 ? Math.min(...conDatos.map((c) => c.promedioTotal)) : null;

  const colorBarra = (c) => {
    if (resaltada && c.carrera === resaltada) return 'bg-primary-container';
    if (!resaltada && menorPromedio !== null && c.promedioTotal === menorPromedio) return 'bg-secondary-fixed';
    return 'bg-surface-dim';
  };

  return (
    <>
      {/* Puede pasar que el grupo tenga 5 o más respuestas repartidas en
          carreras que, cada una, tienen menos de 5. */}
      {conDatos.length === 0 && (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
          Ninguna carrera tiene todavía {minimo} respuestas o más en este grupo.
        </p>
      )}

      {mostrarLinea && (
        <p className="mb-4 inline-flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface-variant">
          <span className="h-3.5 w-0.5 rounded-full bg-primary" aria-hidden="true" />
          La línea vertical marca el {referencia.etiqueta}:{' '}
          <span className="cifra font-bold text-primary">{formatearKg(referencia.kg)} kg</span>
        </p>
      )}

      <ol className="space-y-3 empty:hidden">
        {conDatos.map((c) => {
          const elegida = c.carrera === resaltada;
          const esMenor = menorPromedio !== null && c.promedioTotal === menorPromedio;
          return (
            <li
              key={c.carrera}
              className={`rounded-xl p-3.5 transition-colors ${
                elegida ? 'bg-seleccion ring-1 ring-primary-container/25' : 'bg-surface-container-low/65 hover:bg-surface-container-low'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {esMenor && !elegida && (
                    <Leaf size={15} weight="fill" className="shrink-0 text-secondary" aria-hidden="true" />
                  )}
                  <span className={`text-sm font-bold sm:text-base ${elegida ? 'text-primary' : 'text-on-surface'}`}>
                    {c.carrera}
                    {elegida && <span className="sr-only"> (carrera elegida)</span>}
                  </span>
                  {elegida && (
                    <span className="rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
                      FILTRO ACTIVO
                    </span>
                  )}
                  <span className="text-xs font-medium text-on-surface-variant">
                    · <span className="cifra">{respuestasTexto(c.respuestas)}</span>
                  </span>
                </div>
                <span
                  className={`cifra font-display text-sm font-bold sm:text-base ${
                    elegida ? 'text-primary' : esMenor ? 'text-secondary' : 'text-on-surface-variant'
                  }`}
                >
                  {formatearKg(c.promedioTotal)} kg CO₂e
                </span>
              </div>

              <div className="relative flex items-center">
                <Barra
                  proporcion={c.promedioTotal / escala}
                  color={colorBarra(c)}
                  grosor="h-7"
                  pista="bg-surface-container-lowest"
                />
                {/* Línea del promedio alineada al interior de la pista (inset-x-1 compensa el p-1 de Barra). */}
                {mostrarLinea && (
                  <span className="pointer-events-none absolute inset-x-1 -inset-y-1" aria-hidden="true">
                    <span
                      className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-primary ring-1 ring-white"
                      style={{ left: `${(referencia.kg / escala) * 100}%` }}
                    />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {sinDatos.length > 0 && (
        <p className="mt-5 rounded-xl bg-surface-container-low p-4 text-xs leading-relaxed text-on-surface-variant sm:text-sm">
          <span className="font-semibold text-on-surface">Sin datos suficientes todavía</span> (menos de {minimo}{' '}
          respuestas):{' '}
          {/* La coma va fuera del nombre para que la línea pueda partirse ahí. */}
          {sinDatos.map((c, i) => (
            <Fragment key={c.carrera}>
              <span className="whitespace-nowrap">
                {c.carrera} (<span className="cifra">{c.respuestas}</span>)
              </span>
              {i < sinDatos.length - 1 ? ', ' : '.'}
            </Fragment>
          ))}
        </p>
      )}
    </>
  );
}
