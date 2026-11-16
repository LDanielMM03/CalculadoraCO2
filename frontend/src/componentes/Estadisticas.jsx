// =============================================================================
// Estadisticas.jsx - Pantalla de estadísticas grupales (Stitch: Comparativa)
// -----------------------------------------------------------------------------
// Muestra los promedios anónimos de las respuestas enviadas:
//   - filtros por carrera y semestre (arriba, afectan a toda la pantalla);
//   - tarjeta maestra con el promedio total y el desglose por categoría;
//   - promedio por carrera + Podio Verde del Campus (calculado con datos reales);
//   - el promedio del grupo frente a México y otros países.
// Si el grupo tiene menos respuestas que el mínimo, no se muestra ningún
// promedio: así nadie puede ser identificado.
// =============================================================================

import { useState } from 'react';
import {
  ArrowClockwise,
  ArrowLeft,
  Buildings,
  CaretDown,
  ChartBar,
  GlobeHemisphereWest,
  Medal,
  ShieldCheck,
  SquaresFour,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useEstadisticas } from '../hooks/useEstadisticas';
import { CATEGORIAS, formatearKg } from '../logica/calculo';
import { CARRERAS, SEMESTRES } from '../datos/carreras';
import Tapete from './Tapete';
import Boton from './Boton';
import PromedioPorCarrera from './PromedioPorCarrera';
import ComparacionPaises from './ComparacionPaises';
import { CAMPO } from './campos/estilos';
import { enfocarTitulo } from '../enfoque';

// Texto del botón para regresar, según la pantalla de la que se vino.
const VOLVER = {
  inicio: 'Volver al inicio',
  cuestionario: 'Volver al cuestionario',
  resultados: 'Volver a tu resultado',
};

const SIN_FILTROS = { carrera: '', semestre: '' };

/** Describe el grupo elegido: "todo el Tec", "Ingeniería Civil en 5.º semestre"... */
function describirGrupo({ carrera, semestre }) {
  if (carrera && semestre) return `${carrera} en ${semestre}.º semestre`;
  if (carrera) return carrera;
  if (semestre) return `${semestre}.º semestre`;
  return 'todo el Tec';
}

// Lista desplegable nativa con el mismo estilo que las del cuestionario.
function Filtro({ id, etiqueta, valor, alCambiar, opciones, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="etiqueta block text-on-surface-variant">
        {etiqueta}
      </label>
      <div className="relative mt-1.5">
        <select
          id={id}
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          className={`${CAMPO} appearance-none border-outline-variant/60 pr-10`}
        >
          {opciones.map((op) => (
            <option key={op.valor} value={op.valor}>
              {op.texto}
            </option>
          ))}
        </select>
        <CaretDown
          size={18}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

// Esqueleto con la forma de la pantalla mientras llega la primera respuesta.
function Esqueleto() {
  return (
    <div className="space-y-6 motion-safe:animate-pulse" aria-hidden="true">
      <div className="h-56 rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl bg-surface-container-lowest sombra-tarjeta lg:col-span-8" />
        <div className="h-80 rounded-2xl bg-surface-container-lowest sombra-tarjeta lg:col-span-4" />
      </div>
    </div>
  );
}

// Aviso neutral cuando el grupo no alcanza el mínimo (no es un error).
function DatosInsuficientes({ datos, hayFiltros }) {
  const { respuestas, minimo, filtros } = datos;
  const titulo =
    respuestas === 0 && !hayFiltros ? 'Todavía no hay respuestas enviadas' : 'Aún no hay datos suficientes';
  const detalle =
    respuestas === 0
      ? hayFiltros
        ? `No hay respuestas de ${describirGrupo(filtros)}.`
        : `Cuando se envíen al menos ${minimo} resultados, aquí verás los promedios del Tec.`
      : `Hay ${respuestas} ${respuestas === 1 ? 'respuesta' : 'respuestas'} de ${describirGrupo(filtros)}. ` +
        `Para que nadie pueda ser identificado, mostramos promedios solo a partir de ${minimo}.`;

  return (
    <div className="rounded-2xl bg-surface-container-lowest p-8 sombra-tarjeta sm:p-10">
      <div className="max-w-xl">
        <span className="flex size-12 items-center justify-center rounded-xl bg-seleccion text-primary">
          <ShieldCheck size={26} weight="fill" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold text-primary">{titulo}</h2>
        <p className="mt-2 leading-relaxed text-on-surface-variant">{detalle}</p>
      </div>
    </div>
  );
}

/**
 * @param {string}   vistaPrevia  Pantalla desde la que se llegó (para el botón de regresar)
 * @param {Function} alVolver     Regresa a esa pantalla
 */
export default function Estadisticas({ vistaPrevia, alVolver }) {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  // Selector de enfoque visual estilo Stitch ('todo' muestra ambas secciones por defecto)
  const [seccionActiva, setSeccionActiva] = useState('todo');
  const { fase, datos, reintentar } = useEstadisticas(filtros);
  const hayFiltros = filtros.carrera !== '' || filtros.semestre !== '';
  const cambiarFiltro = (clave, valor) => setFiltros((previos) => ({ ...previos, [clave]: valor }));
  const quitarFiltros = () => setFiltros(SIN_FILTROS);

  // Mensaje corto para lectores de pantalla cada vez que cambian los datos.
  let anuncio = '';
  if (fase === 'cargando') anuncio = 'Cargando estadísticas…';
  else if (fase === 'error') anuncio = 'No pudimos cargar las estadísticas.';
  else if (datos?.suficientes)
    anuncio = `Promedio de ${describirGrupo(datos.filtros)}: ${formatearKg(datos.promedioTotal)} kg al año, con ${datos.respuestas} respuestas.`;
  else if (datos) anuncio = 'No hay datos suficientes para este grupo.';

  let contenido;
  if (fase === 'error') {
    contenido = (
      <div className="rounded-2xl bg-surface-container-lowest p-8 sombra-tarjeta sm:p-10">
        <div className="max-w-xl">
          <WarningCircle size={32} className="text-error" aria-hidden="true" />
          <h2 className="mt-3 font-display text-2xl font-bold text-primary">No pudimos cargar las estadísticas</h2>
          <p className="mt-2 leading-relaxed text-on-surface-variant">
            El servidor no respondió. Revisa tu conexión e inténtalo de nuevo en un momento.
          </p>
          <Boton className="mt-6" onClick={reintentar}>
            <ArrowClockwise size={20} aria-hidden="true" />
            Reintentar
          </Boton>
        </div>
      </div>
    );
  } else if (!datos) {
    contenido = <Esqueleto />;
  } else if (!datos.suficientes) {
    contenido = <DatosInsuficientes datos={datos} hayFiltros={hayFiltros} />;
  } else {
    // Los textos describen el grupo de los datos que se ven (los que mandó la
    // API), no el filtro recién elegido que todavía puede estar cargando.
    const grupo = datos.filtros;
    // Promedio por categoría, de mayor a menor, como lo espera el tapete.
    const ordenadas = CATEGORIAS.map((categoria) => ({ categoria, kg: datos.promedioPorCategoria[categoria] })).sort(
      (a, b) => b.kg - a.kg
    );
    // Podio verde real: las 3 carreras con menor huella promedio y datos suficientes.
    const podioVerde = [...datos.promedioPorCarrera]
      .filter((c) => c.suficientes)
      .sort((a, b) => a.promedioTotal - b.promedioTotal)
      .slice(0, 3);

    const mostrarCampus = seccionActiva === 'todo' || seccionActiva === 'campus';
    const mostrarGlobal = seccionActiva === 'todo' || seccionActiva === 'global';

    contenido = (
      // Al cambiar de filtro, lo anterior se atenúa (sin saltos) hasta que llegan los datos nuevos.
      <div className={`space-y-8 transition-opacity duration-200 ${fase === 'cargando' ? 'opacity-60' : ''}`}>
        {/* Tarjeta Maestra Bento del Grupo (estilo Stitch 04_comparativa) */}
        <section className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-6 sombra-elevada sm:p-8">
          <div
            className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-secondary-container/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1 text-xs font-bold text-secondary">
                <ShieldCheck size={16} weight="fill" aria-hidden="true" />
                Promedio Anónimo Consolidado
              </span>
              <span className="mt-4 text-xs font-semibold tracking-wide text-on-surface-variant uppercase">
                Huella Anual Promedio · {describirGrupo(grupo)}
              </span>
              <p className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span className="cifra font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
                  {formatearKg(datos.promedioTotal)}
                </span>
                <span className="font-display text-lg font-semibold text-on-surface-variant">kg CO₂e / año</span>
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-on-surface-variant">
                <span className="cifra rounded-lg bg-surface-container-low px-3 py-1.5 font-semibold text-primary">
                  {(datos.promedioTotal / 1000).toLocaleString('es-MX', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  t CO₂e
                </span>
                <span>
                  Basado en <strong className="cifra font-bold text-primary">{datos.respuestas}</strong> respuestas
                  anónimas
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Tapete datos={ordenadas} grande tejer />
            </div>
          </div>
        </section>

        {/* VISTA CAMPUS: Barras por carrera + Podio Verde del Campus */}
        {mostrarCampus && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12" aria-labelledby="titulo-por-carrera">
            <div className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-8 lg:col-span-8">
              <div>
                <div className="flex flex-col justify-between gap-3 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 id="titulo-por-carrera" className="font-display text-2xl font-bold text-primary">
                      Intensidad de Emisiones por Carrera
                    </h2>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Huella anual promedio por estudiante
                      {grupo.semestre ? ` en ${grupo.semestre}.º semestre` : ' en el campus'}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-on-surface-variant" aria-hidden="true">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-secondary-fixed" />
                      Menor huella
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-surface-dim" />
                      Promedios
                    </span>
                  </div>
                </div>

                <PromedioPorCarrera
                  carreras={datos.promedioPorCarrera}
                  resaltada={grupo.carrera ?? ''}
                  minimo={datos.minimo}
                  // Con filtro de carrera, el promedio del grupo no es el de todas las
                  // barras, así que la línea solo se muestra sin ese filtro.
                  referencia={
                    grupo.carrera
                      ? null
                      : {
                          kg: datos.promedioTotal,
                          etiqueta: grupo.semestre ? `promedio de ${grupo.semestre}.º semestre` : 'promedio del Tec',
                        }
                  }
                />
              </div>
            </div>

            {/* Columna derecha estilo Stitch: Podio Verde del Campus + Tarjeta fotográfica */}
            <div className="flex flex-col gap-6 lg:col-span-4">
              <div className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <span className="etiqueta text-secondary">Menor impacto registrado</span>
                    <h3 className="mt-0.5 font-display text-xl font-bold text-primary">Podio Verde del Campus</h3>
                  </div>
                  <Medal size={28} weight="fill" className="shrink-0 text-cat-energia" aria-hidden="true" />
                </div>

                {podioVerde.length === 0 ? (
                  <p className="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
                    El podio se activará cuando al menos una carrera reúna {datos.minimo} respuestas en este filtro.
                  </p>
                ) : (
                  <ol className="space-y-2.5">
                    {podioVerde.map((c, idx) => (
                      <li
                        key={c.carrera}
                        className={`flex items-center justify-between gap-3 rounded-xl p-3 ${
                          idx === 0 ? 'bg-secondary-container/30' : 'bg-surface-container-low'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`cifra flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                              idx === 0
                                ? 'bg-secondary text-on-secondary'
                                : 'bg-surface-container-highest text-on-surface'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-bold text-on-surface">{c.carrera}</span>
                            <span className="cifra text-xs text-on-surface-variant">
                              {c.respuestas} {c.respuestas === 1 ? 'respuesta' : 'respuestas'}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`cifra shrink-0 font-display text-sm font-bold ${
                            idx === 0 ? 'text-secondary' : 'text-on-surface-variant'
                          }`}
                        >
                          {formatearKg(c.promedioTotal)} kg
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-4 rounded-xl bg-surface-container p-3 text-center text-xs text-on-surface-variant">
                  Privacidad protegida: mínimo <strong className="cifra text-primary">{datos.minimo}</strong> respuestas
                  por carrera
                </div>
              </div>

              {/* Tarjeta fotográfica institucional del campus */}
              <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-2xl sombra-tarjeta">
                <img
                  src="/images/campus-eco.jpg"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-primary/95 via-primary/50 to-transparent p-6 text-on-primary">
                  <span className="etiqueta text-secondary-fixed">Comunidad TecNM Oaxaca</span>
                  <h4 className="mt-1 font-display text-lg font-bold text-on-primary">
                    Diagnóstico Ambiental Universitario
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-on-primary/90">
                    Compara cómo varían el transporte, la energía, la alimentación y el consumo entre las carreras del
                    instituto.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* VISTA GLOBAL: Frente a México y el mundo */}
        {mostrarGlobal && (
          <ComparacionPaises
            titulo="Frente a México y el mundo"
            etiqueta={grupo.carrera || grupo.semestre ? 'Promedio del grupo' : 'Promedio del Tec'}
            detalle={`${datos.respuestas} respuestas`}
            kg={datos.promedioTotal}
            aclaracion="Los promedios del Tec solo incluyen cuatro categorías de la vida diaria de cada estudiante, así que úsalos como referencia de escala, no como comparación exacta."
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-8 sm:pt-10">
      <Boton variante="discreto" onClick={alVolver} className="-ml-3">
        <ArrowLeft size={19} aria-hidden="true" />
        {VOLVER[vistaPrevia] ?? 'Volver'}
      </Boton>

      {/* Cinta de encabezado y selector segmentado estilo Stitch */}
      <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-secondary">
            <ChartBar size={18} weight="bold" aria-hidden="true" />
            <span className="etiqueta">Módulo de Análisis Comparativo</span>
            <span className="text-outline-variant" aria-hidden="true">•</span>
            <span className="text-xs font-semibold text-on-surface-variant">TecNM Campus Oaxaca</span>
          </div>
          <h1
            ref={enfocarTitulo}
            tabIndex={-1}
            className="mt-2 font-display text-3xl font-bold tracking-tight text-primary outline-none sm:text-4xl"
          >
            Comparativa de Emisiones
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-on-surface-variant">
            Examina la huella anual estimada por carrera y semestre frente a las referencias climáticas de México y el
            mundo. Todos los registros son anónimos.
          </p>
        </div>

        {/* Controlador de vista segmentado estilo Stitch */}
        <div
          className="inline-flex self-start rounded-full bg-surface-container-high p-1 shadow-2xs lg:self-auto"
          role="group"
          aria-label="Filtrar secciones visibles"
        >
          {[
            { id: 'todo', texto: 'Vista completa', icono: SquaresFour },
            { id: 'campus', texto: 'Por carreras', icono: Buildings },
            { id: 'global', texto: 'Nacional y global', icono: GlobeHemisphereWest },
          ].map(({ id, texto, icono: Icono }) => {
            const activo = seccionActiva === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={activo}
                onClick={() => setSeccionActiva(id)}
                className={`presionable flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  activo
                    ? 'bg-primary-container text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icono size={15} weight={activo ? 'fill' : 'regular'} aria-hidden="true" />
                {texto}
              </button>
            );
          })}
        </div>
      </div>

      {/* Barra de filtros por carrera y semestre */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-5 sombra-tarjeta sm:flex-row sm:flex-wrap sm:items-end sm:p-6">
        <Filtro
          id="filtro-carrera"
          etiqueta="Carrera"
          valor={filtros.carrera}
          alCambiar={(valor) => cambiarFiltro('carrera', valor)}
          opciones={[{ valor: '', texto: 'Todas las carreras' }, ...CARRERAS.map((c) => ({ valor: c, texto: c }))]}
          className="sm:w-80 lg:w-96"
        />
        <Filtro
          id="filtro-semestre"
          etiqueta="Semestre"
          valor={filtros.semestre}
          alCambiar={(valor) => cambiarFiltro('semestre', valor)}
          opciones={[
            { valor: '', texto: 'Todos los semestres' },
            ...SEMESTRES.map((s) => ({ valor: String(s), texto: `${s}.º semestre` })),
          ]}
          className="sm:w-52"
        />
        {hayFiltros && (
          <Boton variante="secundario" onClick={quitarFiltros} className="sm:w-auto">
            <X size={18} aria-hidden="true" />
            Quitar filtros
          </Boton>
        )}
      </div>

      <p role="status" className="sr-only">
        {anuncio}
      </p>

      <div className="mt-8" aria-busy={fase === 'cargando'}>
        {contenido}
      </div>
    </div>
  );
}
