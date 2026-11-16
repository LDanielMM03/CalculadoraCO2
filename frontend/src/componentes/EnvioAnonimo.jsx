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
import { ArrowClockwise, CheckCircle, Clock, PaperPlaneTilt, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { enviarRespuesta } from '../api';

const MAX_ENVIOS = 2;
const ESPERA_LIMITE_MS = 60 * 1000; // La ventana del límite de envíos en la API
const TEXTO_LIMITE = 'Se enviaron muchos resultados desde esta red. En un minuto podrás enviar el tuyo.';

// Fallas que no se arreglan reintentando: en ellas no se ofrece el botón.
//   400: el servidor rechazó los datos;
//   409: el servidor recalculó los kg y no coinciden (por ejemplo, el equipo
//        corrigió un factor mientras la persona contestaba).
const FALLAS_SIN_REINTENTO = [400, 409];

// Mensaje para cada tipo de falla: dice el problema y cómo seguir.
function mensajeDeError(estadoHttp) {
  if (estadoHttp === 0) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
  if (estadoHttp === 400) return 'No pudimos guardar este resultado. Tu cálculo no cambia y sigue en pantalla.';
  if (estadoHttp === 409)
    return 'Los factores de emisión se actualizaron mientras contestabas. Recarga la página: tus respuestas se conservan y verás tu resultado actualizado para enviarlo.';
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
      // Sin botón (400 o 409), el foco pasa al mensaje para no perderse.
      if (FALLAS_SIN_REINTENTO.includes(error.estado)) requestAnimationFrame(() => nodoActual.current?.focus());
    }
  };

  // Aviso solo para lectores de pantalla: anuncia lo que cambia sin mover el
  // foco (el envío en curso, una falla o el límite). Cuando el contenido se
  // reemplaza (enviado, error 400 o 409), el foco pasa al mensaje y se lee ahí.
  let aviso = '';
  if (estado === 'enviando') aviso = 'Enviando tu resultado…';
  else if (estado === 'limite') aviso = TEXTO_LIMITE;
  else if (estado === 'error' && !FALLAS_SIN_REINTENTO.includes(falla)) aviso = mensajeDeError(falla);

  let contenido;
  let estiloContenedor;

  if (yaEnviada) {
    estiloContenedor = 'rounded-2xl border border-secondary/20 bg-seleccion px-6 py-6 sm:px-8 sm:py-7 sombra-tarjeta';
    contenido = (
      <div className="flex items-start gap-4 sm:items-center">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed">
          <CheckCircle size={24} weight="fill" aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-lg font-bold text-primary">
            Tu resultado ya forma parte de las estadísticas del Tec
          </p>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            Gracias por sumarlo de forma anónima a la comunidad estudiantil.
          </p>
        </div>
      </div>
    );
  } else if (agotado) {
    estiloContenedor = 'rounded-2xl bg-surface-container-low px-6 py-6 sm:px-8 sm:py-7';
    contenido = (
      <p className="leading-relaxed text-on-surface-variant">
        Ya enviaste tu resultado y una corrección desde esta página. Si eres otra persona, usa{' '}
        <strong className="font-semibold text-primary">Empezar de nuevo</strong>.
      </p>
    );
  } else {
    estiloContenedor =
      'relative overflow-hidden rounded-2xl bg-primary px-6 py-8 text-on-primary sombra-elevada sm:px-10 sm:py-10';
    const etiqueta =
      estado === 'enviando'
        ? 'Enviando…'
        : estado === 'limite'
          ? 'Espera un minuto'
          : estado === 'error'
            ? 'Reintentar envío'
            : corregido
              ? 'Enviar corrección'
              : 'Enviar de forma anónima';
    const Icono = estado === 'error' ? ArrowClockwise : estado === 'limite' ? Clock : PaperPlaneTilt;
    // Un 400 o un 409 no se arreglan reintentando, así que no se ofrece el botón.
    const mostrarBoton = !(estado === 'error' && FALLAS_SIN_REINTENTO.includes(falla));

    contenido = (
      <>
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-secondary-container/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-[60ch]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-bold tracking-wide text-secondary-fixed uppercase">
              <ShieldCheck size={15} weight="fill" aria-hidden="true" />
              Datos abiertos y anónimos
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-on-primary sm:text-[1.65rem]">
              {corregido ? 'Envía tu resultado corregido' : 'Suma tu resultado a las estadísticas del Tec'}
            </h2>
            <p className="mt-2 leading-relaxed text-on-primary/85">
              {corregido
                ? 'Ya enviaste un resultado; puedes enviar esta versión corregida una vez.'
                : 'Solo se guardan tu carrera, tu semestre y tus respuestas; nada que te identifique personalmente.'}
            </p>
            {estado === 'error' && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-error-container px-4 py-3 text-sm font-medium text-on-error-container">
                <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                {mensajeDeError(falla)}
              </p>
            )}
            {estado === 'limite' && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/12 px-4 py-3 text-sm text-on-primary">
                <Clock size={18} className="mt-0.5 shrink-0 text-secondary-fixed" aria-hidden="true" />
                {TEXTO_LIMITE}
              </p>
            )}
          </div>
          {mostrarBoton && (
            <button
              type="button"
              onClick={enviar}
              aria-disabled={ocupado}
              className={`presionable inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2.5 rounded-xl bg-secondary-fixed px-6 py-3.5 text-sm font-bold text-on-secondary-fixed shadow-md transition-colors hover:bg-secondary-fixed-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-fixed sm:w-auto sm:self-start lg:self-auto ${
                ocupado ? 'cursor-not-allowed opacity-65' : 'cursor-pointer'
              }`}
            >
              <Icono size={19} weight="bold" aria-hidden="true" />
              {etiqueta}
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <section className={estiloContenedor}>
      <p role="status" className="sr-only">
        {aviso}
      </p>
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
