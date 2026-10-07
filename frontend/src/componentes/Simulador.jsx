// =============================================================================
// Simulador.jsx - "¿Y si cambias algo?"
// -----------------------------------------------------------------------------
// Sección de la pantalla de resultados. La persona mueve controles de sus
// hábitos y ve al instante su huella simulada y cuánto ahorraría.
//   - Todo se calcula en el navegador con calcularHuella(); no se hace
//     ninguna petición a la API y no se guarda nada.
//   - Las respuestas reales no cambian: el envío anónimo sigue mandando el
//     resultado real, nunca el simulado.
//   - Los controles se agrupan por categoría, en el orden del tapete. Los que
//     corresponden a las recomendaciones de la persona van primero y marcados.
// =============================================================================

import { useMemo, useState } from 'react';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { calcularHuella, indexarFactores, formatearKg, NOMBRES_CATEGORIA } from '../logica/calculo';
import { aplicarCambios, compararEscenario, controlesVisibles, valoresIniciales } from '../logica/simulador';
import { SIN_CONTROLES } from '../datos/simulador';
import { RECOMENDACIONES } from '../datos/recomendaciones';
import Deslizador from './campos/Deslizador';
import Pregunta from './campos/Pregunta';
import Boton from './Boton';
import { ICONOS_CATEGORIA } from './iconos';

const formatoNumero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

/** "18%", o "menos de 1%" si el cambio es muy pequeño. */
function textoPorcentaje(porcentaje) {
  const redondeado = Math.round(Math.abs(porcentaje));
  return redondeado === 0 ? 'menos de 1%' : `${redondeado}%`;
}

/** Ahorro de una actividad (positivo = ahorra, negativo = suma emisiones), o null si no cambia. */
function textoAhorro(kg) {
  if (Math.abs(kg) < 0.5) return null;
  return kg > 0 ? `Ahorras ${formatearKg(kg)} kg al año` : `Sumas ${formatearKg(-kg)} kg al año`;
}

// Colores del tapete por posición en el ranking real (la categoría que más pesa, franja-1).
const COLORES_FRANJA = ['bg-franja-1', 'bg-franja-2', 'bg-franja-3', 'bg-franja-4'];

/** Frase con el ahorro total del escenario. */
function textoTotal({ ahorroKg, porcentaje }, hayCambios) {
  if (!hayCambios) return 'Mueve los controles para ver cuánto podrías ahorrar.';
  if (Math.abs(ahorroKg) < 0.5) return 'Con estos cambios tu huella casi no cambia.';
  return ahorroKg > 0
    ? `Ahorras ${formatearKg(ahorroKg)} kg de CO₂e al año (${textoPorcentaje(porcentaje)}).`
    : `Tu huella sube ${formatearKg(-ahorroKg)} kg de CO₂e al año (${textoPorcentaje(porcentaje)}).`;
}

// Con borde y sin fondo: el fondo verde claro queda solo para la opción elegida.
function Insignia() {
  return (
    <span className="rounded-md border border-control px-2 py-0.5 text-sm font-medium text-texto-2">
      Recomendado para ti
    </span>
  );
}

// Una fila del resumen: la huella como tira de franjas por categoría (como el
// tapete), en la escala compartida, para ver qué categoría se encoge.
function TiraCategorias({ etiqueta, resultado, orden, escala, enfasis }) {
  const estiloTexto = enfasis ? 'font-medium' : 'text-texto-2';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className={estiloTexto}>{etiqueta}</span>
        <span className={`cifra ${estiloTexto}`}>{formatearKg(resultado.total)} kg</span>
      </div>
      <div className="mt-1.5 h-5" aria-hidden="true">
        <div
          className="flex h-full gap-[3px] transition-[width] duration-300 ease-salida motion-reduce:transition-none"
          style={{ width: `${(resultado.total / escala) * 100}%` }}
        >
          {orden.map((categoria, i) => {
            const kg = resultado.porCategoria[categoria];
            if (kg <= 0) return null;
            return (
              <div
                key={categoria}
                className={`rounded-[3px] transition-[flex-grow] duration-300 ease-salida motion-reduce:transition-none ${COLORES_FRANJA[i]}`}
                style={{ flexGrow: kg, flexBasis: 0 }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Resumen para escritorio: acompaña al bajar por los controles.
function ResumenPanel({ real, simulado, comparacion, hayCambios, alRestablecer }) {
  const escala = Math.max(real.total, simulado.total) || 1;
  // Las dos tiras usan el orden real, así cada categoría conserva su color.
  const orden = real.ordenadas.map((o) => o.categoria);
  return (
    <div className="rounded-xl bg-superficie p-6">
      <p className="text-xl font-semibold leading-snug tracking-tight">
        {hayCambios ? 'Con estos cambios, tu huella sería de ' : 'Tu huella es de '}
        <span className="cifra whitespace-nowrap">{formatearKg(simulado.total)} kg</span> de CO₂e al año
      </p>
      <p className={`mt-2 leading-snug ${hayCambios ? 'font-medium' : 'text-texto-2'}`} aria-live="polite">
        {textoTotal(comparacion, hayCambios)}
      </p>

      <div className="mt-6 space-y-4">
        <TiraCategorias etiqueta="Hoy" resultado={real} orden={orden} escala={escala} />
        <TiraCategorias etiqueta="Con los cambios" resultado={simulado} orden={orden} escala={escala} enfasis />
      </div>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-texto-2" aria-hidden="true">
        {orden.map((categoria, i) => (
          <span key={categoria} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-[2px] ${COLORES_FRANJA[i]}`} />
            {NOMBRES_CATEGORIA[categoria]}
          </span>
        ))}
      </p>

      <Boton variante="discreto" onClick={alRestablecer} disabled={!hayCambios} className="-ml-5 mt-5">
        <ArrowCounterClockwise size={20} aria-hidden="true" />
        Restablecer
      </Boton>
    </div>
  );
}

// Resumen para celular: una barra fija abajo mientras se ve la sección.
function ResumenBarra({ simulado, comparacion, hayCambios }) {
  const { ahorroKg, porcentaje } = comparacion;
  const cambio = hayCambios && Math.abs(ahorroKg) >= 0.5;
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-divisor bg-fondo px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:hidden">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-texto-2">
          {hayCambios ? 'Tu huella sería de' : 'Tu huella es de'}
          <span className="block text-lg font-semibold text-texto">
            <span className="cifra">{formatearKg(simulado.total)}</span> kg al año
          </span>
        </p>
        <p className="text-right text-sm font-medium" aria-live="polite">
          {cambio ? (
            <>
              {ahorroKg > 0 ? 'Ahorras' : 'Sube'}
              <span className="block text-lg font-semibold">
                <span className="cifra">{formatearKg(Math.abs(ahorroKg))}</span> kg ({textoPorcentaje(porcentaje)})
              </span>
            </>
          ) : (
            <span className="text-texto-2">Sin cambios</span>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * @param {object} respuestas       Respuestas reales del cuestionario
 * @param {object} resultado        Resultado real de calcularHuella()
 * @param {Array}  factores         Lista de factores de la API
 * @param {Array}  recomendaciones  Las 3 recomendaciones elegidas para la persona
 */
export default function Simulador({ respuestas, resultado, factores, recomendaciones }) {
  const reales = useMemo(() => valoresIniciales(respuestas), [respuestas]);
  const [valores, setValores] = useState(reales);
  const indexados = useMemo(() => indexarFactores(factores), [factores]);

  // El escenario: una copia de las respuestas con los cambios, calculada igual que el resultado real.
  const simulado = useMemo(
    () => calcularHuella(aplicarCambios(respuestas, valores), indexados),
    [respuestas, valores, indexados]
  );
  const comparacion = compararEscenario(resultado, simulado);
  const hayCambios = Object.keys(reales).some((id) => valores[id] !== reales[id]);

  // Actividades que atienden las recomendaciones de la persona (traslado, res...).
  const actividadesRecomendadas = new Set(
    recomendaciones.map((rec) => RECOMENDACIONES.find((r) => r.id === rec.id)?.actividad).filter(Boolean)
  );
  const esRecomendado = (control) => actividadesRecomendadas.has(control.actividad);

  const cambiar = (id, valor) => setValores((previos) => ({ ...previos, [id]: valor }));
  const restablecer = () => setValores(reales);

  // Controles agrupados por categoría, en el orden del tapete (de mayor a menor);
  // dentro de cada grupo, primero los recomendados (sort es estable).
  const visibles = controlesVisibles(respuestas, valores);
  const grupos = resultado.ordenadas.map(({ categoria }) => ({
    categoria,
    controles: visibles
      .filter((c) => c.categoria === categoria)
      .sort((a, b) => Number(esRecomendado(b)) - Number(esRecomendado(a))),
  }));

  // Ahorro de un control, en texto destacado; null si no cambia nada.
  const notaAhorro = (texto) => texto && <span className="font-medium text-texto">{texto}</span>;

  // Dibuja un control según su tipo. "ahorro" es el texto de su ahorro (o null).
  const dibujar = (control, ahorro) => {
    const insignia = esRecomendado(control) ? <Insignia /> : null;
    if (control.tipo === 'deslizador') {
      const max = control.max(respuestas);
      return (
        <Deslizador
          id={`sim-${control.id}`}
          etiqueta={control.etiqueta}
          insignia={insignia}
          valor={valores[control.id]}
          min={control.min}
          max={max}
          paso={control.paso}
          unidad={control.unidad}
          referencia={
            control.id === 'diasActivos'
              ? `Tus ${max} ${control.unidad(max)} de clase`
              : `Hoy: ${formatoNumero.format(reales[control.id])} ${control.unidad(reales[control.id])}`
          }
          alCambiar={(valor) => cambiar(control.id, valor)}
          nota={notaAhorro(ahorro)}
        />
      );
    }
    // Botones y listas reutilizan los campos del cuestionario.
    const actual = control.opciones.find((op) => op.valor === reales[control.id]);
    return (
      <>
        <Pregunta
          pregunta={{
            id: `sim-${control.id}`,
            tipo: control.tipo,
            etiqueta: (
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {control.etiqueta}
                {insignia}
              </span>
            ),
            opciones: control.opciones,
          }}
          valor={valores[control.id]}
          alCambiar={(valor) => cambiar(control.id, valor)}
        />
        {actual && (
          <p className="mt-2 text-sm text-texto-2">
            Hoy: {actual.texto.toLowerCase()}
            {ahorro && <> · {notaAhorro(ahorro)}</>}
          </p>
        )}
      </>
    );
  };

  return (
    <section aria-labelledby="titulo-simulador">
      <h2 id="titulo-simulador" className="text-2xl font-semibold tracking-tight">
        ¿Y si cambias algo?
      </h2>
      <p className="mt-2 max-w-[65ch] leading-relaxed text-texto-2">
        Mueve los controles para ver cómo cambiaría tu huella. Es solo una simulación: no cambia tu resultado ni se
        guarda.
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div className="space-y-10">
          {grupos.map(({ categoria, controles }) => {
            const Icono = ICONOS_CATEGORIA[categoria];
            // Sin controles y sin nada que decir (no debería pasar), no se muestra el grupo.
            if (controles.length === 0 && !SIN_CONTROLES[categoria]) return null;
            return (
              <div key={categoria} className="border-t border-divisor pt-6">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Icono size={20} className="text-texto-2" aria-hidden="true" />
                  {NOMBRES_CATEGORIA[categoria]}
                </h3>
                {controles.length === 0 ? (
                  <p className="mt-3 text-texto-2">{SIN_CONTROLES[categoria]}</p>
                ) : (
                  <div className="mt-5 space-y-8">
                    {controles.map((control, i) => {
                      // Si dos controles cambian la misma actividad (transporte), su ahorro
                      // se muestra una sola vez, debajo del último.
                      const ultimo = !controles.slice(i + 1).some((otro) => otro.actividad === control.actividad);
                      const ahorro = ultimo ? textoAhorro(comparacion.ahorroPorActividad(control.actividad)) : null;
                      return <div key={control.id}>{dibujar(control, ahorro)}</div>;
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* En celular, Restablecer va al final de los controles. */}
          <Boton variante="secundario" onClick={restablecer} disabled={!hayCambios} className="w-full lg:hidden">
            <ArrowCounterClockwise size={20} aria-hidden="true" />
            Restablecer
          </Boton>
        </div>

        <aside className="hidden lg:block" aria-label="Resumen de la simulación">
          {/* top-20: deja libre la barra de pestañas, que también se queda fija arriba. */}
          <div className="sticky top-20">
            <ResumenPanel
              real={resultado}
              simulado={simulado}
              comparacion={comparacion}
              hayCambios={hayCambios}
              alRestablecer={restablecer}
            />
          </div>
        </aside>
      </div>

      <ResumenBarra simulado={simulado} comparacion={comparacion} hayCambios={hayCambios} />
    </section>
  );
}
