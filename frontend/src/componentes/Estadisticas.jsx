// =============================================================================
// Estadisticas.jsx - Pantalla de estadísticas grupales
// -----------------------------------------------------------------------------
// Muestra los promedios anónimos de las respuestas enviadas:
//   - filtros por carrera y semestre (arriba, afectan a toda la pantalla);
//   - el promedio total del grupo elegido;
//   - el promedio por categoría, dibujado con el mismo tapete de resultados;
//   - el promedio por carrera, con barras;
//   - el promedio del grupo frente a México y otros países.
// Si el grupo tiene menos respuestas que el mínimo, no se muestra ningún
// promedio: así nadie puede ser identificado.
// =============================================================================

import { useState } from 'react';
import { ArrowClockwise, ArrowLeft, CaretDown, ShieldCheck, WarningCircle, X } from '@phosphor-icons/react';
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
      <label htmlFor={id} className="block text-base font-semibold">
        {etiqueta}
      </label>
      <div className="relative mt-2">
        <select
          id={id}
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          className={`${CAMPO} appearance-none border-control pr-10`}
        >
          {opciones.map((op) => (
            <option key={op.valor} value={op.valor}>
              {op.texto}
            </option>
          ))}
        </select>
        <CaretDown
          size={18}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-texto-2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

// Esqueleto con la forma de la pantalla mientras llega la primera respuesta.
function Esqueleto() {
  return (
    <div className="motion-safe:animate-pulse" aria-hidden="true">
      <div className="h-12 w-3/4 rounded-lg bg-seleccion" />
      <div className="mt-4 h-6 w-1/3 rounded bg-seleccion" />
      <div className="mt-10 h-44 rounded-lg bg-seleccion" />
      <div className="mt-14 space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-8 rounded bg-seleccion" />
        ))}
      </div>
    </div>
  );
}

// Aviso neutral cuando el grupo no alcanza el mínimo (no es un error).
// El botón "Quitar filtros" de la fila de filtros es la salida.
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
    <div className="max-w-xl">
      <ShieldCheck size={32} className="text-texto-2" aria-hidden="true" />
      <h2 className="mt-3 text-2xl font-semibold tracking-tight">{titulo}</h2>
      <p className="mt-2 leading-relaxed text-texto-2">{detalle}</p>
    </div>
  );
}

/**
 * @param {string}   vistaPrevia  Pantalla desde la que se llegó (para el botón de regresar)
 * @param {Function} alVolver     Regresa a esa pantalla
 */
export default function Estadisticas({ vistaPrevia, alVolver }) {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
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
      <div className="max-w-xl">
        <WarningCircle size={32} className="text-error" aria-hidden="true" />
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">No pudimos cargar las estadísticas</h2>
        <p className="mt-2 leading-relaxed text-texto-2">
          El servidor no respondió. Revisa tu conexión e inténtalo de nuevo en un momento.
        </p>
        <Boton className="mt-6" onClick={reintentar}>
          <ArrowClockwise size={20} aria-hidden="true" />
          Reintentar
        </Boton>
      </div>
    );
  } else if (!datos) {
    contenido = <Esqueleto />;
  } else if (!datos.suficientes) {
    contenido = (
      <DatosInsuficientes datos={datos} hayFiltros={hayFiltros} />
    );
  } else {
    // Los textos describen el grupo de los datos que se ven (los que mandó la
    // API), no el filtro recién elegido que todavía puede estar cargando.
    const grupo = datos.filtros;
    // Promedio por categoría, de mayor a menor, como lo espera el tapete.
    const ordenadas = CATEGORIAS.map((categoria) => ({ categoria, kg: datos.promedioPorCategoria[categoria] })).sort(
      (a, b) => b.kg - a.kg
    );

    contenido = (
      // Al cambiar de filtro, lo anterior se atenúa (sin saltos) hasta que llegan los datos nuevos.
      <div className={`transition-opacity duration-200 ${fase === 'cargando' ? 'opacity-60' : ''}`}>
        <p className="text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
          <span className="cifra whitespace-nowrap">{formatearKg(datos.promedioTotal)} kg</span> de CO₂e al año, en
          promedio
        </p>
        <p className="mt-3 text-lg text-texto-2">
          <span className="cifra">{datos.respuestas}</span> respuestas anónimas de {describirGrupo(grupo)}.
        </p>

        <div className="mt-10">
          <Tapete datos={ordenadas} grande tejer />
        </div>

        <section className="mt-14" aria-labelledby="titulo-por-carrera">
          <h2 id="titulo-por-carrera" className="text-2xl font-semibold tracking-tight">
            Promedio por carrera
          </h2>
          <p className="mt-2 text-texto-2">
            Huella anual promedio de cada carrera{grupo.semestre ? `, en ${grupo.semestre}.º semestre` : ''}.
          </p>
          <div className="mt-6">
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
        </section>

        <div className="mt-14">
          <ComparacionPaises
            titulo="Frente a México y el mundo"
            etiqueta={grupo.carrera || grupo.semestre ? 'Promedio del grupo' : 'Promedio del Tec'}
            detalle={`${datos.respuestas} respuestas`}
            kg={datos.promedioTotal}
            aclaracion="Los promedios del Tec solo incluyen cuatro categorías de la vida diaria de cada estudiante, así que úsalos como referencia de escala, no como comparación exacta."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
      <Boton variante="discreto" onClick={alVolver} className="-ml-4 sm:-ml-5">
        <ArrowLeft size={20} aria-hidden="true" />
        {VOLVER[vistaPrevia] ?? 'Volver'}
      </Boton>

      <h1
        ref={enfocarTitulo}
        tabIndex={-1}
        className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] outline-none sm:text-4xl"
      >
        Estadísticas del Tec
      </h1>
      <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-texto-2">
        Promedios de las respuestas anónimas. Para cuidar el anonimato, solo mostramos grupos con al menos{' '}
        {datos?.minimo ?? 5} respuestas.
      </p>

      {/* Filtros: una sola fila arriba de todo lo que afectan. */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <Filtro
          id="filtro-carrera"
          etiqueta="Carrera"
          valor={filtros.carrera}
          alCambiar={(valor) => cambiarFiltro('carrera', valor)}
          opciones={[{ valor: '', texto: 'Todas las carreras' }, ...CARRERAS.map((c) => ({ valor: c, texto: c }))]}
          className="sm:w-96"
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
          className="sm:w-56"
        />
        {hayFiltros && (
          <Boton variante="discreto" onClick={quitarFiltros}>
            <X size={20} aria-hidden="true" />
            Quitar filtros
          </Boton>
        )}
      </div>

      <p role="status" className="sr-only">
        {anuncio}
      </p>

      <div className="mt-10 border-t border-divisor pt-10" aria-busy={fase === 'cargando'}>
        {contenido}
      </div>
    </div>
  );
}
