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

import { ArrowClockwise, ChartBar, Info, Scales, UserCircle } from '@phosphor-icons/react';
import { useEstadisticas } from '../hooks/useEstadisticas';
import { compararConPromedio, textoDiferencia } from '../logica/comparacion';
import { formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import { ICONOS_CATEGORIA } from './iconos';
import Barra from './Barra';
import Boton from './Boton';

// Colores fijos coherentes con Stitch: "Tú" en esmeralda y el promedio en plata azulada.
const COLOR_TUYO = 'bg-primary-container';
const COLOR_PROMEDIO = 'bg-surface-dim';

/** Título de la sección: "Tu huella es 14% menor que el promedio del Tec". */
function titular({ sentido, porcentaje }) {
  if (sentido === 'igual') return 'Tu huella está muy cerca del promedio del Tec';
  return `Tu huella es ${porcentaje}% ${sentido === 'menos' ? 'menor' : 'mayor'} que el promedio del Tec`;
}

function Leyenda() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-on-surface-variant" aria-hidden="true">
      <span className="flex items-center gap-1.5">
        <span className={`size-3 rounded-full ${COLOR_TUYO}`} />
        Tu Huella
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`size-3 rounded-full ${COLOR_PROMEDIO}`} />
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
      <div className="mt-4 flex flex-col items-start gap-4 rounded-xl bg-surface-container-low p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed text-on-surface-variant">
          No pudimos cargar el promedio del Tec. Tu resultado no cambia.
        </p>
        <Boton variante="secundario" onClick={reintentar} className="shrink-0">
          <ArrowClockwise size={18} aria-hidden="true" />
          Reintentar
        </Boton>
      </div>
    );
  } else if (!datos) {
    // Primera carga: un bloque con la forma aproximada de la sección.
    contenido = (
      <div className="mt-6 h-48 rounded-2xl bg-surface-container-low motion-safe:animate-pulse" role="status">
        <span className="sr-only">Cargando el promedio del Tec…</span>
      </div>
    );
  } else if (!datos.suficientes) {
    contenido = (
      <div className="mt-4 flex flex-col gap-4 rounded-xl bg-surface-container-low p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Info size={22} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
          <p className="max-w-[62ch] text-sm leading-relaxed text-on-surface-variant sm:text-base">
            {datos.respuestas === 0
              ? 'Todavía no hay resultados enviados para comparar.'
              : `Todavía no hay suficientes respuestas para comparar: hay ${datos.respuestas} y se necesitan al menos ${datos.minimo}.`}{' '}
            Cuando haya más, aquí verás cómo te comparas con el promedio del Tec.
          </p>
        </div>
        <Boton variante="secundario" onClick={alVerEstadisticas} className="w-full shrink-0 sm:w-auto">
          <ChartBar size={18} aria-hidden="true" />
          Estadísticas del Tec
        </Boton>
      </div>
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
        <p className="mt-2 max-w-[65ch] text-on-surface-variant">
          {general.sentido === 'igual'
            ? `La diferencia es de solo ${formatearKg(general.kg)} kg al año.`
            : `Son ${formatearKg(general.kg)} kg de CO₂e ${general.sentido === 'menos' ? 'menos' : 'más'} al año.`}{' '}
          Promedio anónimo calculado con <span className="cifra font-semibold text-primary">{datos.respuestas}</span>{' '}
          respuestas estudiantiles.
        </p>

        {/* Total: Tú contra el promedio del Tec con barras estilo Stitch */}
        <div className="mt-6 space-y-4">
          <div className="rounded-xl bg-surface-container-low p-4 shadow-2xs">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-bold text-primary">
                <UserCircle size={19} weight="fill" aria-hidden="true" />
                Tu Huella Actual
                <span className="rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
                  TÚ
                </span>
              </span>
              <span className="cifra font-display text-base font-bold text-primary">
                {formatearKg(total)} kg CO₂e
              </span>
            </div>
            <Barra proporcion={total / escalaTotal} color={COLOR_TUYO} grosor="h-7" pista="bg-surface-container" />
          </div>

          <div className="px-1">
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-semibold text-on-surface">
                Promedio General del Tec ({datos.respuestas} respuestas)
              </span>
              <span className="cifra font-display font-semibold text-on-surface-variant">
                {formatearKg(datos.promedioTotal)} kg CO₂e
              </span>
            </div>
            <Barra proporcion={datos.promedioTotal / escalaTotal} color={COLOR_PROMEDIO} grosor="h-7" />
          </div>
        </div>

        {/* Por categoría, en el mismo orden del desglose (de mayor a menor), en dos columnas */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h3 className="font-display text-lg font-bold text-primary">Comparativa por categoría</h3>
          <Leyenda />
        </div>

        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {ordenadas.map(({ categoria }) => {
            const tuyo = porCategoria[categoria];
            const promedio = promedios[categoria];
            const dif = compararConPromedio(tuyo, promedio);
            const Icono = ICONOS_CATEGORIA[categoria];
            return (
              <li key={categoria} className="rounded-xl bg-surface-container-low p-4 transition-colors hover:bg-surface-container/70">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-display font-semibold text-primary">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-surface-container-lowest text-primary shadow-2xs">
                      <Icono size={17} aria-hidden="true" />
                    </span>
                    {NOMBRES_CATEGORIA[categoria]}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      dif.sentido === 'menos'
                        ? 'bg-secondary-fixed text-on-secondary-fixed-variant'
                        : dif.sentido === 'mas'
                          ? 'bg-tertiary-fixed text-tertiary'
                          : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {textoDiferencia(dif)}
                  </span>
                </div>
                <div className="mt-3.5 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2">
                  <Barra proporcion={tuyo / escalaCategorias} color={COLOR_TUYO} grosor="h-3.5" pista="bg-surface-container-lowest" compacta />
                  <span className="cifra min-w-[5rem] whitespace-nowrap text-right text-xs font-bold text-primary">
                    <span className="sr-only">Tú: </span>
                    {formatearKg(tuyo)} kg
                  </span>
                  <Barra proporcion={promedio / escalaCategorias} color={COLOR_PROMEDIO} grosor="h-3.5" pista="bg-surface-container-lowest" compacta />
                  <span className="cifra min-w-[5rem] whitespace-nowrap text-right text-xs font-semibold text-on-surface-variant">
                    <span className="sr-only">Promedio: </span>
                    {formatearKg(promedio)} kg
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3.5">
          <p className="text-xs text-on-surface-variant sm:text-sm">
            Explora los promedios filtrados por carrera y semestre en el panel general del campus.
          </p>
          <Boton variante="secundario" onClick={alVerEstadisticas} className="w-full sm:w-auto">
            <ChartBar size={19} aria-hidden="true" />
            Ver estadísticas del Tec
          </Boton>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="titulo-comparacion"
      className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="etiqueta inline-flex items-center gap-1.5 text-secondary">
          <Scales size={16} weight="bold" aria-hidden="true" />
          Comparativa Universitaria · Campus ITO
        </span>
        {datos?.suficientes && fase !== 'error' && <Leyenda />}
      </div>
      {/* Con datos, el título ya dice la comparación; sin datos, nombra la sección. */}
      <h2
        id="titulo-comparacion"
        className={`mt-2 font-display font-bold text-primary ${
          datos?.suficientes && fase !== 'error' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
        }`}
      >
        {titulo}
      </h2>
      {contenido}
    </section>
  );
}
