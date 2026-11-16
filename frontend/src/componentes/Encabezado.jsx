// =============================================================================
// Encabezado.jsx - Barra superior fija estilo EcoTrack Campus (Stitch)
// -----------------------------------------------------------------------------
// - Superficie translúcida con desenfoque suave y micro-sombra ambiental.
// - Emblema institucional, título en Space Grotesk e insignia menta
//   "Desarrollo Sustentable". Fuera de inicio funciona como botón para volver a
//   la portada sin borrar respuestas.
// =============================================================================

import { Leaf } from '@phosphor-icons/react';

export default function Encabezado({ alInicio }) {
  const marca = (
    <span className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary shadow-sm">
        <Leaf size={20} weight="fill" aria-hidden="true" />
      </span>
      <span className="flex flex-col text-left">
        <span className="font-display text-base font-semibold leading-tight tracking-tight text-primary sm:text-xl">
          Huella de carbono Estudiantil
        </span>
        <span className="hidden text-[11px] font-medium text-on-surface-variant sm:block lg:hidden">
          Instituto Tecnológico de Oaxaca
        </span>
      </span>
      <span className="hidden items-center rounded-full bg-secondary-container px-3.5 py-1 text-[11px] font-bold tracking-wide text-on-secondary-fixed-variant lg:inline-flex">
        Desarrollo Sustentable
      </span>
    </span>
  );

  return (
    <header className="sticky top-0 z-40 bg-surface/90 shadow-[0_1px_8px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center px-4 sm:px-8">
        {alInicio ? (
          <button
            type="button"
            onClick={alInicio}
            className="presionable -mx-2 inline-flex min-h-11 cursor-pointer items-center rounded-xl px-2 text-left hover:bg-surface-container-low"
          >
            {marca}
            <span className="sr-only">, ir al inicio</span>
          </button>
        ) : (
          <div className="shrink-0">{marca}</div>
        )}
      </div>
    </header>
  );
}
