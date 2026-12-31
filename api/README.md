# API de cambio de divisas

API con NestJS, TypeScript y MongoDB. Gestiona usuarios, obtiene el tipo de cambio de SUNAT cada 30 segundos y registra operaciones de cambio.

Los pasos para levantarla están en el [README principal](../README.md).

## Endpoints

| Método y ruta | Acceso | Descripción |
|---|---|---|
| `POST /v1/auth/register` | Público | Registra un usuario con rol `user` |
| `POST /v1/auth/login` | Público | Devuelve el `access_token` y los datos del usuario |
| `GET /v1/exchange-rate` | Con token | Devuelve el tipo de cambio vigente, para cotizar antes de operar. Es un agregado al enunciado |
| `POST /v1/transactions` | Con token | Cambia USD a PEN o PEN a USD |
| `GET /v1/transactions/history` | Con token | Lista las operaciones entre `startDate` y `endDate` |

La documentación completa está en `/docs` y el esquema OpenAPI, en `/docs-json`.

Las fechas del historial usan el formato `YYYY-MM-DD` en hora de Lima, y el último día se incluye completo.

El historial devuelve todo el rango. Para recibirlo por partes, agrega `page` (desde 1) y `limit` (hasta 100; 20 si solo envías `page`). El total de operaciones llega en la cabecera `X-Total-Count`.

Todos los errores tienen el mismo formato:

```json
{ "codigo": "MONEDAS_IGUALES", "mensaje": "La moneda de origen y la de destino deben ser distintas" }
```

## Variables de entorno

Copia `.env.example` como `.env`. La API valida estas variables al arrancar y, si alguna está mal, indica cuál.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `MONGODB_URI` | Sí | Conexión a MongoDB |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens, de 32 caracteres o más |
| `JWT_EXPIRES_IN` | No | Duración del token, con unidad: `30m`, `1h`, `7d`. Por defecto, `1h` |
| `PORT` | No | Puerto. Por defecto, `3000` |
| `CORS_ORIGINS` | No | Orígenes del frontend, separados por comas. Por defecto, `http://localhost:5173` |
| `TIPO_CAMBIO_URL` | No | Dirección del proveedor de tipo de cambio |
| `TIPO_CAMBIO_JOB_HABILITADO` | No | Con `false`, no consulta al proveedor |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Para el seed | Datos del administrador |

Con `NODE_ENV=production`, la API rechaza el `JWT_SECRET` y la contraseña de administrador de `.env.example`, porque son públicos.

## Crear un administrador

```bash
npm run seed:admin
```

Ningún endpoint asigna el rol `admin`: solo se obtiene con este comando o desde la base de datos. Se puede ejecutar varias veces.

Si el email ya pertenece a un `user`, el comando lo convierte en administrador y **conserva su contraseña**. Fuera de local, confirma antes que esa cuenta sea de la persona correcta.

## Pruebas

```bash
npm test            # unitarias: dominio y casos de uso
npm run test:int    # integración: endpoints con MongoDB
npm run test:e2e    # flujo: registro, login, cambio e historial
npm run lint
```

No necesitan Docker ni llaman a SUNAT. La primera vez, las de integración descargan un MongoDB para pruebas, lo que puede tardar varios minutos. Ejecútalas desde `api/`.

Las de integración y la E2E muestran un `ExperimentalWarning` de Node. Es esperado: el driver de MongoDB usa `import()` y Jest necesita la opción `--experimental-vm-modules` para permitirlo. La API no usa esa opción.

## Arquitectura

El código se divide en tres contextos: `auth`, `tipo-cambio` y `transacciones`. Cada uno tiene cuatro capas:

| Capa | Responsabilidad |
|---|---|
| `domain` | Entidades, reglas, errores y puertos de los repositorios |
| `application` | Casos de uso y puertos técnicos |
| `infrastructure` | MongoDB, bcrypt, JWT, SUNAT, caché y job |
| `interfaces` | Controllers, validación de entrada, guard y Swagger |

`domain` y `application` no importan NestJS, Mongoose ni bcrypt, y ESLint lo comprueba con `npm run lint`.

### Decisiones

- **Puertos y adaptadores.** Los casos de uso reciben interfaces. Cambiar a SUNAT por otro proveedor solo requiere un adaptador nuevo, y las pruebas usan versiones en memoria.
- **Dinero exacto.** Los montos se calculan con `decimal.js`, se redondean a 2 decimales con la mitad hacia arriba y se guardan como `Decimal128`. Solo se convierten a número al responder.
- **Reglas en el dominio.** Una `SolicitudCambio` inválida no puede existir. Se rechaza también la que daría un resultado de 0.00.
- **Tipo de cambio.** Si el proveedor falla, se registra y se sigue con el último valor guardado. Sin ningún valor guardado, la API responde `503`.
- **Caché.** Envuelve al repositorio con su misma interfaz. Se actualiza al guardar y vence a los 60 segundos.
- **Login.** Permite 5 intentos fallidos por email e IP cada 15 minutos. Responde igual si falla el email o la contraseña.
- **Errores.** El dominio lanza errores propios, sin conocer HTTP. Un filtro los convierte en códigos de estado.
- **NestJS 11.** La versión 12 se publica solo como ESM, lo que complica las pruebas con Jest.
- **Endpoint adicional.** `GET /v1/exchange-rate` no está en el enunciado. Lo agregué porque, sin él, la web solo conocería el tipo de cambio después de operar y no podría cotizar en vivo. Usa el mismo tipo guardado que las operaciones y no cambia los endpoints pedidos.

### Límites conocidos

- El contador de intentos de login vive en memoria: con varias instancias haría falta un almacén compartido, como Redis. Tampoco frena a quien prueba muchos emails desde una misma IP o una cuenta desde muchas.
- Detrás de un proxy habría que configurar `trust proxy` para obtener la IP real.
- El rol viaja en el token: un cambio de rol se aplica en el siguiente inicio de sesión.
- El último tipo de cambio guardado se usa sin límite de antigüedad, como pide el enunciado. Si el proveedor falla por mucho tiempo, convendría dejar de operar.
- Se guarda un registro de tipo de cambio cada 30 segundos. En producción convendría definir cuánto tiempo conservarlos.
- No hay refresh tokens: al vencer el token, se inicia sesión otra vez.
