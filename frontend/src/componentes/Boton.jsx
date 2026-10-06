// Botón con tres variantes. Todos se encogen un poco al presionarse
// (clase "presionable") para confirmar que la app recibió el toque.

const VARIANTES = {
  primario: 'bg-primario text-sobre-primario',
  secundario: 'border border-control text-texto',
  discreto: 'text-texto-2',
};

// Respuesta al pasar el mouse; solo se aplica si el botón está activo.
const HOVER = {
  primario: 'hover:bg-primario-hover',
  secundario: 'hover:bg-seleccion',
  discreto: 'hover:bg-seleccion',
};

export default function Boton({ variante = 'primario', className = '', children, ...props }) {
  // Un botón inactivo no reacciona al mouse ni se encoge al presionarlo.
  const inactivo = props.disabled || props['aria-disabled'] === true;
  return (
    <button
      type="button"
      className={`${inactivo ? '' : `presionable ${HOVER[variante]}`} inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 text-base font-medium disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${VARIANTES[variante]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
