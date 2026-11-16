// =============================================================================
// Pestanas.jsx - Pestañas accesibles estilo control segmentado de Stitch
// -----------------------------------------------------------------------------
// - La barra se queda fija arriba (debajo del encabezado) al bajar por una pestaña larga.
// - Teclado: flechas izquierda/derecha cambian de pestaña; Inicio y Fin van a
//   la primera y a la última. Tab entra al contenido de la pestaña.
// - Las pestañas no visibles solo se ocultan (atributo "hidden"), no se
//   desmontan: así el simulador conserva sus cambios al ir y volver.
// =============================================================================

import { useRef } from 'react';

/**
 * @param {string} etiqueta  Nombre del grupo de pestañas (para lectores de pantalla)
 * @param {Array<{id, titulo, corto, icono, contenido}>} pestanas
 *        corto: nombre breve para el celular; icono: componente de Phosphor
 * @param {string}   activa     id de la pestaña elegida
 * @param {Function} alCambiar  Recibe el id de la pestaña nueva
 */
export default function Pestanas({ etiqueta, pestanas, activa, alCambiar }) {
  const botones = useRef({});
  const marcador = useRef(null); // Dónde empieza la barra (para regresar ahí)

  // Si la pestaña guardada ya no existe (por ejemplo, sin simulador), se usa la primera.
  const elegida = pestanas.some((p) => p.id === activa) ? activa : pestanas[0].id;

  const cambiar = (id) => {
    if (id !== elegida) alCambiar(id);
    // Si la barra ya está fija arriba, la página sube al inicio del contenido nuevo.
    const inicio = marcador.current.getBoundingClientRect().top + window.scrollY - 84;
    if (window.scrollY > inicio) window.scrollTo({ top: Math.max(0, inicio) });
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
      <div className="sticky top-20 z-20 -mx-4 bg-surface/92 px-4 py-2.5 backdrop-blur-lg sm:-mx-8 sm:px-8">
        <div
          role="tablist"
          aria-label={etiqueta}
          onKeyDown={alTeclear}
          className="inline-flex w-full overflow-x-auto rounded-xl bg-surface-container-low p-1.5 shadow-xs sm:w-auto [scrollbar-width:none]"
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
                className={`presionable relative flex h-10 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold tracking-[0.01em] focus-visible:-outline-offset-2 sm:flex-none sm:px-5 sm:text-sm ${
                  seleccionada
                    ? 'bg-primary-container text-on-primary shadow-[0_4px_12px_rgba(52,211,153,0.25)]'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                <Icono size={17} className="hidden sm:block" aria-hidden="true" />
                <span className="sm:hidden">{corto}</span>
                <span className="hidden sm:inline">{titulo}</span>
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
          className="panel-pestana rounded-xl pt-6 outline-none sm:pt-8"
        >
          {contenido}
        </div>
      ))}
    </>
  );
}
