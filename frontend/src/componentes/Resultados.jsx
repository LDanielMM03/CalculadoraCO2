// =============================================================================
// Resultados.jsx - Dashboard de resultados (Stitch: EcoTrack Campus)
// -----------------------------------------------------------------------------
// Calcula la huella en el navegador con los factores de la API. Arriba
// siempre se ve el hero consolidado con el total anual; el resto se divide en
// cuatro pestañas accesibles:
//   - Tu huella: hallazgo clave, dona de emisiones, 4 tarjetas de categoría,
//     3 recomendaciones personalizadas y gráfica de actividades;
//   - Comparaciones: contra el promedio del Tec y contra otros países;
//   - Simulador: ¿y si cambias algún hábito?;
//   - Cómo se calculó: la fórmula, cómo se cuenta la alimentación y los
//     factores usados, con su fuente.
// Debajo de las pestañas, en todas, el envío anónimo y las acciones.
// =============================================================================

import { lazy, Suspense, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowClockwise,
  ArrowDown,
  ArrowRight,
  Calculator,
  ChartDonut,
  ChartPieSlice,
  Columns,
  GraduationCap,
  Info,
  Lightbulb,
  PencilSimple,
  Scales,
  SlidersHorizontal,
  WarningCircle,
} from '@phosphor-icons/react';
import { calcularHuella, indexarFactores, formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import { elegirRecomendaciones } from '../logica/recomendaciones';
import { SEMANAS_CLASE, COMIDAS_PRINCIPALES_SEMANA } from '../datos/supuestos';
import Boton from './Boton';
import EnvioAnonimo from './EnvioAnonimo';
import ComparacionPromedio from './ComparacionPromedio';
import ComparacionPaises from './ComparacionPaises';
import Simulador from './Simulador';
import Pestanas from './Pestanas';
import { ICONOS_CATEGORIA } from './iconos';
import { FONDO_CATEGORIA, TEXTO_CATEGORIA } from './colores';
import { construirEnvio } from '../logica/envio';
import { enfocarTitulo } from '../enfoque';

// Nombres legibles de cada factor para la sección "Cómo se calculó".
const NOMBRES_FACTOR = {
  camion_urbano_pkm: 'Camión urbano',
  taxi_colectivo_pkm: 'Taxi colectivo',
  mototaxi_pkm: 'Mototaxi',
  taxi_pkm: 'Taxi',
  motocicleta_km: 'Motocicleta',
  auto_km: 'Auto',
  electricidad_kwh: 'Electricidad de la red',
  gas_lp_kg: 'Gas LP',
  res_porcion: 'Porción de res',
  cerdo_porcion: 'Porción de cerdo',
  pollo_porcion: 'Porción de pollo',
  vegetal_porcion: 'Comida a base de plantas',
  huevo_porcion: 'Porción de huevo (2 piezas)',
  lacteos_porcion: 'Porción de lácteos',
  base_dieta_anual: 'Resto de la dieta (base anual)',
  internet_hora: 'Hora de internet',
  celular_unidad: 'Celular nuevo',
  computadora_unidad: 'Computadora nueva',
  ropa_prenda: 'Prenda de ropa nueva',
};

// Chart.js solo se descarga al llegar a resultados (no se necesita antes).
const GraficaCategorias = lazy(() => import('./GraficaCategorias'));

// Tres cifras significativas: suficiente para leer el factor sin falsa precisión.
const formatoFactor = new Intl.NumberFormat('es-MX', { maximumSignificantDigits: 3 });

// Comidas por semana: pueden tener medio (1 a 2 por semana cuenta como 1.5).
const formatoComidas = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

// Toneladas con 2 decimales para lecturas resumidas estilo Stitch.
const formatoTon = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Cuántas de las comidas principales de la persona llevan carne y cuántas son de plantas. */
function textoComidas({ comidasConCarne, comidasPlantas }) {
  const n = (valor) => formatoComidas.format(valor);
  if (comidasConCarne > COMIDAS_PRINCIPALES_SEMANA) {
    return `Con tus respuestas, ${n(comidasConCarne)} comidas a la semana llevan carne, más que las ${COMIDAS_PRINCIPALES_SEMANA} comidas principales: se cuentan todas y no queda ninguna a base de plantas.`;
  }
  return `Con tus respuestas, en promedio ${n(comidasConCarne)} de tus ${COMIDAS_PRINCIPALES_SEMANA} comidas principales de la semana llevan carne y ${n(comidasPlantas)} son a base de plantas.`;
}

// Esqueleto con la misma forma del dashboard mientras cargan los factores.
function Esqueleto() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8" role="status">
      <span className="sr-only">Calculando tu resultado…</span>
      <div className="space-y-6 motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-72 rounded-2xl bg-surface-container-low" />
        <div className="h-14 w-96 max-w-full rounded-xl bg-surface-container-low" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-96 rounded-2xl bg-surface-container-lowest sombra-tarjeta lg:col-span-5" />
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-surface-container-lowest sombra-tarjeta" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Qué decir según la falla: el problema y qué puede hacer la persona.
function explicarFalla(codigo) {
  if (codigo === 0) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  return 'El servidor no está disponible en este momento. Inténtalo de nuevo en unos minutos.';
}

function Problema({ detalle, alReintentar }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl bg-surface-container-lowest p-8 text-center sombra-tarjeta sm:p-10">
        <WarningCircle size={40} className="mx-auto text-error" aria-hidden="true" />
        <h1 ref={enfocarTitulo} tabIndex={-1} className="mt-4 font-display text-2xl font-bold text-primary outline-none">
          No pudimos calcular tu resultado
        </h1>
        <p className="mt-2 leading-relaxed text-on-surface-variant">
          {detalle} Tus respuestas siguen guardadas en esta página.
        </p>
        {alReintentar && (
          <Boton className="mt-7" onClick={alReintentar}>
            <ArrowClockwise size={20} aria-hidden="true" />
            Reintentar
          </Boton>
        )}
      </div>
    </div>
  );
}

// Dona SVG dinámica de 4 segmentos (circunferencia exacta = 100 con r = 15.9154943).
function DonaCategorias({ ordenadas, total }) {
  let acumulado = 0;
  const segmentos = ordenadas
    .filter((d) => d.kg > 0 && total > 0)
    .map((d) => {
      const pct = (d.kg / total) * 100;
      const offset = -acumulado;
      acumulado += pct;
      return { ...d, pct, offset };
    });

  return (
    <div className="relative flex items-center justify-center py-3" aria-hidden="true">
      <svg className="size-48 -rotate-90" viewBox="0 0 42 42">
        <circle
          className="text-surface-container-high"
          cx="21"
          cy="21"
          fill="transparent"
          r="15.91549430918954"
          stroke="currentColor"
          strokeWidth="4.5"
        />
        {segmentos.map((seg) => (
          <circle
            key={seg.categoria}
            className={`${TEXTO_CATEGORIA[seg.categoria]} transition-all duration-300`}
            cx="21"
            cy="21"
            fill="transparent"
            r="15.91549430918954"
            stroke="currentColor"
            strokeDasharray={`${seg.pct} ${Math.max(0, 100 - seg.pct)}`}
            strokeDashoffset={seg.offset}
            strokeWidth="4.5"
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center">
        <span className="cifra font-display text-2xl font-bold text-primary">{total > 0 ? '100%' : '0%'}</span>
        <span className="cifra text-[11px] font-bold tracking-wide text-on-surface-variant uppercase">
          {formatoTon.format(total / 1000)} Ton
        </span>
      </div>
    </div>
  );
}

export default function Resultados({
  respuestas,
  factores,
  firmasEnviadas,
  alEnviar,
  alReintentar,
  alRevisar,
  alReiniciar,
  alVerEstadisticas,
  pestana,
  alCambiarPestana,
}) {
  const reducir = useReducedMotion();

  // El cálculo se repite solo si cambian las respuestas o los factores.
  const calculo = useMemo(() => {
    if (factores.estado !== 'listo') return null;
    try {
      const resultado = calcularHuella(respuestas, indexarFactores(factores.lista));
      return {
        resultado,
        recomendaciones: elegirRecomendaciones(respuestas, resultado),
        envio: construirEnvio(respuestas, resultado),
      };
    } catch (error) {
      return { error: error.message };
    }
  }, [respuestas, factores]);

  if (factores.estado === 'cargando') return <Esqueleto />;
  if (factores.estado === 'error') return <Problema detalle={explicarFalla(factores.codigo)} alReintentar={alReintentar} />;
  // Falta un factor en la base: no se arregla reintentando, hay que avisar al equipo.
  if (calculo.error) return <Problema detalle={`${calculo.error}. Avísale al equipo del proyecto.`} />;

  const { total, ordenadas, actividades, usados, dieta } = calculo.resultado;
  const mayor = ordenadas[0];
  const mayorPct = total > 0 ? Math.round((mayor.kg / total) * 100) : 0;
  const IconoMayor = ICONOS_CATEGORIA[mayor.categoria];
  const hayProvisionales = usados.some((f) => f.provisional);

  const aparecer = (retraso) => ({
    initial: { opacity: 0, y: reducir ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, delay: reducir ? 0 : retraso, ease: [0.23, 1, 0.32, 1] },
  });

  const irARecomendaciones = () => {
    document.getElementById('seccion-recomendaciones')?.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth' });
  };

  // --- Contenido de cada pestaña -------------------------------------------
  // 1. Tu huella (fiel a Stitch 03_resultados)
  const contenidoHuella = (
    <div className="space-y-8">
      {/* Banner de Hallazgo Clave Detectado */}
      {total > 0 && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-surface-container-high p-4 shadow-2xs sm:p-5 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary">
              <Lightbulb size={21} weight="fill" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="etiqueta text-secondary">Hallazgo Clave Detectado</span>
                <span className="size-1.5 rounded-full bg-secondary" aria-hidden="true" />
                <span className="text-xs font-semibold text-on-surface-variant">Categoría principal</span>
              </div>
              <p className="mt-0.5 text-sm font-semibold text-primary sm:text-base">
                Tu mayor fuente de emisiones es {NOMBRES_CATEGORIA[mayor.categoria]} con{' '}
                <span className="cifra">{formatearKg(mayor.kg)} kg CO₂e</span> ({mayorPct}% de tu total anual).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={irARecomendaciones}
            className="presionable inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-end rounded-xl bg-surface-container-lowest px-4 py-2 text-xs font-bold text-primary shadow-2xs transition-colors hover:bg-surface-container md:self-auto"
          >
            Explorar soluciones
            <ArrowDown size={15} weight="bold" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Cuadrícula Analítica: Dona + Matriz lineal (5 cols) y 4 Tarjetas de Categoría (7 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12" aria-labelledby="titulo-desglose">
        {/* Columna izquierda: Dona y barras de categoría */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 id="titulo-desglose" className="font-display text-xl font-bold text-primary">
                  Desglose de Emisiones
                </h2>
                <span className="text-xs font-medium text-on-surface-variant">
                  Distribución anual estimada por categoría
                </span>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-surface-container-low text-primary">
                <ChartDonut size={20} weight="bold" aria-hidden="true" />
              </span>
            </div>

            <DonaCategorias ordenadas={ordenadas} total={total} />

            {/* Barras lineales de desglose con etiqueta, kg y % */}
            <ol className="mt-2 flex flex-col gap-2.5">
              {ordenadas.map((d) => {
                const pct = total > 0 ? (d.kg / total) * 100 : 0;
                return (
                  <li
                    key={d.categoria}
                    className="flex flex-col gap-1.5 rounded-xl bg-surface-container-low p-3 transition-colors hover:bg-surface-container"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="flex items-center gap-2 font-semibold text-on-surface">
                        <span className={`size-3 shrink-0 rounded-full ${FONDO_CATEGORIA[d.categoria]}`} aria-hidden="true" />
                        {NOMBRES_CATEGORIA[d.categoria]}
                      </span>
                      <span className="flex items-baseline gap-1.5">
                        <span className="cifra font-bold text-primary">{formatearKg(d.kg)} kg</span>
                        <span className="cifra text-xs font-medium text-on-surface-variant">({Math.round(pct)}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest" aria-hidden="true">
                      <div
                        className={`h-full rounded-full ${FONDO_CATEGORIA[d.categoria]}`}
                        style={{ width: `${pct > 0 ? Math.max(2, pct) : 0}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="flex items-center gap-2 pt-2 text-xs text-on-surface-variant">
            <Info size={16} className="shrink-0 text-secondary" aria-hidden="true" />
            <span>Ordenadas de mayor a menor aportación en tu cálculo anual.</span>
          </div>
        </div>

        {/* Columna derecha: 4 Tarjetas detalladas por categoría */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {ordenadas.map((d, idx) => {
            const Icono = ICONOS_CATEGORIA[d.categoria];
            const pct = total > 0 ? Math.round((d.kg / total) * 100) : 0;
            const actsCategoria = actividades.filter((a) => a.categoria === d.categoria);
            const principal = actsCategoria[0];

            const insignia =
              d.kg === 0
                ? { texto: 'Sin emisiones', clase: 'bg-secondary-fixed text-on-secondary-fixed-variant' }
                : idx === 0
                  ? { texto: 'Mayor impacto', clase: 'bg-error-container text-on-error-container' }
                  : idx === 1
                    ? { texto: '2.º en peso', clase: 'bg-secondary-fixed text-on-secondary-fixed-variant' }
                    : { texto: 'Menor peso', clase: 'bg-surface-container text-on-surface-variant' };

            return (
              <article
                key={d.categoria}
                className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-5 sombra-tarjeta transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className={`flex size-10 items-center justify-center rounded-xl bg-surface-container-high ${TEXTO_CATEGORIA[d.categoria]}`}>
                      <Icono size={21} weight="bold" aria-hidden="true" />
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${insignia.clase}`}>
                      {insignia.texto}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-primary">{NOMBRES_CATEGORIA[d.categoria]}</h3>

                  <div className="my-1.5 flex items-baseline gap-1.5">
                    <span className={`cifra font-display text-3xl font-bold ${TEXTO_CATEGORIA[d.categoria]}`}>
                      {formatearKg(d.kg)}
                    </span>
                    <span className="cifra text-xs font-semibold text-on-surface-variant">kg CO₂e ({pct}%)</span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-on-surface-variant sm:text-sm">
                    {principal ? (
                      <>
                        <strong className="font-semibold text-on-surface">Principal actividad:</strong>{' '}
                        {principal.nombre} (<span className="cifra">{formatearKg(principal.kg)} kg/año</span>).
                      </>
                    ) : (
                      'No registraste emisiones en esta categoría con tus respuestas actuales.'
                    )}
                  </p>
                </div>

                {total > 0 && (
                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => alCambiarPestana('simulador')}
                      className={`presionable flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                        idx === 0
                          ? 'bg-primary text-on-primary shadow-xs hover:bg-primary-container'
                          : 'bg-surface-container-high text-primary hover:bg-surface-container-highest'
                      }`}
                    >
                      Simular reducción
                      <ArrowRight size={14} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Recomendaciones personalizadas + Gráfica de barras por actividad */}
      {total > 0 && (
        <motion.section
          id="seccion-recomendaciones"
          {...aparecer(0.2)}
          className="scroll-mt-36 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12"
        >
          <div className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-7 lg:col-span-5">
            <span className="etiqueta text-secondary">Recomendaciones personalizadas</span>
            <h2 className="mt-1 font-display text-2xl font-bold text-primary">
              Lo que más pesa: {NOMBRES_CATEGORIA[mayor.categoria]}
            </h2>
            <p className="mt-1.5 text-sm text-on-surface-variant">
              Tres acciones concretas que puedes empezar esta semana según tus respuestas.
            </p>
            <ol className="mt-5 space-y-3">
              {calculo.recomendaciones.map((rec, i) => (
                <li key={rec.id} className="flex gap-3.5 rounded-xl bg-surface-container-low p-4">
                  <span className="cifra flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-container text-xs font-bold text-on-primary">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-relaxed text-on-surface">{rec.texto}</p>
                    {/* Qué actividad atiende y cuánto pesa; solo la primera vez que aparece cada actividad. */}
                    {rec.actividad &&
                      calculo.recomendaciones.findIndex((otra) => otra.actividad?.nombre === rec.actividad.nombre) ===
                        i && (
                        <p className="mt-1.5 text-xs font-semibold text-secondary">
                          {rec.actividad.nombre} · <span className="cifra">{formatearKg(rec.actividad.kg)}</span> kg al
                          año
                        </p>
                      )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-7 lg:col-span-7">
            <span className="etiqueta text-secondary">Detalle por actividad</span>
            <h2 className="mt-1 font-display text-2xl font-bold text-primary">De dónde salen tus kilogramos</h2>
            <p className="mt-1.5 text-sm text-on-surface-variant">Cada actividad anual estimada, en kg de CO₂e.</p>
            <div className="mt-5">
              <Suspense
                fallback={
                  <div className="h-56 rounded-xl bg-surface-container-low motion-safe:animate-pulse" aria-hidden="true" />
                }
              >
                <GraficaCategorias actividades={actividades} ordenCategorias={ordenadas} />
              </Suspense>
            </div>
          </div>
        </motion.section>
      )}

      {/* Centro de Acción e Interactividad (estilo Stitch 03_resultados) */}
      <section className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-surface-container-low p-6 shadow-2xs sm:p-8 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <span className="etiqueta text-secondary">Tu Plan de Descarbonización</span>
          <h3 className="mt-1 font-display text-xl font-bold text-primary sm:text-2xl">
            ¿Listo para transformar tus métricas en hábitos de menor impacto?
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant sm:text-base">
            Compara tus registros con los promedios del Tec y del mundo o prueba cómo cambiar tus desplazamientos y
            consumo reduce tu huella anual.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto lg:justify-end">
          {total > 0 && (
            <button
              type="button"
              onClick={() => alCambiarPestana('simulador')}
              className="presionable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-secondary px-5 py-2.5 text-sm font-bold text-on-secondary shadow-xs transition-colors hover:bg-on-secondary-fixed-variant"
            >
              <SlidersHorizontal size={18} weight="bold" aria-hidden="true" />
              Probar Simulador de Hábitos
            </button>
          )}
          <button
            type="button"
            onClick={() => alCambiarPestana('comparaciones')}
            className="presionable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary-container px-5 py-2.5 text-sm font-bold text-on-primary shadow-[0_4px_12px_rgba(52,211,153,0.25)] transition-colors hover:bg-primary"
          >
            Comparar con el Tec y el Mundo
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );

  // 2. Comparaciones: contra el promedio del Tec y contra otros países.
  const contenidoComparaciones = (
    <div className="space-y-8">
      {/* Se vuelve a pedir el promedio cada vez que se envía un resultado. */}
      <ComparacionPromedio
        resultado={calculo.resultado}
        actualizar={firmasEnviadas.length}
        alVerEstadisticas={alVerEstadisticas}
      />
      <ComparacionPaises
        titulo="Tú frente a México y el mundo"
        etiqueta="Tú"
        detalle="Tu resultado anual"
        kg={total}
        aclaracion="Tu cálculo solo incluye cuatro categorías de tu vida diaria, así que úsalo como referencia de escala, no como comparación exacta."
      />
    </div>
  );

  // 3. Simulador: calcula en el navegador con una copia de las respuestas;
  // no envía nada a la API ni cambia el resultado real.
  const contenidoSimulador = (
    <Simulador
      respuestas={respuestas}
      resultado={calculo.resultado}
      factores={factores.lista}
      recomendaciones={calculo.recomendaciones}
    />
  );

  // 4. Cómo se calculó: la fórmula, los supuestos y cada factor con su fuente.
  const contenidoCalculo = (
    <section
      aria-labelledby="titulo-calculo"
      className="rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta sm:p-8"
    >
      <span className="etiqueta text-secondary">Metodología y Transparencia</span>
      <h2 id="titulo-calculo" className="mt-1 font-display text-2xl font-bold text-primary">
        Cómo se calculó tu huella
      </h2>

      <div className="mt-4 grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant sm:text-base lg:col-span-7">
          <p>
            Cada actividad anual se multiplica por su factor de emisión. El traslado al Tec cuenta{' '}
            <strong className="cifra font-semibold text-on-surface">{SEMANAS_CLASE}</strong> semanas de clase al año,
            ida y vuelta. La luz y el gas de la casa se dividen entre sus habitantes.
          </p>
          {/* Alimentación: el modelo de sustitución explicado en lenguaje sencillo. */}
          <p>
            En alimentación contamos{' '}
            <strong className="cifra font-semibold text-on-surface">{COMIDAS_PRINCIPALES_SEMANA}</strong> comidas
            principales a la semana (comida y cena). Las que llevan res, cerdo o pollo usan el factor de esa carne; las
            demás se cuentan como comidas a base de plantas, que emiten mucho menos. Por eso cada comida sin carne baja
            tu huella. El huevo y los lácteos se suman aparte porque acompañan a las comidas. Además, todas las personas
            llevan la misma base de <span className="cifra font-semibold text-on-surface">{formatearKg(dieta.baseKg)} kg</span>{' '}
            al año por el resto de la dieta: tortilla y cereales, bebidas, dulces, fruta y alimentos procesados.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-container-low p-5 lg:col-span-5">
          <div>
            <span className="etiqueta text-primary">Resumen de tu dieta semanal</span>
            <p className="mt-2 text-sm leading-relaxed text-on-surface">{textoComidas(dieta)}</p>
          </div>
          {hayProvisionales && (
            <p className="flex items-start gap-2.5 rounded-xl bg-tertiary-fixed/55 p-3.5 text-xs leading-relaxed text-tertiary">
              <Info size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
              Algunos factores son provisionales mientras el equipo confirma sus fuentes oficiales. Tu resultado es una
              estimación.
            </p>
          )}
        </div>
      </div>

      <h3 className="mt-8 font-display text-lg font-bold text-primary">Factores de emisión utilizados</h3>
      <ul className="mt-3 divide-y divide-divisor border-y border-divisor text-sm">
        {usados.map((f) => (
          <li key={f.clave} className="grid gap-1 py-3.5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6">
            <div>
              <span className="font-semibold text-on-surface">{NOMBRES_FACTOR[f.clave] ?? f.clave}</span>
              <p className="mt-0.5 text-xs text-on-surface-variant sm:text-sm">
                {f.provisional ? 'Provisional: todavía sin fuente oficial verificada.' : `${f.fuente}.`}
              </p>
            </div>
            <span className="cifra w-fit rounded-lg bg-surface-container-low px-3 py-1 font-bold text-primary sm:text-right">
              {formatoFactor.format(f.valor)} {f.unidad.replace('CO2e', 'CO₂e')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );

  const pestanas = [
    { id: 'huella', titulo: 'Tu huella', corto: 'Tu huella', icono: Columns, contenido: contenidoHuella },
    { id: 'comparaciones', titulo: 'Comparaciones', corto: 'Comparar', icono: Scales, contenido: contenidoComparaciones },
    // Sin emisiones no hay nada que simular.
    ...(total > 0
      ? [{ id: 'simulador', titulo: 'Simulador', corto: 'Simulador', icono: SlidersHorizontal, contenido: contenidoSimulador }]
      : []),
    { id: 'calculo', titulo: 'Cómo se calculó', corto: 'Cálculo', icono: Calculator, contenido: contenidoCalculo },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-8 sm:pt-8">
      {/* HERO CONSOLIDADO DE RESULTADOS (fiel a Stitch 03_resultados) */}
      <section className="relative overflow-hidden rounded-2xl bg-surface-container-low p-6 shadow-xs md:p-10">
        <div
          className="pointer-events-none absolute -right-20 -top-20 size-96 rounded-full bg-secondary-container/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 size-80 rounded-full bg-primary-fixed/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Columna izquierda: Métrica principal y tarjetas de lectura rápida */}
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary-fixed px-3.5 py-1 text-xs font-bold text-on-secondary-fixed-variant shadow-2xs">
                <span className="size-2 rounded-full bg-secondary motion-safe:animate-pulse" aria-hidden="true" />
                {total > 0
                  ? `Principal impacto: ${NOMBRES_CATEGORIA[mayor.categoria]} (${mayorPct}%)`
                  : 'Diagnóstico completado'}
              </span>
            </div>

            <div>
              <span className="etiqueta block text-on-surface-variant">Balance Personal Consolidado</span>
              <h1
                ref={enfocarTitulo}
                tabIndex={-1}
                className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 outline-none"
              >
                <span className="sr-only">Tu huella de carbono anual: </span>
                <span className="cifra font-display text-4xl font-bold tracking-tight text-primary sm:text-6xl">
                  {formatearKg(total)}
                </span>
                <span className="font-display text-xl font-semibold text-secondary sm:text-2xl">kg CO₂e / año</span>
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-on-surface-variant sm:text-base">
                Estimación anual calculada a partir de tus respuestas en transporte, energía doméstica, alimentación y
                bienes de consumo.
              </p>
            </div>

            {/* Dos tarjetas resumen reales estilo Stitch */}
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              <div className="flex items-center gap-3.5 rounded-xl bg-surface-container-lowest p-4 shadow-2xs">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                  <Scales size={24} weight="bold" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="cifra font-display text-xl font-bold text-primary">
                    {formatoTon.format(total / 1000)} t CO₂e
                  </span>
                  <span className="text-xs font-medium text-on-surface-variant">
                    Equivalencia en toneladas anuales
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl bg-surface-container-lowest p-4 shadow-2xs">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-tertiary-fixed text-tertiary">
                  <IconoMayor size={24} weight="bold" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="font-display text-xl font-bold text-tertiary">
                    {total > 0 ? NOMBRES_CATEGORIA[mayor.categoria] : '0 kg'}
                  </span>
                  <span className="text-xs font-medium text-on-surface-variant">
                    {total > 0
                      ? `${mayorPct}% del total (${formatearKg(mayor.kg)} kg/año)`
                      : 'Sin emisiones registradas'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Columna derecha: Tarjeta visual con foto del campus y anillo de proporción */}
          <div className="lg:col-span-5">
            <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl bg-surface-container-lowest p-5 sombra-elevada sm:p-6">
              <div className="pointer-events-none absolute inset-0 opacity-15" aria-hidden="true">
                <img src="/images/campus-eco.jpg" alt="" className="size-full object-cover" />
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <ChartPieSlice size={18} weight="fill" className="text-secondary" aria-hidden="true" />
                  Peso por Categoría
                </span>
                <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-[11px] font-bold text-on-surface">
                  4 sectores
                </span>
              </div>

              <div className="relative z-10 my-4 flex items-center justify-around gap-4" aria-hidden="true">
                <div className="relative flex size-28 shrink-0 items-center justify-center sm:size-32">
                  <svg className="size-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-surface-container-high"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                    />
                    {mayorPct > 0 && (
                      <path
                        className="text-secondary"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeDasharray={`${mayorPct}, 100`}
                        strokeLinecap="round"
                        strokeWidth="3.5"
                      />
                    )}
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="cifra font-display text-2xl font-bold text-primary">{mayorPct}%</span>
                    <span className="max-w-[5.5rem] truncate text-[10px] font-bold text-on-surface-variant">
                      {total > 0 ? NOMBRES_CATEGORIA[mayor.categoria] : 'Total'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 text-left text-xs">
                  {ordenadas.map((d) => (
                    <div key={d.categoria} className="flex items-center gap-2">
                      <span className={`size-2.5 shrink-0 rounded-full ${FONDO_CATEGORIA[d.categoria]}`} />
                      <span className="text-on-surface">
                        {NOMBRES_CATEGORIA[d.categoria]}:{' '}
                        <strong className="cifra font-bold text-primary">{formatearKg(d.kg)} kg</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container-low/80 px-3.5 py-2.5 text-xs backdrop-blur-xs">
                <span className="flex items-center gap-1.5 font-medium text-on-surface-variant">
                  <GraduationCap size={16} weight="fill" className="shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{respuestas.carrera}</span>
                </span>
                <span className="cifra font-bold text-secondary">{respuestas.semestre}.º semestre</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pestañas: arriba siempre se ve el total; abajo, el envío y las acciones. */}
      <div className="mt-6">
        <Pestanas etiqueta="Secciones de tu resultado" pestanas={pestanas} activa={pestana} alCambiar={alCambiarPestana} />
      </div>

      <motion.div {...aparecer(0.3)} className="mt-12">
        <EnvioAnonimo datos={calculo.envio} firmasEnviadas={firmasEnviadas} alEnviar={alEnviar} />
      </motion.div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Boton variante="secundario" onClick={alRevisar}>
          <PencilSimple size={19} aria-hidden="true" />
          Revisar respuestas
        </Boton>
        <Boton variante="discreto" onClick={alReiniciar}>
          <ArrowClockwise size={19} aria-hidden="true" />
          Empezar de nuevo
        </Boton>
      </div>
    </div>
  );
}
