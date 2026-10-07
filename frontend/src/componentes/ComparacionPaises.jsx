// =============================================================================
// ComparacionPaises.jsx - Frente a México y el mundo
// -----------------------------------------------------------------------------
// Compara una huella (la del estudiante o el promedio del Tec) con las
// emisiones por persona de México y otros países (datos/referencias.js).
// Las barras usan la misma escala, en toneladas, de mayor a menor; la huella
// propia se resalta en verde y las referencias van en grafito.
//
// Las cifras de los países incluyen TODAS sus emisiones (industria,
// agricultura, electricidad...) y la calculadora solo cuatro categorías de la
// vida diaria: por eso la pantalla lo aclara antes de la gráfica.
// No depende de la API: se ve aunque el servidor no responda.
// =============================================================================

import { Fragment } from 'react';
import { EMISIONES_POR_PERSONA, FUENTES_PAISES } from '../datos/referencias';
import Barra from './Barra';

const formatoToneladas = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * @param {string} titulo       Título de la sección
 * @param {string} etiqueta     Nombre de la huella propia ("Tú", "Promedio del Tec"...)
 * @param {string} detalle      Texto pequeño bajo la etiqueta (por ejemplo, "39 respuestas")
 * @param {number} kg           Huella propia en kg de CO2e al año
 * @param {string} aclaracion   Por qué la comparación es solo de escala
 */
export default function ComparacionPaises({ titulo, etiqueta, detalle, kg, aclaracion }) {
  const propia = { id: 'propia', nombre: etiqueta, toneladas: kg / 1000, propia: true };
  const filas = [...EMISIONES_POR_PERSONA, propia].sort((a, b) => b.toneladas - a.toneladas);
  const escala = Math.max(...filas.map((f) => f.toneladas)) || 1;

  // Fuentes en el orden en que aparecen en la lista, con los países de cada una.
  const fuentes = Object.entries(FUENTES_PAISES).map(([clave, fuente]) => ({
    ...fuente,
    clave,
    paises: EMISIONES_POR_PERSONA.filter((p) => p.fuente === clave),
  }));

  return (
    <section aria-labelledby="titulo-paises">
      <h2 id="titulo-paises" className="text-2xl font-semibold tracking-tight">
        {titulo}
      </h2>
      <p className="mt-2 max-w-[65ch] leading-relaxed text-texto-2">
        Las cifras de cada país suman todas sus emisiones (industria, generación de electricidad, agricultura, residuos
        y más) y las dividen entre sus habitantes. {aclaracion}
      </p>

      <ol className="mt-6 divide-y divide-divisor border-y border-divisor">
        {filas.map((f) => (
          <li
            key={f.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,13rem)_1fr_auto]"
          >
            <div className="col-span-2 sm:col-span-1">
              <span className={f.propia ? 'font-semibold' : 'font-medium'}>{f.nombre}</span>
              <span className="block text-sm text-texto-2">
                {f.propia ? detalle : `${FUENTES_PAISES[f.fuente].corta}, ${f.anio}`}
              </span>
            </div>
            <Barra
              proporcion={f.toneladas / escala}
              color={f.propia ? 'bg-tu' : 'bg-referencia'}
              grosor="h-3.5"
            />
            <span className={`cifra min-w-[4.5rem] whitespace-nowrap text-right ${f.propia ? 'font-semibold' : ''}`}>
              {formatoToneladas.format(f.toneladas)} t
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-5 max-w-[75ch] space-y-1.5 text-sm leading-relaxed text-texto-2">
        <p>Toneladas de CO₂e por persona al año. Las cifras de los países no incluyen bosques ni uso de suelo.</p>
        {fuentes.map((fuente) => (
          <p key={fuente.clave}>
            <span className="font-medium">
              {fuente.paises.map((p, i) => (
                <Fragment key={p.id}>
                  {i > 0 && (i === fuente.paises.length - 1 ? ' y ' : ', ')}
                  {i > 0 ? (p.enTexto ?? p.nombre) : p.nombre}
                </Fragment>
              ))}
              :
            </span>{' '}
            <a
              href={fuente.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-divisor underline-offset-[0.2em] hover:decoration-texto-2"
            >
              {fuente.cita}
            </a>
            {/* Año de los datos de esta fuente (todos sus países usan el mismo). */}
            . Datos de {fuente.paises[0].anio}.
          </p>
        ))}
      </div>
    </section>
  );
}
