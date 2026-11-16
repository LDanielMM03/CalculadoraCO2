// =============================================================================
// Pregunta.jsx - Campos del cuestionario y controles reutilizables (estilo Stitch)
// -----------------------------------------------------------------------------
// Dibuja una pregunta según su tipo (ver datos/preguntas.js). Todos los campos
// usan controles nativos del navegador (radio, number, select) para que
// funcionen con teclado y lectores de pantalla.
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
  Check,
  WarningCircle,
} from '@phosphor-icons/react';
import { CAMPO } from './estilos';

const ICONOS = { PersonSimpleBike, Bus, Van, Moped, Taxi, Motorcycle, Car };

// Subtítulos descriptivos breves para enriquecer las tarjetas de transporte al estilo Stitch
const DETALLE_OPCION = {
  a_pie_bici: 'Movilidad activa sin combustión directa',
  camion_urbano: 'Ruta colectiva de autobús en la ciudad',
  taxi_colectivo: 'Viaje compartido en ruta metropolitana',
  mototaxi: 'Traslado local de corta distancia',
  taxi: 'Servicio individual puerta a puerta',
  motocicleta: 'Vehículo motorizado de dos ruedas',
  auto: 'Vehículo particular a gasolina o diésel',
};

// Mensaje de error con ícono, enlazado al campo por aria-describedby.
function MensajeError({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-error">
      <WarningCircle size={16} weight="bold" aria-hidden="true" />
      {error}
    </p>
  );
}

// Encabezado estilo Stitch cuando la pregunta se muestra como tarjeta del cuestionario.
function EncabezadoPregunta({ numeroPregunta, etiqueta, ayuda, lecturaDerecha, htmlFor }) {
  const TituloTag = htmlFor ? 'label' : 'span';
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        {numeroPregunta && (
          <span className="block text-[11px] font-bold uppercase tracking-wider text-secondary">
            Pregunta {numeroPregunta}
          </span>
        )}
        <TituloTag
          htmlFor={htmlFor}
          className={`block font-display font-semibold leading-snug text-primary ${
            numeroPregunta ? 'mt-1 text-xl sm:text-2xl' : 'text-base text-on-surface'
          }`}
        >
          {etiqueta}
        </TituloTag>
        {ayuda && <p className="mt-1 text-sm text-on-surface-variant">{ayuda}</p>}
      </div>
      {lecturaDerecha}
    </div>
  );
}

function InsigniaRequerido() {
  return (
    <span className="shrink-0 rounded-full bg-surface-container px-3 py-1 text-[11px] font-semibold text-on-surface-variant">
      Requerido
    </span>
  );
}

// --- Tarjetas de opción única con ícono (estilo Bento de Stitch) ----------------
function CampoOpciones({ pregunta, valor, alCambiar, error, idError, numeroPregunta }) {
  return (
    <fieldset aria-describedby={error ? idError : undefined}>
      <legend className="sr-only">{pregunta.etiqueta}</legend>
      <EncabezadoPregunta
        numeroPregunta={numeroPregunta}
        etiqueta={pregunta.etiqueta}
        ayuda={pregunta.ayuda}
        lecturaDerecha={numeroPregunta ? <InsigniaRequerido /> : null}
      />

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {pregunta.opciones.map((op) => {
          const Icono = ICONOS[op.icono];
          const elegida = valor === op.valor;
          const detalle = DETALLE_OPCION[op.valor];
          return (
            <label
              key={op.valor}
              className={`presionable group relative flex cursor-pointer select-none flex-col rounded-xl p-4 text-left transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-container ${
                elegida
                  ? 'bg-primary-container text-on-primary shadow-md'
                  : 'bg-surface-container-low text-on-surface shadow-xs hover:bg-surface-container-high'
              }`}
            >
              <input
                type="radio"
                name={pregunta.id}
                value={op.valor}
                checked={elegida}
                onChange={() => alCambiar(op.valor)}
                aria-invalid={Boolean(error)}
                className="sr-only"
              />
              <div className="mb-3 flex w-full items-center justify-between">
                {Icono && (
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl shadow-xs transition-transform group-hover:scale-105 ${
                      elegida
                        ? 'bg-primary text-primary-fixed'
                        : 'bg-surface-container-lowest text-primary'
                    }`}
                  >
                    <Icono size={24} aria-hidden="true" />
                  </span>
                )}
                <span
                  className={`flex size-6 items-center justify-center rounded-full transition-colors ${
                    elegida
                      ? 'bg-primary-fixed text-on-primary-fixed'
                      : 'bg-surface-container text-surface-container-lowest'
                  }`}
                  aria-hidden="true"
                >
                  <Check size={13} weight="bold" />
                </span>
              </div>
              <span className={`text-sm font-bold sm:text-base ${elegida ? 'text-on-primary' : 'text-on-surface'}`}>
                {op.texto}
              </span>
              {detalle && (
                <span
                  className={`mt-0.5 text-xs leading-relaxed ${
                    elegida ? 'text-primary-fixed-dim' : 'text-on-surface-variant'
                  }`}
                >
                  {detalle}
                </span>
              )}
            </label>
          );
        })}
      </div>
      <MensajeError id={idError} error={error} />
    </fieldset>
  );
}

// --- Botones en fila o cuadrícula de opción única -------------------------------
function CampoSegmentos({ pregunta, valor, alCambiar, error, idError, numeroPregunta }) {
  const cortas = pregunta.opciones.every((op) => op.texto.length <= 2);
  const enCuestionario = Boolean(numeroPregunta);

  return (
    <fieldset aria-describedby={error ? idError : undefined}>
      <legend className="sr-only">{pregunta.etiqueta}</legend>
      <EncabezadoPregunta
        numeroPregunta={numeroPregunta}
        etiqueta={pregunta.etiqueta}
        ayuda={pregunta.ayuda}
        lecturaDerecha={
          enCuestionario ? (
            cortas && valor ? (
              <span className="shrink-0 rounded-full bg-surface-container-low px-3.5 py-1 text-xs font-bold text-secondary">
                {valor} {Number(valor) === 1 ? 'día por semana' : 'días por semana'}
              </span>
            ) : (
              <InsigniaRequerido />
            )
          ) : null
        }
      />

      {cortas ? (
        <div
          className={`mt-4 grid grid-cols-7 gap-1.5 sm:gap-2.5 ${
            enCuestionario ? 'rounded-xl bg-surface-container-low p-3' : ''
          }`}
        >
          {pregunta.opciones.map((op) => {
            const elegida = valor === op.valor;
            return (
              <label
                key={op.valor}
                className={`presionable cifra flex min-h-11 cursor-pointer select-none items-center justify-center rounded-lg py-2 text-sm font-semibold transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-container sm:text-base ${
                  elegida
                    ? 'bg-primary-container font-bold text-on-primary shadow-xs'
                    : 'bg-surface-container-lowest text-on-surface shadow-2xs hover:bg-surface-container-high'
                }`}
              >
                <input
                  type="radio"
                  name={pregunta.id}
                  value={op.valor}
                  checked={elegida}
                  onChange={() => alCambiar(op.valor)}
                  aria-invalid={Boolean(error)}
                  className="sr-only"
                />
                {op.texto}
              </label>
            );
          })}
        </div>
      ) : (
        <div
          className={`mt-3 grid gap-2.5 ${
            enCuestionario ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mt-4' : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {pregunta.opciones.map((op) => {
            const elegida = valor === op.valor;
            return (
              <label
                key={op.valor}
                className={`presionable flex min-h-12 cursor-pointer select-none items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-container ${
                  elegida
                    ? 'bg-primary-container font-semibold text-on-primary shadow-xs'
                    : enCuestionario
                      ? 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                      : 'bg-surface-container-lowest text-on-surface shadow-2xs hover:bg-surface-container-high'
                }`}
              >
                <input
                  type="radio"
                  name={pregunta.id}
                  value={op.valor}
                  checked={elegida}
                  onChange={() => alCambiar(op.valor)}
                  aria-invalid={Boolean(error)}
                  className="sr-only"
                />
                <span className="leading-snug">{op.texto}</span>
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full ${
                    elegida
                      ? 'bg-primary-fixed text-on-primary-fixed'
                      : 'bg-surface-container text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check size={12} weight="bold" />
                </span>
              </label>
            );
          })}
        </div>
      )}
      <MensajeError id={idError} error={error} />
    </fieldset>
  );
}

// --- Campo numérico con unidad y recuadro de lectura estilo Stitch --------------
function CampoNumero({ pregunta, valor, alCambiar, error, idError, numeroPregunta }) {
  const idCampo = `campo-${pregunta.id}`;
  const idAyuda = `ayuda-${pregunta.id}`;
  const descritoPor = [pregunta.ayuda && idAyuda, error && idError].filter(Boolean).join(' ') || undefined;
  const tieneValor = valor !== undefined && valor !== null && valor !== '';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {numeroPregunta && (
            <span className="block text-[11px] font-bold uppercase tracking-wider text-secondary">
              Pregunta {numeroPregunta}
            </span>
          )}
          <label
            htmlFor={idCampo}
            className={`block font-display font-semibold leading-snug text-primary ${
              numeroPregunta ? 'mt-1 text-xl sm:text-2xl' : 'text-base text-on-surface'
            }`}
          >
            {pregunta.etiqueta}
          </label>
          {pregunta.ayuda && (
            <p id={idAyuda} className="mt-1 text-sm text-on-surface-variant">
              {pregunta.ayuda}
            </p>
          )}
        </div>

        {numeroPregunta &&
          (tieneValor ? (
            <div className="flex shrink-0 items-baseline gap-1.5 rounded-xl bg-surface-container-low px-4 py-2">
              <span className="cifra text-2xl font-bold text-primary sm:text-3xl">{valor}</span>
              <span className="text-xs font-semibold text-on-surface-variant">{pregunta.unidad}</span>
            </div>
          ) : (
            <InsigniaRequerido />
          ))}
      </div>

      <div className="relative mt-4 max-w-sm">
        <input
          id={idCampo}
          type="number"
          inputMode="decimal"
          min={pregunta.min}
          max={pregunta.max}
          step={pregunta.paso}
          value={valor ?? ''}
          onChange={(e) => alCambiar(e.target.value)}
          placeholder={`${pregunta.min} – ${pregunta.max}`}
          aria-invalid={Boolean(error)}
          aria-describedby={descritoPor}
          className={`${CAMPO} cifra pr-24 ${error ? 'border-error bg-error-container/20' : 'border-outline-variant'}`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center rounded-lg text-xs font-bold uppercase tracking-wide text-on-surface-variant">
          {pregunta.unidad}
        </span>
      </div>
      <MensajeError id={idError} error={error} />
    </div>
  );
}

// --- Lista desplegable -----------------------------------------------------------
function CampoSeleccion({ pregunta, valor, alCambiar, error, idError, numeroPregunta }) {
  const idCampo = `campo-${pregunta.id}`;
  return (
    <div>
      <EncabezadoPregunta
        numeroPregunta={numeroPregunta}
        etiqueta={pregunta.etiqueta}
        ayuda={pregunta.ayuda}
        htmlFor={idCampo}
        lecturaDerecha={numeroPregunta ? <InsigniaRequerido /> : null}
      />
      <div className="relative mt-3 max-w-md">
        <select
          id={idCampo}
          value={valor ?? ''}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? idError : undefined}
          className={`${CAMPO} appearance-none pr-10 ${
            error ? 'border-error bg-error-container/20' : 'border-outline-variant'
          }`}
        >
          {pregunta.marcador && (
            <option value="" disabled>
              {pregunta.marcador}
            </option>
          )}
          {pregunta.opciones.map((op) => (
            <option key={op.valor} value={op.valor}>
              {op.texto}
            </option>
          ))}
        </select>
        <CaretDown
          size={18}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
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
