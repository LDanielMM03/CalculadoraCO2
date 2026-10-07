// =============================================================================
// enfoque.js - Lleva el foco del teclado al título de cada pantalla nueva
// -----------------------------------------------------------------------------
// Al cambiar de pantalla o de paso, el botón que se pulsó desaparece y el foco
// se perdería (quedaría en <body>): quien usa teclado tendría que empezar
// desde arriba y un lector de pantalla no anunciaría lo nuevo. Con esto, el
// foco pasa al título (h1) de la pantalla que aparece, como al abrir una página.
//
// Uso:
//   1. App llama a avisarNavegacion() cada vez que cambia de pantalla.
//   2. El h1 de cada pantalla lleva ref={enfocarTitulo} y tabIndex={-1}.
// Al abrir la página por primera vez no se mueve el foco.
// =============================================================================

// true entre el cambio de pantalla y el momento en que aparece su título.
let navegacionPendiente = false;

/** Avisa que se cambió de pantalla: el próximo título que aparezca recibirá el foco. */
export function avisarNavegacion() {
  navegacionPendiente = true;
}

/**
 * "ref" de React para el h1 de una pantalla. React la llama cuando el título
 * aparece (puede ser un poco después, por ejemplo al terminar una transición
 * o al cargar los datos).
 */
export function enfocarTitulo(nodo) {
  if (!nodo || !navegacionPendiente) return;
  navegacionPendiente = false;
  // preventScroll: App ya lleva la página arriba; así no hay saltos.
  nodo.focus({ preventScroll: true });
}
