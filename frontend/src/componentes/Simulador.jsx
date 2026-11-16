// =============================================================================
// Simulador.jsx - "¿Y si cambias algo?" (Stitch: Simulador de Hábitos)
// -----------------------------------------------------------------------------
// Sección de la pantalla de resultados. La persona mueve controles de sus
// hábitos y ve al instante su huella simulada y cuánto ahorraría.
//   - Todo se calcula en el navegador con calcularHuella(); no se hace
//     ninguna petición a la API y no se guarda nada.
//   - Las respuestas reales no cambian: el envío anónimo sigue mandando el
//     resultado real, nunca el simulado.
//   - Los controles se agrupan por categoría, en el orden del desglose. Los que
//     corresponden a las recomendaciones de la persona van primero y marcados.
// =============================================================================

import { useMemo, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChartPieSlice,
  CheckCircle,
  GraduationCap,
  Leaf,
  Lightning,
  SlidersHorizontal,
  TrendDown,
} from '@phosphor-icons/react';
import { calcularHuella, indexarFactores, formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import {
  actividadesDeAhorro,
  aplicarCambios,
  compararEscenario,
  controlesVisibles,
  valoresIniciales,
} from '../logica/simulador';
import { SIN_CONTROLES } from '../datos/simulador';
import { RECOMENDACIONES } from '../datos/recomendaciones';
import Deslizador from './campos/Deslizador';
import Pregunta from './campos/Pregunta';
import Boton from './Boton';
import { ICONOS_CATEGORIA } from './iconos';
import { FONDO_CATEGORIA } from './colores';

const formatoNumero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const formatoTon = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "18%", o "menos de 1%" si el cambio es muy pequeño. */
function textoPorcentaje(porcentaje) {
  const redondeado = Math.round(Math.abs(porcentaje));
  return redondeado === 0 ? 'menos de 1%' : `${redondeado}%`;
}

/**
 * Ahorro de un control (positivo = ahorra, negativo = suma emisiones), o null si no cambia.
 * Con prefijo: "Res, cerdo y pollo: ahorras 515 kg al año".
 */
function textoAhorro(kg, prefijo) {
  if (Math.abs(kg) < 0.5) return null;
  const texto = kg > 0 ? `ahorras ${formatearKg(kg)} kg CO₂e / año` : `sumas ${formatearKg(-kg)} kg CO₂e / año`;
  return {
    ahorra: kg > 0,
    texto: prefijo ? `${prefijo}: ${texto}` : texto.charAt(0).toUpperCase() + texto.slice(1),
  };
}

/** Frase con el ahorro total del escenario. */
function textoTotal({ ahorroKg, porcentaje }, hayCambios) {
  if (!hayCambios) return 'Mueve los controles de tus hábitos para proyectar tu ahorro anual.';
  if (Math.abs(ahorroKg) < 0.5) return 'Con estos cambios tu huella casi no cambia.';
  return ahorroKg > 0
    ? `Ahorras ${formatearKg(ahorroKg)} kg de CO₂e al año (${textoPorcentaje(porcentaje)}).`
    : `Tu huella sube ${formatearKg(-ahorroKg)} kg de CO₂e al año (${textoPorcentaje(porcentaje)}).`;
}

// Insignia menta estilo Stitch para los controles asociados a tus recomendaciones.
function Insignia() {
  return (
    <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-on-secondary-fixed-variant">
      Recomendado para ti
    </span>
  );
}

// Insignia de impacto para cada control cuando modifica las emisiones.
function PastillaAhorro({ ahorro }) {
  if (!ahorro) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
        ahorro.ahorra
          ? 'bg-secondary-container/60 text-on-secondary-fixed-variant'
          : 'bg-tertiary-fixed text-tertiary'
      }`}
    >
      {ahorro.ahorra ? <ArrowDown size={13} weight="bold" aria-hidden="true" /> : <ArrowUp size={13} weight="bold" aria-hidden="true" />}
      {ahorro.texto}
    </span>
  );
}

// Una fila del resumen: la huella como tira de franjas por categoría, en la
// escala compartida, para ver qué categoría se encoge.
function TiraCategorias({ etiqueta, resultado, orden, escala, enfasis }) {
  const estiloTexto = enfasis ? 'font-bold text-primary' : 'font-medium text-on-surface-variant';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-xs sm:text-sm">
        <span className={estiloTexto}>{etiqueta}</span>
        <span className={`cifra ${estiloTexto}`}>{formatearKg(resultado.total)} kg</span>
      </div>
      <div className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-surface-container-highest p-0.5" aria-hidden="true">
        <div
          className="flex h-full gap-0.5 transition-[width] duration-300 ease-salida motion-reduce:transition-none"
          style={{ width: `${Math.min(100, (resultado.total / escala) * 100)}%` }}
        >
          {orden.map((categoria) => {
            const kg = resultado.porCategoria[categoria];
            if (kg <= 0) return null;
            return (
              <div
                key={categoria}
                className={`rounded-full transition-[flex-grow] duration-300 ease-salida motion-reduce:transition-none ${FONDO_CATEGORIA[categoria]}`}
                style={{ flexGrow: kg, flexBasis: 0 }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Panel derecho para escritorio estilo Stitch (Quantified Action Deck).
function ResumenPanel({ real, simulado, comparacion, hayCambios, recomendaciones, alRestablecer }) {
  const escala = Math.max(real.total, simulado.total) || 1;
  const orden = real.ordenadas.map((o) => o.categoria);
  const { ahorroKg, porcentaje } = comparacion;
  const hayDiferencia = hayCambios && Math.abs(ahorroKg) >= 0.5;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 rounded-2xl bg-surface-container-lowest p-6 sombra-tarjeta">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Leaf size={20} weight="fill" className="text-secondary" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-primary">Resumen del Escenario</h3>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              hayCambios
                ? 'bg-secondary-container text-on-secondary-fixed-variant'
                : 'bg-surface-container-high text-on-surface-variant'
            }`}
          >
            {hayCambios ? 'Simulación activa' : 'Valores actuales'}
          </span>
        </div>

        {/* Dos tarjetas de impacto real cuantificado */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col rounded-xl bg-surface-container-low p-3.5">
            <div className="mb-1 flex items-center justify-between text-on-surface-variant">
              <TrendDown size={20} className="text-secondary" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase">Diferencia</span>
            </div>
            <p className="cifra mt-1 font-display text-2xl font-bold tracking-tight text-primary">
              {hayDiferencia ? `${ahorroKg > 0 ? '-' : '+'}${formatearKg(Math.abs(ahorroKg))}` : '0'}
              <span className="ml-1 text-xs font-semibold text-on-surface-variant">kg</span>
            </p>
            <span className="mt-1 text-xs text-on-surface-variant">
              {ahorroKg >= 0 ? 'CO₂e evitados al año' : 'CO₂e adicionales al año'}
            </span>
          </div>

          <div className="flex flex-col rounded-xl bg-surface-container-low p-3.5">
            <div className="mb-1 flex items-center justify-between text-on-surface-variant">
              <ChartPieSlice size={20} className="text-primary" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase">Variación</span>
            </div>
            <p className="cifra mt-1 font-display text-2xl font-bold tracking-tight text-primary">
              {hayDiferencia ? `${ahorroKg > 0 ? '-' : '+'}${textoPorcentaje(porcentaje)}` : '0%'}
            </p>
            <span className="mt-1 text-xs text-on-surface-variant">Respecto a tu huella base</span>
          </div>
        </div>

        <p className="text-sm font-medium text-on-surface-variant" aria-live="polite">
          {textoTotal(comparacion, hayCambios)}
        </p>

        {/* Comparación visual de tiras por categoría */}
        <div className="space-y-3.5 rounded-xl bg-surface-container-low/70 p-4">
          <TiraCategorias etiqueta="Hoy" resultado={real} orden={orden} escala={escala} />
          <TiraCategorias etiqueta="Con los cambios" resultado={simulado} orden={orden} escala={escala} enfasis />

          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs font-semibold text-on-surface-variant" aria-hidden="true">
            {orden.map((categoria) => (
              <span key={categoria} className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${FONDO_CATEGORIA[categoria]}`} />
                {NOMBRES_CATEGORIA[categoria]}
              </span>
            ))}
          </div>
        </div>

        {/* Lista de las 3 recomendaciones reales del estudiante */}
        {recomendaciones.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold tracking-wide text-on-surface uppercase">
              Tus 3 acciones prioritarias:
            </span>
            {recomendaciones.map((rec) => (
              <div
                key={rec.id}
                className="flex items-start gap-2.5 rounded-xl bg-surface-container-low p-3 text-xs leading-relaxed text-on-surface-variant"
              >
                <CheckCircle size={17} weight="fill" className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                <span>{rec.texto}</span>
              </div>
            ))}
          </div>
        )}

        <Boton variante="secundario" onClick={alRestablecer} disabled={!hayCambios} className="w-full">
          <ArrowCounterClockwise size={18} aria-hidden="true" />
          Restablecer valores originales
        </Boton>
      </div>

      {/* Nota de contexto académico estilo Stitch */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-surface-container-low p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-highest text-primary">
          <GraduationCap size={22} weight="fill" aria-hidden="true" />
        </span>
        <div>
          <span className="etiqueta block text-on-surface-variant">Simulación en el navegador</span>
          <p className="mt-0.5 text-xs leading-relaxed text-on-surface">
            Usa exactamente los mismos factores de emisión de tu diagnóstico sin alterar tus respuestas reales.
          </p>
        </div>
      </div>
    </div>
  );
}

// Resumen fijo inferior para celular mientras se recorren los controles.
function ResumenBarra({ simulado, comparacion, hayCambios }) {
  const { ahorroKg, porcentaje } = comparacion;
  const cambio = hayCambios && Math.abs(ahorroKg) >= 0.5;
  return (
    <div className="sombra-elevada sticky bottom-0 z-20 -mx-4 mt-8 border-t border-outline-variant/30 bg-surface-container-lowest/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg sm:-mx-8 sm:px-8 lg:hidden">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-xs font-semibold text-on-surface-variant">
          {hayCambios ? 'Huella simulada' : 'Tu huella actual'}
          <span className="block font-display text-lg font-bold text-primary">
            <span className="cifra">{formatearKg(simulado.total)}</span> kg / año
          </span>
        </p>
        <p className="text-right text-xs font-semibold" aria-live="polite">
          {cambio ? (
            <>
              <span className="text-on-surface-variant">{ahorroKg > 0 ? 'Ahorras' : 'Sube'}</span>
              <span className={`block font-display text-lg font-bold ${ahorroKg > 0 ? 'text-secondary' : 'text-tertiary'}`}>
                <span className="cifra">{formatearKg(Math.abs(ahorroKg))}</span> kg ({textoPorcentaje(porcentaje)})
              </span>
            </>
          ) : (
            <span className="text-on-surface-variant">Sin cambios</span>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * @param {object} respuestas       Respuestas reales del cuestionario
 * @param {object} resultado        Resultado real de calcularHuella()
 * @param {Array}  factores         Lista de factores de la API
 * @param {Array}  recomendaciones  Las 3 recomendaciones elegidas para la persona
 */
export default function Simulador({ respuestas, resultado, factores, recomendaciones }) {
  const reales = useMemo(() => valoresIniciales(respuestas), [respuestas]);
  const [valores, setValores] = useState(reales);
  const indexados = useMemo(() => indexarFactores(factores), [factores]);

  // El escenario: una copia de las respuestas con los cambios, calculada igual que el resultado real.
  const simulado = useMemo(
    () => calcularHuella(aplicarCambios(respuestas, valores), indexados),
    [respuestas, valores, indexados]
  );
  const comparacion = compararEscenario(resultado, simulado);
  const hayCambios = Object.keys(reales).some((id) => valores[id] !== reales[id]);

  // Actividades que atienden las recomendaciones de la persona (traslado, res...).
  const actividadesRecomendadas = new Set(
    recomendaciones.map((rec) => RECOMENDACIONES.find((r) => r.id === rec.id)?.actividad).filter(Boolean)
  );
  const esRecomendado = (control) => actividadesRecomendadas.has(control.actividad);

  const cambiar = (id, valor) => setValores((previos) => ({ ...previos, [id]: valor }));
  const restablecer = () => setValores(reales);

  // Los controles que muestran el mismo ahorro (los dos de transporte, las tres
  // carnes) van juntos y su ahorro se muestra una sola vez.
  const claveAhorro = (control) => actividadesDeAhorro(control).join();
  const visibles = controlesVisibles(respuestas, valores);
  // Un control sube con los recomendados si él o alguno de su mismo ahorro lo es.
  const vaPrimero = (control) =>
    visibles.some((otro) => claveAhorro(otro) === claveAhorro(control) && esRecomendado(otro));

  // Controles agrupados por categoría, en el orden del desglose (de mayor a menor);
  // dentro de cada grupo, primero los recomendados (sort es estable).
  const grupos = resultado.ordenadas.map(({ categoria }) => ({
    categoria,
    controles: visibles
      .filter((c) => c.categoria === categoria)
      .sort((a, b) => Number(vaPrimero(b)) - Number(vaPrimero(a))),
  }));

  // Dibuja un control según su tipo. "ahorro" es el objeto { ahorra, texto } o null.
  const dibujar = (control, ahorro) => {
    const insignia = esRecomendado(control) ? <Insignia /> : null;
    if (control.tipo === 'deslizador') {
      const max = control.max(respuestas);
      return (
        <Deslizador
          id={`sim-${control.id}`}
          etiqueta={control.etiqueta}
          insignia={insignia}
          valor={valores[control.id]}
          min={control.min}
          max={max}
          paso={control.paso}
          unidad={control.unidad}
          referencia={
            control.id === 'diasActivos'
              ? `Tus ${max} ${control.unidad(max)} de clase`
              : `Hoy: ${formatoNumero.format(reales[control.id])} ${control.unidad(reales[control.id])}`
          }
          alCambiar={(valor) => cambiar(control.id, valor)}
          nota={<PastillaAhorro ahorro={ahorro} />}
        />
      );
    }

    // Botones y listas reutilizan los campos del cuestionario en modo compacto.
    const actual = control.opciones.find((op) => op.valor === reales[control.id]);
    return (
      <>
        <Pregunta
          pregunta={{
            id: `sim-${control.id}`,
            tipo: control.tipo,
            etiqueta: (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {control.etiqueta}
                {insignia}
              </span>
            ),
            opciones: control.opciones,
          }}
          valor={valores[control.id]}
          alCambiar={(valor) => cambiar(control.id, valor)}
        />
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
          {actual && <span>Hoy: <strong className="font-semibold text-on-surface">{actual.texto.toLowerCase()}</strong></span>}
          <PastillaAhorro ahorro={ahorro} />
        </div>
      </>
    );
  };

  const { ahorroKg, porcentaje } = comparacion;
  const hayDiferencia = hayCambios && Math.abs(ahorroKg) >= 0.5;
  const proporcionSimulada = resultado.total > 0 ? Math.min(100, Math.round((simulado.total / resultado.total) * 100)) : 0;

  return (
    <section aria-labelledby="titulo-simulador">
      {/* Encabezado Hero del Simulador con comparador en vivo estilo Stitch 05_simulador */}
      <div className="relative mb-8 overflow-hidden rounded-2xl bg-surface-container-low p-6 shadow-xs lg:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-80 rounded-full bg-secondary-container/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/3 size-64 rounded-full bg-primary-fixed/20 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3.5 py-1 text-xs font-bold tracking-wider text-on-secondary-fixed-variant uppercase">
              <Lightning size={14} weight="fill" aria-hidden="true" />
              Laboratorio interactivo · ¿Y si cambias algo?
            </span>
            <h2 id="titulo-simulador" className="mt-3 font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              Simulador de Hábitos y Reducción
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant sm:text-base">
              Ajusta tus rutinas de transporte, energía, alimentación y consumo para ver cómo cambiaría tu huella anual.
              Es solo una simulación: no cambia tu resultado ni se guarda.
            </p>
          </div>

          {/* Tarjeta comparativa en vivo: Huella Base -> Huella Simulada */}
          <div className="flex flex-col items-stretch gap-3 rounded-2xl bg-surface-container-lowest p-4 sombra-elevada sm:flex-row sm:items-center">
            <div className="flex flex-col justify-center rounded-xl bg-surface-container-low px-4 py-3">
              <span className="text-[11px] font-bold tracking-wider text-on-surface-variant uppercase">Huella Base</span>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="cifra font-display text-3xl font-bold text-on-surface">
                  {formatearKg(resultado.total)}
                </span>
                <span className="text-xs font-semibold text-on-surface-variant">kg/año</span>
              </div>
              <span className="cifra mt-0.5 text-xs text-on-surface-variant">
                {formatoTon.format(resultado.total / 1000)} t CO₂e
              </span>
            </div>

            <div className="flex items-center justify-center text-primary-container" aria-hidden="true">
              <ArrowRight size={22} weight="bold" className="rotate-90 sm:rotate-0" />
            </div>

            <div className="flex flex-col justify-center rounded-xl bg-primary-container px-4 py-3 text-on-primary shadow-xs">
              <span className="text-[11px] font-bold tracking-wider text-on-primary-container uppercase">
                Huella Simulada
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="cifra font-display text-3xl font-bold text-on-primary">
                  {formatearKg(simulado.total)}
                </span>
                <span className="text-xs font-semibold text-on-primary-container">kg/año</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-bold">
                {hayDiferencia ? (
                  ahorroKg > 0 ? (
                    <span className="flex items-center gap-1 text-secondary-container">
                      <ArrowDown size={13} weight="bold" aria-hidden="true" />
                      -{textoPorcentaje(porcentaje)} (-{formatearKg(ahorroKg)} kg)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-tertiary-fixed">
                      <ArrowUp size={13} weight="bold" aria-hidden="true" />
                      +{textoPorcentaje(porcentaje)} (+{formatearKg(-ahorroKg)} kg)
                    </span>
                  )
                ) : (
                  <span className="font-medium text-on-primary-container">
                    {formatoTon.format(simulado.total / 1000)} t CO₂e (sin cambios)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Cinta de proporción respecto a la línea base */}
        <div className="relative z-10 mt-6 rounded-xl bg-surface-container-lowest/85 p-4 backdrop-blur-xs">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-on-surface">
              Proporción de tu huella simulada frente a tu huella actual
            </span>
            <span
              className={`cifra rounded-full px-2.5 py-0.5 font-bold ${
                hayDiferencia && ahorroKg > 0
                  ? 'bg-secondary-container text-on-secondary-fixed-variant'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              {proporcionSimulada}% de tu línea base
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
            <div
              className="h-full rounded-full bg-secondary transition-all duration-300 ease-salida motion-reduce:transition-none"
              style={{ width: `${proporcionSimulada}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-semibold text-on-surface-variant">
            <span className="cifra">0 kg</span>
            <span className="cifra">Base actual: {formatearKg(resultado.total)} kg CO₂e</span>
          </div>
        </div>
      </div>

      {/* Espacio de trabajo doble: Controles (7 cols) y Resumen (5 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={20} weight="bold" className="text-primary" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-primary">Palancas de Transformación</h3>
            </div>
            <button
              type="button"
              onClick={restablecer}
              disabled={!hayCambios}
              className="presionable flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-secondary transition-colors hover:bg-surface-container-low hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />
              Restablecer valores
            </button>
          </div>

          {grupos.map(({ categoria, controles }, idxGrupo) => {
            const Icono = ICONOS_CATEGORIA[categoria];
            if (controles.length === 0 && !SIN_CONTROLES[categoria]) return null;
            const kgBase = resultado.porCategoria[categoria];
            const kgSim = simulado.porCategoria[categoria];

            return (
              <div
                key={categoria}
                className="flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-5 sombra-tarjeta sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-container text-primary">
                      <Icono size={20} weight="bold" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="font-display text-lg font-bold text-primary">
                        {NOMBRES_CATEGORIA[categoria]}
                      </h4>
                      <p className="cifra text-xs font-medium text-on-surface-variant">
                        Hoy: {formatearKg(kgBase)} kg → Simulado:{' '}
                        <strong className="font-bold text-primary">{formatearKg(kgSim)} kg</strong>
                      </p>
                    </div>
                  </div>
                  {idxGrupo === 0 && kgBase > 0 && (
                    <span className="rounded-full bg-surface-container-high px-3 py-1 text-xs font-bold text-on-surface-variant">
                      Mayor impacto
                    </span>
                  )}
                </div>

                {controles.length === 0 ? (
                  <p className="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
                    {SIN_CONTROLES[categoria]}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {controles.map((control, i) => {
                      // Si varios controles muestran el mismo ahorro (transporte, carnes),
                      // se muestra una sola vez, debajo del último.
                      const clave = claveAhorro(control);
                      const ultimo = !controles.slice(i + 1).some((otro) => claveAhorro(otro) === clave);
                      const kg = comparacion.ahorroDeActividades(actividadesDeAhorro(control));
                      const ahorro = ultimo ? textoAhorro(kg, control.prefijoAhorro) : null;
                      return (
                        <div
                          key={control.id}
                          className="rounded-xl bg-surface-container-low p-4 transition-colors hover:bg-surface-container/60"
                        >
                          {dibujar(control, ahorro)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* En celular, Restablecer también va al final de los controles. */}
          <Boton variante="secundario" onClick={restablecer} disabled={!hayCambios} className="w-full lg:hidden">
            <ArrowCounterClockwise size={18} aria-hidden="true" />
            Restablecer valores
          </Boton>
        </div>

        <aside className="hidden lg:col-span-5 lg:block" aria-label="Resumen de la simulación">
          {/* Deja libre el encabezado fijo y la barra de pestañas pegajosa */}
          <div className="sticky top-36">
            <ResumenPanel
              real={resultado}
              simulado={simulado}
              comparacion={comparacion}
              hayCambios={hayCambios}
              recomendaciones={recomendaciones}
              alRestablecer={restablecer}
            />
          </div>
        </aside>
      </div>

      <ResumenBarra simulado={simulado} comparacion={comparacion} hayCambios={hayCambios} />
    </section>
  );
}
