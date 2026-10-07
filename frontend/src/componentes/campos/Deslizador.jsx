// =============================================================================
// Deslizador.jsx - Control deslizante del simulador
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
export default function Deslizador({ id, etiqueta, valor, min, max, paso, unidad, referencia, alCambiar, insignia, nota }) {
  const texto = `${formato.format(valor)} ${unidad(valor)}`;
  const lleno = max > min ? ((valor - min) / (max - min)) * 100 : 0;
  return (
    <div>
      {/* Etiqueta y valor siempre en la misma fila: la etiqueta se parte en
          renglones si hace falta y el valor nunca se baja. */}
      <div className="flex items-baseline justify-between gap-x-4">
        <label htmlFor={id} className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-base font-semibold">
          {etiqueta}
          {insignia}
        </label>
        <output htmlFor={id} className="cifra shrink-0 whitespace-nowrap font-medium">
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
        // 44px de alto para tomarlo con el dedo; la pista sigue midiendo 6px.
        // Los márgenes compensan la altura extra para que no cambie el espacio visible.
        className="deslizador mt-0.5 block h-11 w-full cursor-pointer"
        style={{ '--lleno': `${lleno}%` }}
      />
      <div className="-mt-1.5 flex justify-between text-sm text-texto-2">
        <span className="cifra">
          {formato.format(min)} {unidad(min)}
        </span>
        <span>{referencia}</span>
      </div>
      {nota && <p className="mt-1.5 text-sm">{nota}</p>}
    </div>
  );
}
