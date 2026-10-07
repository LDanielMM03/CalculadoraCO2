// Barra superior verde con el nombre de la aplicación.
// Fuera de la pantalla de inicio, el nombre funciona como botón para ir al
// inicio SIN borrar las respuestas (ahí se puede continuar o empezar de nuevo).
// A la derecha, el botón de Estadísticas (en el celular solo se ve el ícono).

import { ChartBar } from '@phosphor-icons/react';

export default function Encabezado({ alInicio, alVerEstadisticas, enEstadisticas }) {
  const nombre = <span className="text-base font-semibold tracking-tight sm:text-lg">Huella de Carbono Estudiantil</span>;

  return (
    <header className="bg-barra text-sobre-barra">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {alInicio ? (
          <button
            type="button"
            onClick={alInicio}
            // 44px de alto para el dedo; el margen negativo deja el texto
            // alineado igual que cuando no es botón.
            // Anillo de foco claro: el verde de texto-2 casi no se ve sobre la barra.
            className="presionable -mx-2 inline-flex h-11 items-center rounded-md px-2 text-left hover:bg-sobre-barra/10 focus-visible:outline-sobre-barra"
          >
            {nombre}
            {/* Se lee "Huella de Carbono Estudiantil, ir al inicio": el nombre
                visible va primero para que también funcione el control por voz. */}
            <span className="sr-only">, ir al inicio</span>
          </button>
        ) : (
          nombre
        )}
        <div className="flex items-center gap-4">
          <span className="hidden text-sm opacity-80 md:block">Instituto Tecnológico de Oaxaca</span>
          <button
            type="button"
            onClick={alVerEstadisticas}
            aria-current={enEstadisticas ? 'page' : undefined}
            className="presionable inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2.5 text-sm font-medium hover:bg-sobre-barra/10 focus-visible:outline-sobre-barra aria-[current=page]:bg-sobre-barra/15 sm:px-3"
          >
            <ChartBar size={20} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Estadísticas</span>
          </button>
        </div>
      </div>
    </header>
  );
}
