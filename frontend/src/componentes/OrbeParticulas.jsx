// =============================================================================
// OrbeParticulas.jsx - Esfera de partículas del inicio
// -----------------------------------------------------------------------------
// Elemento visual de la pantalla de inicio (decorativo: los lectores de
// pantalla lo ignoran). Se dibuja en un <canvas> 2D:
//   1. Se reparten N puntos sobre una esfera con la espiral de Fibonacci
//      (todos ocupan la misma área, sin amontonarse en los polos).
//   2. La esfera es un "tapete esférico": se divide en franjas horizontales
//      de arriba a abajo, y el área de cada franja es proporcional a los kg de
//      su categoría en los datos de ejemplo (los mismos del tapete de abajo).
//      Cada franja toma el color de su posición en el ranking (orbe-1...4)
//      y entre franja y franja queda un anillo vacío, como el hilo de fondo
//      que separa las franjas del tapete.
//   3. Cada cuadro, la esfera gira un poco sobre su eje vertical (inclinada) y
//      cada punto se proyecta con perspectiva: los del frente se ven más
//      grandes y luminosos; los de atrás, chicos y tenues. Los puntos del
//      contorno toman el rosa del degradado aurora, como luz en la orilla.
// Rendimiento y accesibilidad:
//   - se pausa cuando no está en pantalla o la pestaña está oculta;
//   - con "reducir movimiento" se dibuja un solo cuadro quieto;
//   - el ciclo de animación no toca el estado de React (no hay re-renders).
// =============================================================================

import { useEffect, useRef } from 'react';

const VUELTA_MS = 80000; // Una vuelta completa cada 80 segundos: lento, ambiental
const INCLINACION = 0.42; // Radianes que se inclina el eje (para ver las franjas como anillos)
const DISTANCIA = 2.8; // Distancia de la "cámara": menor = más perspectiva

/** Puntos repartidos de forma pareja sobre una esfera de radio 1 (espiral de Fibonacci). */
function puntosEsfera(cantidad) {
  const angulo = Math.PI * (3 - Math.sqrt(5)); // El ángulo dorado
  const puntos = [];
  for (let i = 0; i < cantidad; i++) {
    const y = 1 - (i / (cantidad - 1)) * 2; // De arriba (1) a abajo (-1)
    const radio = Math.sqrt(1 - y * y);
    const t = angulo * i;
    puntos.push({ x: Math.cos(t) * radio, y, z: Math.sin(t) * radio, franja: 0 });
  }
  return puntos;
}

// Medio ancho del anillo vacío entre franjas, como fracción de los puntos
// (cada anillo ocupa el 2% de la esfera, así las áreas siguen casi iguales a
// los kg).
const HILO = 0.01;

// En el orbe, cada franja se mezcla con el fondo un poco más que la anterior:
// así su brillo baja en escalones claros y las cuatro franjas se distinguen
// (con los colores tal cual, la luz sumada de los puntos las vuelve un solo
// degradado). La que más pesa sigue siendo la más luminosa, como en el tapete.
const INTENSIDAD_FRANJA = [1, 0.75, 0.55, 0.4];

/** Mezcla un color "#rrggbb" con otro: intensidad 1 = el color, 0 = el fondo. */
function mezclar(color, fondo, intensidad) {
  const canal = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mezcla = [0, 1, 2].map((i) => Math.round(canal(color, i) * intensidad + canal(fondo, i) * (1 - intensidad)));
  return `rgb(${mezcla.join(' ')})`;
}

/**
 * Asigna a cada punto su franja. Como en la espiral de Fibonacci cada punto
 * cubre la misma área, repartir por índice da franjas con área proporcional
 * a los kg. Los puntos pegados a un corte se marcan como "hilo" y no se dibujan.
 */
function asignarFranjas(puntos, pesos) {
  const total = pesos.reduce((suma, p) => suma + p, 0) || 1;
  let limite = 0;
  let franja = 0;
  const cortes = pesos.map((p) => (limite += p / total));
  puntos.forEach((punto, i) => {
    const posicion = i / puntos.length;
    while (franja < cortes.length - 1 && posicion >= cortes[franja]) franja++;
    punto.franja = franja;
    // ¿Está a menos de HILO de algún corte entre franjas (sin contar el final)?
    punto.hilo = cortes.slice(0, -1).some((corte) => Math.abs(posicion - corte) < HILO);
  });
}

/**
 * @param {Array<{categoria, kg}>} datos  Categorías de mayor a menor (como el tapete)
 * @param {string} className              Tamaño y posición del contenedor
 */
export default function OrbeParticulas({ datos, className = '' }) {
  const contenedor = useRef(null);
  const lienzo = useRef(null);

  useEffect(() => {
    const canvas = lienzo.current;
    const caja = contenedor.current;
    const ctx = canvas.getContext('2d');

    // Colores del sistema, leídos de los tokens de index.css.
    const estilos = getComputedStyle(document.documentElement);
    const color = (nombre) => estilos.getPropertyValue(nombre).trim();
    const colores = ['--orbe-1', '--orbe-2', '--orbe-3', '--orbe-4'].map((nombre, i) =>
      mezclar(color(nombre), color('--fondo'), INTENSIDAD_FRANJA[i])
    );
    const contorno = color('--rosa-aurora');

    const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
    let puntos = [];
    let ancho = 0;
    let escalaPx = 1;
    let cuadro = 0; // id de requestAnimationFrame
    let visible = true; // en pantalla y con la pestaña al frente
    let inicio = performance.now();
    let anguloPausa = 0.6; // ángulo guardado al pausar (y el del cuadro quieto)

    // Ajusta la resolución del canvas al tamaño real del contenedor.
    const medir = () => {
      escalaPx = Math.min(window.devicePixelRatio || 1, 2);
      ancho = caja.clientWidth;
      canvas.width = Math.round(ancho * escalaPx);
      canvas.height = Math.round(ancho * escalaPx);
      // Menos puntos en pantallas chicas: se ve igual de denso y cuesta menos.
      const cantidad = ancho < 380 ? 900 : 1800;
      if (puntos.length !== cantidad) {
        puntos = puntosEsfera(cantidad);
        asignarFranjas(puntos, datos.map((d) => d.kg));
      }
    };

    const dibujar = (angulo) => {
      const lado = canvas.width;
      const centro = lado / 2;
      const radio = lado * 0.44;
      const base = Math.max(1, lado / 400); // tamaño del punto según el canvas
      const [cosY, senY] = [Math.cos(angulo), Math.sin(angulo)];
      const [cosX, senX] = [Math.cos(INCLINACION), Math.sin(INCLINACION)];

      ctx.clearRect(0, 0, lado, lado);
      // "lighter" suma la luz de los puntos que se enciman: el contorno, donde
      // se juntan más, brilla solo, sin sombras ni resplandores de CSS.
      ctx.globalCompositeOperation = 'lighter';
      for (const p of puntos) {
        // Giro sobre el eje vertical y luego la inclinación.
        const x1 = p.x * cosY + p.z * senY;
        const z1 = -p.x * senY + p.z * cosY;
        const y2 = p.y * cosX - z1 * senX;
        const z2 = p.y * senX + z1 * cosX;

        // Perspectiva: lo cercano (z2 cerca de 1) se ve más grande.
        const f = DISTANCIA / (DISTANCIA - z2);
        const profundidad = (z2 + 1) / 2; // 0 = atrás, 1 = al frente
        const borde = 1 - Math.abs(z2); // 1 en el contorno de la esfera

        if (p.hilo) continue; // el anillo vacío entre franjas

        // Los puntos del contorno brillan siempre (alfa de 0.75 o más) y son
        // un poco más grandes: ahí se lee la luz rosa de la orilla. Los demás
        // van de casi invisibles (cara de atrás) a casi opacos (al frente):
        // así la cara de atrás no tapa las franjas del frente.
        const enContorno = borde > 0.8 && profundidad > 0.35;
        ctx.globalAlpha = enContorno ? 0.75 + 0.25 * borde : 0.03 + 0.94 * profundidad ** 2.2;
        ctx.fillStyle = enContorno ? contorno : colores[p.franja];
        const tamano = base * (0.6 + 1.5 * profundidad) * (enContorno ? 1.35 : 1);
        ctx.beginPath();
        ctx.arc(centro + x1 * radio * f, centro - y2 * radio * f, tamano, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const animar = (ahora) => {
      dibujar(anguloPausa + ((ahora - inicio) / VUELTA_MS) * Math.PI * 2);
      cuadro = requestAnimationFrame(animar);
    };

    const arrancar = () => {
      cancelAnimationFrame(cuadro);
      if (movimientoReducido.matches || !visible) {
        dibujar(anguloPausa);
        return;
      }
      inicio = performance.now();
      cuadro = requestAnimationFrame(animar);
    };

    // Al pausar, se guarda el ángulo actual para reanudar sin saltos.
    const pausar = () => {
      if (!movimientoReducido.matches) anguloPausa += ((performance.now() - inicio) / VUELTA_MS) * Math.PI * 2;
      cancelAnimationFrame(cuadro);
    };

    const alCambiarVisibilidad = (enPantalla) => {
      const ahora = enPantalla && document.visibilityState === 'visible';
      if (ahora === visible) return;
      visible = ahora;
      if (visible) arrancar();
      else pausar();
    };

    medir();
    arrancar();

    const observadorTamano = new ResizeObserver(() => {
      medir();
      if (movimientoReducido.matches || !visible) dibujar(anguloPausa);
    });
    observadorTamano.observe(caja);

    let enPantalla = true;
    const observadorVista = new IntersectionObserver(([entrada]) => {
      enPantalla = entrada.isIntersecting;
      alCambiarVisibilidad(enPantalla);
    });
    observadorVista.observe(caja);

    const alOcultarPestana = () => alCambiarVisibilidad(enPantalla);
    document.addEventListener('visibilitychange', alOcultarPestana);
    movimientoReducido.addEventListener('change', arrancar);

    // Limpieza: al salir del inicio se detiene todo.
    return () => {
      cancelAnimationFrame(cuadro);
      observadorTamano.disconnect();
      observadorVista.disconnect();
      document.removeEventListener('visibilitychange', alOcultarPestana);
      movimientoReducido.removeEventListener('change', arrancar);
    };
  }, [datos]);

  return (
    <div ref={contenedor} className={className} aria-hidden="true">
      <canvas ref={lienzo} className="block size-full" />
    </div>
  );
}
