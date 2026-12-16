# Arcakane Zone

Sistema de gestión para una tienda de videojuegos. El repositorio está organizado como un **monorepo** con dos aplicaciones independientes y un stack de infraestructura reproducible con Docker Compose.

| Carpeta / archivo | Contenido |
|---|---|
| [`backend/`](backend/README.md) | Aplicación Django 5.2 (modelo de datos, reglas de negocio, autenticación, admin y API/HTML) |
| [`frontend/`](frontend/README.md) | Aplicación Vite + React + TypeScript + Tailwind CSS |
| [`compose.yaml`](compose.yaml) | Stack de desarrollo: PostgreSQL, backend, frontend y pgAdmin |
| [`compose.prod.yaml`](compose.prod.yaml) | Override de producción (Gunicorn + Nginx) |
| [`.env.example`](.env.example) | Plantilla única de variables de entorno para todo el stack |
| [`render.yaml`](render.yaml) | Blueprint de despliegue del backend en Render |
| [`docs/api/API.md`](docs/api/API.md) | Contrato de la API REST versionada (`/api/v1/`) |
| [`docs/api/openapi.yaml`](docs/api/openapi.yaml) | Esquema OpenAPI versionado; acceso y colección `.http` en [`docs/api/http/`](docs/api/http/README.md) |

> **Nota sobre el frontend:** el issue AZ-S1-22 menciona Next.js, pero el repositorio ya contiene un frontend inicializado con **Vite + React + TypeScript** (issue AZ-S2-01). El stack Docker se construyó sobre el frontend real y es agnóstico al framework: si más adelante se migra a Next.js, solo cambia el `Dockerfile` de `frontend/`.

## Inicio rápido con Docker

### Requisitos

- Docker Engine 24 o superior.
- Docker Compose v2 (`docker compose`, no `docker-compose`).
- Puertos libres en el host: `8000` (backend), `5173` (frontend), `5432` (PostgreSQL) y `5050` (pgAdmin). Todos se pueden cambiar en `.env`.

### 1. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` y reemplaza todos los valores `replace-with-...`. Como mínimo:

```dotenv
DJANGO_SECRET_KEY=<genera una clave con: openssl rand -hex 32>
POSTGRES_PASSWORD=<contraseña fuerte>
PGADMIN_DEFAULT_PASSWORD=<contraseña fuerte>
```

El archivo `.env` está excluido de Git. Nunca versiones credenciales reales.

### 2. Construir y levantar

```bash
docker compose up -d --build
```

El backend espera a que PostgreSQL esté saludable, aplica migraciones, recolecta estáticos y arranca. El frontend espera a que el backend esté saludable.

### 3. Verificar

```bash
docker compose ps
curl -I http://localhost:8000/
curl -I http://localhost:5173/
curl -I http://localhost:5173/api/v1/catalogo/videojuegos/
```

Todos los servicios deben aparecer como `healthy`. Si alguno queda en `starting`, revisa los logs:

```bash
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
docker compose logs -f pgadmin
```

### 4. Accesos

| Servicio | URL | Notas |
|---|---|---|
| Frontend | <http://localhost:5173> | Vite dev server; en producción, Nginx |
| Backend / admin | <http://localhost:8000/> | Django; admin en `/admin/` |
| API a través del frontend | <http://localhost:5173/api/v1/> | Vite/Nginx reenvía `/api/*` a `backend:8000` conservando el prefijo |
| API directa | <http://localhost:8000/api/v1/> | Raíz navegable de la API REST |
| pgAdmin | <http://localhost:5050> | Usuario y contraseña de `.env` |
| PostgreSQL | `localhost:5432` | Solo para clientes externos; los contenedores usan `db:5432` |

En Docker de desarrollo, la migración y el arranque preparan la cuenta
`admin 01` con contraseña `password 1234`. Entra desde `/#/admin/login`.
Si la cuenta ya existe, el arranque conserva su contraseña. El override de
producción deshabilita el alta automática. Para crear un superusuario propio:

```bash
docker compose exec backend python manage.py createsuperuser
```

En desarrollo, Compose carga 10 clientes de demostración y 30 compras
confirmadas mediante el mismo flujo de checkout de la tienda. Las ventas
aparecen en el panel administrativo y descuentan inventario. Volver a arrancar
con el mismo volumen conserva las compras existentes. El perfil de producción
deshabilita la carga y `SEED_VENTAS_DEMO=false` la desactiva en desarrollo.

Para preparar el cliente local `carlos` con dos pedidos confirmados, ejecuta
`docker compose exec backend python manage.py asegurar_cliente_carlos` e introduce
la contraseña cuando el comando la solicite. La cuenta y sus pedidos quedan en
la base de datos del entorno local.

El checkout envía dentro de Colombia. La migración carga los departamentos,
Bogotá D. C. y los municipios a partir del [catálogo DIVIPOLA del DANE](https://www.datos.gov.co/d/gdxc-w37w).
El formulario de tarjeta usa la pasarela simulada. Puedes ingresar un número
Visa o Mastercard que pase la validación de formato y dígito de control, una
fecha vigente y un CVV de tres dígitos. El servidor recibe únicamente la marca.

Para cargar datos de ejemplo del catálogo:

```bash
docker compose exec backend python manage.py seed_catalogo
```

El seed siembra **140 videojuegos reales**: 20 por cada una de las seis
categorías base y 20 títulos adicionales para categorías creadas aparte. Cada
juego lleva título, desarrollador, fecha, descripción, precio, stock y portada
verdaderos (fuente: Steam y Wikipedia ES), guardados en
`backend/catalogo/datos/catalogo_real.json`. El entrypoint siembra
automáticamente una base de datos vacía, aunque `SEED_CATALOGO=false`.
Al terminar imprime el total y la distribución. Es idempotente: puede
repetirse sin duplicados. Para reiniciar los datos semilla, ejecuta
`manage.py flush --noinput`, luego `manage.py migrate` y vuelve a sembrar;
los detalles están en [`backend/README.md`](backend/README.md).

### API REST

El backend expone una API JSON versionada en `/api/v1/` y conserva el sitio HTML
existente. El frontend la consume con rutas relativas bajo `/api/v1/...`; Vite en
desarrollo y Nginx en producción reenvían el prefijo completo al backend.

```bash
# Raíz navegable
curl -s http://localhost:5173/api/v1/

# Catálogo público
curl -s "http://localhost:5173/api/v1/catalogo/videojuegos/?q=zelda"

# API login returns an expiring token
curl -s -X POST http://localhost:5173/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"cliente","password":"secreto"}'
```

- Respuestas: `{"success": true, "data": ...}`; errores:
  `{"success": false, "error": {"code", "message", "details"}}`.
- API authentication uses an expiring token in the `Authorization: Bearer <token>` header.
- El login/registro devuelve `token` y `expires_at`; usa
  `POST /api/v1/auth/token/refresh/` para rotar la clave y
  `POST /api/v1/auth/logout-all/` para cerrar todas las sesiones.
- Contrato completo: [`docs/api/API.md`](docs/api/API.md).
- `GET /api/v1/carrito/` revalida precios y disponibilidad: sincroniza el
  `precio_unitario` y devuelve `advertencias`. Los pagos externos estan
  deshabilitados; `POST /api/v1/carrito/confirmar/` completa la compra.
- El frontend consulta `/api/v1/health/` para mostrar el estado de la API.
- Ciclo de vida del pedido: `POST /api/v1/pedidos/{id}/transicion/` (solo
  administrador, `409 transicion_no_permitida` si sale de la matriz) y
  `GET /api/v1/pedidos/{id}/historial/`. Cancelar un pedido pagado repone stock
  y crea un intento `reembolsado` sin borrar la `Venta`; los correos opcionales
  se activan con `PEDIDOS_NOTIFICAR_CAMBIOS=True`.

#### Documentación OpenAPI

- **Swagger UI:** <http://localhost:8000/api/v1/docs/> (también a través de Vite
  en `http://localhost:5173/api/v1/docs/`). La interfaz usa el CDN de
  `swagger-ui-dist`, sin añadir dependencias al backend.
- **Esquema:** `GET /api/v1/schema/` devuelve YAML y `?format=json` devuelve JSON.
  Es público con `DEBUG=True`; con `DEBUG=False` exige administrador, y
  `API_DOCS_HABILITADA=False` lo cierra con `403` en cualquier entorno. Son
  herramientas, no endpoints nuevos: no aparecen en el YAML versionado.
- **Archivo versionado:** [`docs/api/openapi.yaml`](docs/api/openapi.yaml) describe
  las 92 operaciones de los 54 recursos con ejemplos, paginación, idempotencia y
  el sobre `{success, data, error}`. Se genera desde vistas y serializers; no se
  edita a mano.
- **Regenerar:** desde `backend/`, `python scripts/generar_openapi.py` reescribe el
  YAML (fuerza `settings_test`, no lee `.env` y falla si hay errores,
  advertencias o validación inválida). `python scripts/generar_openapi.py --check`
  solo comprueba que esté al día: es lo que ejecuta CI en
  `.github/workflows/backend.yml`.
- **Importar:** File → Import en Postman o Create → Import file en Insomnia,
  seleccionando `docs/api/openapi.yaml`; las colecciones no incluyen cuentas ni
  credenciales predeterminadas. Para rutas protegidas define una variable y
  envía `Authorization: Bearer {{token}}`. También hay peticiones
  listas para VS Code REST Client o IntelliJ HTTP Client en
  [`docs/api/http/`](docs/api/http/README.md), sin credenciales reales.

### Pasarela de pago

Los endpoints `POST /api/v1/pagos/` y `POST /api/v1/pagos/webhook/` estan
deshabilitados y responden `410 Gone` con `pago_no_disponible`. Para terminar
una compra usa `POST /api/v1/carrito/confirmar/`. La configuracion de pasarela
no habilita las rutas desactivadas. El contrato completo esta en
[`docs/api/API.md`](docs/api/API.md).

El acceso por rol (RBAC) se rige por `Rol.codigo` (`administrador`,
`gestor_inventario`, `soporte`, `cliente`), asignado con `UsuarioRol` o
`usuario.roles.add(rol)`. `administrador`, `is_staff` e `is_superuser` pasan
siempre; el catálogo es público en lectura y editable por administrador o
`gestor_inventario`, el inventario y sus reportes permiten a esos dos roles,
`soporte` gestiona los contactos y `cliente` solo lee los suyos. Una ruta
protegida sin sesión responde `401 no_autenticado` y con sesión sin rol
responde `403 permiso_denegado`. `gestor_inventario` y `soporte` los siembra la
migración de datos `cuentas/0008_roles_rbac.py` y `seed_catalogo`; la matriz
completa por método está en `docs/api/API.md` y su fuente única en
`backend/api/rbac.py`.

La administración de cuentas también está disponible por API para administradores:
`POST /api/v1/usuarios/` crea usuarios con rol, `PUT`/`PATCH` edita datos, roles e
`is_active`, y `POST /api/v1/usuarios/{id}/activar/|desactivar/` registra quién y
cuándo cambia el estado. `/api/v1/roles/` ofrece un CRUD limitado: no se eliminan
roles en uso. No se puede desactivar la propia cuenta, dejar sin administrador
activo ni asignar roles superiores al propio; los conflictos responden `409` y
los rechazos por permisos `403`, siempre con el sobre de error descrito arriba.
Cada cambio queda en `AuditoriaCuenta` y puede consultarse en
`GET /api/v1/usuarios/{id}/auditoria/` o en el admin de Django.

### Registrar PostgreSQL en pgAdmin

1. Abre <http://localhost:5050> e inicia sesión con `PGADMIN_DEFAULT_EMAIL` y `PGADMIN_DEFAULT_PASSWORD`.
2. Clic derecho en **Servers → Register → Server**.
3. En **General**, asigna un nombre (por ejemplo `Arcakane Zone`).
4. En **Connection**, usa:
   - Host: `db` (nombre del servicio Docker, no `localhost`).
   - Port: `POSTGRES_PORT` (por defecto `5432`).
   - Maintenance database: `POSTGRES_DB`.
   - Username: `POSTGRES_USER`.
   - Password: `POSTGRES_PASSWORD`.
5. Guarda y abre la base `POSTGRES_DB`.

También puedes conectarte por consola:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

## Servicios y red

```text
┌─────────────────────────────────────────────────────────────┐
│ Host                                                        │
│  :5173 → frontend      :8000 → backend                      │
│  :5432 → db            :5050 → pgadmin                      │
└─────────────────────────────────────────────────────────────┘
                    red interna: arkane_net
        ┌──────────────┬──────────────┬──────────────┐
        │   frontend   │   backend    │     db       │
        │  (Vite/Nginx)│  (Django)    │ (PostgreSQL) │
        └──────┬───────┴──────┬───────┴──────┬───────┘
               │ /api/*       │              │
               └─────────────►│──────────────┘
                              │
                        ┌─────┴──────┐
                        │  pgadmin   │
                        └────────────┘
```

- `frontend` usa el nombre de servicio `backend` para el proxy `/api/*`. No usa `localhost` del host.
- `backend` usa el nombre de servicio `db` para conectarse a PostgreSQL.
- `pgadmin` usa `db` como host al registrar el servidor.
- La red `arkane_net` es explícita y de tipo `bridge`.
- Los nombres de servicio (`db`, `backend`, `frontend`, `pgadmin`) son estables y resolubles por DNS interno.

## Variables de entorno

Toda la configuración está centralizada en el `.env` de la raíz. El Compose no contiene credenciales, hosts ni puertos sensibles quemados. Consulta [`.env.example`](.env.example) para la lista completa y comentada.

| Grupo | Variables principales |
|---|---|
| Proyecto | `COMPOSE_PROJECT_NAME`, `IMAGE_TAG`, `TZ`, `RESTART_POLICY`, `PROD_RESTART_POLICY` |
| Healthchecks | `HEALTHCHECK_INTERVAL`, `HEALTHCHECK_TIMEOUT`, `HEALTHCHECK_RETRIES`, `HEALTHCHECK_START_PERIOD`, `BACKEND_HEALTHCHECK_START_PERIOD`, `FRONTEND_HEALTHCHECK_START_PERIOD`, `PGADMIN_HEALTHCHECK_START_PERIOD` |
| Backend | `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `API_TOKEN_TTL_DAYS`, `CARRITO_MAX_CANTIDAD_POR_LINEA`, `SECURE_SSL_REDIRECT`, `USE_X_FORWARDED_HOST`, `SECURE_REFERRER_POLICY`, `SESSION_COOKIE_SAMESITE`, `SECURE_HSTS_PRELOAD`, `LOG_LEVEL`, `BACKEND_HOST`, `BACKEND_PORT`, `BACKEND_PUBLISHED_PORT`, `BACKEND_WORKERS`, `BACKEND_TIMEOUT`, `RUN_MIGRATIONS`, `COLLECTSTATIC`, `SEED_CATALOGO` |
| Merchandising | `MERCHANDISING_PERIODO_DIAS`, `MERCHANDISING_PESO_*`, `MERCHANDISING_MAX_*`, `MERCHANDISING_DESCUENTO_*`, `MERCHANDISING_PRECIO_MINIMO*`, `MERCHANDISING_FACTOR_POOL`, `MERCHANDISING_ROTACION_SEGUNDOS`, `MERCHANDISING_REGISTRAR_DECISIONES` |
| PostgreSQL | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_PUBLISHED_PORT` |
| pgAdmin | `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD`, `PGADMIN_PORT`, `PGADMIN_PUBLISHED_PORT`, `PGADMIN_MASTER_PASSWORD_REQUIRED` |
| Frontend | `FRONTEND_PORT`, `FRONTEND_PUBLISHED_PORT`, `VITE_API_BASE_URL` |
| Throttling / caché | `CACHE_TABLE`, `REDIS_URL`, `THROTTLE_NUM_PROXIES`, `THROTTLE_RATE_*`, `LOGIN_MAX_FAILED_ATTEMPTS`, `LOGIN_FAILURE_WINDOW_SECONDS`, `LOGIN_LOCKOUT_SECONDS` |
| Pasarela de pagos | `PAGOS_PROVEEDOR`, `PAGOS_SIMULADO_MODO`, `PAGOS_TASA_APROBACION`, `PAGOS_SIMULADO_SEMILLA`, `PAGOS_SIMULADO_DIFERIDO`, `PAGOS_WEBHOOK_SECRETO`, `PAGOS_WEBHOOK_TOLERANCIA_SEGUNDOS` |

Los contadores de la API usan una tabla de PostgreSQL (`django_cache`) creada
automáticamente por el entrypoint con `createcachetable`; para usar Redis
define `REDIS_URL` (requiere el paquete `redis`). Las respuestas `429` llevan
cabecera `Retry-After`; el contrato está en [`docs/api/API.md`](docs/api/API.md).

En producción los logs de la API son JSON en `stdout` (`LOG_LEVEL=INFO` por
defecto) e incluyen `X-Request-ID`, método, ruta, estado, duración, IP y usuario.
La clave se devuelve en cada respuesta y se registra también en los errores
`500`. `backend/build.sh` ejecuta `python manage.py check --deploy` antes de
desplegar; el workflow `.github/workflows/backend-ci.yml` ejecuta la suite,
lint, cobertura y los chequeos de despliegue descritos abajo.

Los valores de `.env.example` son ficticios y solo ilustran el formato. En producción usa secretos reales gestionados fuera del repositorio.

Las variables marcadas como obligatorias usan la sintaxis `${VAR:?mensaje}` de Compose: si falta alguna, `docker compose` falla antes de crear contenedores con un mensaje claro.

## Flujo de trabajo y CI

Flujo: abre un PR desde tu rama → CI en verde → revisión y aprobación de otro
integrante → fusión a `main`. `.github/workflows/backend-ci.yml` se dispara en
`push` a `main` y a las ramas `AZ-S3-FE-*`, y en `pull_request` hacia `main`.
Usa `permissions: contents: read`,
concurrencia que cancela ejecuciones obsoletas de la misma rama y
`timeout-minutes` por job. Usa Python **3.12.9** (el del `Dockerfile`;
`render.yaml` fija 3.12.0) y trabaja desde `backend/`.

| Job | Qué ejecuta |
|---|---|
| `tests` | `ruff check .` (sin `ruff format`), suite en SQLite con cobertura (`coverage.xml` y `htmlcov/` se suben como artefacto `cobertura-backend` aunque falle) y `makemigrations --check --dry-run`. |
| `tests-postgres` | Servicio `postgres:16` con healthcheck; `check --deploy --fail-level WARNING` con variables tipo producción (clave aleatoria generada en el job) y la **suite completa** contra PostgreSQL. Las dos pruebas de `EXPLAIN QUERY PLAN` se omiten con `skipif` explícito porque solo aplican a SQLite. |

`frontend-ci.yml` comprueba TypeScript, lint, pruebas y compilación. También
arranca Compose en desarrollo y producción, verifica la compra y el inventario
por HTTP y comprueba que la foto sobreviva a la recreación de los contenedores.

### Imágenes de producción en GHCR

Después de pasar los checks de frontend y Docker en un push a `main`, el
workflow publica ambas imágenes para Linux amd64 y arm64 con el SHA completo
del commit como etiqueta. Otro job descarga las imágenes de GHCR y ejecuta la
verificación de producción con Docker Compose.

En un servidor con Docker Compose 2.24.4 o posterior, prepara el `.env` de
producción. Usa el mismo SHA para las dos imágenes. Si los paquetes son
privados, inicia sesión en `ghcr.io` con una cuenta que tenga acceso de lectura
a los paquetes. Configura el proxy TLS del servidor para reenviar al puerto
`FRONTEND_PUBLISHED_PORT` de localhost.

```bash
export IMAGE_TAG=REEMPLAZA_POR_EL_SHA_COMPLETO
docker compose -f compose.yaml -f compose.prod.yaml -f compose.ghcr.yaml \
  up -d --no-build --pull always --wait frontend
```

Compose arranca el frontend, el backend y PostgreSQL. El override usa las
imágenes publicadas y deja el backend y PostgreSQL en la red interna. Mantén
el mismo nombre de proyecto para que Compose reutilice los volúmenes de datos
y fotos al cambiar de versión.

Para reproducir los chequeos del backend localmente:

```bash
cd backend
python -m pytest -c pytest.ini --cov --cov-report=term-missing --cov-report=html
ruff check .
python manage.py makemigrations --check --dry-run
SECRET_KEY=<clave-larga-aleatoria> DEBUG=False ALLOWED_HOSTS=localhost \
  DATABASE_URL=sqlite:///db.sqlite3 python manage.py check --deploy --fail-level WARNING
```

Con Docker, para la parte de PostgreSQL (el puerto 55432 está aislado del
Compose):

```bash
docker run --rm --name arkane-ci-pg -e POSTGRES_DB=arkane_ci \
  -e POSTGRES_USER=arkane -e POSTGRES_PASSWORD=arkane \
  -p 55432:5432 postgres:16.4-alpine
# En otra terminal, desde backend/:
TEST_DATABASE_URL=postgres://arkane:arkane@localhost:55432/arkane_ci \
DATABASE_URL=postgres://arkane:arkane@localhost:55432/arkane_ci \
python -m pytest -c pytest.ini -q
# Elimina el contenedor al terminar: docker rm -f arkane-ci-pg
```

El umbral de cobertura es **70 %** (`fail_under` en `backend/pyproject.toml`);
la cobertura real de los módulos críticos (`api`, `pagos`, `inventario`,
`pedidos`, `cuentas`) ronda el **89 %**. El objetivo es subir ese umbral con
pruebas nuevas, no con pruebas artificiales. Para ver el reporte, descarga el
artefacto `cobertura-backend` de la ejecución del workflow y abre
`htmlcov/index.html`.

Configuración en GitHub (la hace el dueño del repo, no el código): **Settings →
Branches → regla de protección para `main`**; exigir que pasen los checks
`tests` y `tests-postgres`, requerir al menos una aprobación de revisión y
descartar aprobaciones obsoletas.

## Comandos útiles

```bash
# Levantar / actualizar
docker compose up -d --build

# Ver estado y salud
docker compose ps

# Logs en vivo
docker compose logs -f
docker compose logs -f backend

# Ejecutar comandos Django
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createsuperuser
docker compose exec backend python manage.py seed_catalogo
docker compose exec backend python manage.py shell

# Detener sin borrar datos
docker compose stop

# Detener y eliminar contenedores/red (los volúmenes se conservan)
docker compose down

# Detener y eliminar TODO, incluidos los datos (destructivo)
docker compose down -v

# Reconstruir un solo servicio
docker compose build backend
docker compose up -d --build backend
```

## Persistencia y respaldos

Volúmenes nombrados:

| Volumen | Contenido |
|---|---|
| `postgres_data` | Datos de PostgreSQL (`PGDATA`) |
| `pgadmin_data` | Configuración y servidores registrados en pgAdmin |
| `backend_media` | Archivos subidos (portadas, medios) |
| `backend_static` | Estáticos recolectados por Django |

Los datos **no** viven en la capa efímera del contenedor. `docker compose down` conserva los volúmenes; solo `docker compose down -v` los elimina.

### Respaldo de PostgreSQL

```bash
docker compose exec -T db pg_dump \
  -U "$(grep '^POSTGRES_USER=' .env | cut -d= -f2)" \
  -d "$(grep '^POSTGRES_DB=' .env | cut -d= -f2)" \
  > backup_arkane_$(date +%Y%m%d_%H%M%S).sql
```

O usando directamente las variables dentro del contenedor:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > backup.sql
```

### Restauración

```bash
cat backup.sql | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Si vas a restaurar sobre una base existente, detén primero el backend para evitar conexiones activas:

```bash
docker compose stop backend frontend
cat backup.sql | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
docker compose start backend frontend
```

## Desarrollo y producción

### Desarrollo (por defecto)

```bash
docker compose up -d --build
```

- Backend con `runserver` y `DEBUG=True` (según `.env`).
- Frontend con Vite dev server y proxy `/api/*` hacia `backend`.
- Código horneado en la imagen; para aplicar cambios vuelve a construir el servicio correspondiente.

### Producción

```bash
docker compose -f compose.yaml -f compose.prod.yaml up -d --build
```

El override de producción:

- Ejecuta el backend con **Gunicorn** (workers y timeout configurables).
- Sirve el frontend compilado con **Nginx oficial**; los procesos *worker* corren como usuario no privilegiado.
- Fuerza `DEBUG=False`, mantiene activas las redirecciones HTTPS y confía en `X-Forwarded-Proto`; el healthcheck interno envía esa cabecera para no ser redirigido.
- Usa `/api/v1/health/ready/` como healthcheck: verifica la base de datos y devuelve `503` si no responde.
- Usa `restart: always`.

Antes de usarlo:

1. Define `DJANGO_DEBUG=False` y secretos fuertes en `.env`.
2. Agrega tu dominio a `DJANGO_ALLOWED_HOSTS` y `DJANGO_CSRF_TRUSTED_ORIGINS`. Si el frontend consume la API sin el proxy `/api`, agrégalo también a `CORS_ALLOWED_ORIGINS`.
3. Termina TLS en un proxy inverso externo (Nginx, Caddy, balanceador cloud) y verifica que reenvíe `X-Forwarded-Proto: https`; es obligatorio con `SECURE_SSL_REDIRECT=True`.
4. Para secretos de producción, usa **Docker secrets** (Swarm) o el gestor de secretos de tu plataforma; no los guardes en `.env` versionado ni en el repositorio.
5. **Medios:** con `DEBUG=False` Django no sirve `/media/`. Configura S3/Supabase Storage (variables `AWS_*`) o sirve el volumen `backend_media` desde tu proxy inverso.
6. **pgAdmin:** en producción se exige una *master password* adicional en el primer acceso.

Ejemplo de secretos con Docker Swarm (referencia, no requerido para desarrollo):

```bash
printf '%s' 'mi-password-real' | docker secret create postgres_password -
```

Luego referencia el secreto desde el servicio (`secrets:`) y léelo en el entrypoint. En un entorno sin Swarm, usa variables inyectadas por el orquestador o un gestor externo (Vault, AWS Secrets Manager, etc.).

## Arquitectura de la aplicación

```mermaid
flowchart LR
  U[Navegador] -->|:5173| F[frontend<br/>Vite / Nginx]
  U -->|:8000| B[backend<br/>Django]
  F -->|/api/* por arkane_net| B
  B -->|db:5432| D[(PostgreSQL)]
  A[pgAdmin] -->|db:5432| D
  B --> M[(backend_media)]
```

El backend concentra el modelo de datos, la autenticación, la lógica de catálogo, carrito, pedidos, pagos, reportes y soporte. El frontend consume la API a través de `/api/*`; el proxy interno evita depender de `localhost` del host.

## Desarrollo local sin Docker

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # completar SECRET_KEY y DATABASE_URL
python manage.py migrate
python manage.py seed_catalogo
python manage.py createsuperuser
python manage.py runserver
```

Disponible en <http://127.0.0.1:8000/>. Instrucciones detalladas en [`backend/README.md`](backend/README.md).

### Pruebas de concurrencia de pagos

La suite completa usa `backend/pytest.ini` (SQLite en memoria):

```bash
cd backend
python -m pytest -c pytest.ini
```

`tests/test_pagos_concurrencia.py` se omite en SQLite porque
`select_for_update` no bloquea: para ejecutarla de verdad necesitas PostgreSQL.
Levanta un contenedor temporal en un puerto aislado, apunta un módulo de
settings que herede de `arkane_zone.settings_test` y sobrescriba `DATABASES`
con ese Postgres, y ejecuta:

```bash
DATABASE_URL=postgres://arkane:arkane@127.0.0.1:55432/arkane_concurrencia \
DJANGO_SETTINGS_MODULE=concurrencia_settings \
python -m pytest -c pytest.ini tests/test_pagos_concurrencia.py -q
```

Cada hilo abre y cierra su propia conexión y la sincronización usa
`threading.Barrier` (sin `sleep`). Elimina el contenedor temporal al terminar.
El resto de la suite (idempotencia, revalidación, inmutabilidad, reintento,
cancelación y stock justo) corre en SQLite sin servicios externos.

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

Disponible en <http://localhost:5173/>. Instrucciones detalladas en [`frontend/README.md`](frontend/README.md).

## Validación del stack

Comprobado en un entorno limpio con Docker Compose:

- `docker compose config` y `docker compose -f compose.yaml -f compose.prod.yaml config` sin errores.
- Build de las imágenes de backend y frontend (dev y producción).
- Los cuatro servicios arrancan y alcanzan estado `healthy`.
- `GET /` del backend responde `200`.
- `GET /` del frontend responde `200`.
- `GET /api/v1/health/` a través del frontend responde `200` (proxy interno hacia `backend` conservando `/api`).
- `GET /api/v1/health/ready/` responde `200` con la BD disponible y `503` si se detiene `db`.
- `GET /misc/ping` de pgAdmin responde `200` desde dentro del contenedor.
- Conectividad backend → PostgreSQL verificada con `manage.py shell`.
- Persistencia verificada: se creó un registro, se ejecutó `docker compose down` (sin `-v`), se volvió a levantar el stack y el registro seguía presente.
- Backend de producción arranca con Gunicorn y el frontend con Nginx.

## Documentación

- [Backend](backend/README.md)
- [Frontend](frontend/README.md)
- [API REST](docs/api/API.md)
- [Auditoría inicial](docs/audit/INITIAL-AUDIT.md)
- [Plan del Sprint 1](docs/sprints/SPRINT-1.md)
- [Diagrama de clases en Mermaid](docs/resources/classes/diagrama-clases.md)
- [Diagrama entidad-relación del esquema normalizado en Mermaid](docs/resources/database/erd.md)
- [Diagrama entidad-relación del diseño original en Mermaid](docs/resources/database/erd-original.md)

## Convenciones y seguridad

- No subir `.env`, credenciales, tokens ni claves. Usa [`.env.example`](.env.example) como plantilla.
- Cambia todos los valores de ejemplo antes de ejecutar en cualquier entorno compartido.
- Las imágenes usan versiones explícitas (`postgres:16.4-alpine`, `node:22.22.2-alpine`, `python:3.12.9-slim`, `dpage/pgadmin4:8.14`, `nginx:1.27-alpine`).
- Backend y frontend (Vite) se ejecutan con usuarios no privilegiados; en Nginx los *workers* no privilegiados manejan las peticiones.
- Los cambios de infraestructura, modelo de datos o configuración de producción deben revisarse con el equipo.

## Rama e issue

- Rama de trabajo: `feature/docker-compose-standardization`.
- Issue: **AZ-S1-22 — Containerizar frontend, backend y base de datos con Docker Compose**.
