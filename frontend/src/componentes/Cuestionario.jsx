// =============================================================================
// Cuestionario.jsx - Formulario por pasos estilo Stitch (Cuestionario)
// -----------------------------------------------------------------------------
// Muestra cada pregunta en su propia tarjeta blanca y a la derecha un panel
// fijo de avance con indicador semicircular, estado de módulos y acciones.
// Al pulsar "Siguiente" se validan las preguntas visibles del paso; si hay
// errores, se muestran debajo de cada campo y el foco va al primero.
// =============================================================================

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle, Leaf, Lightbulb } from '@phosphor-icons/react';
import { PASOS, pasoCompleto, preguntasVisibles, validar } from '../datos/preguntas';
import { enfocarTitulo } from '../enfoque';
import RielPasos from './RielPasos';
import Pregunta from './campos/Pregunta';
import Boton from './Boton';

/**
 * @param {number} paso        Paso que se ve (índice en PASOS)
 * @param {number} alcanzable  Primer paso con preguntas sin contestar (hasta ahí se puede saltar)
 */
export default function Cuestionario({ paso, alcanzable, respuestas, alCambiar, alIrAPaso, alTerminar }) {
  const reducir = useReducedMotion();
  const [errores, setErrores] = useState({});
  const pasoActual = PASOS[paso];
  const visibles = preguntasVisibles(pasoActual, respuestas);
  const esUltimo = paso === PASOS.length - 1;
  const siguientePaso = !esUltimo ? PASOS[paso + 1] : null;
  const anteriorPaso = paso > 0 ? PASOS[paso - 1] : null;

  // Estadísticas reales de avance del cuestionario (sin agregar lógica nueva)
  const resumenModulos = PASOS.map((modulo) => {
    const pregs = preguntasVisibles(modulo, respuestas);
    const listas = pregs.filter((p) => validar(p, respuestas[p.id]) === null).length;
    return { id: modulo.id, titulo: modulo.titulo, listas, total: pregs.length };
  });
  const totalVisibles = resumenModulos.reduce((s, m) => s + m.total, 0);
  const totalContestadas = resumenModulos.reduce((s, m) => s + m.listas, 0);
  const porcentajeAvance = totalVisibles > 0 ? Math.round((totalContestadas / totalVisibles) * 100) : 0;
  const moduloListo = pasoCompleto(pasoActual, respuestas);

  // Semicírculo SVG (longitud de arco = 125.6 para r=40 en 180°)
  const dashOffset = 125.6 - (porcentajeAvance / 100) * 125.6;

  const cambiar = (id, valor) => {
    alCambiar(id, valor);
    // Al corregir un campo, su error desaparece.
    if (errores[id]) setErrores((previos) => ({ ...previos, [id]: null }));
  };

  const irA = (indice) => {
    setErrores({});
    alIrAPaso(indice);
  };

  const siguiente = (evento) => {
    evento.preventDefault();
    const nuevos = {};
    for (const pregunta of visibles) {
      const error = validar(pregunta, respuestas[pregunta.id]);
      if (error) nuevos[pregunta.id] = error;
    }
    setErrores(nuevos);

    const primero = visibles.find((p) => nuevos[p.id]);
    if (primero) {
      // Lleva el foco al primer campo con error.
      document.querySelector(`[name="${primero.id}"], #campo-${primero.id}`)?.focus();
      return;
    }
    if (esUltimo) alTerminar();
    else irA(paso + 1);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-8 sm:pt-10">
      {/* Encabezado de pantalla estilo Stitch */}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex flex-col">
          <div className="mb-2 flex items-center gap-2.5">
            <span className="rounded-full bg-secondary-container px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-on-secondary-fixed-variant">
              Cuestionario
            </span>
            <span className="text-xs font-semibold text-on-surface-variant">
              Paso {paso + 1} de {PASOS.length}
            </span>
          </div>
          <h1
            ref={enfocarTitulo}
            tabIndex={-1}
            className="font-display text-3xl font-bold tracking-[-0.03em] text-primary outline-none sm:text-4xl lg:text-5xl"
          >
            Calculadora de Emisiones Universitarias
          </h1>
          <p className="mt-2 max-w-2xl text-base text-on-surface-variant">
            Mide el impacto ambiental derivado de tus hábitos cotidianos como estudiante del Instituto Tecnológico de
            Oaxaca.
          </p>
        </div>

        {/* Tarjeta superior derecha de facultad / módulo actual */}
        <div className="sombra-tarjeta flex shrink-0 items-center gap-3 rounded-xl bg-surface-container-lowest p-3 pr-5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-seleccion text-secondary">
            <Leaf size={20} weight="fill" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
              {respuestas.carrera ? 'Tu Carrera' : 'Módulo Actual'}
            </span>
            <span className="text-xs font-bold text-primary sm:text-sm">
              {respuestas.carrera
                ? `${respuestas.carrera}${respuestas.semestre ? ` (${respuestas.semestre}.º sem)` : ''}`
                : `${pasoActual.titulo} · ${visibles.length} ${visibles.length === 1 ? 'pregunta' : 'preguntas'}`}
            </span>
          </div>
        </div>
      </div>

      {/* Barra de pasos progresivos */}
      <div className="mb-8">
        <RielPasos pasos={PASOS} actual={paso} alcanzable={alcanzable} alIrAPaso={irA} />
      </div>

      {/* Layout dividido principal (8 columnas preguntas + 4 columnas panel lateral) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.form
              id="form-cuestionario"
              key={pasoActual.id}
              onSubmit={siguiente}
              noValidate
              initial={{ opacity: 0, y: reducir ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col gap-6"
            >
              {visibles.map((pregunta, idx) => (
                <section
                  key={pregunta.id}
                  className="sombra-tarjeta rounded-xl bg-surface-container-lowest p-6 lg:p-8"
                >
                  <Pregunta
                    pregunta={pregunta}
                    numeroPregunta={`${paso + 1}.${idx + 1}`}
                    valor={respuestas[pregunta.id]}
                    alCambiar={(valor) => cambiar(pregunta.id, valor)}
                    error={errores[pregunta.id]}
                  />
                </section>
              ))}

              {/* Barra de navegación al pie del formulario en pantallas móviles y medianas */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-between lg:hidden">
                {anteriorPaso ? (
                  <Boton variante="secundario" onClick={() => irA(paso - 1)}>
                    <ArrowLeft size={18} aria-hidden="true" />
                    <span>Anterior: {anteriorPaso.titulo}</span>
                  </Boton>
                ) : (
                  <span />
                )}
                <Boton type="submit">
                  <span>{esUltimo ? 'Ver mi resultado' : `Siguiente: ${siguientePaso.titulo}`}</span>
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Boton>
              </div>
            </motion.form>
          </AnimatePresence>
        </div>

        {/* Columna Derecha: Panel fijo estilo Stitch */}
        <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-span-4" aria-label="Avance del cuestionario">
          <div className="sombra-elevada flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest p-6">
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-secondary motion-safe:animate-pulse" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Avance en Tiempo Real
                </span>
              </div>
              <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                Módulo {String(paso + 1).padStart(2, '0')}
              </span>
            </div>

            {/* Indicador semicircular SVG estilo Stitch */}
            <div className="my-1 flex flex-col items-center justify-center rounded-xl bg-surface-container-low px-4 py-5">
              <div className="relative flex h-24 w-44 items-end justify-center overflow-hidden" aria-hidden="true">
                <svg className="h-44 w-44" viewBox="0 0 100 100">
                  <path
                    d="M 10 50 A 40 40 0 0 1 90 50"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    strokeLinecap="round"
                    className="text-surface-container-high"
                  />
                  <path
                    d="M 10 50 A 40 40 0 0 1 90 50"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray="125.6"
                    strokeDashoffset={dashOffset}
                    className="text-secondary transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
                  />
                </svg>
                <div className="absolute bottom-0.5 flex flex-col items-center">
                  <span className="cifra font-display text-3xl font-bold tracking-tight text-primary">
                    {porcentajeAvance}%
                  </span>
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    {totalContestadas} de {totalVisibles} respuestas
                  </span>
                </div>
              </div>

              <div className="mt-4 text-center">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                    moduloListo
                      ? 'bg-secondary-container text-on-secondary-fixed-variant'
                      : 'bg-surface-container-high text-primary'
                  }`}
                >
                  <CheckCircle size={14} weight="fill" aria-hidden="true" />
                  <span>{moduloListo ? `${pasoActual.titulo} completado` : `Contestando ${pasoActual.titulo}`}</span>
                </span>
                <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">{pasoActual.descripcion}</p>
              </div>
            </div>

            {/* Desglose rápido por módulo */}
            <ul className="my-3 flex flex-col gap-2 text-sm">
              {resumenModulos.map((mod, i) => {
                const completo = mod.listas === mod.total && mod.total > 0;
                const esActual = i === paso;
                return (
                  <li key={mod.id} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-on-surface-variant">
                      <span
                        className={`size-2 rounded-full ${
                          completo
                            ? 'bg-secondary'
                            : esActual
                              ? 'bg-primary-container'
                              : 'bg-surface-container-highest'
                        }`}
                        aria-hidden="true"
                      />
                      <span className={esActual ? 'font-semibold text-on-surface' : ''}>{mod.titulo}</span>
                    </span>
                    <span className={`cifra text-xs font-bold ${completo ? 'text-secondary' : 'text-primary'}`}>
                      {mod.listas}/{mod.total}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Tarjeta informativa de guardado en sesión */}
            <div className="mt-1 flex items-start gap-2.5 rounded-xl bg-surface-container-low p-4">
              <Lightbulb size={20} weight="fill" className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-primary">Avance guardado en esta pestaña</span>
                <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
                  Si recargas la página no perderás tus respuestas. Al cerrar la pestaña se borran por privacidad.
                </p>
              </div>
            </div>

            {/* Acciones de navegación conectadas al formulario */}
            <div className="mt-5 flex flex-col gap-2.5 border-t border-divisor pt-4">
              <button
                type="submit"
                form="form-cuestionario"
                className="presionable group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-container px-5 py-3.5 text-sm font-bold text-on-primary shadow-md hover:bg-primary hover:shadow-[0_4px_14px_rgba(52,211,153,0.28)]"
              >
                <span>{esUltimo ? 'Ver mi resultado' : `Siguiente: ${siguientePaso.titulo}`}</span>
                <ArrowRight
                  size={18}
                  weight="bold"
                  className="transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>

              {anteriorPaso && (
                <button
                  type="button"
                  onClick={() => irA(paso - 1)}
                  className="presionable flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Volver a {anteriorPaso.titulo}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
