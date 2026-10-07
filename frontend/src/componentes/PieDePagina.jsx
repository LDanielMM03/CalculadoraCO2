// =============================================================================
// PieDePagina.jsx - Créditos y estado del sistema
// -----------------------------------------------------------------------------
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
    <footer className="border-t border-divisor">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-texto-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Desarrollo Sustentable, Instituto Tecnológico de Oaxaca</p>
        <p className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${
              estado === 'ok' ? 'bg-primario' : estado === 'error' ? 'bg-error' : 'bg-divisor'
            }`}
            aria-hidden="true"
          />
          {TEXTOS[estado]}
        </p>
      </div>
    </footer>
  );
}
