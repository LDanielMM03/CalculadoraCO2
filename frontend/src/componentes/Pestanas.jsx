// =============================================================================
// Pestanas.jsx - Pestañas accesibles (patrón "tabs" de WAI-ARIA)
// -----------------------------------------------------------------------------
// - La barra se queda fija arriba al bajar por una pestaña larga.
// - Teclado: flechas izquierda/derecha cambian de pestaña; Inicio y Fin van a
//   la primera y a la última. Tab entra al contenido de la pestaña.
// - Las pestañas no visibles solo se ocultan (atributo "hidden"), no se
//   desmontan: así el simulador conserva sus cambios al ir y volver.
// - La pestaña elegida se marca con negritas y una línea en el verde primario
//   (el verde "activo" está reservado para el paso del cuestionario).
// =============================================================================

import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * @param {string} etiqueta  Nombre del grupo de pestañas (para lectores de pantalla)
 * @param {Array<{id, titulo, corto, icono, contenido}>} pestanas
 *        corto: nombre breve para el celular; icono: componente de Phosphor
 * @param {string}   activa     id de la pestaña elegida
 * @param {Function} alCambiar  Recibe el id de la pestaña nueva
 */
export default function Pestanas({ etiqueta, pestanas, activa, alCambiar }) {
  const reducir = useReducedMotion();
  const botones = useRef({});
  const marcador = useRef(null); // Dónde empieza la barra (para regresar ahí)

  // Si la pestaña guardada ya no existe (por ejemplo, sin simulador), se usa la primera.
  const elegida = pestanas.some((p) => p.id === activa) ? activa : pestanas[0].id;

  const cambiar = (id) => {
    if (id !== elegida) alCambiar(id);
    // Si la barra ya está fija arriba, la página sube al inicio del contenido nuevo.
    const inicio = marcador.current.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > inicio) window.scrollTo({ top: inicio });
  };

  const alTeclear = (evento) => {
    const indice = pestanas.findIndex((p) => p.id === elegida);
    const destinos = {
      ArrowRight: (indice + 1) % pestanas.length,
      ArrowLeft: (indice - 1 + pestanas.length) % pestanas.length,
      Home: 0,
      End: pestanas.length - 1,
    };
    if (!(evento.key in destinos)) return;
    evento.preventDefault();
    const nueva = pestanas[destinos[evento.key]].id;
    cambiar(nueva);
    botones.current[nueva]?.focus();
  };

  return (
    <>
      <div ref={marcador} aria-hidden="true" />
      <div className="sticky top-0 z-20 -mx-4 bg-fondo px-4 sm:-mx-6 sm:px-6">
        <div
          role="tablist"
          aria-label={etiqueta}
          onKeyDown={alTeclear}
          className="flex overflow-x-auto border-b border-divisor [scrollbar-width:none]"
        >
          {pestanas.map(({ id, titulo, corto, icono: Icono }) => {
            const seleccionada = id === elegida;
            return (
              <button
                key={id}
                ref={(nodo) => (botones.current[id] = nodo)}
                type="button"
                role="tab"
                id={`pestana-${id}`}
                aria-selected={seleccionada}
                aria-controls={`panel-${id}`}
                // Solo la pestaña elegida entra en el orden de Tab; las demás, con flechas.
                tabIndex={seleccionada ? 0 : -1}
                onClick={() => cambiar(id)}
                // El anillo de foco va por dentro: la fila (con desplazamiento lateral) lo recortaría por fuera.
                className={`presionable relative flex h-12 flex-1 shrink-0 rounded-md focus-visible:-outline-offset-2 items-center justify-center gap-2 whitespace-nowrap px-1.5 text-sm sm:flex-none sm:px-4 sm:text-base ${
                  seleccionada ? 'font-semibold text-texto' : 'text-texto-2 hover:text-texto'
                }`}
              >
                <Icono size={20} className="hidden sm:block" aria-hidden="true" />
                <span className="sm:hidden">{corto}</span>
                <span className="hidden sm:inline">{titulo}</span>
                {/* Línea de la pestaña elegida: se desliza a la nueva pestaña. */}
                {seleccionada && (
                  <motion.span
                    layoutId={reducir ? undefined : 'linea-pestana'}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="absolute inset-x-1.5 -bottom-px h-0.5 rounded-full bg-primario sm:inset-x-4"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {pestanas.map(({ id, contenido }) => (
        <div
          key={id}
          role="tabpanel"
          id={`panel-${id}`}
          aria-labelledby={`pestana-${id}`}
          hidden={id !== elegida}
          tabIndex={0}
          className="panel-pestana rounded-md pt-10"
        >
          {contenido}
        </div>
      ))}
    </>
  );
}
