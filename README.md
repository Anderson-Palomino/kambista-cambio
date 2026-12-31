# Cambio de divisas

Aplicación para cambiar soles y dólares con el tipo de cambio de SUNAT. Una persona se registra, inicia sesión, hace una operación y consulta su historial.

Es un monorepo con dos partes:

| Carpeta | Contenido |
|---|---|
| [`api/`](api/README.md) | API con NestJS, TypeScript y MongoDB |
| [`web/`](web/README.md) | Página web con Vue 3, Pinia y Tailwind CSS |

## Cómo se ve

**Cotizador:** el resultado se actualiza mientras se escribe el monto.

<img src="docs/capturas/cotizador.png" width="700" alt="Cotizador con S/ 1,000 a dólares y el resultado de US$ 285.47">

**Aviso de moneda:** si el monto trae el símbolo de otra moneda, la web pide revisarlo y no lo convierte.

<img src="docs/capturas/aviso-moneda.png" width="700" alt="Aviso al escribir US$ 100 con soles elegido">

**Historial:** las operaciones se filtran por fechas.

<img src="docs/capturas/historial.png" width="700" alt="Historial con cuatro operaciones y filtro por fechas">

**En tamaño de celular:** ingreso, cotizador e historial.

<p>
  <img src="docs/capturas/celular-ingreso.png" width="230" alt="Ingreso en tamaño de celular">
  <img src="docs/capturas/celular-cotizador.png" width="230" alt="Cotizador en tamaño de celular">
  <img src="docs/capturas/celular-historial.png" width="230" alt="Historial en tamaño de celular">
</p>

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

`npm install` puede mostrar alertas de seguridad. Vienen de herramientas de desarrollo, como el MongoDB de pruebas y Vitest, y no llegan a producción. Para comprobarlo, ejecuta `npm audit --omit=dev` en `api/` y en `web/`.

Para detener MongoDB, ejecuta `docker compose down` en la raíz. Los datos se conservan.

Las variables de entorno, las pruebas y las decisiones de arquitectura están en el [README de la API](api/README.md) y en el [README de la web](web/README.md).

## Agregado al enunciado

El enunciado no incluye un endpoint para consultar el tipo de cambio. Agregué `GET /v1/exchange-rate`, que requiere token y devuelve `compra`, `venta` y `fecha`.

La web lo necesita para mostrar cuánto recibirá la persona mientras escribe el monto. Sin él, el tipo de cambio solo se conocería después de registrar la operación. Los endpoints pedidos no cambian y el monto definitivo lo sigue calculando la API.

## Observación de negocio

La API sigue la versión 2 del enunciado: multiplica por `compra` de USD a PEN y divide entre `venta` de PEN a USD. Es la convención de una casa de cambio, que compra dólares a un precio y los vende a otro mayor.

La primera versión usaba los dos valores al revés, y aquí lo había señalado como punto por confirmar. Como la regla de la API vive en un solo lugar, `SolicitudCambio.crear`, adoptar la versión 2 fue un cambio pequeño.

## Puntos que el enunciado deja abiertos

| Punto | Decisión | Por qué |
|---|---|---|
| Redondeo | 2 decimales, con la mitad hacia arriba. Se rechaza un cambio que daría 0.00 | Es el redondeo que la gente espera, y nadie entrega dinero a cambio de nada |
| Zona horaria | Los días del historial se cuentan en hora de Lima. Las respuestas llevan la fecha y hora en UTC | Los usuarios están en Perú, y UTC no es ambiguo entre sistemas |
| Formato de fechas | `startDate` y `endDate` usan `YYYY-MM-DD`, y el último día se incluye completo | Es lo que se espera al elegir un rango de días |
| Contraseña | Mínimo 8 caracteres y máximo 72 bytes, sin exigir símbolos | La longitud protege más que las combinaciones forzadas, y bcrypt ignora lo que pasa de 72 bytes |
| Paginación | `page` y `limit` son opcionales. Sin ellos se devuelve el array completo | La versión 2 permite cambiar el formato, pero no hizo falta: el total va en la cabecera `X-Total-Count` |

## Uso de IA

Desarrollé esta prueba con apoyo de Claude Code (asistente de IA) como herramienta de trabajo, igual que lo uso en mi día a día como desarrollador.

Qué hice yo:
- Definí el stack, la arquitectura (Clean Architecture + DDD por contextos) y las reglas del proyecto antes de escribir código.
- Revisé y aprobé el diseño y el plan de cada etapa, y tomé las decisiones de negocio: usar las fórmulas del enunciado, el seed de administrador, el aviso cuando el monto pegado no coincide con la moneda elegida, el endpoint de tipo de cambio y la paginación sin romper el formato pedido.
- Corregí decisiones con las que no estaba de acuerdo durante el desarrollo.

Cómo usé la IA:
- Para escribir la mayor parte del código y las pruebas, a partir del diseño aprobado.
- Para revisiones independientes del código, que encontraron errores que se corrigieron con su prueba (por ejemplo, un token que duraba 3 segundos en vez de 1 hora, o montos pegados mal interpretados).

Cómo validé el resultado:
- Pruebas unitarias, de integración y E2E en la API, y pruebas de la web.
- Pruebas manuales en el navegador, en tamaño de escritorio y de celular, con el tipo de cambio real.
- Una instalación desde cero siguiendo solo este README.

Entiendo y puedo explicar cada parte de la solución y el porqué de sus decisiones.
