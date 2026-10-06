// =============================================================================
// App.jsx - Componente principal
// -----------------------------------------------------------------------------
// Controla qué pantalla se ve (inicio, cuestionario o resultados), guarda las
// respuestas y carga los factores de emisión desde la API al abrir la página.
// =============================================================================

import { useCallback, useEffect, useState } from 'react';
import { obtenerFactores } from './api';
import Encabezado from './componentes/Encabezado';
import Inicio from './componentes/Inicio';
import Cuestionario from './componentes/Cuestionario';
import Resultados from './componentes/Resultados';
import PieDePagina from './componentes/PieDePagina';

export default function App() {
  const [vista, setVista] = useState('inicio'); // 'inicio' | 'cuestionario' | 'resultados'
  const [paso, setPaso] = useState(0);
  const [respuestas, setRespuestas] = useState({});
  // Estado de la carga de factores: { estado: 'cargando' | 'listo' | 'error', lista, mensaje }
  const [factores, setFactores] = useState({ estado: 'cargando', lista: [] });
  // Resultados ya enviados en esta visita (para no enviar duplicados).
  const [firmasEnviadas, setFirmasEnviadas] = useState([]);

  const cargarFactores = useCallback(async () => {
    setFactores({ estado: 'cargando', lista: [] });
    try {
      const lista = await obtenerFactores();
      setFactores({ estado: 'listo', lista });
    } catch (error) {
      setFactores({ estado: 'error', lista: [], mensaje: error.message });
    }
  }, []);

  useEffect(() => {
    cargarFactores();
  }, [cargarFactores]);

  // Cada cambio de pantalla o de paso empieza desde arriba.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [vista, paso]);

  const cambiarRespuesta = (id, valor) => setRespuestas((previas) => ({ ...previas, [id]: valor }));

  const empezar = () => {
    setPaso(0);
    setVista('cuestionario');
  };

  // Empezar de nuevo equivale a una persona nueva (por ejemplo, una laptop
  // compartida en el salón), así que también se reinician los envíos.
  const reiniciar = () => {
    setRespuestas({});
    setFirmasEnviadas([]);
    setPaso(0);
    setVista('inicio');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-fondo text-texto">
      <Encabezado alInicio={vista !== 'inicio' ? reiniciar : null} />

      <main className="flex-1">
        {vista === 'inicio' && <Inicio alEmpezar={empezar} />}

        {vista === 'cuestionario' && (
          <Cuestionario
            paso={paso}
            respuestas={respuestas}
            alCambiar={cambiarRespuesta}
            alIrAPaso={setPaso}
            alTerminar={() => setVista('resultados')}
          />
        )}

        {vista === 'resultados' && (
          <Resultados
            respuestas={respuestas}
            factores={factores}
            firmasEnviadas={firmasEnviadas}
            alEnviar={(firma) => setFirmasEnviadas((previas) => [...previas, firma])}
            alReintentar={cargarFactores}
            alRevisar={empezar}
            alReiniciar={reiniciar}
          />
        )}
      </main>

      <PieDePagina />
    </div>
  );
}
