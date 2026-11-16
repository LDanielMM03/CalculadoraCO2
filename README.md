# Huella de Carbono Estudiantil

Prototipo para la materia de **Desarrollo Sustentable** (Ingeniería en Sistemas
Computacionales, Instituto Tecnológico de Oaxaca). Aplicación web que calcula
la huella de carbono anual de un estudiante, muestra de dónde provienen sus
emisiones, da recomendaciones de reducción, la compara con el promedio del Tec
y con otros países, y permite simular cambios de hábitos. Las respuestas se
guardan de forma **anónima** y alimentan unas estadísticas grupales por carrera
y semestre.

## Arquitectura

```
Navegador ──► web (Nginx, puerto 8080) ──/api──► api (Node.js + Express) ──► db (PostgreSQL)
              └─ sirve el frontend                                          └─ solo red interna
```

| Servicio | Imagen / tecnología             | ¿Expuesto al host? |
|----------|---------------------------------|--------------------|
| `web`    | `nginx:1.30-alpine` (frontend compilado con `node:24.21-alpine`) | Sí (`PUERTO_WEB`)  |
| `api`    | `node:24.21-alpine`, Express, pg| No                 |
| `db`     | `postgres:18.6-alpine`          | No                 |

### Dependencias del backend

| Paquete   | Para qué sirve                                                   |
|-----------|------------------------------------------------------------------|
| `express` | Crea el servidor HTTP y define las rutas de la API.              |
| `pg`      | Cliente de PostgreSQL para Node.js (consultas parametrizadas).   |
| `express-rate-limit` | Limita los envíos a `POST /api/respuestas` (10 por minuto por IP). |

### Dependencias del frontend

El frontend se escribe con React y se compila con Vite dentro del `Dockerfile`;
la imagen final solo contiene Nginx con archivos estáticos.

| Paquete | Para qué sirve |
|---------|----------------|
| `react`, `react-dom` | Componentes de la interfaz (cuestionario, resultados). |
| `vite`, `@vitejs/plugin-react` | Compilan el proyecto a HTML, CSS y JS estáticos (solo en la compilación). |
| `tailwindcss`, `@tailwindcss/vite` | Estilos utilitarios con los colores y tipografía del proyecto (solo en la compilación). |
| `motion` | Transiciones entre pasos, el "tejido" del tapete y la línea de la pestaña elegida en resultados. |
| `@phosphor-icons/react` | Íconos de un solo estilo (transporte, energía, etc.). |
| `chart.js` | Gráfica de kilogramos por actividad en resultados. |
| `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` | Tipografías incluidas en el proyecto, sin pedirlas a servidores externos. |

### Desarrollo del frontend sin reconstruir la imagen

Con los contenedores corriendo, puedes editar el frontend con recarga automática:

```bash
cd frontend
npm install
npm run dev        # abre http://localhost:5173 y reenvía /api a http://localhost:8080
```

## Requisitos

- **Docker** con **Docker Compose v2** (el comando `docker compose`).
  - En macOS puede usarse Docker Desktop o Colima (`colima start`).
  - En Windows/Linux: Docker Desktop o Docker Engine.
- Un navegador web moderno.

No es necesario instalar Node.js ni PostgreSQL en tu computadora: todo corre
dentro de los contenedores.

## Cómo levantar el proyecto

1. Crea tu archivo de variables de entorno a partir del ejemplo y cambia las
   **dos** contraseñas (`POSTGRES_PASSWORD` y `API_DB_PASSWORD`):

   ```bash
   cp .env.example .env
   ```

   Si ya tenías un `.env` de antes, agrégale la línea `API_DB_PASSWORD=...`
   (ver `.env.example`); sin ella Docker no arranca y lo dice en el mensaje.

2. Construye y levanta los tres servicios:

   ```bash
   docker compose up --build
   ```

   Agrega `-d` para que corra en segundo plano: `docker compose up --build -d`.

3. Abre en el navegador: <http://localhost:8080>
   (o el puerto que hayas puesto en `PUERTO_WEB`).

El pie de página muestra el **estado del sistema**: "Sistema en línea" si la
API y la base de datos responden, o "Sin conexión con el servidor" si no.

## Pantallas

| Pantalla | Qué muestra |
|---|---|
| **Inicio** | La pregunta principal, el botón "Empezar" y un tapete de ejemplo (datos ficticios rotulados). Si ya hay respuestas en la pestaña, muestra "Continuar donde te quedaste" y "Empezar de nuevo". |
| **Cuestionario** | 5 pasos (Transporte, Energía, Alimentación, Consumo y Tus datos) con 16 preguntas y validación en cada paso. |
| **Resultados** | Arriba, el total anual. Debajo, cuatro pestañas (ver abajo). Al final, en todas las pestañas, el envío anónimo y los botones "Revisar respuestas" y "Empezar de nuevo". |
| **Estadísticas** | Promedios anónimos del Tec con filtros por carrera y semestre: promedio total, tapete por categoría, barras por carrera y comparación con otros países. |

Pestañas de **Resultados**:

| Pestaña | Contenido |
|---|---|
| **Tu huella** | El tapete por categoría, la categoría que más pesa con 3 recomendaciones y la gráfica de kg por actividad. |
| **Comparaciones** | Tu huella frente al promedio del Tec (total y por categoría) y frente a México y otros países. |
| **Simulador** | "¿Y si cambias algo?": controles de hábitos que muestran al instante la nueva huella y el ahorro. |
| **Cómo se calculó** | La fórmula, los supuestos, cómo se cuenta la alimentación (con las comidas de la persona) y cada factor de emisión con su fuente (o marcado como provisional). |

Navegación:

- El botón **Estadísticas** de la barra superior abre las estadísticas desde
  cualquier pantalla; "Volver" regresa a donde estabas, sin perder respuestas.
  Desde la pestaña Comparaciones también hay un botón "Ver estadísticas del Tec".
- La pestaña de resultados se recuerda al ir a estadísticas y volver.
- Las pestañas funcionan con teclado: flechas izquierda y derecha, Inicio y Fin.
- El nombre de la aplicación (barra superior) regresa al inicio **sin borrar**
  las respuestas; ahí se puede continuar o empezar de nuevo.
- El botón "Atrás" del navegador (o el gesto de atrás del celular) regresa a la
  pantalla o al paso anterior, en vez de salir de la app.
- El riel de pasos permite ir a cualquier paso ya contestado, también hacia
  adelante (por ejemplo, al revisar las respuestas desde resultados).
- Si la página se recarga, el avance no se pierde (ver Privacidad).
- Al cambiar de pantalla o de paso, el foco del teclado pasa al título de lo
  nuevo, y el título de la pestaña del navegador dice dónde estás
  (por ejemplo, "Paso 2 de 5: Energía").

## Cómo probarlo

```bash
# Estado de los contenedores (los tres deben aparecer como "healthy" o "running")
docker compose ps

# Probar la API a través de Nginx
curl http://localhost:8080/api/salud
# Respuesta esperada: {"estado":"ok","api":"funcionando","baseDatos":"conectada"}

# Estadísticas: general, por semestre y con un filtro inválido (responde 400)
curl http://localhost:8080/api/estadisticas
curl "http://localhost:8080/api/estadisticas?semestre=5"
curl "http://localhost:8080/api/estadisticas?semestre=13"

# Ver los registros de un servicio
docker compose logs api

# Revisar las tablas creadas en la base
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"'
```

## Cómo detenerlo

```bash
docker compose down
```

Esto detiene y elimina los contenedores, **pero conserva los datos** en el
volumen `datos_pg`. La próxima vez que ejecutes `docker compose up` la
información seguirá ahí.

## Cómo reiniciar la base de datos desde cero

Los scripts de `db/init/` solo se ejecutan la **primera vez** que se crea el
volumen. Si modificas esos scripts o quieres borrar todos los datos:

```bash
docker compose down -v      # -v elimina también el volumen (¡borra los datos!)
docker compose up --build
```

## Datos de ejemplo (ficticios)

Para demostrar las estadísticas sin esperar respuestas reales, hay un script
con **95 respuestas ficticias** repartidas en las 10 carreras y varios
semestres. Algunos grupos de carrera + semestre quedan con menos de 5
respuestas a propósito, para ver la regla del anonimato.

- Está en `db/ejemplos/`, **separado** de `db/init/`: nunca se ejecuta solo.
- Cada fila lleva `{"ficticio": true}` en la columna `detalle`, así que se
  pueden borrar sin tocar las respuestas reales.
- Se puede ejecutar varias veces: primero borra las ficticias anteriores. Los
  valores son fijos, así que los promedios siempre salen iguales.
- Se guardan con la versión vigente del método de cálculo (ver
  [Versión del método de cálculo](#versión-del-método-de-cálculo)); si tienes
  ficticias cargadas antes de la versión 2, vuelve a ejecutar el script para
  que aparezcan en las estadísticas.

```bash
# Cargar los datos ficticios
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/respuestas_ficticias.sql

# Borrarlos (solo los ficticios)
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/borrar_ficticias.sql
```

## Estructura del repositorio

```
.
├── docker-compose.yml     # Orquestación de los tres servicios
├── .env.example           # Variables de ejemplo (copiar a .env)
├── frontend/
│   ├── Dockerfile         # Compila con Node y sirve con Nginx
│   ├── nginx.conf         # Archivos estáticos + proxy de /api
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── componentes/   # Pantallas (Inicio, Cuestionario, Resultados, Estadisticas)
│       │                  # y sus piezas (Tapete, Pestanas, Simulador, Comparacion...)
│       ├── datos/         # Preguntas, carreras, supuestos, recomendaciones,
│       │                  # controles del simulador y referencias de países
│       ├── logica/        # Cálculo, recomendaciones, comparaciones y simulador
│       ├── hooks/         # useEstadisticas: pide los promedios a la API
│       └── api.js         # Llamadas a /api
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js      # Punto de entrada de la API
│       ├── db.js          # Pool de conexiones, consultas parametrizadas y transacciones
│       ├── validacion.js  # Reglas de POST /api/respuestas
│       ├── calculo.js     # El mismo cálculo del navegador, para recalcular en el servidor
│       ├── factoresEmision.js  # Lee los factores de la base para calcular
│       ├── recalcular.js  # Herramienta: recalcula las respuestas guardadas
│       └── routes/        # salud, factores, respuestas y estadisticas
└── db/
    ├── init/              # 01_tablas.sql, 02_factores.sql y 03_usuario_api.sh
    │                      # (se ejecutan solos la primera vez)
    ├── migraciones/       # Cambios para una base que ya existe (se ejecutan a mano)
    └── ejemplos/          # Datos FICTICIOS opcionales (se ejecutan a mano)
```

## Privacidad

- No se guarda nombre, número de control, correo ni dirección IP.
- La fecha de cada respuesta se guarda solo como día (sin hora).
- Nginx registra las peticiones **sin** la IP ni el navegador del visitante.
- Para el límite de envíos, la API conoce la IP solo en memoria durante un
  minuto; nunca se guarda en la base ni en los registros.
- El estudiante decide si envía su resultado (botón "Enviar de forma anónima").
- Las estadísticas solo muestran promedios de grupos con **5 respuestas o más**
  (ver `GET /api/estadisticas`).
- El simulador y la comparación con países se calculan en el navegador: no
  envían nada a la API.
- Para que una recarga no borre el avance, las respuestas se guardan en el
  `sessionStorage` de la pestaña: no salen del navegador y se borran al cerrar
  la pestaña (en una laptop compartida, la siguiente persona empieza en limpio).
  "Empezar de nuevo" también las borra.
- Las credenciales viven solo en `.env`, que está excluido del repositorio.

## Seguridad

- **Usuario de base con permisos mínimos.** La API no entra a PostgreSQL con el
  administrador (que es superusuario), sino con `huella_api`, creado por
  `db/init/03_usuario_api.sh`. Solo puede leer los factores y leer o agregar
  respuestas: no puede modificarlas, borrarlas ni crear o borrar tablas.
- **Los kg los calcula el servidor.** Al recibir una respuesta, la API vuelve a
  calcular los kg con el detalle del cuestionario y los factores de la base
  (`backend/src/calculo.js`, el mismo cálculo del navegador) y guarda su propio
  resultado. Si no coincide con lo que vio la persona, rechaza el envío (`409`).
  Así nadie puede meter cifras inventadas en las estadísticas con una petición
  hecha a mano.
- **Encabezados de seguridad en Nginx:** `Content-Security-Policy` (solo se
  carga lo de este servidor), `X-Content-Type-Options`, `Referrer-Policy`
  (los sitios de las fuentes citadas no saben de dónde vienes),
  `X-Frame-Options` y `Permissions-Policy`.
- `index.html` se sirve con `Cache-Control: no-cache`: después de reconstruir
  la imagen nadie se queda con una versión vieja que deje la página en blanco.
- Todas las consultas a la base son parametrizadas (sin inyección SQL).

## API

| Método | Ruta          | Descripción                                   |
|--------|---------------|-----------------------------------------------|
| GET    | `/api/salud`  | Verifica que la API y la base respondan.      |
| GET    | `/api/factores` | Devuelve los factores de emisión. `provisional: true` indica que el factor aún no tiene fuente oficial verificada (`fuente` vacía). |
| POST   | `/api/respuestas` | Valida, recalcula los kg en el servidor y guarda una respuesta anónima. Responde `201` si se guardó, `400` con la lista de errores si algún dato no es válido, `409` si los kg enviados no coinciden con los que calcula el servidor y `429` si se superan 10 envíos por minuto. |
| GET    | `/api/estadisticas` | Promedios anónimos de las respuestas, con filtros opcionales `carrera` y `semestre`. Responde `400` si un filtro no es válido. |

Si la base de datos no responde, las rutas que la usan devuelven `503` con un
mensaje en español.

### Cuerpo de `POST /api/respuestas`

```json
{
  "carrera": "Ingeniería en Sistemas Computacionales",
  "semestre": 5,
  "kg": { "transporte": 240, "energia": 366.03, "alimentacion": 1952.6, "consumo": 369.5 },
  "total_kg": 2928.13,
  "detalle": { "medio": "camion_urbano", "distanciaKm": 7.5, "diasSemana": 5, "...": "resto de respuestas" }
}
```

La validación (`backend/src/validacion.js`) revisa tipos, rangos y opciones
permitidas, rechaza campos que no estén en la lista y comprueba que
`total_kg` sea la suma de las categorías. Sus reglas deben coincidir con las
del cuestionario (`frontend/src/datos/preguntas.js`).

Después, el servidor recalcula los kg a partir de `detalle` con los factores de
la base (`backend/src/calculo.js`). Si alguna categoría difiere en más de
0.05 kg de lo que mandó el navegador, responde `409`; si coincide, guarda los
valores calculados por el servidor junto con la versión del método de cálculo
(`version_calculo`). Las fórmulas y supuestos de
`backend/src/calculo.js` deben coincidir con `frontend/src/logica/calculo.js` y
`frontend/src/datos/supuestos.js`.

Prueba rápida desde la terminal:

```bash
curl -i -X POST http://localhost:8080/api/respuestas -H 'Content-Type: application/json' -d '{"carrera":"Medicina"}'
```

Ver las respuestas guardadas:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT id, carrera, semestre, fecha, total_kg FROM respuestas"'
```

### `GET /api/estadisticas`

Filtros opcionales en la URL (vacíos o ausentes = todos):

| Parámetro | Valores |
|---|---|
| `carrera` | Una de las 10 carreras del ITO, escrita igual que en la lista. |
| `semestre` | Un entero del 1 al 12. |

Ejemplo: `/api/estadisticas?carrera=Ingeniería%20Civil&semestre=5`

```json
{
  "filtros": { "carrera": null, "semestre": 5 },
  "minimo": 5,
  "respuestas": 23,
  "suficientes": true,
  "promedioTotal": 2140.3,
  "promedioPorCategoria": { "transporte": 610.2, "energia": 480.1, "alimentacion": 820.0, "consumo": 230.0 },
  "promedioPorCarrera": [
    { "carrera": "Ingeniería Civil", "respuestas": 8, "suficientes": true, "promedioTotal": 2301.5 },
    { "carrera": "Ingeniería Química", "respuestas": 2, "suficientes": false, "promedioTotal": null }
  ]
}
```

- `respuestas`, `promedioTotal` y `promedioPorCategoria` corresponden al grupo
  filtrado (carrera y semestre).
- `promedioPorCarrera` lista las 10 carreras y **solo respeta el filtro de
  semestre**, para poder comparar todas las carreras; la pantalla resalta la
  carrera elegida. Van primero las que tienen promedio, de mayor a menor.
- Solo cuentan las respuestas calculadas con la **versión vigente** del método
  (ver [Versión del método de cálculo](#versión-del-método-de-cálculo)); las
  de versiones anteriores no entran en ningún promedio ni conteo.
- Las consultas son parametrizadas (`$1`, `$2`): los filtros nunca se pegan en
  el texto SQL.

**Regla del anonimato.** Si el grupo filtrado tiene menos de 5 respuestas, no
se devuelve ningún promedio: `suficientes` es `false`, los promedios son `null`
y se agrega un `mensaje`. El número de respuestas sí se devuelve (no es un
promedio y sirve para saber cuántas faltan). Cada carrera de
`promedioPorCarrera` sigue la misma regla.

**Limitación conocida (aceptada por el equipo).** Alguien podría intentar
deducir un grupo oculto **restando** promedios visibles; por ejemplo, el
promedio general por el total de respuestas, menos lo de las carreras
visibles, da la suma de las carreras ocultas. Si solo hay una respuesta
oculta, quedaría expuesta. Se aceptó este riesgo porque los datos son de poca
sensibilidad (kg de CO₂e por categoría, sin datos personales).

## Recomendaciones

Se muestran 3 recomendaciones de la categoría que más pesa. El catálogo está
en `frontend/src/datos/recomendaciones.js`: cada recomendación tiene una
condición basada en las respuestas (por ejemplo, "solo si llega en auto" o
"solo si vive a 3 km o menos") y un texto que usa los datos de la persona.
`frontend/src/logica/recomendaciones.js` elige las que cumplen su condición,
ordenadas por la actividad con más kg. Las distancias de referencia para
caminar (3 km) y bici (8 km) están en `frontend/src/datos/supuestos.js`.

Las recomendaciones no muestran cifras de ahorro: eso lo hace el simulador.

## Simulador de escenarios

Pestaña **Simulador** de resultados. Controles de hábitos (los deslizadores van
de 0 al valor actual de la persona):

| Categoría | Controles |
|---|---|
| Transporte | Días a pie o en bici; medio para los demás días |
| Energía | kWh del recibo de luz; kilos de gas al mes (si usa gas) |
| Alimentación | Frecuencia de res, cerdo y pollo (su ahorro se muestra junto, ya descontando las comidas de plantas que las reemplazan); frecuencia de huevo; frecuencia de lácteos |
| Consumo | Horas de dispositivos con internet; cada cuánto cambia de celular; prendas al año |

- Se calcula **solo en el navegador**: arma una copia de las respuestas con
  los cambios y la pasa por el mismo `calcularHuella()` de los resultados. No
  hay fórmulas propias ni se hace ninguna petición a la API.
- Las respuestas reales no cambian: el envío anónimo siempre manda el
  resultado real, nunca el simulado.
- Muestra la nueva huella, el ahorro total en kg y en %, y el ahorro de cada
  control. Los controles que corresponden a las recomendaciones de la persona
  aparecen primero, marcados con "Recomendado para ti".
- Los controles están en `frontend/src/datos/simulador.js` y el cálculo en
  `frontend/src/logica/simulador.js`.

## Comparación con México y el mundo

En la pestaña **Comparaciones** (y al final de Estadísticas) se compara la
huella con las emisiones por persona de otros países. Las cifras están en
`frontend/src/datos/referencias.js`, cada una con su fuente y año:

| Referencia | t CO₂e por persona al año | Fuente |
|---|---|---|
| México | 5.83 (2022) | INECC, *Informe del Inventario Nacional de Emisiones de Gases y Compuestos de Efecto Invernadero 1990-2022* (2025) |
| Estados Unidos | 17.53 (2025) | Comisión Europea (JRC), EDGAR: *GHG emissions of all world countries – 2026 Report* |
| Unión Europea | 7.06 (2025) | EDGAR 2026 |
| Promedio mundial | 6.62 (2025) | EDGAR 2026 |
| Brasil | 5.93 (2025) | EDGAR 2026 |

- Las dos fuentes miden lo mismo: todos los gases de efecto invernadero con
  los potenciales del Quinto Informe del IPCC (AR5) y **sin** uso de suelo ni
  bosques. El IPCC usó datos de EDGAR en su Sexto Informe.
- Para México se usa la cifra oficial del INECC; EDGAR estima 5.08 t para
  2025 (la diferencia viene de métodos distintos).
- **Advertencia de método (se muestra en pantalla):** las cifras de cada país
  incluyen todas sus emisiones (industria, electricidad, agricultura,
  residuos...) divididas entre sus habitantes; la calculadora solo cuenta
  cuatro categorías de la vida diaria. Por eso la comparación sirve como
  referencia de escala, no como comparación exacta.
- No depende de la API: se ve aunque el servidor no responda.

## Qué ve el usuario si la API no responde

| Situación | Lo que se muestra |
|---|---|
| La API o la base no responden al abrir la página | El pie dice "Sin conexión con el servidor". Se puede contestar el cuestionario igual. |
| Al terminar el cuestionario | Se vuelve a intentar cargar los factores automáticamente (por si el servidor ya volvió). Si sigue sin responder: "No pudimos calcular tu resultado. El servidor no está disponible en este momento…" con botón **Reintentar**. Las respuestas no se pierden. |
| No hay conexión a internet | "No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo." con **Reintentar**. |
| Falla al enviar el resultado | "No pudimos guardar tu resultado. Inténtalo de nuevo en unos minutos." con **Reintentar**. Con demasiados envíos (429), un aviso neutral y el botón se reactiva en un minuto. |
| Los factores cambiaron mientras contestaba (409) | "Los factores de emisión se actualizaron mientras contestabas. Recarga la página…", sin botón. Al recargar se conservan las respuestas y el resultado se recalcula con los factores nuevos. |
| Estadísticas o comparación con el Tec | Un aviso con **Reintentar**; el resto de la pantalla sigue funcionando. |
| Comparación con países y simulador | Siguen funcionando: no usan la API. |

Si Nginx no puede conectar con la API responde `502` o `504` con una página
HTML; el frontend lo detecta y muestra los mensajes de arriba en lugar del
código técnico.

## Factores de emisión

Están en `db/init/02_factores.sql`. Solo los que tienen fuente oficial
verificable llevan `fuente` y `anio`; los demás tienen un valor provisional y
`fuente` vacía, y la aplicación los marca como provisionales. Los supuestos de
cálculo que no son factores (por ejemplo, 32 semanas de clase al año) están en
`frontend/src/datos/supuestos.js`.

Después de modificar un factor en el SQL, reinicia la base desde cero
(`docker compose down -v` y `docker compose up --build`).

Si en cambio corriges un factor directamente en la base (con un `UPDATE` a
`factores_emision`), las respuestas ya guardadas conservan los kg calculados
con el valor anterior. Para recalcularlas con los factores actuales:

```bash
docker compose run --rm recalcular
```

Usa el mismo cálculo de la API, lo hace todo en una transacción (o se
actualizan todas o ninguna) y no toca las respuestas ficticias ni las de
versiones anteriores del método. Al terminar dice cuántas respuestas revisó y
cuántas cambiaron.

### Cómo se calcula la alimentación

Modelo de sustitución (`frontend/src/logica/calculo.js`, igual en
`backend/src/calculo.js`):

```
Comidas con carne:   D = res + cerdo + pollo          (porciones por semana)
Comidas de plantas:  P = máx(0, 14 − D)

Alimentación anual = 52 × (res·F_res + cerdo·F_cerdo + pollo·F_pollo + P·F_plantas)
                   + 52 × (huevo·F_huevo + lácteos·F_lácteos)
                   + base anual del resto de la dieta
```

- Se cuentan **14 comidas principales** a la semana (comida y cena). Las que
  llevan res, cerdo o pollo usan el factor de esa carne; las demás se cuentan
  como comidas a base de plantas. Por eso comer menos carne **siempre** baja
  la huella: cada comida que deja de llevar carne pasa a contarse como comida
  de plantas, que emite menos que cualquier carne.
- Si la carne declarada pasa de 14 comidas, se cuenta tal como se declaró y
  no queda ninguna comida de plantas (no se recorta nada; un ajuste
  proporcional haría que bajar el pollo subiera la huella).
- El huevo y los lácteos se suman aparte porque acompañan a las comidas en
  lugar de reemplazarlas.
- La base anual (`base_dieta_anual`) cubre lo que el cuestionario no pregunta:
  tortilla y cereales, bebidas, dulces, fruta y alimentos procesados. Es la
  misma para todas las personas.
- Los factores de alimentación son provisionales; en `db/init/02_factores.sql`
  está de dónde sale cada valor nuevo para que el equipo lo verifique.

## Versión del método de cálculo

Cada respuesta guardada lleva la columna `version_calculo`: con qué versión del
método se calcularon sus kg. La versión vigente es `VERSION_CALCULO` en
`backend/src/calculo.js`.

| Versión | Qué cambió |
|---|---|
| 1 | Método original: alimentación = res + pollo + lácteos + comidas de plantas (sumadas aparte). |
| 2 | Alimentación con modelo de sustitución, preguntas de cerdo y huevo, base anual de la dieta; se quitó la pregunta de comidas a base de plantas. |

- Las **estadísticas solo promedian la versión vigente**. Las respuestas de
  versiones anteriores se conservan en la base como historial, pero sus kg no
  son comparables con los actuales.
- `recalcular` solo procesa la versión vigente: las respuestas de la versión 1
  no tienen cerdo ni huevo, y recalcularlas obligaría a inventar respuestas.
- Si en el futuro cambian las fórmulas o las preguntas, se sube
  `VERSION_CALCULO`. Si solo cambia el valor de un factor, no hace falta: basta
  con `recalcular`.

## Migraciones

Los scripts de `db/init/` solo se ejecutan cuando la base es nueva. Para
actualizar una base que **ya tiene datos** sin borrarlos, se usan los scripts
de `db/migraciones/`. Cada uno se ejecuta **una vez**, en una transacción, y
se puede repetir sin efecto extra.

Para pasar al método de cálculo versión 2 (en este orden):

```bash
docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/migraciones/001_alimentacion_v2.sql
```

```bash
docker compose up --build -d
```

La migración agrega la columna `version_calculo` (las respuestas existentes
quedan con 1) y los factores de cerdo, huevo y base anual. No borra ninguna
respuesta ni cambia ningún kg guardado. Al terminar muestra cuántas respuestas
hay de cada versión. Una base creada desde cero (`docker compose down -v`) no
la necesita.
