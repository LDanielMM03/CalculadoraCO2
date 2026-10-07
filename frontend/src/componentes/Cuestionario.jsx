// =============================================================================
// Cuestionario.jsx - Formulario por pasos (uno por categoría)
// -----------------------------------------------------------------------------
// Muestra las preguntas del paso actual. Al pulsar "Siguiente" se validan;
// si hay errores, se muestran debajo de cada campo y el foco va al primero.
// Al llegar a un paso nuevo, el foco pasa a su título (ver enfoque.js).
// =============================================================================

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { PASOS, preguntasVisibles, validar } from '../datos/preguntas';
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
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
      <RielPasos pasos={PASOS} actual={paso} alcanzable={alcanzable} alIrAPaso={irA} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.form
          key={pasoActual.id}
          onSubmit={siguiente}
          noValidate
          initial={{ opacity: 0, y: reducir ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="mt-8 rounded-xl bg-superficie p-5 shadow-apoyo sm:p-8"
        >
          <h1 ref={enfocarTitulo} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl">
            {pasoActual.titulo}
          </h1>
          <p className="mt-1.5 text-texto-2">{pasoActual.descripcion}</p>

          <div className="mt-8 space-y-9">
            {visibles.map((pregunta) => (
              <Pregunta
                key={pregunta.id}
                pregunta={pregunta}
                valor={respuestas[pregunta.id]}
                alCambiar={(valor) => cambiar(pregunta.id, valor)}
                error={errores[pregunta.id]}
              />
            ))}
          </div>

          <div className="mt-10 flex flex-col-reverse gap-3 border-t border-divisor pt-6 sm:flex-row sm:justify-between">
            {paso > 0 ? (
              <Boton variante="discreto" onClick={() => irA(paso - 1)}>
                <ArrowLeft size={20} aria-hidden="true" />
                Anterior
              </Boton>
            ) : (
              <span />
            )}
            <Boton type="submit">
              {esUltimo ? 'Ver mi resultado' : 'Siguiente'}
              <ArrowRight size={20} weight="bold" aria-hidden="true" />
            </Boton>
          </div>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
