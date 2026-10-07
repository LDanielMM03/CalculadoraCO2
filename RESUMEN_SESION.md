# Resumen de sesión: Huella de Carbono Estudiantil

Contexto para continuar en una sesión nueva. Actualizado al cierre de la
**sesión 2** (6 de octubre de 2026). El README tiene la documentación completa
de rutas, pantallas y comandos; aquí van el estado, las decisiones y lo que no
está en el código.

## 1. Proyecto y reglas de trabajo

Prototipo para la materia de **Desarrollo Sustentable** (Ingeniería en Sistemas
Computacionales, Instituto Tecnológico de Oaxaca). App web que calcula la huella
de carbono anual de un estudiante, muestra de dónde vienen sus emisiones, da
recomendaciones, la compara con el Tec y con otros países, simula cambios de
hábitos y guarda respuestas anónimas para estadísticas grupales.

Reglas del documento (siguen vigentes):

- Todo en español: texto visible, comentarios del código y documentación.
- **Antes de escribir código, presentar el plan y esperar confirmación.** Al
  terminar cada etapa: detenerse, resumir y decir cómo probarlo.
- No modificar lo que ya funciona salvo que sea necesario; si lo es, explicar
  qué y por qué **antes** de hacerlo.
- No agregar funciones fuera del documento sin proponerlas antes.
- Mantener el estilo visual existente en pantallas nuevas.
- Consultas parametrizadas en todas las operaciones con la base.
- Factores de emisión solo de SEMARNAT, INECC o IPCC (para referencias de
  países se aceptó además EDGAR, ver sección 9).
- Credenciales solo en `.env` (ignorado por git). Al repositorio va `.env.example`.
- Código claro y comentado: el equipo lo explicará en una exposición.
- Tres contenedores (web, api, db); solo `web` expone puerto.

Cambios aprobados sobre el documento original:

- Frontend con **React + Vite + Tailwind**; seguir las skills de diseño
  `impeccable`, `design-taste-frontend` y `emil-design-eng`.
- Factores sin fuente verificada: valor provisional y `fuente` vacía (NULL).

## 2. Estado: etapas

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Docker Compose, tablas SQL, `/api/salud`, página inicial | Terminada (sesión 1) |
| 2 | Factores, `/api/factores`, cuestionario, cálculo, resultados | Terminada (sesión 1) |
| 3 | `POST /api/respuestas` con validación y límite de envíos | Terminada (sesión 1) |
| Extra | Recomendaciones personalizadas | Terminada (sesión 1) |
| 4 | `GET /api/estadisticas`, pantalla de Estadísticas, comparación con el promedio del Tec | Terminada (sesión 2) |
| Extra | Comparación con México y otros países (pedido del usuario) | Terminada (sesión 2) |
| 5 | Simulador de escenarios | Terminada (sesión 2) |
| Extra | Resultados divididos en 4 pestañas (pedido del usuario) | Terminada (sesión 2) |
| 6 | Datos ficticios, revisión de errores, README, revisión de diseño | Terminada (sesión 2) |

Fuera de alcance (no se han hecho): despliegue en servidor, cuentas de usuario,
exportación de datos.

**Git:** todo lo de la sesión 2 está **sin commit** (el último commit es
`713cb6b` "Primer commit"). El usuario hace los commits y el push.

## 3. Arquitectura

| Servicio | Imagen | Notas |
|---|---|---|
| `db` | `postgres:18.6-alpine` | Volumen `datos_pg` en `/var/lib/postgresql`. `db/init/` solo corre con el volumen vacío. `TZ=America/Mexico_City`. |
| `api` | `node:24.21-alpine` | Express 5, `pg`, `express-rate-limit`. Puerto interno 3000. `trust proxy = 1`. |
| `web` | `nginx:1.30-alpine` | Compila con Vite y sirve `dist/`. Proxy `/api/` a `api:3000`. Único puerto: `${PUERTO_WEB:-8080}`. |

Privacidad en Nginx: log sin IP ni navegador, `error_log crit`,
`X-Forwarded-For $remote_addr` (reemplaza), `client_max_body_size 16k`.

### Archivos nuevos de la sesión 2

```
backend/src/routes/estadisticas.js     # GET /api/estadisticas
db/ejemplos/respuestas_ficticias.sql   # 95 respuestas FICTICIAS (a mano)
db/ejemplos/borrar_ficticias.sql       # borra solo las ficticias
frontend/src/
├── hooks/useEstadisticas.js           # pide promedios, cancela peticiones viejas
├── datos/referencias.js               # emisiones por persona de países, con fuente
├── datos/simulador.js                 # controles del simulador
├── logica/comparacion.js              # tú contra el promedio (puro)
├── logica/simulador.js                # aplicar cambios y comparar escenarios (puro)
└── componentes/
    ├── Estadisticas.jsx, PromedioPorCarrera.jsx
    ├── ComparacionPromedio.jsx, ComparacionPaises.jsx
    ├── Simulador.jsx, campos/Deslizador.jsx
    ├── Pestanas.jsx                    # pestañas accesibles (WAI-ARIA)
    └── Barra.jsx                       # barra proporcional compartida
```

Modificados: `server.js` (ruta), `validacion.js` (exporta `CARRERAS`), `App.jsx`
(vista estadísticas, vista previa, pestaña recordada, reintento de factores),
`api.js` (`obtenerEstadisticas`, errores con código), `Encabezado.jsx` (botón
Estadísticas, anillo de foco), `Resultados.jsx` (pestañas), `index.css`
(secciones 5 deslizador y 6 pestañas), `README.md`.

## 4. Modelo de datos

Sin cambios en tablas. `respuestas`: `carrera` (CHECK con 10 carreras), `semestre`
(1-12), `fecha` (DATE), kg por categoría, `total_kg`, `detalle` (JSONB). Índice en
`(carrera, semestre)`. Las filas ficticias llevan `{"ficticio": true}` en `detalle`.

Las carreras deben coincidir en 3 lugares: `01_tablas.sql`,
`backend/src/validacion.js` (también la usa `estadisticas.js`) y
`frontend/src/datos/carreras.js`.

## 5. API

| Método | Ruta | Comportamiento |
|---|---|---|
| GET | `/api/salud` | `200` ok o `503`. |
| GET | `/api/factores` | `{ factores }`, `provisional: true` si no hay fuente. |
| POST | `/api/respuestas` | `201`, `400` con errores, `429` (10/min por IP), `503`. |
| GET | `/api/estadisticas` | Filtros opcionales `carrera` y `semestre`; `400` si son inválidos; `503` si falla la base; `Cache-Control: no-store`. |

`/api/estadisticas`: devuelve `respuestas`, `promedioTotal`,
`promedioPorCategoria` y `promedioPorCarrera` (las 10 carreras; **solo respeta
el filtro de semestre**, la pantalla resalta la carrera elegida). Grupo con
menos de 5 respuestas → `suficientes: false`, promedios `null`, sí se devuelve el
conteo. Cada carrera sigue la misma regla.

**Limitación aceptada por el usuario:** se podrían deducir grupos ocultos
restando promedios; está documentada en el README y en el código.

## 6. Cuestionario y cálculo

Sin cambios. 5 pasos, 15 preguntas, fórmula `actividad × factor`, supuestos en
`frontend/src/datos/supuestos.js` (32 semanas de clase, etc.).

## 7. Pantallas

- **Barra superior:** nombre (vuelve al inicio y reinicia) y botón
  **Estadísticas** (solo ícono en celular). Abre estadísticas desde cualquier
  pantalla; "Volver" regresa sin perder respuestas.
- **Resultados:** arriba el total; **4 pestañas** (decisión del usuario):
  - *Tu huella*: tapete (se teje), lo que más pesa + 3 recomendaciones, gráfica.
  - *Comparaciones*: título "Tu huella es X% mayor/menor que el promedio del
    Tec", barras Tú/Promedio, 4 categorías en dos columnas, botón a
    estadísticas; luego "Tú frente a México y el mundo".
  - *Simulador*: ver sección 8.
  - *Cómo se calculó*: fórmula, aviso de provisionales y factores con fuente.
  - Debajo de todas: envío anónimo y "Revisar respuestas" / "Empezar de nuevo".
  - Barra de pestañas fija al bajar; flechas, Inicio y Fin; la pestaña se
    recuerda al ir a estadísticas (se reinicia con "Empezar de nuevo"). Los
    paneles ocultos no se desmontan (el simulador conserva sus cambios).
- **Estadísticas** (sin pestañas, decisión del usuario): filtros, promedio
  grande, tapete por categoría, barras por carrera con una línea del promedio
  (solo sin filtro de carrera), carreras sin datos aparte, comparación con países.

## 8. Simulador (decisiones del usuario)

- Controles: días a pie/bici, medio de los demás días, kWh, gas (si usa),
  res, lácteos, horas de internet, cambio de celular, prendas.
- Deslizadores de **0 al valor actual**. Botones con todas las opciones.
- Controles ligados a las 3 recomendaciones: primero y con insignia
  "Recomendado para ti" (así cada recomendación tiene su cifra de ahorro).
- Calcula con una copia de las respuestas y `calcularHuella()`; no hace
  peticiones; el envío manda siempre el resultado real.
- Resumen: frase con la huella simulada, ahorro en kg y %, dos tiras de franjas
  por categoría (Hoy / Con los cambios). En celular, barra fija abajo.

## 9. Fuentes de las referencias de países

En `frontend/src/datos/referencias.js` (t CO₂e por persona al año, todos los GEI,
PCG AR5, sin uso de suelo):

| Referencia | Valor | Fuente |
|---|---|---|
| México | 5.83 (2022) | INECC/SEMARNAT, Informe del INEGYCEI 1990-2022 (2025), sección 2.1 |
| Estados Unidos | 17.533 (2025) | EDGAR, *GHG emissions of all world countries – 2026 Report* (JRC) |
| Unión Europea | 7.056 (2025) | EDGAR 2026 |
| Promedio mundial | 6.616 (2025) | EDGAR 2026 |
| Brasil | 5.929 (2025) | EDGAR 2026 |

El usuario aceptó EDGAR (el IPCC usó sus datos en el AR6) y pidió quitar China
e India. Siempre se muestra la advertencia: las cifras de países incluyen todos
los sectores; la calculadora solo 4 categorías.

Factores de emisión: sin cambios respecto a la sesión 1 (electricidad 0.444 y
gas LP 2.992505 con fuente; el resto provisionales con `fuente` vacía).

## 10. Manejo de errores (Etapa 6)

- `api.js`: toda falla lleva `estado` (0 = sin conexión).
- Resultados: mensajes en español según el caso y **reintento automático** de
  factores al terminar el cuestionario.
- Estadísticas, comparación con el Tec y envío: aviso + "Reintentar".
- Comparación con países y simulador funcionan sin API.
- Tabla completa en el README ("Qué ve el usuario si la API no responde").

## 11. Datos y pruebas

- **Base real del usuario:** 2 respuestas reales + 95 ficticias (marcadas) que
  se cargaron para probar; el usuario dijo que las borraría
  (`db/ejemplos/borrar_ficticias.sql`).
- **Copia de prueba aislada** (no toca la base real):
  `PUERTO_WEB=8090 docker compose -p huella-prueba up --build -d`, cargar
  `db/ejemplos/respuestas_ficticias.sql` y al final
  `docker compose -p huella-prueba down -v`.
- Revisión visual: Brave headless controlado por CDP (el panel del navegador de
  la app pausa las animaciones cuando está oculto). Capturas en
  `.impeccable/review/sesion2/` (solo local).
- La compilación muestra un **aviso** (no error): el paquete principal mide
  ~500 kB. Se podría cargar la pantalla de Estadísticas de forma diferida.

## 12. Diseño

- Dirección "Telar de Teotitlán" (modo Operate), detalles en `DESIGN.md`
  (solo local, igual que `PRODUCT.md` y `.impeccable/`).
- Convenciones nuevas: "Tú" = `franja-1`, referencia/promedio = `franja-3`;
  pestaña elegida con línea `primario` (nunca `activo`); deslizador nativo con
  tokens; insignia "Recomendado para ti" con borde, sin fondo `seleccion`.
- La revisión final de diseño (agente `impeccable-finish-reviewer`) pidió 8
  correcciones; se aplicaron 7 (la 8 era verificar la cita de EDGAR, que sí
  existe).

## 13. Commits y comandos

- Commits: mensaje corto, sin descripción y **sin firma ni coautoría de Claude**.
- Push lo hace el usuario (token de GitHub). Repositorio:
  `https://github.com/LDanielMM03/CalculadoraCO2.git`, rama `main`.

```bash
docker compose up --build                 # levantar
docker compose down                       # detener (conserva datos)
docker compose down -v                    # borrar datos y reiniciar la base
curl http://localhost:8080/api/estadisticas
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/respuestas_ficticias.sql
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/ejemplos/borrar_ficticias.sql
```

Recordatorio: empezar cualquier cambio presentando el plan y esperando confirmación.
