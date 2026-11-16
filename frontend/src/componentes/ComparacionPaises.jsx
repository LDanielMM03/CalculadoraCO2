// =============================================================================
// ComparacionPaises.jsx - Frente a México y el mundo (Stitch: Benchmarking Global)
// -----------------------------------------------------------------------------
// Compara una huella (la del estudiante o el promedio del Tec) con las
// emisiones por persona de México y otros países (datos/referencias.js).
// Las barras usan la misma escala, en toneladas, de mayor a menor.
//
// Las cifras de los países incluyen TODAS sus emisiones (industria,
// agricultura, electricidad...) y la calculadora solo cuatro categorías de la
// vida diaria: por eso la pantalla lo aclara antes de la gráfica.
// No depende de la API: se ve aunque el servidor no responda.
// =============================================================================

import { Fragment } from 'react';
import { BookOpenText, GlobeHemisphereWest } from '@phosphor-icons/react';
import { EMISIONES_POR_PERSONA, FUENTES_PAISES } from '../datos/referencias';
import Barra from './Barra';

const formatoToneladas = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Siglas visuales estilo Stitch para cada fila de referencia internacional.
const CODIGO_PAIS = {
  mexico: 'MEX',
  brasil: 'BRA',
  mundo: 'MUN',
  'union-europea': 'UE',
  'estados-unidos': 'USA',
};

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

  const siglaPropia = etiqueta === 'Tú' ? 'TÚ' : 'TEC';

  return (
    <section
      aria-labelledby="titulo-paises"
      className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="etiqueta inline-flex items-center gap-1.5 text-secondary">
            <GlobeHemisphereWest size={16} weight="bold" aria-hidden="true" />
            Benchmarking Climático Internacional
          </span>
          <h2 id="titulo-paises" className="mt-1.5 font-display text-2xl font-bold text-primary">
            {titulo}
          </h2>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary-container px-3.5 py-1 text-xs font-bold text-on-secondary-fixed-variant">
          INECC · EDGAR JRC
        </span>
      </div>

      <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-on-surface-variant sm:text-base">
        Las cifras de cada país suman todas sus emisiones (industria, generación de electricidad, agricultura, residuos
        y más) y las dividen entre sus habitantes. {aclaracion}
      </p>

      <ol className="mt-6 space-y-3">
        {filas.map((f) => {
          const esMexico = f.id === 'mexico';
          const codigo = f.propia ? siglaPropia : (CODIGO_PAIS[f.id] ?? 'REF');
          return (
            <li
              key={f.id}
              className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 rounded-xl p-3.5 transition-colors sm:grid-cols-[minmax(0,16rem)_1fr_auto] sm:p-4 ${
                f.propia
                  ? 'bg-seleccion ring-1 ring-primary-container/25'
                  : esMexico
                    ? 'bg-surface-container'
                    : 'bg-surface-container-low hover:bg-surface-container/75'
              }`}
            >
              <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                <span
                  aria-hidden="true"
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold ${
                    f.propia
                      ? 'bg-primary-container text-on-primary shadow-xs'
                      : esMexico
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container-highest text-on-surface'
                  }`}
                >
                  {codigo}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`font-display text-sm font-bold sm:text-base ${f.propia ? 'text-primary' : 'text-on-surface'}`}>
                      {f.nombre}
                    </span>
                    {esMexico && (
                      <span className="rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
                        LÍNEA BASE
                      </span>
                    )}
                  </div>
                  <span className="block text-xs text-on-surface-variant">
                    {f.propia ? detalle : `${FUENTES_PAISES[f.fuente].corta}, datos ${f.anio}`}
                  </span>
                </div>
              </div>

              <Barra
                proporcion={f.toneladas / escala}
                color={f.propia ? 'bg-primary-container' : esMexico ? 'bg-secondary' : 'bg-surface-dim'}
                grosor="h-6"
                pista="bg-surface-container-lowest"
              />

              <div className="min-w-[5rem] text-right">
                <span
                  className={`cifra block font-display text-base font-bold sm:text-lg ${
                    f.propia ? 'text-primary' : esMexico ? 'text-secondary' : 'text-on-surface'
                  }`}
                >
                  {formatoToneladas.format(f.toneladas)} t
                </span>
                <span className="block text-[11px] font-medium text-on-surface-variant">CO₂e / hab</span>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Bloque metodológico y cita bibliográfica estilo Stitch */}
      <div className="mt-6 rounded-xl bg-surface-container-low p-4 sm:p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider text-primary uppercase">
          <BookOpenText size={17} weight="bold" aria-hidden="true" />
          Nota metodológica y fuentes oficiales
        </div>
        <div className="space-y-1.5 text-xs leading-relaxed text-on-surface-variant sm:text-sm">
          <p>Toneladas de CO₂e por persona al año. Las cifras de los países no incluyen bosques ni uso de suelo.</p>
          {fuentes.map((fuente) => (
            <p key={fuente.clave}>
              <span className="font-semibold text-on-surface">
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
                className="font-medium text-primary underline decoration-outline-variant underline-offset-[0.2em] hover:decoration-primary"
              >
                {fuente.cita}
              </a>
              {/* Año de los datos de esta fuente (todos sus países usan el mismo). */}
              . Datos de {fuente.paises[0].anio}.
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
