# Backend de cambio de divisas: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir la API de autenticación, tipo de cambio y operaciones descrita en el enunciado.

**Architecture:** Tres módulos (`auth`, `tipo-cambio`, `transacciones`), cada uno con domain, application, infrastructure e interfaces. Los casos de uso reciben puertos por constructor y los módulos de Nest los conectan con sus adaptadores.

**Tech Stack:** Node.js 20.19+, TypeScript 5.9, NestJS 11, Mongoose 8, decimal.js 10, bcrypt 6, Jest 30, Supertest 7, mongodb-memory-server 10.

**Spec:** `docs/superpowers/specs/2026-12-30-backend-cambio-divisas-design.md`

El frontend tendrá su propio plan cuando se elija la dirección visual.

## Global Constraints

- NestJS 11, no 12: la versión 12 se publica solo como ESM y complica las pruebas con Jest.
- `domain/` y `application/` no importan `@nestjs/*`, `mongoose`, `bcrypt` ni `infrastructure/`.
- Dinero: decimal.js, `ROUND_HALF_UP`, 2 decimales, Decimal128 en Mongo y número en JSON.
- Prefijo `/v1`. Campos y respuestas exactamente como en el enunciado.
- Errores: `{ "codigo": string, "mensaje": string, "detalles"?: string[] }`.
- Nunca responder ni registrar contraseña, hash o token.
- Solo se versiona `.env.example`. Quien ejecuta el proyecto crea su `.env`.
- Ninguna prueba llama al proveedor real.
- Commits pequeños, en español, con Conventional Commits. Sin push hasta tener aprobación.
- Los comandos `npm` se ejecutan desde `api/`.

## Review Focus

1. Dos registros simultáneos con el mismo email: uno crea y el otro recibe 409 (Tarea 4).
2. Ráfaga de logins en paralelo: el límite cuenta antes de comparar la contraseña (Tarea 3).
3. Operación a las 11:30 p. m. de Lima: aparece en ese día y no en el siguiente (Tarea 8).
4. Proveedor con HTML, valores en cero o demora: se conserva el tipo anterior (Tarea 6).
5. Contraseña de más de 72 bytes, que bcrypt truncaría: se rechaza con 400 (Tarea 4).

---

### Tarea 1: Base de la API y errores

**Files:** Create `.gitignore`, `docker-compose.yml`, `api/package.json`, `api/tsconfig.json`, `api/.env.example`, `api/src/main.ts`, `api/src/app.module.ts`, `api/src/configurar-app.ts`, `api/src/shared/config/entorno.ts`, `api/src/shared/domain/domain-error.ts`, `api/src/shared/interfaces/domain-error.filter.ts`. Test: `entorno.spec.ts`, `domain-error.filter.spec.ts` junto a su código, y `api/test/base.int-spec.ts`.

**Interfaces — Produces:**
- `validarEntorno(env: Record<string, unknown>): Entorno`
- `abstract class DomainError extends Error { abstract readonly codigo: string; abstract readonly tipo: TipoError }`, con `TipoError = 'validacion' | 'autenticacion' | 'no_encontrado' | 'conflicto' | 'regla_negocio' | 'limite' | 'no_disponible'`
- `configurarApp(app: INestApplication): void`: prefijo, CORS, `ValidationPipe` (`whitelist`, `transform`) y filtro. La usan `main.ts` y las pruebas.

Variables: `PORT=3000`, `MONGODB_URI`, `JWT_SECRET` (mínimo 32 caracteres), `JWT_EXPIRES_IN=1h`, `CORS_ORIGINS=http://localhost:5173`, `TIPO_CAMBIO_URL`, `TIPO_CAMBIO_JOB_HABILITADO=true`, `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Las `ADMIN_*` solo son obligatorias para el seed.

- [ ] Prueba: `validarEntorno` falla sin `MONGODB_URI` o con un `JWT_SECRET` corto, y convierte `"http://a.com, http://b.com"` en `['http://a.com', 'http://b.com']`.
- [ ] Prueba: el filtro traduce los tipos, en orden, a 400, 401, 404, 409, 422, 429 y 503; un error desconocido da 500 sin exponer su mensaje.
- [ ] Prueba de integración: un origen permitido recibe `Access-Control-Allow-Origin`; uno ajeno, no.
- [ ] Ejecutar `npm test` y `npm run test:int`. Esperado: FAIL por módulos inexistentes.
- [ ] Implementar. `docker-compose.yml` usa `mongo:8`, un volumen y el puerto 27017. Scripts de `package.json`: `start:dev`, `build`, `lint` (ESLint), `test`, `test:int` y `test:e2e`.
- [ ] Repetir ambos comandos y `npm run build`. Esperado: PASS.
- [ ] Commits: `chore: iniciar la API con NestJS y MongoDB` y `feat(shared): agregar errores de dominio y CORS configurable`.

### Tarea 2: Dinero y monedas

**Files:** Create `api/src/shared/domain/dinero.ts`, `moneda.ts`, `errores-dinero.ts`. Test: `dinero.spec.ts`.

**Interfaces — Produces:**
- `type Moneda = 'USD' | 'PEN'`
- `Dinero.crear(valor: string | number): Dinero`, valida la entrada del cliente
- `Dinero.redondear(valor: Decimal): Dinero`, para resultados y lectura de la base
- `dinero.valor: Decimal`, `dinero.aNumero(): number`, `dinero.esCero(): boolean`

- [ ] Prueba:

```ts
expect(Dinero.redondear(new Decimal('3.505')).aNumero()).toBe(3.51);
expect(Dinero.crear(9999999.99).aNumero()).toBe(9999999.99);
expect(() => Dinero.crear(0)).toThrow(MontoInvalidoError);
expect(() => Dinero.crear(-1)).toThrow(MontoInvalidoError);
expect(() => Dinero.crear(10.123)).toThrow(MontoInvalidoError);
expect(() => Dinero.crear(10000000)).toThrow(MontoInvalidoError);
```

- [ ] Ejecutar `npm test -- dinero`. Esperado: FAIL.
- [ ] Implementar. `MontoInvalidoError` es `regla_negocio`, con un mensaje distinto por causa.
- [ ] Ejecutar `npm test -- dinero`. Esperado: PASS.
- [ ] Commit: `feat(shared): modelar dinero con decimales exactos`.

### Tarea 3: Casos de uso de autenticación

**Files:** Create `api/src/auth/domain/{usuario,errores,usuario.repository}.ts`, `api/src/auth/application/{registrar-usuario,iniciar-sesion,asegurar-admin}.ts`, `api/src/auth/application/puertos.ts`, `api/src/shared/application/reloj.ts`, `api/src/auth/infrastructure/limitador-intentos-memoria.ts`. Test: un `.spec.ts` por caso de uso y otro para el limitador.

**Interfaces — Produces:**
- `UsuarioRepository { buscarPorEmail(email): Promise<Usuario | null>; buscarPorId(id): Promise<Usuario | null>; crear(datos: NuevoUsuario): Promise<Usuario>; asignarRol(id, rol): Promise<void> }`
- `PasswordHasher { hash(texto): Promise<string>; comparar(texto, hash): Promise<boolean> }`
- `TokenService { firmar(p: { sub: string; rol: Rol }): Promise<string>; verificar(token): Promise<{ sub: string; rol: Rol }> }`
- `LimitadorIntentos { consumir(clave): { permitido: boolean; reintentarEnSegundos: number }; limpiar(clave): void }`
- `Reloj { ahora(): Date }`
- `RegistrarUsuario.ejecutar({ nombre, email, password }): Promise<UsuarioPublico>`
- `IniciarSesion.ejecutar({ email, password, ip }): Promise<{ access_token: string; usuario: UsuarioPublico }>`
- `AsegurarAdmin.ejecutar({ nombre, email, password }): Promise<'creado' | 'promovido' | 'sin_cambios'>`
- `UsuarioPublico = { id, nombre, email, rol }`

- [ ] Prueba de registro: `" JUAN@Example.com "` se guarda como `juan@example.com`, el rol es `user`, el resultado no contiene `password` ni `passwordHash`, y un email repetido lanza `EmailYaRegistradoError`.
- [ ] Prueba de login: email inexistente y contraseña errada lanzan el mismo `CredencialesInvalidasError`. En ambos casos se llama a `comparar`, para no revelar por el tiempo si el email existe.
- [ ] Prueba del límite: seis llamadas en paralelo con contraseña errada producen cinco `CredencialesInvalidasError` y un `DemasiadosIntentosError`; tras 15 minutos se permite otra vez; un login correcto limpia el contador.
- [ ] Prueba de admin: crea si no existe, promueve a un `user` sin cambiar su contraseña y no modifica a un admin existente.
- [ ] Ejecutar `npm test -- auth`. Esperado: FAIL.
- [ ] Implementar. La clave es `email|ip`, se consume antes de comparar y se eliminan las entradas vencidas.
- [ ] Ejecutar `npm test -- auth`. Esperado: PASS.
- [ ] Commits: `feat(auth): registrar usuarios`, `feat(auth): iniciar sesión con límite de intentos` y `feat(auth): asegurar un usuario administrador`.

### Tarea 4: Endpoints de autenticación

**Files:** Create `api/src/auth/infrastructure/{usuario.schema,usuario-mongo.repository,bcrypt-hasher,jwt-token.service}.ts`, `api/src/auth/interfaces/{auth.controller,auth.dto,jwt-auth.guard,usuario-actual.decorator}.ts`, `api/src/auth/auth.module.ts`, `api/test/crear-app-prueba.ts`. Test: `api/test/auth.int-spec.ts`.

**Interfaces — Consumes:** puertos y casos de uso de la Tarea 3. **Produces:** `JwtAuthGuard`, `@UsuarioActual(): { id: string; rol: Rol }`, `crearAppPrueba(): Promise<{ app: INestApplication; cerrar(): Promise<void> }>`.

- [ ] Prueba: el registro responde 201 con las claves exactas `id, nombre, email, rol`, incluso si el body envía `"rol": "admin"` (se guarda `user`).
- [ ] Prueba: el login responde 200 con `access_token` y `usuario`; la contraseña errada, 401; el sexto intento, 429 con `Retry-After`.
- [ ] Prueba: dos registros simultáneos con el mismo email devuelven 201 y 409.
- [ ] Prueba: responden 400 una contraseña de menos de 8 caracteres o de más de 72 bytes, y un email enviado como `{"$ne": null}`.
- [ ] Prueba del guard: sin token, con token alterado o vencido responde 401.
- [ ] Ejecutar `npm run test:int -- auth`. Esperado: FAIL.
- [ ] Implementar. Índice único en email y error `E11000` traducido a `EmailYaRegistradoError`. JWT HS256.
- [ ] Ejecutar `npm run test:int -- auth`. Esperado: PASS.
- [ ] Commits: `feat(auth): persistir usuarios en MongoDB` y `feat(auth): exponer registro y login`.

### Tarea 5: Seed del administrador

**Files:** Create `api/src/seed/seed-admin.ts`. Modify `api/package.json`. Test: `api/test/seed-admin.int-spec.ts`.

**Interfaces — Consumes:** `AsegurarAdmin`. **Produces:** `ejecutarSeedAdmin(contexto: INestApplicationContext): Promise<string>` y el comando `npm run seed:admin`.

- [ ] Prueba: dos ejecuciones dejan un solo admin, que puede iniciar sesión con `rol: "admin"`; sin `ADMIN_PASSWORD` falla nombrando la variable; el mensaje devuelto no contiene la contraseña.
- [ ] Ejecutar `npm run test:int -- seed`. Esperado: FAIL.
- [ ] Implementar con `NestFactory.createApplicationContext` y el job deshabilitado.
- [ ] Ejecutar `npm run test:int -- seed`. Esperado: PASS.
- [ ] Commit: `feat(seed): crear el administrador con npm run seed:admin`.

### Tarea 6: Tipo de cambio

**Files:** Create `api/src/tipo-cambio/domain/{tipo-cambio,errores,tipo-cambio.repository}.ts`, `application/{proveedor-tipo-cambio,actualizar-tipo-cambio}.ts`, `infrastructure/{tipo-cambio.schema,tipo-cambio-mongo.repository,tipo-cambio-cache.repository,proveedor-sunat,tipo-cambio.job}.ts`, `tipo-cambio.module.ts`. Test: un `.spec.ts` para dominio, caso de uso, caché, proveedor y job; `api/test/tipo-cambio.int-spec.ts`.

**Interfaces — Produces:**
- `TipoCambio.crear({ compra, venta, origen, fecha, obtenidoEn }): TipoCambio`, con `compra` y `venta` como `Decimal`
- `TipoCambioRepository { guardar(t: TipoCambio): Promise<void>; obtenerUltimo(): Promise<TipoCambio | null> }`
- `ProveedorTipoCambio { consultar(): Promise<DatosTipoCambio> }`
- `ActualizarTipoCambio.ejecutar(): Promise<void>`

- [ ] Prueba de dominio: compra o venta en cero o negativa lanza `TipoCambioInvalidoError`.
- [ ] Prueba del caso de uso: guarda lo consultado; si el proveedor falla, no guarda nada.
- [ ] Prueba del proveedor con `fetch` falso: acepta la respuesta real de la especificación; rechaza HTTP 429, HTML, campos ausentes y una espera mayor a 10 segundos.
- [ ] Prueba de caché: dos lecturas consultan Mongo una vez; `guardar` persiste antes de actualizarla; vence a los 60 segundos.
- [ ] Prueba del job: corre al arrancar, se repite a los 30 segundos, no se superpone y un error no detiene el siguiente ciclo.
- [ ] Prueba de integración: `obtenerUltimo` devuelve el `obtenidoEn` más reciente y conserva `3.506` exacto.
- [ ] Ejecutar `npm test -- tipo-cambio` y `npm run test:int -- tipo-cambio`. Esperado: FAIL.
- [ ] Implementar. La caché envuelve al repositorio de Mongo mediante el mismo puerto.
- [ ] Repetir ambos comandos. Esperado: PASS.
- [ ] Commits: `feat(tipo-cambio): modelar y actualizar el tipo de cambio`, `feat(tipo-cambio): consultar SUNAT cada 30 segundos` y `perf(tipo-cambio): agregar caché en memoria`.

### Tarea 7: Crear una solicitud de cambio

**Files:** Create `api/src/transacciones/domain/{solicitud-cambio,errores,solicitud-cambio.repository}.ts`, `application/crear-solicitud-cambio.ts`. Test: `solicitud-cambio.spec.ts`, `crear-solicitud-cambio.spec.ts`.

**Interfaces — Consumes:** `Dinero`, `TipoCambioRepository.obtenerUltimo`, `Reloj`. **Produces:**
- `SolicitudCambio.crear({ usuarioId, monedaOrigen, monedaDestino, monto, tipoCambio, fecha }): SolicitudCambio`
- `SolicitudCambioRepository { guardar(s): Promise<SolicitudCambio>; buscar(f: { usuarioId: string; desde: Date; hasta: Date }): Promise<SolicitudCambio[]> }`
- `CrearSolicitudCambio.ejecutar({ usuarioId, monedaOrigen, monedaDestino, monto }): Promise<SolicitudRespuesta>`
- `SolicitudRespuesta = { id, monedaOrigen, monedaDestino, monto, montoCambiado, tipoCambio, fecha }`, con fecha ISO 8601

- [ ] Prueba con compra 3.733 y venta 3.739: 100 USD da 373.90 y tipo 3.739; 100 PEN da 26.79 y tipo 3.733.
- [ ] Prueba de errores: monedas iguales, `MonedasIgualesError`; 0.01 PEN, `ResultadoCeroError`; sin tipo de cambio, `TipoCambioNoDisponibleError`, y no guarda.
- [ ] Ejecutar `npm test -- transacciones`. Esperado: FAIL.
- [ ] Implementar.
- [ ] Ejecutar `npm test -- transacciones`. Esperado: PASS.
- [ ] Commit: `feat(transacciones): calcular y registrar solicitudes de cambio`.

### Tarea 8: Consultar el historial

**Files:** Create `api/src/transacciones/domain/rango-fechas.ts`, `api/src/transacciones/application/consultar-historial.ts`. Test: un `.spec.ts` para cada uno.

**Interfaces — Consumes:** `UsuarioRepository.buscarPorId`, `SolicitudCambioRepository.buscar`. **Produces:**
- `RangoFechas.crear(startDate: string, endDate: string): { desde: Date; hasta: Date }`, con `hasta` exclusivo
- `ConsultarHistorial.ejecutar({ solicitante: { id, rol }, userId?, startDate, endDate }): Promise<SolicitudRespuesta[]>`

- [ ] Prueba: del `2026-12-30` al `2026-12-30` va de `2026-12-30T05:00:00.000Z` a `2026-12-31T05:00:00.000Z`. Incluye `2026-12-31T04:30:00Z` (11:30 p. m. en Lima).
- [ ] Prueba: `2026-02-30` y un inicio posterior al fin lanzan `RangoFechasInvalidoError`, de tipo `validacion`.
- [ ] Prueba de permisos: un `user` con `userId` ajeno ve lo suyo; un `admin` ve el ajeno; sin `userId`, ve lo suyo; con uno inexistente, `UsuarioNoEncontradoError`.
- [ ] Ejecutar `npm test -- transacciones`. Esperado: FAIL.
- [ ] Implementar. Lima usa UTC-5 fijo, sin horario de verano.
- [ ] Ejecutar `npm test -- transacciones`. Esperado: PASS.
- [ ] Commit: `feat(transacciones): consultar el historial según el rol`.

### Tarea 9: Endpoints de transacciones

**Files:** Create `api/src/transacciones/infrastructure/{solicitud-cambio.schema,solicitud-cambio-mongo.repository}.ts`, `interfaces/{transacciones.controller,transacciones.dto}.ts`, `transacciones.module.ts`. Test: `api/test/transacciones.int-spec.ts`.

**Interfaces — Consumes:** Tareas 4, 7 y 8. **Produces:** `POST /v1/transactions`, `GET /v1/transactions/history`.

- [ ] Prueba: el POST responde 201 con las siete claves exactas y `montoCambiado: 373.9` como número.
- [ ] Prueba: sin token, 401; sin tipo de cambio, 503; monedas iguales, monto 0 o tres decimales, 422; moneda `EUR`, 400; monto como texto, 400.
- [ ] Prueba: el historial sin `startDate` o `endDate` responde 400; sin resultados, `[]`; ordena del más reciente al más antiguo; un `user` nunca recibe datos ajenos.
- [ ] Prueba: un `admin` con un `userId` mal formado o inexistente recibe 404.
- [ ] Ejecutar `npm run test:int -- transacciones`. Esperado: FAIL.
- [ ] Implementar, con índice `{ usuarioId: 1, fecha: -1 }`.
- [ ] Ejecutar `npm run test:int -- transacciones`. Esperado: PASS.
- [ ] Commits: `feat(transacciones): persistir solicitudes en MongoDB` y `feat(transacciones): exponer cambio e historial`.

### Tarea 10: Swagger y flujo completo

**Files:** Modify controllers, DTO y `api/src/configurar-app.ts`. Test: `api/test/swagger.int-spec.ts`, `api/test/flujo.e2e-spec.ts`.

**Interfaces — Produces:** Swagger en `/docs` y OpenAPI en `/docs-json`.

- [ ] Prueba: `/docs-json` contiene las cuatro rutas, seguridad Bearer en las dos de negocio y sus respuestas de error.
- [ ] Prueba E2E: registro, login, cambio de 100 USD e historial del día, que devuelve la misma operación.
- [ ] Ejecutar `npm run test:int -- swagger`. Esperado: FAIL. El E2E puede pasar de inmediato, porque cubre piezas ya construidas.
- [ ] Documentar cada endpoint con ejemplos del enunciado.
- [ ] Ejecutar `npm run test:int -- swagger` y `npm run test:e2e`. Esperado: PASS.
- [ ] Commits: `docs(api): documentar los endpoints con Swagger` y `test(api): cubrir el flujo completo`.

### Tarea 11: README y verificación real

**Files:** Create `README.md`, `api/README.md`.

- [ ] Escribir descripción, requisitos, pasos locales, variables, `npm run seed:admin`, pruebas, decisiones de arquitectura, la observación de negocio sobre compra y venta, y "Uso de IA". Anderson revisa esta última sección, porque describe su propio trabajo.
- [ ] Verificar que `domain/` y `application/` no importan NestJS, Mongoose, bcrypt ni infraestructura. Esperado: cero coincidencias.
- [ ] Ejecutar a la vez `npm run build`, `npm run lint` y `npm test`; luego `npm run test:int` y `npm run test:e2e`. Esperado: todo PASS.
- [ ] Levantar Mongo con Docker Compose y la API. Confirmar con `curl` el registro, el login, una operación, el historial, el seed y al menos dos ciclos guardados del job.
- [ ] Commit: `docs: explicar cómo levantar y probar el proyecto`.

### Tarea 12 (si sobra tiempo): Paginación

**Files:** Modify el repositorio, `ConsultarHistorial`, el DTO y el controller. Test: ampliar `transacciones.int-spec.ts`.

- [ ] Prueba: `page=2&limit=1` devuelve un array con el segundo elemento y `X-Total-Count`; sin parámetros devuelve todo; `limit=101` responde 400.
- [ ] Ejecutar `npm run test:int -- transacciones`. Esperado: FAIL.
- [ ] Implementar y exponer `X-Total-Count` por CORS.
- [ ] Repetir la prueba. Esperado: PASS.
- [ ] Commit: `feat(transacciones): paginar el historial`.
