// =============================================================================
// RielPasos.jsx - Navegación entre los pasos del cuestionario
// -----------------------------------------------------------------------------
// Una pestaña por paso. El paso activo es el único que usa el verde reservado
// (--activo). Debajo, una cenefa de greca que se va "tejiendo" con el avance.
// =============================================================================

import { Bus, Lightning, ForkKnife, TShirt, IdentificationCard, Check } from '@phosphor-icons/react';

const ICONOS = { transporte: Bus, energia: Lightning, alimentacion: ForkKnife, consumo: TShirt, datos: IdentificationCard };

export default function RielPasos({ pasos, actual, alIrAPaso }) {
  // Proporción tejida: cuántos pasos ya se completaron.
  const avance = actual / pasos.length;

  return (
    <nav aria-label="Pasos del cuestionario">
      <ol className="grid grid-cols-5 gap-1">
        {pasos.map((paso, i) => {
          const Icono = ICONOS[paso.id];
          const completado = i < actual;
          const activo = i === actual;
          return (
            <li key={paso.id}>
              <button
                type="button"
                // Solo se puede regresar a pasos ya contestados.
                disabled={!completado}
                onClick={() => alIrAPaso(i)}
                aria-current={activo ? 'step' : undefined}
                aria-label={`${paso.titulo}${completado ? ', completado' : ''}`}
                className={`presionable flex w-full flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-xs sm:flex-row sm:justify-center sm:text-sm ${
                  activo ? 'font-semibold text-texto' : completado ? 'text-texto-2 hover:bg-seleccion' : 'text-texto-2 opacity-60'
                } disabled:cursor-default`}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
                    activo ? 'bg-activo text-verde-950' : completado ? 'bg-seleccion' : ''
                  }`}
                >
                  {completado ? <Check size={18} weight="bold" aria-hidden="true" /> : <Icono size={18} aria-hidden="true" />}
                </span>
                {/* En el celular solo se muestra el nombre del paso activo. */}
                <span className={activo ? 'block' : 'hidden sm:block'}>{paso.titulo}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="relative mt-3" aria-hidden="true">
        <div className="greca text-divisor" />
        <div
          className="greca absolute inset-0 origin-left text-activo transition-transform duration-300 ease-[var(--ease-salida)] motion-reduce:transition-none"
          style={{ transform: `scaleX(${avance})` }}
        />
      </div>
    </nav>
  );
}
