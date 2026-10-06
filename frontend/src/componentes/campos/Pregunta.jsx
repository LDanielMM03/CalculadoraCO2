// =============================================================================
// Pregunta.jsx - Campos del cuestionario
// -----------------------------------------------------------------------------
// Dibuja una pregunta según su tipo (ver datos/preguntas.js). Todos los campos
// usan controles nativos del navegador (radio, number, select) para que
// funcionen con teclado y lectores de pantalla. Reglas de formulario:
// etiqueta arriba, ayuda debajo de la etiqueta, error debajo del campo.
// =============================================================================

import {
  PersonSimpleBike,
  Bus,
  Van,
  Moped,
  Taxi,
  Motorcycle,
  Car,
  CaretDown,
  WarningCircle,
} from '@phosphor-icons/react';

const ICONOS = { PersonSimpleBike, Bus, Van, Moped, Taxi, Motorcycle, Car };

// Mensaje de error con ícono, enlazado al campo por aria-describedby.
function MensajeError({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-2 flex items-center gap-1.5 text-sm font-medium text-error">
      <WarningCircle size={16} weight="bold" aria-hidden="true" />
      {error}
    </p>
  );
}

// Clases compartidas por las opciones tipo tarjeta y tipo segmento.
// has-checked: estilo cuando el radio de adentro está elegido.
const OPCION =
  'presionable relative flex cursor-pointer select-none items-center rounded-lg border border-control text-texto ' +
  'hover:bg-seleccion has-checked:border-primario has-checked:bg-seleccion has-checked:font-semibold ' +
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto-2';

// --- Tarjetas de opción única con ícono ----------------------------------------
function CampoOpciones({ pregunta, valor, alCambiar, error, idError }) {
  return (
    <fieldset aria-describedby={error ? idError : undefined}>
      <legend className="text-base font-semibold">{pregunta.etiqueta}</legend>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {pregunta.opciones.map((op) => {
          const Icono = ICONOS[op.icono];
          return (
            <label key={op.valor} className={`${OPCION} min-h-14 gap-3 px-3.5 py-3`}>
              <input
                type="radio"
                name={pregunta.id}
                value={op.valor}
                checked={valor === op.valor}
                onChange={() => alCambiar(op.valor)}
                aria-invalid={Boolean(error)}
                className="sr-only"
              />
              {Icono && <Icono size={24} className="shrink-0 text-texto-2" aria-hidden="true" />}
              <span className="text-sm leading-snug sm:text-base">{op.texto}</span>
            </label>
          );
        })}
      </div>
      <MensajeError id={idError} error={error} />
    </fieldset>
  );
}

// --- Botones en fila de opción única ---------------------------------------------
function CampoSegmentos({ pregunta, valor, alCambiar, error, idError }) {
  // Opciones muy cortas (como los días 1 a 7) van en una sola fila pareja.
  const cortas = pregunta.opciones.every((op) => op.texto.length <= 2);
  return (
    <fieldset aria-describedby={error ? idError : undefined}>
      <legend className="text-base font-semibold">{pregunta.etiqueta}</legend>
      <div className={cortas ? 'mt-3 grid max-w-md grid-cols-7 gap-2' : 'mt-3 flex flex-wrap gap-2'}>
        {pregunta.opciones.map((op) => (
          <label key={op.valor} className={`${OPCION} min-h-11 min-w-11 justify-center px-3.5 py-2 text-sm sm:text-base`}>
            <input
              type="radio"
              name={pregunta.id}
              value={op.valor}
              checked={valor === op.valor}
              onChange={() => alCambiar(op.valor)}
              aria-invalid={Boolean(error)}
              className="sr-only"
            />
            {op.texto}
          </label>
        ))}
      </div>
      <MensajeError id={idError} error={error} />
    </fieldset>
  );
}

// Clases compartidas por el campo numérico y la lista desplegable.
const CAMPO =
  'h-12 w-full rounded-lg border bg-superficie px-3.5 text-base text-texto ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto-2';

// --- Campo numérico con unidad ----------------------------------------------------
function CampoNumero({ pregunta, valor, alCambiar, error, idError }) {
  const idCampo = `campo-${pregunta.id}`;
  const idAyuda = `ayuda-${pregunta.id}`;
  const descritoPor = [pregunta.ayuda && idAyuda, error && idError].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label htmlFor={idCampo} className="block text-base font-semibold">
        {pregunta.etiqueta}
      </label>
      {pregunta.ayuda && (
        <p id={idAyuda} className="mt-1 text-sm text-texto-2">
          {pregunta.ayuda}
        </p>
      )}
      <div className="relative mt-3 max-w-xs">
        <input
          id={idCampo}
          type="number"
          inputMode="decimal"
          min={pregunta.min}
          max={pregunta.max}
          step={pregunta.paso}
          value={valor ?? ''}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={descritoPor}
          className={`${CAMPO} cifra pr-24 ${error ? 'border-error' : 'border-control'}`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-texto-2">
          {pregunta.unidad}
        </span>
      </div>
      <MensajeError id={idError} error={error} />
    </div>
  );
}

// --- Lista desplegable -------------------------------------------------------------
function CampoSeleccion({ pregunta, valor, alCambiar, error, idError }) {
  const idCampo = `campo-${pregunta.id}`;
  return (
    <div>
      <label htmlFor={idCampo} className="block text-base font-semibold">
        {pregunta.etiqueta}
      </label>
      <div className="relative mt-3 max-w-md">
        <select
          id={idCampo}
          value={valor ?? ''}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? idError : undefined}
          className={`${CAMPO} appearance-none pr-10 ${error ? 'border-error' : 'border-control'}`}
        >
          <option value="" disabled>
            {pregunta.marcador}
          </option>
          {pregunta.opciones.map((op) => (
            <option key={op.valor} value={op.valor}>
              {op.texto}
            </option>
          ))}
        </select>
        <CaretDown
          size={18}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-texto-2"
          aria-hidden="true"
        />
      </div>
      <MensajeError id={idError} error={error} />
    </div>
  );
}

const CAMPOS = {
  opciones: CampoOpciones,
  segmentos: CampoSegmentos,
  numero: CampoNumero,
  seleccion: CampoSeleccion,
};

export default function Pregunta(props) {
  const Campo = CAMPOS[props.pregunta.tipo];
  return <Campo {...props} idError={`error-${props.pregunta.id}`} />;
}
