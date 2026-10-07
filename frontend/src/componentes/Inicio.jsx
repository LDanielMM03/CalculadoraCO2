// =============================================================================
// Inicio.jsx - Pantalla de bienvenida
// -----------------------------------------------------------------------------
// A la izquierda, la pregunta y el botón para empezar. A la derecha, el tapete
// real con datos de ejemplo, para que se entienda qué resultado se obtiene.
// Si ya hay respuestas en esta pestaña (se volvió al inicio desde la barra),
// el botón principal es "Continuar donde te quedaste".
// =============================================================================

import { ArrowClockwise, ArrowRight } from '@phosphor-icons/react';
import { enfocarTitulo } from '../enfoque';
import Boton from './Boton';
import Tapete from './Tapete';

// Datos ficticios, solo para mostrar cómo se ve un resultado.
const EJEMPLO = [
  { categoria: 'alimentacion', kg: 780 },
  { categoria: 'transporte', kg: 620 },
  { categoria: 'energia', kg: 410 },
  { categoria: 'consumo', kg: 290 },
];

/**
 * @param {Function}      alEmpezar    Abre el cuestionario desde el primer paso
 * @param {Function|null} alContinuar  Regresa a donde se quedó (null si no hay respuestas)
 * @param {Function}      alReiniciar  Borra las respuestas de esta pestaña
 */
export default function Inicio({ alEmpezar, alContinuar, alReiniciar }) {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 md:pt-24 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div>
          <h1
            ref={enfocarTitulo}
            tabIndex={-1}
            className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] outline-none sm:text-5xl lg:text-6xl"
          >
            ¿Cuánto CO₂ generas en un año?
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-texto-2">
            Responde preguntas sobre tu traslado, tu casa, tu comida y tus compras. Descubre qué pesa más.
          </p>

          {alContinuar ? (
            <>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Boton className="w-full sm:w-auto" onClick={alContinuar}>
                  Continuar donde te quedaste
                  <ArrowRight size={20} weight="bold" aria-hidden="true" />
                </Boton>
                <Boton variante="discreto" onClick={alReiniciar}>
                  <ArrowClockwise size={20} aria-hidden="true" />
                  Empezar de nuevo
                </Boton>
              </div>
              <p className="mt-4 max-w-[46ch] text-sm text-texto-2">
                Tus respuestas se guardan solo en esta pestaña del navegador y se borran al cerrarla.
              </p>
            </>
          ) : (
            <Boton className="mt-8 w-full sm:w-auto" onClick={alEmpezar}>
              Empezar
              <ArrowRight size={20} weight="bold" aria-hidden="true" />
            </Boton>
          )}
        </div>

        <figure className="rounded-xl bg-superficie p-5 shadow-apoyo sm:p-7">
          <Tapete datos={EJEMPLO} columnas={1} />
          <figcaption className="mt-5 border-t border-divisor pt-4 text-sm text-texto-2">
            Ejemplo con datos ficticios de una huella anual en kg de CO₂e.
          </figcaption>
        </figure>
      </section>

      <section className="border-t border-divisor">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Así se calcula</h2>
          <p className="mt-3 max-w-[65ch] leading-relaxed text-texto-2">
            Cada respuesta se multiplica por un factor de emisión con su fuente, o marcado como provisional. No pedimos
            nombre, número de control ni correo.
          </p>
        </div>
      </section>
    </>
  );
}
