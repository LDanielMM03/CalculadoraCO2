// =============================================================================
// Barra.jsx - Barra horizontal proporcional estilo EcoTrack Campus (Stitch)
// -----------------------------------------------------------------------------
// La usan la comparación de resultados, la comparativa internacional y el
// promedio por carrera. Dibuja una pista suave redondeada y dentro la barra de
// relleno proporcional que se desliza suavemente cuando cambia el valor.
// =============================================================================

/**
 * @param {number}  proporcion  De 0 a 1: qué fracción del ancho ocupa
 * @param {string}  color       Clase de fondo de la barra (por ejemplo 'bg-tu')
 * @param {string}  grosor      Clase de alto de la pista (por ejemplo 'h-6')
 * @param {string}  pista       Clase de fondo de la pista contenedora
 * @param {boolean} compacta    Usa margen interno menor para barras delgadas
 */
export default function Barra({
  proporcion,
  color,
  grosor = 'h-6',
  pista = 'bg-surface-container-low',
  compacta = false,
}) {
  // Un valor pequeño (pero no cero) se dibuja con al menos 4px para que se vea.
  const fraccion = Math.min(1, Math.max(0, proporcion || 0));
  const ancho = fraccion > 0 ? `max(4px, ${fraccion * 100}%)` : '0px';

  return (
    <div
      className={`${grosor} w-full overflow-hidden rounded-lg ${pista} ${compacta ? 'p-0.5' : 'p-1'}`}
      aria-hidden="true"
    >
      <div
        className={`h-full rounded-md transition-[width] duration-500 ease-salida motion-reduce:transition-none ${color}`}
        style={{ width: ancho }}
      />
    </div>
  );
}
