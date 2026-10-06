// =============================================================================
// api.js - Comunicación con el backend
// -----------------------------------------------------------------------------
// Las rutas son relativas (/api/...) porque Nginx las reenvía a la API.
// =============================================================================

async function obtenerJson(ruta) {
  const respuesta = await fetch(ruta, { headers: { Accept: 'application/json' } });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new Error(datos?.error || `La API respondió con el código ${respuesta.status}`);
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

/** Estado de la API y la base de datos. */
export function obtenerSalud() {
  return obtenerJson('/api/salud');
}
