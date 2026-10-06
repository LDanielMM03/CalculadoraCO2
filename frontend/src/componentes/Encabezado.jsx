// Barra superior verde con el nombre de la aplicación.
// Fuera de la pantalla de inicio, el nombre funciona como botón para volver.

export default function Encabezado({ alInicio }) {
  const nombre = <span className="text-base font-semibold tracking-tight sm:text-lg">Huella de Carbono Estudiantil</span>;

  return (
    <header className="bg-barra text-sobre-barra">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {alInicio ? (
          <button type="button" onClick={alInicio} className="presionable rounded-md text-left" aria-label="Volver al inicio">
            {nombre}
          </button>
        ) : (
          nombre
        )}
        <span className="hidden text-sm opacity-80 md:block">Instituto Tecnológico de Oaxaca</span>
      </div>
    </header>
  );
}
