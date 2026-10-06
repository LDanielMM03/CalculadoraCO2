// =============================================================================
// EnvioAnonimo.jsx - Botón para sumar el resultado a las estadísticas
// -----------------------------------------------------------------------------
// La persona decide si envía su resultado. Reglas para evitar duplicados:
//   - el mismo resultado solo se envía una vez;
//   - si revisa sus respuestas y el resultado cambia, puede enviar la
//     versión corregida UNA vez más (máximo 2 envíos por visita);
//   - "Empezar de nuevo" reinicia el conteo (otra persona en la misma laptop).
// =============================================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowClockwise, CheckCircle, Clock, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { enviarRespuesta } from '../api';
import Boton from './Boton';

const MAX_ENVIOS = 2;
const ESPERA_LIMITE_MS = 60 * 1000; // La ventana del límite de envíos en la API

// Mensaje para cada tipo de falla: dice el problema y cómo seguir.
function mensajeDeError(estadoHttp) {
  if (estadoHttp === 0) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
  if (estadoHttp === 400) return 'No pudimos guardar este resultado. Tu cálculo no cambia y sigue en pantalla.';
  return 'No pudimos guardar tu resultado. Inténtalo de nuevo en unos minutos.';
}

export default function EnvioAnonimo({ datos, firmasEnviadas, alEnviar }) {
  // estado: 'listo' | 'enviando' | 'error' | 'limite'
  const [estado, setEstado] = useState('listo');
  const [falla, setFalla] = useState(null); // Código HTTP de la última falla
  const nodoActual = useRef(null); // Contenedor del contenido visible
  const accionDelUsuario = useRef(false);

  // La "firma" identifica este resultado exacto, para saber si ya se envió.
  const firma = JSON.stringify(datos);
  const yaEnviada = firmasEnviadas.includes(firma);
  const agotado = !yaEnviada && firmasEnviadas.length >= MAX_ENVIOS;
  const corregido = !yaEnviada && firmasEnviadas.length > 0;
  const clave = yaEnviada ? 'enviada' : agotado ? 'agotado' : 'pendiente';

  // Tras un límite alcanzado, el botón vuelve a habilitarse al pasar el minuto.
  useEffect(() => {
    if (estado !== 'limite') return;
    const temporizador = setTimeout(() => setEstado('listo'), ESPERA_LIMITE_MS);
    return () => clearTimeout(temporizador);
  }, [estado]);

  // Cuando el contenido cambia por un envío, el foco pasa al mensaje nuevo
  // (así quien navega con teclado o lector de pantalla no se pierde).
  // Se hace al MONTARSE el contenido nuevo, después de que salió el anterior.
  const alMontarContenido = useCallback((nodo) => {
    nodoActual.current = nodo;
    if (nodo && accionDelUsuario.current) {
      accionDelUsuario.current = false;
      nodo.focus();
    }
  }, []);

  const ocupado = estado === 'enviando' || estado === 'limite';

  const enviar = async () => {
    if (ocupado) return; // aria-disabled no bloquea el clic: se bloquea aquí
    setEstado('enviando');
    try {
      await enviarRespuesta(datos);
      accionDelUsuario.current = true;
      alEnviar(firma);
      setEstado('listo');
    } catch (error) {
      setFalla(error.estado);
      setEstado(error.estado === 429 ? 'limite' : 'error');
      // En un 400 el botón desaparece: el foco pasa al mensaje para no perderse.
      if (error.estado === 400) requestAnimationFrame(() => nodoActual.current?.focus());
    }
  };

  let contenido;
  if (yaEnviada) {
    contenido = (
      <p className="flex items-start gap-2.5 text-lg font-medium">
        <CheckCircle size={26} weight="fill" className="mt-0.5 shrink-0 text-texto-2" aria-hidden="true" />
        Tu resultado ya forma parte de las estadísticas del Tec. Gracias por sumarlo.
      </p>
    );
  } else if (agotado) {
    contenido = (
      <p className="leading-relaxed text-texto-2">
        Ya enviaste tu resultado y una corrección desde esta página. Si eres otra persona, usa Empezar de nuevo.
      </p>
    );
  } else {
    const etiqueta =
      estado === 'enviando'
        ? 'Enviando…'
        : estado === 'limite'
          ? 'Espera un minuto'
          : estado === 'error'
            ? 'Reintentar'
            : corregido
              ? 'Enviar corrección'
              : 'Enviar de forma anónima';
    const Icono = estado === 'error' ? ArrowClockwise : estado === 'limite' ? Clock : PaperPlaneTilt;
    // Un error 400 no se arregla reintentando, así que no se ofrece el botón.
    const mostrarBoton = !(estado === 'error' && falla === 400);

    contenido = (
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="max-w-[60ch]">
          <h2 className="text-2xl font-semibold tracking-tight">
            {corregido ? 'Envía tu resultado corregido' : 'Suma tu resultado a las estadísticas del Tec'}
          </h2>
          <p className="mt-1.5 leading-relaxed text-texto-2">
            {corregido
              ? 'Ya enviaste un resultado; puedes enviar esta versión corregida una vez.'
              : 'Solo se guardan tu carrera, tu semestre y tus respuestas; nada que te identifique.'}
          </p>
          {estado === 'error' && (
            <p className="mt-3 flex items-start gap-1.5 text-sm font-medium text-error">
              <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
              {mensajeDeError(falla)}
            </p>
          )}
          {estado === 'limite' && (
            // El límite no es un error de la persona: se muestra en tono neutro.
            <p className="mt-3 flex items-start gap-1.5 text-sm text-texto-2">
              <Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              Se enviaron muchos resultados desde esta red. En un minuto podrás enviar el tuyo.
            </p>
          )}
        </div>
        {mostrarBoton && (
          <Boton onClick={enviar} aria-disabled={ocupado} className="w-full shrink-0 sm:w-auto">
            <Icono size={20} aria-hidden="true" />
            {etiqueta}
          </Boton>
        )}
      </div>
    );
  }

  return (
    <section className="border-y border-divisor py-7" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={clave}
          ref={alMontarContenido}
          tabIndex={-1}
          className="outline-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
        >
          {contenido}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
