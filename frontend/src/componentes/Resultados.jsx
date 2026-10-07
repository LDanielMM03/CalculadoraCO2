// =============================================================================
// Resultados.jsx - Pantalla de resultados
// -----------------------------------------------------------------------------
// Calcula la huella en el navegador con los factores de la API. Arriba
// siempre se ve el total anual; el resto se divide en cuatro pestañas:
//   - Tu huella: el tapete, lo que más pesa con tres recomendaciones y la gráfica;
//   - Comparaciones: contra el promedio del Tec y contra otros países;
//   - Simulador: ¿y si cambias algún hábito?;
//   - Cómo se calculó: los factores usados, con su fuente.
// Debajo de las pestañas, en todas, el envío anónimo y las acciones.
// =============================================================================

import { lazy, Suspense, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowClockwise,
  Calculator,
  Columns,
  Info,
  PencilSimple,
  Scales,
  SlidersHorizontal,
  WarningCircle,
} from '@phosphor-icons/react';
import { calcularHuella, indexarFactores, formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import { elegirRecomendaciones } from '../logica/recomendaciones';
import { SEMANAS_CLASE } from '../datos/supuestos';
import Tapete from './Tapete';
import Boton from './Boton';
import EnvioAnonimo from './EnvioAnonimo';
import ComparacionPromedio from './ComparacionPromedio';
import ComparacionPaises from './ComparacionPaises';
import Simulador from './Simulador';
import Pestanas from './Pestanas';
import { construirEnvio } from '../logica/envio';
import { enfocarTitulo } from '../enfoque';

// Nombres legibles de cada factor para la sección "Cómo se calculó".
const NOMBRES_FACTOR = {
  camion_urbano_pkm: 'Camión urbano',
  taxi_colectivo_pkm: 'Taxi colectivo',
  mototaxi_pkm: 'Mototaxi',
  taxi_pkm: 'Taxi',
  motocicleta_km: 'Motocicleta',
  auto_km: 'Auto',
  electricidad_kwh: 'Electricidad de la red',
  gas_lp_kg: 'Gas LP',
  res_porcion: 'Porción de res',
  pollo_porcion: 'Porción de pollo',
  lacteos_porcion: 'Porción de lácteos',
  vegetal_porcion: 'Comida a base de plantas',
  internet_hora: 'Hora de internet',
  celular_unidad: 'Celular nuevo',
  computadora_unidad: 'Computadora nueva',
  ropa_prenda: 'Prenda de ropa nueva',
};

// Chart.js solo se descarga al llegar a resultados (no se necesita antes).
const GraficaCategorias = lazy(() => import('./GraficaCategorias'));

// Tres cifras significativas: suficiente para leer el factor sin falsa precisión.
const formatoFactor = new Intl.NumberFormat('es-MX', { maximumSignificantDigits: 3 });

// Esqueleto con la misma forma del resultado mientras cargan los factores.
// Los lectores de pantalla oyen "Calculando tu resultado…"; los bloques solo
// laten si la persona no pidió reducir el movimiento.
function Esqueleto() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6" role="status">
      <span className="sr-only">Calculando tu resultado…</span>
      <div className="motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-10 w-3/4 rounded-lg bg-seleccion" />
        <div className="mt-10 h-36 rounded-lg bg-seleccion" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-6 rounded bg-seleccion" />
          ))}
        </div>
      </div>
    </div>
  );
}

// Qué decir según la falla: el problema y qué puede hacer la persona.
function explicarFalla(codigo) {
  if (codigo === 0) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  return 'El servidor no está disponible en este momento. Inténtalo de nuevo en unos minutos.';
}

function Problema({ detalle, alReintentar }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <WarningCircle size={36} className="mx-auto text-error" aria-hidden="true" />
      <h1 ref={enfocarTitulo} tabIndex={-1} className="mt-4 text-2xl font-semibold outline-none">
        No pudimos calcular tu resultado
      </h1>
      <p className="mt-2 text-texto-2">{detalle} Tus respuestas siguen guardadas en esta página.</p>
      {alReintentar && (
        <Boton className="mt-8" onClick={alReintentar}>
          <ArrowClockwise size={20} aria-hidden="true" />
          Reintentar
        </Boton>
      )}
    </div>
  );
}

export default function Resultados({
  respuestas,
  factores,
  firmasEnviadas,
  alEnviar,
  alReintentar,
  alRevisar,
  alReiniciar,
  alVerEstadisticas,
  pestana,
  alCambiarPestana,
}) {
  const reducir = useReducedMotion();

  // El cálculo se repite solo si cambian las respuestas o los factores.
  const calculo = useMemo(() => {
    if (factores.estado !== 'listo') return null;
    try {
      const resultado = calcularHuella(respuestas, indexarFactores(factores.lista));
      return {
        resultado,
        recomendaciones: elegirRecomendaciones(respuestas, resultado),
        envio: construirEnvio(respuestas, resultado),
      };
    } catch (error) {
      return { error: error.message };
    }
  }, [respuestas, factores]);

  if (factores.estado === 'cargando') return <Esqueleto />;
  if (factores.estado === 'error') return <Problema detalle={explicarFalla(factores.codigo)} alReintentar={alReintentar} />;
  // Falta un factor en la base: no se arregla reintentando, hay que avisar al equipo.
  if (calculo.error) return <Problema detalle={`${calculo.error}. Avísale al equipo del proyecto.`} />;

  const { total, ordenadas, actividades, usados } = calculo.resultado;
  const mayor = ordenadas[0];
  const hayProvisionales = usados.some((f) => f.provisional);

  // Entrada breve de un bloque, después del tejido del tapete.
  const aparecer = (retraso) => ({
    initial: { opacity: 0, y: reducir ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, delay: reducir ? 0 : retraso, ease: [0.23, 1, 0.32, 1] },
  });

  // --- Contenido de cada pestaña -------------------------------------------
  // Tu huella: el tapete, lo que más pesa con sus recomendaciones y la gráfica.
  const contenidoHuella = (
    <>
      <Tapete datos={ordenadas} grande tejer />

      {total > 0 && (
        <motion.section {...aparecer(0.7)} className="mt-14 grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Lo que más pesa: {NOMBRES_CATEGORIA[mayor.categoria]}
            </h2>
            <p className="mt-2 text-texto-2">Tres acciones que puedes empezar esta semana.</p>
            <ol className="mt-6 divide-y divide-divisor border-y border-divisor">
              {calculo.recomendaciones.map((rec, i) => (
                <li key={rec.id} className="flex gap-4 py-4">
                  <span className="cifra flex size-7 shrink-0 items-center justify-center rounded-md bg-seleccion text-sm font-medium">
                    {i + 1}
                  </span>
                  <div>
                    <p className="leading-relaxed">{rec.texto}</p>
                    {/* Qué actividad atiende y cuánto pesa, para que se vea por qué se
                        recomienda. Se muestra solo la primera vez que aparece cada actividad. */}
                    {rec.actividad &&
                      calculo.recomendaciones.findIndex((otra) => otra.actividad?.nombre === rec.actividad.nombre) === i && (
                      <p className="mt-1 text-sm text-texto-2">
                        {rec.actividad.nombre} · <span className="cifra">{formatearKg(rec.actividad.kg)}</span> kg al año
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight">De dónde salen tus kilogramos</h2>
            <p className="mt-2 text-texto-2">Cada actividad, en kg de CO₂e al año.</p>
            <div className="mt-6">
              <Suspense fallback={<div className="h-56 rounded-lg bg-seleccion motion-safe:animate-pulse" aria-hidden="true" />}>
                <GraficaCategorias actividades={actividades} ordenCategorias={ordenadas} />
              </Suspense>
            </div>
          </div>
        </motion.section>
      )}
    </>
  );

  // Comparaciones: contra el promedio del Tec y contra otros países.
  const contenidoComparaciones = (
    <>
      {/* Se vuelve a pedir el promedio cada vez que se envía un resultado. */}
      <ComparacionPromedio
        resultado={calculo.resultado}
        actualizar={firmasEnviadas.length}
        alVerEstadisticas={alVerEstadisticas}
      />
      <div className="mt-14">
        <ComparacionPaises
          titulo="Tú frente a México y el mundo"
          etiqueta="Tú"
          detalle="Tu resultado"
          kg={total}
          aclaracion="Tu cálculo solo incluye cuatro categorías de tu vida diaria, así que úsalo como referencia de escala, no como comparación exacta."
        />
      </div>
    </>
  );

  // Simulador: calcula en el navegador con una copia de las respuestas;
  // no envía nada a la API ni cambia el resultado real.
  const contenidoSimulador = (
    <Simulador
      respuestas={respuestas}
      resultado={calculo.resultado}
      factores={factores.lista}
      recomendaciones={calculo.recomendaciones}
    />
  );

  // Cómo se calculó: la fórmula, los supuestos y cada factor con su fuente.
  const contenidoCalculo = (
    <section aria-labelledby="titulo-calculo">
      <h2 id="titulo-calculo" className="text-2xl font-semibold tracking-tight">
        Cómo se calculó
      </h2>
      <p className="mt-2 max-w-[65ch] leading-relaxed text-texto-2">
        Cada actividad anual se multiplica por su factor de emisión. El traslado al Tec cuenta {SEMANAS_CLASE} semanas de
        clase al año, ida y vuelta. La luz y el gas de la casa se dividen entre sus habitantes.
      </p>
      {hayProvisionales && (
        <p className="mt-6 flex max-w-[65ch] gap-2.5 rounded-xl bg-superficie p-4 leading-relaxed sm:p-5">
          <Info size={22} className="mt-0.5 shrink-0 text-texto-2" aria-hidden="true" />
          Algunos factores son provisionales mientras el equipo confirma sus fuentes oficiales. Tu resultado es una
          estimación.
        </p>
      )}
      <ul className="mt-6 divide-y divide-divisor border-y border-divisor text-sm">
        {usados.map((f) => (
          <li key={f.clave} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto] sm:gap-6">
            <div>
              <span className="font-medium">{NOMBRES_FACTOR[f.clave] ?? f.clave}</span>
              <p className="mt-0.5 text-texto-2">
                {f.provisional ? 'Provisional: todavía sin fuente oficial verificada.' : `${f.fuente}.`}
              </p>
            </div>
            <span className="font-mono text-[0.8125rem] tabular-nums text-texto sm:text-right">
              {formatoFactor.format(f.valor)} {f.unidad.replace('CO2e', 'CO₂e')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );

  const pestanas = [
    { id: 'huella', titulo: 'Tu huella', corto: 'Tu huella', icono: Columns, contenido: contenidoHuella },
    { id: 'comparaciones', titulo: 'Comparaciones', corto: 'Comparar', icono: Scales, contenido: contenidoComparaciones },
    // Sin emisiones no hay nada que simular.
    ...(total > 0
      ? [{ id: 'simulador', titulo: 'Simulador', corto: 'Simulador', icono: SlidersHorizontal, contenido: contenidoSimulador }]
      : []),
    { id: 'calculo', titulo: 'Cómo se calculó', corto: 'Cálculo', icono: Calculator, contenido: contenidoCalculo },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <h1
        ref={enfocarTitulo}
        tabIndex={-1}
        className="text-3xl font-semibold leading-tight tracking-[-0.03em] outline-none sm:text-5xl"
      >
        Tu huella es de <span className="cifra whitespace-nowrap">{formatearKg(total)} kg</span> de CO₂e al año
      </h1>
      <p className="mt-3 text-lg text-texto-2">
        Equivale a <span className="cifra">{(total / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })}</span>{' '}
        toneladas.
      </p>

      {/* Pestañas: arriba siempre se ve el total; abajo, el envío y las acciones. */}
      <div className="mt-8">
        <Pestanas etiqueta="Secciones de tu resultado" pestanas={pestanas} activa={pestana} alCambiar={alCambiarPestana} />
      </div>

      <motion.div {...aparecer(0.75)} className="mt-14">
        <EnvioAnonimo datos={calculo.envio} firmasEnviadas={firmasEnviadas} alEnviar={alEnviar} />
      </motion.div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Boton variante="secundario" onClick={alRevisar}>
          <PencilSimple size={20} aria-hidden="true" />
          Revisar respuestas
        </Boton>
        <Boton variante="discreto" onClick={alReiniciar}>
          <ArrowClockwise size={20} aria-hidden="true" />
          Empezar de nuevo
        </Boton>
      </div>
    </div>
  );
}
