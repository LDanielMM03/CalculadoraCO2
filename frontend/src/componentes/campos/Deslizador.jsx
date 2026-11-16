// =============================================================================
// Deslizador.jsx - Control deslizante del simulador (estilo EcoTrack Stitch)
// -----------------------------------------------------------------------------
// Usa el <input type="range"> nativo: funciona con teclado (flechas, Inicio,
// Fin) y con lectores de pantalla. Sus colores están en index.css (clase
// "deslizador"); --lleno indica hasta dónde se pinta la barra.
// Arriba muestra la etiqueta y el valor elegido; abajo, el valor real de la
// persona como referencia.
// =============================================================================

const formato = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

/**
 * @param {string}   id        Identificador único del campo
 * @param {string}   etiqueta  Texto de la etiqueta
 * @param {number}   valor     Valor actual
 * @param {number}   min, max, paso
 * @param {Function} unidad    (n) => texto de la unidad ("días", "kWh"...)
 * @param {string}   referencia Texto bajo el control (por ejemplo, "Hoy: 300 kWh")
 * @param {Function} alCambiar Recibe el nuevo valor como número
 * @param {React.ReactNode} insignia  Etiqueta opcional junto al título
 * @param {React.ReactNode} nota      Texto opcional debajo (por ejemplo, el ahorro)
 */
export default function Deslizador({
  id,
  etiqueta,
  valor,
  min,
  max,
  paso,
  unidad,
  referencia,
  alCambiar,
  insignia,
  nota,
}) {
  const texto = `${formato.format(valor)} ${unidad(valor)}`;
  const lleno = max > min ? ((valor - min) / (max - min)) * 100 : 0;

  return (
    <div>
      {/* Etiqueta y valor siempre alineados: el valor destaca en insignia tabular */}
      <div className="flex items-start justify-between gap-x-3">
        <label
          htmlFor={id}
          className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-on-surface sm:text-base"
        >
          {etiqueta}
          {insignia}
        </label>
        <output
          htmlFor={id}
          className="cifra shrink-0 whitespace-nowrap rounded-lg bg-surface-container-lowest px-2.5 py-1 text-xs font-bold text-primary shadow-2xs sm:text-sm"
        >
          {texto}
        </output>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={paso}
        value={valor}
        onChange={(e) => alCambiar(Number(e.target.value))}
        aria-valuetext={texto}
        // 44px de alto para tomarlo con el dedo; la pista mide 8px.
        className="deslizador mt-1 block h-11 w-full cursor-pointer"
        style={{ '--lleno': `${lleno}%` }}
      />

      <div className="-mt-1 flex justify-between text-xs font-semibold text-on-surface-variant">
        <span className="cifra">
          {formato.format(min)} {unidad(min)}
        </span>
        <span>{referencia}</span>
      </div>

      {nota && <div className="mt-2.5">{nota}</div>}
    </div>
  );
}
