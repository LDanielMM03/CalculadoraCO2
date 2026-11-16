// =============================================================================
// Boton.jsx - Botón con tres variantes del sistema EcoTrack Campus (Stitch)
// -----------------------------------------------------------------------------
// - primario: verde esmeralda (#0d5c3a) con texto blanco y resplandor menta al pasar el mouse.
// - secundario: superficie blanca con contorno suave y relleno fresco en hover.
// - discreto: transparente con tipografía esmeralda/pizarra para acciones secundarias.
// =============================================================================

const VARIANTES = {
  primario: 'bg-primary-container text-on-primary shadow-md',
  secundario: 'border border-outline-variant bg-surface-container-lowest text-on-surface shadow-xs',
  discreto: 'bg-transparent text-on-surface-variant',
};

const HOVER = {
  primario: 'hover:bg-primary hover:shadow-[0_4px_14px_rgba(52,211,153,0.28)]',
  secundario: 'hover:bg-surface-container-low hover:border-primary-container hover:text-primary',
  discreto: 'hover:bg-surface-container-low hover:text-primary',
};

export default function Boton({ variante = 'primario', className = '', children, ...props }) {
  // Un botón inactivo no reacciona al mouse ni se encoge al presionarlo.
  const inactivo = props.disabled || props['aria-disabled'] === true;
  return (
    <button
      type="button"
      className={`${inactivo ? '' : `presionable ${HOVER[variante]}`} inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-sm font-semibold tracking-[0.01em] disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${VARIANTES[variante]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
