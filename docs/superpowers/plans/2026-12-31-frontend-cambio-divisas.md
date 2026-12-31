# Frontend de cambio de divisas: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir la web donde una persona se registra, cotiza en vivo, cambia soles o dólares y consulta su historial.

**Architecture:** Organización por funcionalidad (`auth`, `cambio`, `historial`). Los componentes presentan, los composables contienen la lógica, Pinia guarda la sesión y el tipo de cambio, y un único cliente HTTP traduce los errores de la API.

**Tech Stack:** Node.js 20.19+, Vue 3.5, TypeScript 5.9, Vite 7, Pinia 3, Vue Router 4, Tailwind CSS 4, decimal.js 10, Vitest 3, jsdom 26, Vue Test Utils 2.

**Spec:** `docs/superpowers/specs/2026-12-31-frontend-cambio-divisas-design.md`

## Global Constraints

- Vite 7, Vitest 3 y jsdom 26, no las últimas: Vitest 5 y jsdom 31 exigen Node 22 o 24, y el proyecto promete Node 20.19.
- Soles `#FFC21A`, dólares `#0E4D3A`, tinta `#17211C`, blanco `#FFFFFF`, error `#B3261E`. Se definen una vez, como tokens de Tailwind.
- Fuente: `@fontsource-variable/archivo/wdth.css`. Sin peticiones a servidores de fuentes.
- Dinero con decimal.js, `ROUND_HALF_UP`, 2 decimales. Formato `S/ 1,000.00` y `US$ 285.71`.
- Fechas en `America/Lima`, sin importar la zona horaria del equipo.
- Los componentes no llaman a la API ni calculan.
- Única variable: `VITE_API_URL=http://localhost:3000/v1`, en `web/.env.example`.
- Textos en español, tuteo, sin mayúsculas sostenidas.
- Commits pequeños, en español, con el Gmail personal. Sin push hasta tener aprobación.
- Los comandos `npm` se ejecutan desde `web/`, salvo en la Tarea 1.

## Review Focus

1. Doble clic en «Cambiar»: crea una sola operación (Tarea 6).
2. Sin respuesta al enviar: pide revisar el historial y no invita a repetir a ciegas (Tarea 6).
3. Monto pegado como `1,000.50` o `S/ 1000`: se entiende. `1.000,50` se rechaza con un mensaje, nunca se lee como otro monto (Tarea 3).
4. El token vence en plena operación: lleva al ingreso con un aviso y vuelve a la misma página (Tarea 4).
5. Una respuesta lenta del historial llega después de otra más nueva: se conserva la nueva (Tarea 7).

---

### Task 1: Endpoint del tipo de cambio en la API

**Files:** Create `api/src/tipo-cambio/application/consultar-tipo-cambio.ts`, `api/src/tipo-cambio/interfaces/{tipo-cambio.controller,tipo-cambio.doc}.ts`. Modify `api/src/tipo-cambio/tipo-cambio.module.ts`, `api/README.md`. Test: `consultar-tipo-cambio.spec.ts`, `api/test/tipo-cambio.int-spec.ts`, `api/test/swagger.int-spec.ts`.

**Interfaces — Produces:** `GET /v1/exchange-rate` → `{ compra: number, venta: number, fecha: string }`; `ConsultarTipoCambio.ejecutar(): Promise<TipoCambioRespuesta>`.

- [ ] Prueba: devuelve compra, venta y fecha del último tipo; sin ninguno, lanza `TipoCambioNoDisponibleError`.
- [ ] Prueba de integración: sin token, 401; sin tipo, 503; con tipo, 200 con las tres claves exactas. Swagger documenta 200, 401 y 503.
- [ ] Ejecutar desde `api/`: `npm test -- tipo-cambio` y `npm run test:int`. Esperado: FAIL.
- [ ] Implementar. El módulo importa `AuthModule` para usar el guard. Actualizar la tabla de endpoints y la frase sobre `interfaces` del README.
- [ ] Repetir ambos comandos. Esperado: PASS.
- [ ] Commit: `feat(tipo-cambio): exponer el tipo de cambio vigente`.

### Task 2: Base de la web e identidad

**Files:** Create `web/package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.mjs`, `index.html`, `.env.example`, `src/main.ts`, `src/app/{App.vue,estilos.css}`, `src/shared/componentes/{BotonPrincipal,CampoTexto,AvisoError}.vue`. Test: `CampoTexto.spec.ts`.

**Interfaces — Produces:** scripts `dev`, `build` (con `vue-tsc`), `lint` y `test`; tokens `soles`, `dolares`, `tinta`, `error`; `CampoTexto` (`v-model`, `etiqueta`, `error?`, `tipo?`, `autocomplete?`); `BotonPrincipal` (`cargando?`); `AvisoError` (`mensaje`, evento `reintentar`).

- [ ] Prueba: `CampoTexto` une etiqueta y campo, marca `aria-invalid` y asocia el error con `aria-describedby`.
- [ ] Ejecutar `npm test`. Esperado: FAIL.
- [ ] Implementar. Foco visible y `prefers-reduced-motion` en los estilos base.
- [ ] Ejecutar `npm test`, `npm run lint` y `npm run build`. Esperado: PASS.
- [ ] Commits: `chore(web): iniciar Vue 3 con Vite y Tailwind` y `feat(web): definir la identidad y los componentes base`.

### Task 3: Dinero, fechas y cliente HTTP

**Files:** Create `web/src/shared/{dinero,fechas}.ts`, `web/src/shared/api/{cliente,error-api}.ts`. Test: un `.spec.ts` para cada uno.

**Interfaces — Produces:**
- `type Moneda = 'USD' | 'PEN'`
- `validarMonto(texto: string): { monto: Decimal } | { error: string }`
- `cotizar(monto: Decimal, origen: Moneda, destino: Moneda, tipo: { compra: number; venta: number }): { recibe: Decimal; tipoAplicado: number }`
- `formatearMonto(valor: Decimal | number, moneda: Moneda): string`
- `hoyEnLima(ahora?: Date): string`, `restarDias(fecha: string, dias: number): string`, `formatearFechaHora(iso: string): string`
- `class ErrorApi extends Error { codigo: string; estado: number; detalles: string[]; reintentarEnSegundos?: number }`; sin conexión o sin respuesta en 15 segundos, `estado` es 0
- `pedir<T>(ruta: string, opciones?: { metodo?: string; cuerpo?: unknown; query?: Record<string, string> }): Promise<T>`
- `configurarCliente(o: { obtenerToken(): string | null; alVencerSesion(): void }): void`

- [ ] Prueba de monto: `''` → `Ingresa un monto`; `0` → `El monto debe ser mayor a cero`; `1.234` → `Usa como máximo 2 decimales`; `10000000` → `El monto máximo es 9,999,999.99`; `abc` y `1.000,50` → `Escribe el monto como 1,000.50`. Son válidos `1,000.50`, `S/ 1000` y `9999999.99`.
- [ ] Prueba de cotización: con 3.733 y 3.739, 100 USD dan 373.90 y 100 PEN dan 26.79; con venta 3.505, 1 USD da 3.51. Son los mismos casos que prueba la API.
- [ ] Prueba de fechas: `2026-12-31T04:30:00Z` es `2026-12-30` en Lima.
- [ ] Prueba del cliente con `fetch` falso: envía el token; traduce `{ codigo, mensaje }` y `Retry-After`; una respuesta que no es JSON da un mensaje legible; un 401 con sesión llama a `alVencerSesion`, pero un 401 de login no.
- [ ] Ejecutar `npm test`. Esperado: FAIL. Implementar y repetir. Esperado: PASS.
- [ ] Commits: `feat(web): validar y cotizar montos con decimales exactos` y `feat(web): agregar el cliente HTTP`.

### Task 4: Sesión y rutas protegidas

**Files:** Create `web/src/auth/{auth.api,sesion.store}.ts`, `web/src/app/{router.ts,LayoutProtegido.vue}`. Test: `sesion.store.spec.ts`, `router.spec.ts`, `LayoutProtegido.spec.ts`.

**Interfaces — Consumes:** `pedir`, `configurarCliente`. **Produces:** `useSesionStore()` con `usuario`, `token`, `autenticado`, `aviso`, `entrar(email, password)`, `registrar(datos)`, `salir()` y `vencer()`; rutas `/ingresar`, `/registro`, `/cambiar` e `/historial`.

- [ ] Prueba del store: `entrar` guarda la sesión y resiste una recarga; `salir` la borra junto con el tipo de cambio en memoria; un `sessionStorage` dañado equivale a no tener sesión.
- [ ] Prueba del guard: sin sesión, `/historial` lleva a `/ingresar?volver=/historial`; con sesión, `/ingresar` lleva a `/cambiar`; `volver=https://otro.com` y `volver=//otro.com` se ignoran.
- [ ] Prueba: al vencer la sesión se va al ingreso con `Tu sesión venció. Ingresa otra vez` y, tras ingresar, se vuelve a la misma página.
- [ ] Prueba del layout: «Salir» aparece en ambas páginas protegidas y cierra la sesión.
- [ ] Ejecutar `npm test`. Esperado: FAIL. Implementar y repetir. Esperado: PASS.
- [ ] Commits: `feat(web): manejar la sesión con Pinia` y `feat(web): proteger las rutas de negocio`.

### Task 5: Registro e ingreso

**Files:** Create `web/src/auth/{useFormularioIngreso,useFormularioRegistro}.ts`, `web/src/auth/paginas/{PaginaIngreso,PaginaRegistro}.vue`, `web/src/auth/componentes/MarcoAcceso.vue`. Test: un `.spec.ts` por página.

- [ ] Prueba de registro: los campos vacíos muestran su error y no llaman a la API; menos de 8 caracteres avisa; un 409 se muestra junto al email; al terminar, el ingreso aparece con el email escrito y `Cuenta creada. Ingresa para empezar`.
- [ ] Prueba de ingreso: 401 muestra el mensaje de la API y conserva el email; 429 muestra la cuenta regresiva y bloquea el botón hasta que termine.
- [ ] Prueba: durante el envío el botón está bloqueado; al fallar la validación, el foco va al primer campo con error.
- [ ] Ejecutar `npm test`. Esperado: FAIL. Implementar y repetir. Esperado: PASS.
- [ ] Commits: `feat(web): agregar la pantalla de registro` y `feat(web): agregar la pantalla de ingreso`.

### Task 6: Cotizador

**Files:** Create `web/src/cambio/{cambio.api,tipo-cambio.store,useCotizador}.ts`, `web/src/cambio/componentes/{CotizadorPartido,MitadMoneda,CifraAnimada,OperacionLista}.vue`, `web/src/cambio/PaginaCambiar.vue`. Test: `tipo-cambio.store.spec.ts`, `useCotizador.spec.ts`, `PaginaCambiar.spec.ts`.

**Interfaces — Consumes:** `validarMonto`, `cotizar`, `formatearMonto`, `pedir`. **Produces:** `useTipoCambioStore()` con `tipo`, `estado`, `cargar()`, `iniciar()`, `detener()` y `limpiar()`; `useCotizador()` con `textoMonto`, `origen`, `destino`, `errores`, `recibe`, `enviando`, `operacion`, `tipoVario`, `invertir()`, `confirmar()` y `otraOperacion()`.

- [ ] Prueba del store: consulta al iniciar y cada 30 segundos; se pausa con la pestaña oculta; un fallo posterior conserva el último tipo.
- [ ] Prueba del cotizador: `100` de USD a PEN recibe 373.90 sin llamar a `POST`; `invertir` cruza las monedas y conserva el monto; las monedas iguales muestran `Elige dos monedas distintas`.
- [ ] Prueba de envío: dos `confirmar` seguidos hacen un solo `POST`; se muestra el monto que devolvió la API; si el tipo aplicado difiere del cotizado, se avisa.
- [ ] Prueba de errores: `estado` 0 muestra `No sabemos si la operación se registró. Revisa tu historial antes de repetirla`; un 503 ofrece reintentar.
- [ ] Prueba de página: estados de carga y error del tipo de cambio; el botón dice `Cambiar US$ 100.00`; el resultado está en una región `aria-live`.
- [ ] Ejecutar `npm test`. Esperado: FAIL. Implementar y repetir. Esperado: PASS.
- [ ] Commits: `feat(web): consultar el tipo de cambio en vivo`, `feat(web): cotizar y registrar operaciones` y `feat(web): animar el cotizador`.

### Task 7: Historial

**Files:** Create `web/src/historial/{historial.api,useHistorial}.ts`, `web/src/historial/componentes/{FiltroFechas,FilaOperacion}.vue`, `web/src/historial/PaginaHistorial.vue`. Test: `useHistorial.spec.ts`, `PaginaHistorial.spec.ts`.

**Interfaces — Produces:** `useHistorial()` con `desde`, `hasta`, `errorFechas`, `operaciones`, `estado` y `buscar()`.

- [ ] Prueba: al entrar pide los últimos 30 días en hora de Lima; una fecha vacía o un rango invertido muestra error y no llama a la API.
- [ ] Prueba: si llegan dos respuestas en desorden, queda la de la última búsqueda.
- [ ] Prueba de página: estados de carga, error con reintento y vacío. El vacío dice `No hay operaciones entre esas fechas` y enlaza a «Cambiar».
- [ ] Ejecutar `npm test`. Esperado: FAIL. Implementar y repetir. Esperado: PASS.
- [ ] Commit: `feat(web): consultar el historial por fechas`.

### Task 8: Verificación visual y README

**Files:** Create `web/README.md`. Modify `README.md`.

- [ ] Levantar la API y la web. Recorrer en Chrome, a 375 y 1280 píxeles de ancho: registro, ingreso, cambio en ambos sentidos, historial, salida y cada estado de error.
- [ ] Comprobar uso solo con teclado, foco visible, `prefers-reduced-motion`, monto máximo sin desbordes y consola sin errores.
- [ ] Documentar pasos, variables, pruebas, decisiones y límites. Corregir en el README raíz el estado de `web/`.
- [ ] Ejecutar a la vez `npm test`, `npm run lint` y `npm run build`. Esperado: PASS.
- [ ] Commits: `fix(web): ...` por cada ajuste visual y `docs: documentar el frontend`.

Al terminar hay una revisión independiente de toda la rama. Después sigue la paginación del historial, si alcanza el tiempo.
