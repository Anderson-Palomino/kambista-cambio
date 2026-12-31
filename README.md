# Cambio de divisas

Aplicación para cambiar soles y dólares con el tipo de cambio de SUNAT. Una persona se registra, inicia sesión, hace una operación y consulta su historial.

Es un monorepo con dos partes:

| Carpeta | Contenido |
|---|---|
| [`api/`](api/README.md) | API con NestJS, TypeScript y MongoDB |
| [`web/`](web/README.md) | Página web con Vue 3, Pinia y Tailwind CSS |

## Requisitos previos

- Node.js 20.19 o superior, con npm
- Docker con Docker Compose, para MongoDB

## Levantar el proyecto en local

1. Inicia MongoDB desde la raíz del repositorio:

   ```bash
   docker compose up -d --wait
   ```

2. Instala y configura la API:

   ```bash
   cd api
   npm install
   cp .env.example .env
   ```

   Los valores de ejemplo funcionan en local. En PowerShell, usa `Copy-Item .env.example .env`.

3. Inicia la API:

   ```bash
   npm run start:dev
   ```

   Swagger queda disponible en <http://localhost:3000/docs>.

4. En otra terminal, desde la raíz, instala e inicia la web:

   ```bash
   cd web
   npm install
   cp .env.example .env
   npm run dev
   ```

   Abre <http://localhost:5173>, crea una cuenta y haz un cambio.

5. Para probar el rol `admin`, crea el usuario desde otra terminal, en `api/`:

   ```bash
   npm run seed:admin
   ```

   Con los valores de ejemplo, el email es `admin@example.com` y la contraseña, `cambia-esta-clave`.

Para detener MongoDB, ejecuta `docker compose down` en la raíz. Los datos se conservan.

Las variables de entorno, las pruebas y las decisiones de arquitectura están en el [README de la API](api/README.md) y en el [README de la web](web/README.md).

## Agregado al enunciado

El enunciado no incluye un endpoint para consultar el tipo de cambio. Agregué `GET /v1/exchange-rate`, que requiere token y devuelve `compra`, `venta` y `fecha`.

La web lo necesita para mostrar cuánto recibirá la persona mientras escribe el monto. Sin él, el tipo de cambio solo se conocería después de registrar la operación. Los endpoints pedidos no cambian y el monto definitivo lo sigue calculando la API.

## Observación de negocio

La API aplica las fórmulas del enunciado: multiplica por `venta` de USD a PEN y divide entre `compra` de PEN a USD.

En una casa de cambio, `compra` suele ser el precio al que la empresa recibe dólares y `venta`, el precio al que los entrega. Con esa convención, los dos valores se usarían al revés. Puede que el enunciado los defina desde el punto de vista del cliente, así que lo respeté y dejé la regla en un solo lugar: `SolicitudCambio.crear`. Antes de operar con dinero real, confirmaría la convención con el equipo de negocio.

## Uso de IA

> Borrador pendiente de revisión por el autor.

Usé Claude Code como asistente durante todo el desarrollo.

- **Qué hizo la IA:** propuso el diseño y el plan, y escribió la mayor parte del código, las pruebas y la documentación a partir de mis indicaciones.
- **Qué decidí yo:** el stack, la arquitectura, el alcance y las reglas de trabajo. Revisé y aprobé el diseño y el plan antes de que se escribiera código. Ambos están en [`docs/superpowers`](docs/superpowers).
- **Cómo se validó:** cada caso de uso comenzó con una prueba que fallaba. Además hay pruebas de integración con MongoDB, una prueba del flujo completo y una verificación manual con el proveedor real. La web se revisó en Chrome, en tamaño de escritorio y de celular, conectada a la API.
