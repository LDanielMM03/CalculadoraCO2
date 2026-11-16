// =============================================================================
// App.jsx - Componente principal
// -----------------------------------------------------------------------------
// Controla qué pantalla se ve (inicio, cuestionario, resultados o
// estadísticas), guarda las respuestas y carga los factores de emisión desde
// la API al abrir la página. Además:
//   - cada cambio de pantalla se registra en el historial del navegador, así
//     el botón "Atrás" (o el gesto de atrás del celular) regresa a la anterior
//     en vez de salir de la app;
//   - el avance se guarda en esta pestaña (sesion.js): recargar la página no
//     borra las respuestas;
//   - al cambiar de pantalla, el foco pasa a su título (enfoque.js);
//   - Resultados y Estadísticas se descargan aparte, cuando hacen falta.
// =============================================================================

import { lazy, startTransition, Suspense, useCallback, useEffect, useState } from 'react';
import { obtenerFactores } from './api';
import { leerSesion, guardarSesion } from './sesion';
import { avisarNavegacion } from './enfoque';
import { PASOS, primerPasoIncompleto } from './datos/preguntas';
import Encabezado from './componentes/Encabezado';
import Inicio from './componentes/Inicio';
import Cuestionario from './componentes/Cuestionario';
import PieDePagina from './componentes/PieDePagina';

// Resultados y Estadísticas no hacen falta para empezar el cuestionario: se
// descargan en archivos aparte para que la primera pantalla cargue antes.
const cargarResultados = () => import('./componentes/Resultados');
const cargarEstadisticas = () => import('./componentes/Estadisticas');
const Resultados = lazy(cargarResultados);
const Estadisticas = lazy(cargarEstadisticas);

const NOMBRE_APP = 'Huella de Carbono Estudiantil';

// Pantalla visible: la vista y el paso del cuestionario. Según la vista,
// lleva además:
//   desde   (estadísticas) la pantalla a la que regresa "Volver";
//   regreso (inicio) la pantalla a la que lleva "Continuar donde te quedaste".
const PANTALLA_INICIAL = { vista: 'inicio', paso: 0 };

// Mientras se descarga una pantalla (solo la primera vez y con internet lento).
function CargandoPantalla() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8" role="status">
      <span className="sr-only">Cargando…</span>
      <div className="sombra-tarjeta rounded-2xl bg-surface-container-lowest p-8">
        <div className="h-10 w-3/4 rounded-xl bg-surface-container-low motion-safe:animate-pulse" aria-hidden="true" />
        <div className="mt-6 h-36 rounded-xl bg-surface-container-low motion-safe:animate-pulse" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function App() {
  // Avance guardado en esta pestaña (si la página se recargó), o nada.
  const [guardado] = useState(() => leerSesion() ?? {});
  const [pantalla, setPantalla] = useState(guardado.pantalla ?? PANTALLA_INICIAL);
  // Pestaña de resultados que se está viendo; se conserva al ir a
  // estadísticas y volver.
  const [pestanaResultados, setPestanaResultados] = useState(guardado.pestanaResultados ?? 'huella');
  const [respuestas, setRespuestas] = useState(guardado.respuestas ?? {});
  // Estado de la carga de factores: { estado: 'cargando' | 'listo' | 'error', lista, codigo }
  // codigo: código HTTP de la falla (0 = sin conexión con el servidor).
  const [factores, setFactores] = useState({ estado: 'cargando', lista: [] });
  // Resultados ya enviados en esta visita (para no enviar duplicados).
  const [firmasEnviadas, setFirmasEnviadas] = useState(guardado.firmasEnviadas ?? []);

  // Protección: el historial o una recarga nunca llevan a resultados ni a un
  // paso posterior al primero que falta por contestar.
  const alcanzable = primerPasoIncompleto(respuestas);
  const resultadosDisponibles = alcanzable >= PASOS.length;
  let { vista, paso } = pantalla;
  if (vista === 'resultados' && !resultadosDisponibles) vista = 'cuestionario';
  if (vista === 'cuestionario') paso = Math.min(paso, alcanzable, PASOS.length - 1);

  const cargarFactores = useCallback(async () => {
    setFactores({ estado: 'cargando', lista: [] });
    try {
      const lista = await obtenerFactores();
      setFactores({ estado: 'listo', lista });
    } catch (error) {
      setFactores({ estado: 'error', lista: [], codigo: error.estado });
    }
  }, []);

  useEffect(() => {
    cargarFactores();
  }, [cargarFactores]);

  // Historial del navegador: cada entrada guarda su pantalla, y "Atrás" o
  // "Adelante" la restauran. El desplazamiento lo controla la app (cada
  // pantalla empieza arriba), no el navegador.
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    // La entrada actual (la de la primera carga) también guarda su pantalla.
    window.history.replaceState(window.history.state ?? PANTALLA_INICIAL, '');

    const alRegresar = (evento) => {
      avisarNavegacion();
      startTransition(() => setPantalla(evento.state ?? PANTALLA_INICIAL));
    };
    window.addEventListener('popstate', alRegresar);
    return () => window.removeEventListener('popstate', alRegresar);
  }, []);

  // Cada cambio de pantalla o de paso empieza desde arriba.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [vista, paso]);

  // Título de la pestaña del navegador según la pantalla.
  useEffect(() => {
    const titulos = {
      inicio: NOMBRE_APP,
      cuestionario: `Paso ${paso + 1} de ${PASOS.length}: ${PASOS[paso].titulo} · ${NOMBRE_APP}`,
      resultados: `Tu resultado · ${NOMBRE_APP}`,
      estadisticas: `Estadísticas del Tec · ${NOMBRE_APP}`,
    };
    document.title = titulos[vista];
  }, [vista, paso]);

  // Guarda el avance en esta pestaña cada vez que cambia algo.
  useEffect(() => {
    guardarSesion({ pantalla, respuestas, pestanaResultados, firmasEnviadas });
  }, [pantalla, respuestas, pestanaResultados, firmasEnviadas]);

  // Poco después de abrir la página se descargan en segundo plano las
  // pantallas que vienen después, para que aparezcan sin espera.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      cargarResultados();
      cargarEstadisticas();
    }, 1500);
    return () => clearTimeout(temporizador);
  }, []);

  // Cambia de pantalla y la registra en el historial del navegador.
  // "cambios" (opcional) aplica otros cambios de estado en el mismo momento.
  // startTransition: si la pantalla nueva todavía se está preparando, React
  // deja la actual a la vista en vez de parpadear con "Cargando…".
  const navegar = (nueva, cambios) => {
    avisarNavegacion();
    window.history.pushState(nueva, '');
    startTransition(() => {
      cambios?.();
      setPantalla(nueva);
    });
  };

  const cambiarRespuesta = (id, valor) => setRespuestas((previas) => ({ ...previas, [id]: valor }));

  // Desde el primer paso (también "Revisar respuestas" en resultados).
  const empezar = () => navegar({ vista: 'cuestionario', paso: 0 });

  const irAPaso = (indice) => navegar({ vista: 'cuestionario', paso: indice });

  // "Continuar donde te quedaste": regresa a la pantalla desde la que se fue
  // al inicio (la protección de arriba corrige el paso si hiciera falta).
  const continuar = () => navegar({ vista: pantalla.regreso === 'resultados' ? 'resultados' : 'cuestionario', paso });

  // Si los factores no cargaron al abrir la página (servidor caído), se
  // reintenta al terminar el cuestionario: tal vez ya volvió mientras la
  // persona contestaba.
  const verResultados = () => {
    if (factores.estado === 'error') cargarFactores();
    navegar({ vista: 'resultados', paso });
  };

  // Las estadísticas se abren desde cualquier pantalla sin perder las
  // respuestas; "Volver" regresa a la pantalla anterior.
  const verEstadisticas = () => {
    if (vista === 'estadisticas') return;
    navegar({ vista: 'estadisticas', paso, desde: vista });
  };

  // El nombre de la app en la barra lleva al inicio SIN borrar las
  // respuestas; ahí se puede continuar o empezar de nuevo.
  const irAlInicio = () => {
    if (vista === 'inicio') return;
    navegar({ vista: 'inicio', paso, regreso: vista === 'estadisticas' ? pantalla.desde : vista });
  };

  // Empezar de nuevo equivale a una persona nueva (por ejemplo, una laptop
  // compartida en el salón), así que también se reinician los envíos.
  const reiniciar = () =>
    navegar(PANTALLA_INICIAL, () => {
      setRespuestas({});
      setFirmasEnviadas([]);
      setPestanaResultados('huella');
    });

  const hayRespuestas = Object.keys(respuestas).length > 0;

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface">
      <Encabezado alInicio={vista !== 'inicio' ? irAlInicio : null} />

      <main className="flex-1">
        {vista === 'inicio' && (
          // La clave cambia al borrar las respuestas: la pantalla se vuelve a
          // montar y el foco pasa a su título.
          <Inicio
            key={hayRespuestas ? 'con-avance' : 'nuevo'}
            alEmpezar={empezar}
            alContinuar={hayRespuestas ? continuar : null}
            alReiniciar={reiniciar}
          />
        )}

        {vista === 'cuestionario' && (
          <Cuestionario
            paso={paso}
            alcanzable={alcanzable}
            respuestas={respuestas}
            alCambiar={cambiarRespuesta}
            alIrAPaso={irAPaso}
            alTerminar={verResultados}
          />
        )}

        <Suspense fallback={<CargandoPantalla />}>
          {vista === 'resultados' && (
            <Resultados
              respuestas={respuestas}
              factores={factores}
              firmasEnviadas={firmasEnviadas}
              alEnviar={(firma) => setFirmasEnviadas((previas) => [...previas, firma])}
              alReintentar={cargarFactores}
              alRevisar={empezar}
              alReiniciar={reiniciar}
              alVerEstadisticas={verEstadisticas}
              pestana={pestanaResultados}
              alCambiarPestana={setPestanaResultados}
            />
          )}

          {vista === 'estadisticas' && (
            <Estadisticas
              vistaPrevia={pantalla.desde}
              alVolver={() => navegar({ vista: pantalla.desde ?? 'inicio', paso })}
            />
          )}
        </Suspense>
      </main>

      <PieDePagina />
    </div>
  );
}
