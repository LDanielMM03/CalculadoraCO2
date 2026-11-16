// =============================================================================
// RielPasos.jsx - Barra de pasos progresivos estilo Stitch (Cuestionario)
// =============================================================================

import { IdentificationCard, Check } from '@phosphor-icons/react';
import { ICONOS_CATEGORIA } from './iconos';

const ICONOS = { ...ICONOS_CATEGORIA, datos: IdentificationCard };

export default function RielPasos({ pasos, actual, alcanzable, alIrAPaso }) {
  // Avance visual: refleja el módulo actual y los completados
  const progreso = Math.max(actual + 1, Math.min(alcanzable, pasos.length)) / pasos.length;

  return (
    <nav
      aria-label="Pasos del cuestionario"
      className="sombra-tarjeta w-full rounded-xl bg-surface-container-lowest p-4"
    >
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {pasos.map((paso, i) => {
          const Icono = ICONOS[paso.id];
          const activo = i === actual;
          const completado = !activo && i < alcanzable;
          const disponible = !activo && i <= alcanzable;

          return (
            <li key={paso.id}>
              <button
                type="button"
                disabled={!disponible}
                onClick={() => alIrAPaso(i)}
                aria-current={activo ? 'step' : undefined}
                aria-label={`${paso.titulo}${completado ? ', completado' : ''}`}
                className={`presionable flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left transition-all ${
                  activo
                    ? 'bg-primary-container text-on-primary shadow-xs'
                    : completado
                      ? 'bg-seleccion text-primary hover:bg-primary-fixed/50'
                      : 'bg-surface-container-low text-on-surface-variant opacity-85 hover:opacity-100'
                } disabled:cursor-default`}
              >
                <span
                  className={`cifra flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                    activo
                      ? 'bg-primary-fixed text-on-primary-fixed'
                      : completado
                        ? 'bg-secondary-container text-on-secondary-fixed-variant'
                        : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {completado ? <Check size={16} weight="bold" aria-hidden="true" /> : i + 1}
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-[10px] font-bold uppercase tracking-wider ${
                      activo ? 'text-on-primary/80' : 'text-on-surface-variant/75'
                    }`}
                  >
                    Módulo {String(i + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`block truncate text-xs font-bold leading-snug sm:text-sm ${
                      activo ? 'text-on-primary' : 'text-on-surface'
                    }`}
                  >
                    {paso.titulo}
                  </span>
                </span>

                <Icono
                  size={18}
                  className={`ml-auto hidden shrink-0 xl:block ${
                    activo
                      ? 'text-primary-fixed'
                      : completado
                        ? 'text-secondary'
                        : 'text-outline-variant'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ol>

      {/* Línea indicadora de progreso */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500 ease-salida motion-reduce:transition-none"
          style={{ width: `${progreso * 100}%` }}
        />
      </div>
    </nav>
  );
}
