// =============================================================================
// sesion.js - Guarda el avance en esta pestaña del navegador (sessionStorage)
// -----------------------------------------------------------------------------
// Si la página se recarga (por ejemplo, el celular la cierra en segundo plano
// mientras la persona busca su recibo de luz o abre un mapa), las respuestas
// no se pierden.
//   - sessionStorage vive solo en ESTA pestaña y se borra al cerrarla: en una
//     laptop compartida del salón, la siguiente persona empieza en limpio.
//   - Nada de esto sale del navegador ni se envía a la API.
//   - Si el navegador no permite guardar (por ejemplo, algunos modos
//     privados), la app funciona igual, solo que sin recordar el avance.
// =============================================================================

// La versión en la clave permite cambiar el formato sin leer datos viejos.
const CLAVE = 'huella-carbono:avance:v1';

const VISTAS = ['inicio', 'cuestionario', 'resultados', 'estadisticas'];

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/**
 * Lee el avance guardado. Devuelve null si no hay nada o si los datos no
 * tienen la forma esperada (así un dato dañado nunca rompe la app).
 * @returns {{ pantalla: object, respuestas: object, pestanaResultados: string, firmasEnviadas: string[] } | null}
 */
export function leerSesion() {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE));
    if (!esObjeto(datos) || !esObjeto(datos.pantalla) || !esObjeto(datos.respuestas)) return null;

    const { pantalla } = datos;
    const pasoValido = Number.isInteger(pantalla.paso) && pantalla.paso >= 0;
    if (!VISTAS.includes(pantalla.vista) || !pasoValido) return null;

    return {
      pantalla,
      respuestas: datos.respuestas,
      pestanaResultados: typeof datos.pestanaResultados === 'string' ? datos.pestanaResultados : 'huella',
      firmasEnviadas: Array.isArray(datos.firmasEnviadas) ? datos.firmasEnviadas.filter((f) => typeof f === 'string') : [],
    };
  } catch {
    return null;
  }
}

/** Guarda el avance. Si el navegador no lo permite, simplemente no se recuerda. */
export function guardarSesion(datos) {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin almacenamiento disponible: la app sigue funcionando sin recordar.
  }
}
