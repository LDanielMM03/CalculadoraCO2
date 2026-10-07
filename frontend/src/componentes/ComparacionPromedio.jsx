// =============================================================================
// ComparacionPromedio.jsx - "Tú frente al promedio del Tec"
// -----------------------------------------------------------------------------
// Sección de la pantalla de resultados. Pide el promedio general a la API y
// lo compara con la huella del estudiante: primero el total y después cada
// categoría. Tú y el promedio usan la misma escala para que se puedan comparar.
//
// Si la API no responde o hay menos de 5 respuestas, solo se muestra un aviso
// breve: el resto de los resultados funciona igual.
// =============================================================================

import { ArrowClockwise, ChartBar } from '@phosphor-icons/react';
import { useEstadisticas } from '../hooks/useEstadisticas';
import { compararConPromedio, textoDiferencia } from '../logica/comparacion';
import { formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import Barra from './Barra';
import Boton from './Boton';

// Colores fijos: "Tú" siempre en el verde del equipo y el promedio en grafito.
const COLOR_TUYO = 'bg-tu';
const COLOR_PROMEDIO = 'bg-referencia';

/** Título de la sección: "Tu huella es 14% menor que el promedio del Tec". */
function titular({ sentido, porcentaje }) {
  if (sentido === 'igual') return 'Tu huella está muy cerca del promedio del Tec';
  return `Tu huella es ${porcentaje}% ${sentido === 'menos' ? 'menor' : 'mayor'} que el promedio del Tec`;
}

function Leyenda() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto-2" aria-hidden="true">
      <span className="flex items-center gap-1.5">
        <span className={`size-3 rounded-[2px] ${COLOR_TUYO}`} />
        Tú
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`size-3 rounded-[2px] ${COLOR_PROMEDIO}`} />
        Promedio del Tec
      </span>
    </p>
  );
}

/**
 * @param {object}   resultado          Resultado de calcularHuella()
 * @param {number}   actualizar         Cambia al enviar un resultado: se vuelve a pedir el promedio
 * @param {Function} alVerEstadisticas  Abre la pantalla de estadísticas
 */
export default function ComparacionPromedio({ resultado, actualizar, alVerEstadisticas }) {
  // Sin filtros: el promedio general de todo el Tec.
  const { fase, datos, reintentar } = useEstadisticas({}, actualizar);

  let contenido;
  let titulo = 'Tú frente al promedio del Tec';
  if (fase === 'error') {
    contenido = (
      <div className="mt-2 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <p className="leading-relaxed text-texto-2">No pudimos cargar el promedio del Tec. Tu resultado no cambia.</p>
        <Boton variante="secundario" onClick={reintentar} className="shrink-0">
          <ArrowClockwise size={20} aria-hidden="true" />
          Reintentar
        </Boton>
      </div>
    );
  } else if (!datos) {
    // Primera carga: un bloque con la forma aproximada de la sección.
    contenido = (
      <div className="mt-6 h-44 rounded-lg bg-seleccion motion-safe:animate-pulse" role="status">
        <span className="sr-only">Cargando el promedio del Tec…</span>
      </div>
    );
  } else if (!datos.suficientes) {
    contenido = (
      <p className="mt-2 max-w-[65ch] leading-relaxed text-texto-2">
        {datos.respuestas === 0
          ? 'Todavía no hay resultados enviados para comparar.'
          : `Todavía no hay suficientes respuestas para comparar: hay ${datos.respuestas} y se necesitan al menos ${datos.minimo}.`}{' '}
        Cuando haya más, aquí verás cómo te comparas con el promedio del Tec.
      </p>
    );
  } else {
    const { total, porCategoria, ordenadas } = resultado;
    const promedios = datos.promedioPorCategoria;
    const general = compararConPromedio(total, datos.promedioTotal);
    titulo = titular(general);

    // Escalas: una para el total y otra compartida por las cuatro categorías.
    const escalaTotal = Math.max(total, datos.promedioTotal) || 1;
    const escalaCategorias =
      Math.max(...ordenadas.map(({ categoria }) => Math.max(porCategoria[categoria], promedios[categoria]))) || 1;

    contenido = (
      // Mientras se actualiza (por ejemplo, después de enviar) se atenúa sin saltar.
      <div className={`transition-opacity duration-200 ${fase === 'cargando' ? 'opacity-60' : ''}`} aria-busy={fase === 'cargando'}>
        <p className="mt-2 text-texto-2">
          {general.sentido === 'igual'
            ? `La diferencia es de solo ${formatearKg(general.kg)} kg al año.`
            : `Son ${formatearKg(general.kg)} kg de CO₂e ${general.sentido === 'menos' ? 'menos' : 'más'} al año.`}{' '}
          Promedio anónimo de <span className="cifra">{datos.respuestas}</span> respuestas enviadas.
        </p>

        {/* Total: Tú contra el promedio, en la misma escala. */}
        <dl className="mt-6 grid max-w-3xl grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3">
          <dt className="text-sm font-medium">Tú</dt>
          <dd className="contents">
            <Barra proporcion={total / escalaTotal} color={COLOR_TUYO} grosor="h-4" />
            <span className="cifra min-w-[5.5rem] whitespace-nowrap text-right">{formatearKg(total)} kg</span>
          </dd>
          <dt className="text-sm text-texto-2">Promedio del Tec</dt>
          <dd className="contents">
            <Barra proporcion={datos.promedioTotal / escalaTotal} color={COLOR_PROMEDIO} grosor="h-4" />
            <span className="cifra min-w-[5.5rem] whitespace-nowrap text-right text-texto-2">
              {formatearKg(datos.promedioTotal)} kg
            </span>
          </dd>
        </dl>

        {/* Por categoría, en el mismo orden del tapete (de mayor a menor), en dos columnas. */}
        <div className="mt-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h3 className="text-lg font-semibold">Por categoría</h3>
          <Leyenda />
        </div>
        <ul className="mt-4 grid border-t border-divisor sm:grid-cols-2 sm:gap-x-14">
          {ordenadas.map(({ categoria }) => {
            const tuyo = porCategoria[categoria];
            const promedio = promedios[categoria];
            return (
              <li key={categoria} className="border-b border-divisor py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{NOMBRES_CATEGORIA[categoria]}</span>
                  <span className="text-sm text-texto-2">{textoDiferencia(compararConPromedio(tuyo, promedio))}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
                  <Barra proporcion={tuyo / escalaCategorias} color={COLOR_TUYO} />
                  <span className="cifra min-w-[5.5rem] whitespace-nowrap text-right text-sm">
                    <span className="sr-only">Tú: </span>
                    {formatearKg(tuyo)} kg
                  </span>
                  <Barra proporcion={promedio / escalaCategorias} color={COLOR_PROMEDIO} />
                  <span className="cifra min-w-[5.5rem] whitespace-nowrap text-right text-sm text-texto-2">
                    <span className="sr-only">Promedio: </span>
                    {formatearKg(promedio)} kg
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <Boton variante="secundario" onClick={alVerEstadisticas} className="mt-8 w-full sm:w-auto">
          <ChartBar size={20} aria-hidden="true" />
          Ver estadísticas del Tec
        </Boton>
      </div>
    );
  }

  return (
    <section aria-labelledby="titulo-comparacion">
      {/* Con datos, el título ya dice la comparación; sin datos, nombra la sección. */}
      <h2
        id="titulo-comparacion"
        className={
          datos?.suficientes && fase !== 'error'
            ? 'text-3xl font-semibold leading-tight tracking-[-0.03em]'
            : 'text-2xl font-semibold tracking-tight'
        }
      >
        {titulo}
      </h2>
      {contenido}
    </section>
  );
}
