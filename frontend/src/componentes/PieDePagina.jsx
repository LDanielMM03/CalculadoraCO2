// =============================================================================
// PieDePagina.jsx - Créditos y estado del sistema (estilo Stitch)
// -----------------------------------------------------------------------------
// Franja inferior sobre surface-container-low (#f0f3ff).
// Consulta /api/salud al cargar. El punto de color indica un estado real
// (API y base de datos conectadas o no), no es decoración.
// No es una región "en vivo": los lectores de pantalla no lo anuncian en cada
// carga, pero lo leen al llegar a él.
// =============================================================================

import { useEffect, useState } from 'react';
import { obtenerSalud } from '../api';

const TEXTOS = {
  verificando: 'Verificando el sistema',
  ok: 'Sistema en línea',
  error: 'Sin conexión con el servidor',
};

export default function PieDePagina() {
  const [estado, setEstado] = useState('verificando');

  useEffect(() => {
    let vigente = true; // Evita actualizar si el componente ya se desmontó.
    obtenerSalud()
      .then((datos) => vigente && setEstado(datos.baseDatos === 'conectada' ? 'ok' : 'error'))
      .catch(() => vigente && setEstado('error'));
    return () => {
      vigente = false;
    };
  }, []);

  return (
    <footer className="mt-auto w-full bg-surface-container-low py-10">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:px-8 md:flex-row md:items-center">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
          <span className="font-display text-lg font-semibold tracking-tight text-primary">
            Huella de carbono Estudiantil
          </span>
          <span className="text-xs font-medium text-on-surface-variant">
            Instituto Tecnológico de Oaxaca
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-semibold tracking-[0.02em] text-on-surface-variant">
            Desarrollo Sustentable
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-3 py-1 text-xs font-semibold text-on-surface-variant shadow-xs">
            <span
              className={`size-2 rounded-full ${
                estado === 'ok'
                  ? 'bg-secondary'
                  : estado === 'error'
                    ? 'bg-error'
                    : 'bg-outline-variant'
              }`}
              aria-hidden="true"
            />
            {TEXTOS[estado]}
          </span>
        </div>
      </div>
    </footer>
  );
}
