// =============================================================================
// useEstadisticas.js - Pide a la API los promedios anónimos
// -----------------------------------------------------------------------------
// Un "hook" de React: lo usan la pantalla de estadísticas y la comparación de
// la pantalla de resultados. Se encarga de:
//   - volver a pedir los datos cuando cambian los filtros (o "actualizar");
//   - cancelar la petición anterior, para que una respuesta lenta de un filtro
//     viejo nunca reemplace a la del filtro elegido;
//   - conservar los datos anteriores mientras llegan los nuevos (así la
//     pantalla no salta ni parpadea).
// =============================================================================

import { useCallback, useEffect, useState } from 'react';
import { obtenerEstadisticas } from '../api';

/**
 * @param {{ carrera?: string, semestre?: string }} filtros  Vacíos = todos
 * @param {number} [actualizar]  Cambiarlo obliga a pedir los datos otra vez
 *                               (por ejemplo, después de enviar un resultado)
 * @returns {{ fase: 'cargando'|'listo'|'error', datos: object|null, reintentar: Function }}
 *   "datos" es la última respuesta buena; durante 'cargando' puede ser la anterior.
 */
export function useEstadisticas({ carrera = '', semestre = '' } = {}, actualizar = 0) {
  const [estado, setEstado] = useState({ fase: 'cargando', datos: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setEstado((previo) => ({ ...previo, fase: 'cargando' }));

    obtenerEstadisticas({ carrera, semestre }, control.signal)
      .then((datos) => setEstado({ fase: 'listo', datos }))
      .catch(() => {
        // Si se canceló es porque ya se pidió otro filtro: no es un error.
        if (control.signal.aborted) return;
        // Ante una falla no se muestran datos viejos que podrían no
        // corresponder al filtro elegido.
        setEstado({ fase: 'error', datos: null });
      });

    // Limpieza: al cambiar los filtros o salir de la pantalla se cancela.
    return () => control.abort();
  }, [carrera, semestre, actualizar, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  return { ...estado, reintentar };
}
