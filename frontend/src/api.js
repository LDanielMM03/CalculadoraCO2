// =============================================================================
// api.js - Comunicación con el backend
// -----------------------------------------------------------------------------
// Las rutas son relativas (/api/...) porque Nginx las reenvía a la API.
// =============================================================================

/**
 * Pide JSON a la API. Si falla, lanza un Error con "estado": el código HTTP,
 * o 0 si no hubo conexión con el servidor (igual que enviarRespuesta).
 * "signal" (opcional) permite cancelar la petición si ya no se necesita.
 */
async function obtenerJson(ruta, { signal } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(ruta, { headers: { Accept: 'application/json' }, signal });
  } catch (error) {
    // Una cancelación a propósito (por ejemplo, al cambiar de filtro) no es una falla.
    if (error.name === 'AbortError') throw error;
    throw Object.assign(new Error('No hay conexión con el servidor.'), { estado: 0 });
  }
  // Si el servidor no responde, Nginx devuelve una página HTML (502 o 504), no JSON.
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || datos === null) {
    throw Object.assign(new Error(datos?.error || `La API respondió con el código ${respuesta.status}`), {
      estado: respuesta.status,
    });
  }
  return datos;
}

/** Lista de factores de emisión: [{ clave, valor, unidad, fuente, anio, provisional }]. */
export async function obtenerFactores() {
  const datos = await obtenerJson('/api/factores');
  return datos.factores;
}

/**
 * Envía una respuesta anónima. Si falla, lanza un Error con "estado"
 * (código HTTP; 0 si no hubo conexión) y el mensaje del servidor.
 */
export async function enviarRespuesta(cuerpo) {
  let respuesta;
  try {
    respuesta = await fetch('/api/respuestas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw Object.assign(new Error('No hay conexión con el servidor.'), { estado: 0 });
  }
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw Object.assign(new Error(datos?.error || 'No fue posible enviar tu respuesta.'), { estado: respuesta.status });
  }
  return datos;
}

/**
 * Promedios anónimos de las respuestas. Los filtros vacíos significan "todos".
 * @param {{ carrera?: string, semestre?: string|number }} filtros
 * @param {AbortSignal} [signal]  Para cancelar la petición (al cambiar de filtro)
 */
export function obtenerEstadisticas({ carrera, semestre } = {}, signal) {
  // URLSearchParams codifica los acentos y espacios de la carrera.
  const parametros = new URLSearchParams();
  if (carrera) parametros.set('carrera', carrera);
  if (semestre) parametros.set('semestre', String(semestre));
  const consulta = parametros.toString();
  return obtenerJson(`/api/estadisticas${consulta ? `?${consulta}` : ''}`, { signal });
}

/** Estado de la API y la base de datos. */
export function obtenerSalud() {
  return obtenerJson('/api/salud');
}
