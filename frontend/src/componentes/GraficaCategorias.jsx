// =============================================================================
// GraficaCategorias.jsx - Gráfica de barras horizontales con Chart.js
// -----------------------------------------------------------------------------
// Muestra de dónde salen los kilogramos: una barra por actividad (res, luz,
// traslado...), de mayor a menor, con el color fijo de su categoría. Arriba,
// una leyenda indica el color de cada categoría con pastillas estilo Stitch.
// Los colores salen de los tokens CSS de index.css.
// =============================================================================

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js';
import { NOMBRES_CATEGORIA, formatearKg } from '../logica/calculo';
import { FONDO_CATEGORIA, TOKEN_CATEGORIA } from './colores';

// Chart.js solo incluye lo que se registra; así el archivo final pesa menos.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

// Lee una variable CSS (por ejemplo --cat-transporte) del documento.
const leerToken = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

// Espacio a la derecha de la barra más larga para escribir su valor.
const ESPACIO_VALOR = 80;

// "Plugin" de Chart.js: escribe los kg al final de cada barra. Así el valor se
// lee sin pasar el mouse (en el celular no hay) y sin depender del tono de
// la barra.
const valoresAlFinal = {
  id: 'valoresAlFinal',
  afterDatasetsDraw(grafica) {
    const { ctx } = grafica;
    const valores = grafica.data.datasets[0].data;
    ctx.save();
    ctx.font = `600 12px ${Chart.defaults.font.family}`;
    ctx.fillStyle = leerToken('--titulo');
    ctx.textBaseline = 'middle';
    grafica.getDatasetMeta(0).data.forEach((barra, i) => {
      ctx.fillText(`${formatearKg(valores[i])} kg`, barra.x + 8, barra.y);
    });
    ctx.restore();
  },
};

/**
 * @param {Array<{nombre, categoria, kg}>} actividades  De mayor a menor
 * @param {Array<{categoria}>} ordenCategorias  Categorías de mayor a menor (orden de la leyenda)
 */
export default function GraficaCategorias({ actividades, ordenCategorias }) {
  const lienzo = useRef(null);
  const reducir = useReducedMotion();

  useEffect(() => {
    const crear = () =>
      new Chart(lienzo.current, {
        type: 'bar',
        data: {
          labels: actividades.map((a) => a.nombre),
          datasets: [
            {
              data: actividades.map((a) => Math.round(a.kg)),
              backgroundColor: actividades.map((a) => leerToken(TOKEN_CATEGORIA[a.categoria])),
              borderRadius: 6,
              barThickness: 18,
            },
          ],
        },
        plugins: [valoresAlFinal],
        options: {
          indexAxis: 'y', // Barras horizontales
          maintainAspectRatio: false,
          layout: { padding: { right: ESPACIO_VALOR } },
          animation: reducir ? false : { duration: 500, easing: 'easeOutQuart' },
          plugins: {
            legend: { display: false },
            // Recuadro al pasar el mouse con la paleta clara de Stitch.
            tooltip: {
              backgroundColor: leerToken('--superficie'),
              borderColor: leerToken('--divisor'),
              borderWidth: 1,
              cornerRadius: 10,
              padding: 12,
              titleColor: leerToken('--titulo'),
              titleFont: { weight: 600 },
              bodyColor: leerToken('--texto-2'),
              displayColors: false,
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
              ticks: {
                color: leerToken('--texto-2'),
                maxRotation: 0,
                autoSkipPadding: 16,
                callback: (v) => `${formatearKg(v)} kg`,
              },
            },
            y: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: leerToken('--texto'), font: { size: 13, weight: 600 } },
            },
          },
        },
      });

    // La misma fuente tipográfica que el resto de la página.
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    const grafica = crear();

    // Limpieza: al desmontar el componente se destruye la gráfica.
    return () => grafica.destroy();
  }, [actividades, reducir]);

  const resumen = actividades.map((a) => `${a.nombre}: ${formatearKg(a.kg)} kg`).join(', ');

  return (
    <>
      {/* Leyenda: qué color es cada categoría. Los lectores de pantalla ya oyen
          la categoría de cada barra en el texto de la gráfica, así que la
          leyenda es solo visual. */}
      <ul className="mb-4 flex flex-wrap gap-2 text-xs font-semibold text-on-surface-variant" aria-hidden="true">
        {ordenCategorias.map(({ categoria }) => (
          <li
            key={categoria}
            className="flex items-center gap-2 rounded-full bg-surface-container-low px-3 py-1"
          >
            <span className={`size-2.5 rounded-full ${FONDO_CATEGORIA[categoria]}`} />
            {NOMBRES_CATEGORIA[categoria]}
          </li>
        ))}
      </ul>
      {/* La altura crece con el número de actividades para que no se encimen. */}
      <div className="relative" style={{ height: `${Math.max(160, actividades.length * 36 + 40)}px` }}>
        <canvas ref={lienzo} role="img" aria-label={`Emisiones anuales por actividad. ${resumen}`} />
      </div>
    </>
  );
}
