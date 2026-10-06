// =============================================================================
// GraficaCategorias.jsx - Gráfica de barras horizontales con Chart.js
// -----------------------------------------------------------------------------
// Muestra de dónde salen los kilogramos: una barra por actividad (res, luz,
// traslado...), de mayor a menor, con el color de su categoría en el tapete.
// Los colores salen de los tokens CSS, así que cambian solos en modo oscuro.
// =============================================================================

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js';
import { NOMBRES_CATEGORIA, formatearKg } from '../logica/calculo';

// Chart.js solo incluye lo que se registra; así el archivo final pesa menos.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

// Lee una variable CSS (por ejemplo --franja-1) del documento.
const leerToken = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

/**
 * @param {Array<{nombre, categoria, kg}>} actividades  De mayor a menor
 * @param {Array<{categoria}>} ordenCategorias  Categorías de mayor a menor (define el color)
 */
export default function GraficaCategorias({ actividades, ordenCategorias }) {
  const lienzo = useRef(null);
  const reducir = useReducedMotion();
  const posicion = (categoria) => ordenCategorias.findIndex((c) => c.categoria === categoria);

  useEffect(() => {
    const crear = () =>
      new Chart(lienzo.current, {
        type: 'bar',
        data: {
          labels: actividades.map((a) => a.nombre),
          datasets: [
            {
              data: actividades.map((a) => Math.round(a.kg)),
              backgroundColor: actividades.map((a) => leerToken(`--franja-${posicion(a.categoria) + 1}`)),
              borderRadius: 3,
              barThickness: 18,
            },
          ],
        },
        options: {
          indexAxis: 'y', // Barras horizontales
          maintainAspectRatio: false,
          animation: reducir ? false : { duration: 500, easing: 'easeOutQuart' },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (items) => items[0].label,
                label: (ctx) =>
                  `${formatearKg(ctx.parsed.x)} kg de CO₂e (${NOMBRES_CATEGORIA[actividades[ctx.dataIndex].categoria]})`,
              },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { color: leerToken('--divisor') },
              border: { display: false },
              ticks: { color: leerToken('--texto-2'), maxRotation: 0, autoSkipPadding: 16, callback: (v) => `${formatearKg(v)} kg` },
            },
            y: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: leerToken('--texto'), font: { size: 13, weight: 500 } },
            },
          },
        },
      });

    Chart.defaults.font.family = '"Geist Variable", ui-sans-serif, system-ui, sans-serif';
    let grafica = crear();

    // Si el dispositivo cambia entre modo claro y oscuro, se redibuja con los nuevos colores.
    const esquema = window.matchMedia('(prefers-color-scheme: dark)');
    const alCambiarEsquema = () => {
      grafica.destroy();
      grafica = crear();
    };
    esquema.addEventListener('change', alCambiarEsquema);

    // Limpieza: al desmontar el componente se destruye la gráfica.
    return () => {
      esquema.removeEventListener('change', alCambiarEsquema);
      grafica.destroy();
    };
  }, [actividades, ordenCategorias, reducir]);

  const resumen = actividades.map((a) => `${a.nombre}: ${formatearKg(a.kg)} kg`).join(', ');

  return (
    // La altura crece con el número de actividades para que no se encimen.
    <div className="relative" style={{ height: `${Math.max(160, actividades.length * 34 + 40)}px` }}>
      <canvas ref={lienzo} role="img" aria-label={`Emisiones anuales por actividad. ${resumen}`} />
    </div>
  );
}
