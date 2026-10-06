# Huella de Carbono Estudiantil

Prototipo para la materia de **Desarrollo Sustentable** (Ingeniería en Sistemas
Computacionales, Instituto Tecnológico de Oaxaca). Aplicación web que calcula
la huella de carbono anual de un estudiante, muestra de dónde provienen sus
emisiones y da recomendaciones de reducción. Las respuestas se guardan de forma
**anónima**.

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
| `motion` | Transiciones entre pasos y el "tejido" del tapete en resultados. |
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

1. Crea tu archivo de variables de entorno a partir del ejemplo y cambia la
   contraseña:

   ```bash
   cp .env.example .env
   ```

2. Construye y levanta los tres servicios:

   ```bash
   docker compose up --build
   ```

   Agrega `-d` para que corra en segundo plano: `docker compose up --build -d`.

3. Abre en el navegador: <http://localhost:8080>
   (o el puerto que hayas puesto en `PUERTO_WEB`).

La página de inicio muestra el **estado del sistema**: si la API y la base de
datos están conectadas, ambos indicadores aparecen en verde.

## Cómo probarlo

```bash
# Estado de los contenedores (los tres deben aparecer como "healthy" o "running")
docker compose ps

# Probar la API a través de Nginx
curl http://localhost:8080/api/salud
# Respuesta esperada: {"estado":"ok","api":"funcionando","baseDatos":"conectada"}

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
│       ├── componentes/   # Inicio, Cuestionario, Resultados, Tapete, Gráfica...
│       ├── datos/         # Preguntas, carreras, supuestos y recomendaciones
│       ├── logica/        # Motor de cálculo (actividad x factor)
│       └── api.js         # Llamadas a /api
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js      # Punto de entrada de la API
│       ├── db.js          # Pool de conexiones y consultas parametrizadas
│       └── routes/        # Un archivo por grupo de rutas (salud, factores)
└── db/
    └── init/              # 01_tablas.sql y 02_factores.sql
```

## Privacidad

- No se guarda nombre, número de control, correo ni dirección IP.
- La fecha de cada respuesta se guarda solo como día (sin hora).
- Nginx registra las peticiones **sin** la IP ni el navegador del visitante.
- Para el límite de envíos, la API conoce la IP solo en memoria durante un
  minuto; nunca se guarda en la base ni en los registros.
- El estudiante decide si envía su resultado (botón "Enviar de forma anónima").
- Las credenciales viven solo en `.env`, que está excluido del repositorio.

## API

| Método | Ruta          | Descripción                                   |
|--------|---------------|-----------------------------------------------|
| GET    | `/api/salud`  | Verifica que la API y la base respondan.      |
| GET    | `/api/factores` | Devuelve los factores de emisión. `provisional: true` indica que el factor aún no tiene fuente oficial verificada (`fuente` vacía). |
| POST   | `/api/respuestas` | Valida y guarda una respuesta anónima. Responde `201` si se guardó, `400` con la lista de errores si algún dato no es válido y `429` si se superan 10 envíos por minuto. |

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

Prueba rápida desde la terminal:

```bash
curl -i -X POST http://localhost:8080/api/respuestas -H 'Content-Type: application/json' -d '{"carrera":"Medicina"}'
```

Ver las respuestas guardadas:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT id, carrera, semestre, fecha, total_kg FROM respuestas"'
```

## Recomendaciones

Se muestran 3 recomendaciones de la categoría que más pesa. El catálogo está
en `frontend/src/datos/recomendaciones.js`: cada recomendación tiene una
condición basada en las respuestas (por ejemplo, "solo si llega en auto" o
"solo si vive a 3 km o menos") y un texto que usa los datos de la persona.
`frontend/src/logica/recomendaciones.js` elige las que cumplen su condición,
ordenadas por la actividad con más kg. Las distancias de referencia para
caminar (3 km) y bici (8 km) están en `frontend/src/datos/supuestos.js`.

## Factores de emisión

Están en `db/init/02_factores.sql`. Solo los que tienen fuente oficial
verificable llevan `fuente` y `anio`; los demás tienen un valor provisional y
`fuente` vacía, y la aplicación los marca como provisionales. Los supuestos de
cálculo que no son factores (por ejemplo, 32 semanas de clase al año) están en
`frontend/src/datos/supuestos.js`.

Después de modificar un factor en el SQL, reinicia la base desde cero
(`docker compose down -v` y `docker compose up --build`).
