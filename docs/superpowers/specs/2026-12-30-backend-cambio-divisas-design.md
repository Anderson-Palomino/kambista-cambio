# Diseño del backend: cambio de divisas

Estado: aprobado el 30 de diciembre de 2026.

## Intención

API para que una persona registrada cambie soles y dólares con el tipo de cambio de SUNAT y consulte su historial. Es la solución de la prueba técnica fullstack de Kambista y se revisará en una entrevista, así que cada decisión debe poder explicarse.

**Objetivos:** cumplir los contratos del enunciado, cálculos exactos, capas separadas de verdad, pruebas primero y un repositorio fácil de levantar.

**Fuera de alcance:** refresh tokens, logging estructurado, varias instancias de la API y cambios de rol por HTTP.

**Sería un fracaso:** usar `float` para calcular dinero, importar NestJS o Mongoose desde el dominio, o alterar los JSON del enunciado.

## Proveedor de tipo de cambio

Prueba del 30-dic-2026, sin token: `GET https://api.apis.net.pe/v1/tipo-cambio-sunat` respondió `200`:

```json
{"origen":"SUNAT","compra":3.500,"venta":3.506,"moneda":"USD","fecha":"2026-12-30"}
```

Una segunda llamada inmediata, con `?fecha=`, respondió `429`. No se midió si admite una llamada cada 30 segundos de forma sostenida. Ante un fallo se registra el error, se conserva el último tipo guardado y se espera al siguiente ciclo.

## Enfoques considerados

1. **Módulos por contexto, con cuatro capas cada uno (elegido).** `auth`, `tipo-cambio` y `transacciones` se leen y prueban por separado. Cuesta más carpetas.
2. **Cuatro carpetas globales por capa.** Es más simple al inicio, pero mezcla los contextos.
3. **CQRS con eventos.** Agrega ceremonia que cuatro endpoints no justifican.

## Arquitectura

```
api/src/
  shared/         Dinero, Moneda, DomainError, filtro HTTP, configuración
  auth/  tipo-cambio/  transacciones/
    domain/          entidades, value objects, errores, puertos de repositorio
    application/     casos de uso y puertos técnicos
    infrastructure/  Mongoose, bcrypt, JWT, HTTP, caché, job
    interfaces/      controllers, DTO, guards, Swagger
  seed/           creación del administrador
```

`domain` y `application` no importan NestJS ni Mongoose. Los módulos de Nest conectan puertos con adaptadores.

## Dominio

- **Usuario:** id, nombre, email normalizado y único, passwordHash, rol (`user` o `admin`).
- **TipoCambio:** compra, venta, origen, fecha de SUNAT y obtenidoEn. Compra y venta son mayores a cero.
- **SolicitudCambio:** usuarioId, monedas, monto, montoCambiado, tipo aplicado y fecha.
- **Dinero:** decimal.js, `ROUND_HALF_UP`, 2 decimales. Se guarda como Decimal128 y se responde como número JSON.

## Decisiones

1. El registro responde `201` con `id, nombre, email, rol`, sin token.
2. Se rechaza una operación cuyo resultado redondea a 0.00.
3. La API también valida 2 decimales y un máximo de 9,999,999.99.
4. `startDate` y `endDate` usan `YYYY-MM-DD` en hora de Lima, con el día final incluido.
5. El `userId` que envía un `user` se ignora. Un `admin` recibe 404 si ese usuario no existe.
6. Un `admin` también puede operar.
7. Se usan las fórmulas del enunciado: USD a PEN = monto × venta; PEN a USD = monto ÷ compra. El README incluirá, con tacto, una observación de negocio: desde la perspectiva de una casa de cambio se suele aplicar compra al recibir dólares y venta al entregarlos, por lo que convendría confirmar la convención. **Actualización del 2026-12-31:** la v2 del enunciado adopta esa convención. Ahora USD a PEN = monto × compra y PEN a USD = monto ÷ venta.
8. Si sobra tiempo, `page` y `limit` son opcionales y el total va en cabeceras. El cuerpo sigue siendo un array.
9. Refresh tokens y logging estructurado quedan fuera.
10. `npm run seed:admin` crea el administrador desde variables de entorno, porque ningún endpoint asigna ese rol.
11. `CORS_ORIGINS` define los orígenes permitidos, separados por comas.

## Seguridad y errores

- JWT de 1 hora, bcrypt con costo 12 y el mismo mensaje si falla el email o la contraseña.
- Cinco intentos fallidos por email e IP en 15 minutos; después, `429` con `Retry-After`. El contador vive en memoria y sirve para una sola instancia.
- Errores con `codigo` y `mensaje`: 400 formato, 401 autenticación, 404 usuario, 409 email repetido, 422 regla de negocio, 429 intentos y 503 sin tipo de cambio.

## Pruebas

Jest, con la prueba escrita antes que el código. Dominio puro, casos de uso con puertos falsos y endpoints con MongoDB en memoria. Ninguna prueba llama al proveedor real.

## A criterio de quien construye

Nombres privados, organización interna de los archivos y textos secundarios, siempre que no cambien los contratos.
