// =============================================================================
// PromedioPorCarrera.jsx - Barras con la huella promedio de cada carrera
// -----------------------------------------------------------------------------
// Una fila por carrera con datos suficientes, de mayor a menor (la API ya las
// manda ordenadas). Todas las barras usan la misma escala y el mismo color;
// si se eligió una carrera en el filtro, esa va en verde y las demás en grafito.
// Las carreras sin datos suficientes se listan aparte, sin promedio.
// Una línea vertical marca el promedio del grupo (cuando no hay filtro de
// carrera) para ver qué carreras quedan arriba o abajo de él.
// Es una lista de texto, así que un lector de pantalla puede leer cada valor.
// =============================================================================

import { Fragment } from 'react';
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

  const colorBarra = (carrera) => {
    if (!resaltada) return 'bg-franja-2';
    return carrera === resaltada ? 'bg-tu' : 'bg-referencia';
  };

  return (
    <>
      {/* Puede pasar que el grupo tenga 5 o más respuestas repartidas en
          carreras que, cada una, tienen menos de 5. */}
      {conDatos.length === 0 && (
        <p className="border-y border-divisor py-4 text-texto-2">
          Ninguna carrera tiene todavía {minimo} respuestas o más en este grupo.
        </p>
      )}
      {mostrarLinea && (
        <p className="mb-3 flex items-center gap-2 text-sm text-texto-2">
          <span className="h-4 w-0.5 bg-texto" aria-hidden="true" />
          La línea marca el {referencia.etiqueta}:{' '}
          <span className="cifra font-medium text-texto">{formatearKg(referencia.kg)} kg</span>
        </p>
      )}
      <ol className="divide-y divide-divisor border-y border-divisor empty:hidden">
        {conDatos.map((c) => {
          const elegida = c.carrera === resaltada;
          return (
            <li
              key={c.carrera}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,18rem)_1fr_auto]"
            >
              <div className="col-span-2 sm:col-span-1">
                <span className={elegida ? 'font-semibold' : 'font-medium'}>
                  {c.carrera}
                  {elegida && <span className="sr-only"> (carrera elegida)</span>}
                </span>
                <span className="block text-sm text-texto-2">
                  <span className="cifra">{respuestasTexto(c.respuestas)}</span>
                </span>
              </div>
              <div className="relative flex items-center">
                <Barra proporcion={c.promedioTotal / escala} color={colorBarra(c.carrera)} grosor="h-3.5" />
                {/* Línea del promedio: en escritorio cubre la fila completa y se ve continua. */}
                {mostrarLinea && (
                  <span
                    className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 bg-texto outline outline-fondo sm:-inset-y-3.5"
                    style={{ left: `${(referencia.kg / escala) * 100}%` }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className={`cifra min-w-[5.5rem] whitespace-nowrap text-right ${elegida ? 'font-semibold' : ''}`}>
                {formatearKg(c.promedioTotal)} kg
              </span>
            </li>
          );
        })}
      </ol>

      {sinDatos.length > 0 && (
        <p className="mt-5 max-w-[75ch] text-sm leading-relaxed text-texto-2">
          <span className="font-medium">Sin datos suficientes todavía</span> (menos de {minimo} respuestas):{' '}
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
