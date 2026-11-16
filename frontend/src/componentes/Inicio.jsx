// =============================================================================
// Inicio.jsx - Portada estilo EcoTrack Campus (Stitch: Inicio)
// -----------------------------------------------------------------------------
// Reproduce fielmente la composición visual de la pantalla de inicio de Stitch
// usando únicamente las funciones y datos reales del proyecto.
// =============================================================================

import {
  ArrowClockwise,
  ArrowRight,
  ArrowsLeftRight,
  BookOpen,
  Buildings,
  Calculator,
  ClipboardText,
  Gauge,
  Leaf,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { enfocarTitulo } from '../enfoque';
import { CARRERAS } from '../datos/carreras';
import { PASOS } from '../datos/preguntas';
import Boton from './Boton';

const TOTAL_PREGUNTAS = PASOS.reduce((suma, paso) => suma + paso.preguntas.length, 0);

const ETAPAS = [
  {
    icono: BusIcono,
    numero: '1',
    titulo: 'Cuestionario Dinámico',
    texto:
      '5 módulos esenciales de tu rutina universitaria: Transporte al Tec, Energía en casa, Alimentación, Consumo y datos de carrera.',
    etiqueta: `${TOTAL_PREGUNTAS} preguntas breves`,
  },
  {
    icono: Gauge,
    numero: '2',
    titulo: 'Diagnóstico Anual',
    texto:
      'Obtén tus kilogramos y toneladas anuales de CO₂e calculadas con precisión, desglosadas por categoría y con recomendaciones prácticas.',
    etiqueta: 'Desglose por actividad',
  },
  {
    icono: ArrowsLeftRight,
    numero: '3',
    titulo: 'Comparativa Estudiantil',
    texto:
      'Contrasta tus resultados anónimos con los promedios del Tec, otras carreras del campus y las referencias de México y el mundo.',
    etiqueta: 'Benchmark universitario',
  },
  {
    icono: SlidersHorizontal,
    numero: '4',
    titulo: 'Simulador de Hábitos',
    texto:
      'Ajusta controles interactivos sobre tus respuestas para proyectar tu ahorro anual de carbono en tiempo real.',
    etiqueta: 'Simulación interactiva',
  },
];

// Ícono para la primera tarjeta del flujo (mantiene consistencia con Phosphor)
function BusIcono(props) {
  return <ClipboardText {...props} />;
}

/**
 * @param {Function}      alEmpezar    Abre el cuestionario desde el primer paso
 * @param {Function|null} alContinuar  Regresa a donde se quedó
 * @param {Function}      alReiniciar  Borra las respuestas de esta pestaña
 */
export default function Inicio({ alEmpezar, alContinuar, alReiniciar }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-8">
      {/* SECCIÓN HERO DE ALTO IMPACTO */}
      <section className="relative w-full overflow-hidden py-8 sm:py-12">
        {/* Acentos ambientales difuminados */}
        <div
          className="pointer-events-none absolute -left-20 -top-24 h-96 w-96 rounded-full bg-secondary-container/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-32 top-1/2 h-[30rem] w-[30rem] rounded-full bg-primary-fixed/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Columna Izquierda: Mensaje Central y Acciones */}
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-4 py-1.5 text-xs font-semibold tracking-[0.02em] text-on-surface-variant">
              <span className="size-2 rounded-full bg-secondary motion-safe:animate-pulse" aria-hidden="true" />
              <span>Cátedra de Desarrollo Sustentable • Instituto Tecnológico de Oaxaca</span>
            </div>

            <h1
              ref={enfocarTitulo}
              tabIndex={-1}
              className="font-display text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-primary outline-none sm:text-5xl lg:text-[56px]"
            >
              Mide, compara y reduce tu <span className="text-secondary">huella ecológica</span> universitaria.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
              Plataforma de estimación ambiental desarrollada para estudiantes del ITO. Cuantifica el impacto anual de
              tus hábitos de traslado al campus, energía en casa, alimentación y consumo, compara promedios anónimos por
              carrera y simula cambios de hábitos.
            </p>

            {alContinuar ? (
              <div className="w-full pt-1 sm:w-auto">
                <div className="flex flex-wrap items-center gap-4">
                  <Boton className="w-full sm:w-auto" onClick={alContinuar}>
                    <span>Continuar Cuestionario</span>
                    <ArrowRight size={18} weight="bold" aria-hidden="true" />
                  </Boton>
                  <Boton variante="secundario" className="w-full sm:w-auto" onClick={alReiniciar}>
                    <ArrowClockwise size={18} aria-hidden="true" />
                    <span>Empezar de nuevo</span>
                  </Boton>
                </div>
                <p className="mt-3 max-w-[50ch] text-xs font-medium text-on-surface-variant">
                  Tus respuestas se guardan solo en esta pestaña del navegador y se borran al cerrarla.
                </p>
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center gap-4 pt-1 sm:w-auto">
                <Boton className="w-full sm:w-auto" onClick={alEmpezar}>
                  <span>Comenzar Cuestionario</span>
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Boton>
                <a
                  href="#como-funciona"
                  className="presionable inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-6 py-3 text-sm font-semibold text-on-surface shadow-xs hover:bg-surface-container-low sm:w-auto"
                >
                  <BookOpen size={18} className="text-secondary" aria-hidden="true" />
                  <span>¿Cómo funciona?</span>
                </a>
              </div>
            )}
          </div>

          {/* Columna Derecha: Bento Card de Resumen + Mosaico de Mini-KPIs */}
          <div className="relative flex flex-col gap-4 lg:col-span-5">
            <div className="sombra-elevada relative overflow-hidden rounded-xl bg-surface-container-lowest">
              <img
                src="/images/campus-eco.jpg"
                alt="Estudiantes conversando en un campus con jardines y senderos para bicicletas."
                className="h-56 w-full object-cover"
                fetchPriority="high"
              />
              <div className="flex flex-col gap-1.5 p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                    Diagnóstico Estudiantil
                  </span>
                  <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-[11px] font-bold text-on-secondary-fixed-variant">
                    100% Anónimo
                  </span>
                </div>
                <h2 className="font-display text-2xl font-semibold leading-snug tracking-[-0.01em] text-primary">
                  Muestra Estudiantil ITO
                </h2>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Datos anónimos por carrera y semestre para evaluar transporte, energía doméstica, alimentación y
                  consumo cotidiano.
                </p>
              </div>
            </div>

            {/* Mosaico de Mini-KPIs reales del proyecto */}
            <div className="grid grid-cols-2 gap-4">
              <div className="sombra-tarjeta flex flex-col gap-1 rounded-xl bg-surface-container-lowest p-4 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between">
                  <ClipboardText size={22} className="text-primary" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-secondary">{PASOS.length} módulos</span>
                </div>
                <span className="cifra mt-1 text-[40px] font-bold leading-none tracking-[-0.02em] text-primary">
                  {TOTAL_PREGUNTAS}
                </span>
                <span className="text-[11px] font-bold tracking-[0.02em] text-on-surface-variant">
                  Preguntas Evaluadas
                </span>
              </div>

              <div className="sombra-tarjeta flex flex-col gap-1 rounded-xl bg-surface-container-lowest p-4 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between">
                  <Buildings size={22} className="text-secondary" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-on-surface-variant">100% Campus</span>
                </div>
                <span className="cifra mt-1 text-[40px] font-bold leading-none tracking-[-0.02em] text-secondary">
                  {CARRERAS.length}
                </span>
                <span className="text-[11px] font-bold tracking-[0.02em] text-on-surface-variant">
                  Carreras Participantes
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: FLUJO PASO A PASO ("¿CÓMO FUNCIONA LA PLATAFORMA?") */}
      <section className="w-full py-8 sm:py-10" id="como-funciona" aria-labelledby="titulo-recorrido">
        <div className="flex flex-col gap-8 rounded-2xl bg-surface-container-low p-6 lg:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="flex max-w-xl flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-secondary">Flujo Paso a Paso</span>
              <h2
                id="titulo-recorrido"
                className="font-display text-3xl font-semibold tracking-[-0.02em] text-primary sm:text-4xl"
              >
                ¿Cómo funciona la plataforma?
              </h2>
              <p className="text-base text-on-surface-variant">
                Diseñado para completarse en pocos minutos durante una sesión de clase o tiempo libre en el campus.
              </p>
            </div>
            <span className="w-fit rounded-full bg-surface-container-lowest px-4 py-1.5 text-xs font-semibold text-secondary shadow-xs">
              Sin nombre ni correo · Anónimo
            </span>
          </div>

          <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {ETAPAS.map(({ icono: Icono, numero, titulo, texto, etiqueta }) => (
              <li
                key={numero}
                className="sombra-tarjeta relative flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="cifra flex size-8 items-center justify-center rounded-full bg-secondary-container font-display text-base font-bold text-on-secondary-fixed-variant">
                    {numero}
                  </span>
                  <Icono size={22} className="text-secondary" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display text-xl font-semibold leading-snug text-primary">{titulo}</h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">{texto}</p>
                </div>
                <div className="mt-auto pt-1">
                  <span className="inline-block rounded bg-surface-container-high px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
                    {etiqueta}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECCIÓN 3: BANNER DE LLAMADA A LA ACCIÓN FINAL */}
      <section className="mb-8 w-full py-8 sm:py-10">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-on-primary shadow-xl sm:p-10">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-secondary/35 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex max-w-2xl flex-col gap-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-secondary-fixed">
                <Leaf size={16} weight="fill" aria-hidden="true" />
                <span>Súmate a la Descarbonización Institucional</span>
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-on-primary sm:text-4xl">
                Cada kilogramo de carbono cuenta. Empieza por conocer el tuyo.
              </h2>
              <p className="text-base leading-relaxed text-on-primary/80">
                Ingresa tus datos anónimos de movilidad, energía, alimentación y consumo para conocer tu resultado anual
                y explorar hábitos que reducen tus emisiones.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={alContinuar ?? alEmpezar}
                className="presionable inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-secondary-fixed px-6 py-4 text-sm font-bold text-on-secondary-fixed shadow-lg transition-colors hover:bg-secondary-fixed-dim sm:w-auto"
              >
                <Calculator size={20} weight="bold" aria-hidden="true" />
                <span>{alContinuar ? 'Continuar Cuestionario' : 'Calcular mi Huella Ahora'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
