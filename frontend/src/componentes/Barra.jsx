// =============================================================================
// Barra.jsx - Barra horizontal proporcional
// -----------------------------------------------------------------------------
// La usan la comparación de resultados y el promedio por carrera. Crece desde
// la izquierda (esquina recta) y termina redondeada, como las barras de la
// gráfica de actividades. Si el valor cambia (por ejemplo, el promedio después
// de enviar un resultado), la barra se desliza a su nuevo largo.
// =============================================================================

/**
 * @param {number} proporcion  De 0 a 1: qué fracción del ancho ocupa
 * @param {string} color       Clase de fondo (por ejemplo 'bg-franja-1')
 * @param {string} grosor      Clase de alto (por ejemplo 'h-2.5')
 */
export default function Barra({ proporcion, color, grosor = 'h-2.5' }) {
  // Un valor pequeño (pero no cero) se dibuja con al menos 2px para que se vea.
  const fraccion = Math.min(1, Math.max(0, proporcion || 0));
  const ancho = fraccion > 0 ? `max(2px, ${fraccion * 100}%)` : '0px';
  return (
    <div className={`${grosor} w-full`} aria-hidden="true">
      <div
        className={`h-full rounded-r-[3px] transition-[width] duration-300 ease-salida motion-reduce:transition-none ${color}`}
        style={{ width: ancho }}
      />
    </div>
  );
}
