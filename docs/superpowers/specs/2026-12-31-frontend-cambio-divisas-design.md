# Diseño del frontend: cambio de divisas

Estado: propuesto el 31 de diciembre de 2026, pendiente de aprobación.

## Intención

Página web para que personas comunes en Perú cambien soles y dólares. Debe dar la confianza de un banco y ser moderna, llamativa y amigable. El momento principal es el cotizador, que muestra el resultado mientras la persona escribe.

**Objetivos:** cubrir las pantallas y validaciones del enunciado, cotizar en vivo, cuidar los estados de carga, error y vacío, y funcionar bien en celular y con teclado.

**Fuera de alcance:** vista de administrador, modo oscuro, refresh tokens y recuperación de contraseña. El enunciado no los pide.

**Sería un fracaso:** que el monto cotizado se confunda con el definitivo, que un doble clic cree dos operaciones o que parezca una plantilla.

## Enfoques considerados

1. **Dos monedas, dos colores (propuesto).** El cotizador es un bloque partido en dos y cada moneda conserva su color en toda la app. El color explica la operación y da sentido al botón de invertir.
2. **Dilo en una frase.** El cotizador es una oración que se completa. Es cálido, pero los errores y los montos largos encajan peor.

## Identidad

- **Nombre propuesto:** Vuelto, la palabra peruana para el dinero que te devuelven. Es corto y propio del tema.
- **Color:** mostaza `#FFC21A` para soles, verde `#0E4D3A` para dólares, tinta `#17211C`, blanco `#FFFFFF` y error `#B3261E`. El rojo solo indica errores.
- **Contraste medido:** tinta sobre mostaza, 10.2:1; blanco sobre verde, 9.8:1; error sobre blanco, 6.5:1.
- **Tipografía:** Archivo variable, incluida en el proyecto. Las cifras usan el eje de ancho: se angostan al crecer, sin achicarse.
- **Forma:** el cotizador ocupa todo el ancho en celular. Alrededor todo es blanco y plano, sin tarjetas repetidas, sombras grises ni gradientes.
- **Movimiento:** los dígitos ruedan al cambiar y las mitades se cruzan al invertir. Con `prefers-reduced-motion` el cambio es inmediato.

## Pantallas

```
Cambiar                                   Historial
┌────────────────────────────────┐        ┌────────────────────────────────┐
│ Vuelto   Cambiar  Historial  Salir │    │ Vuelto   Cambiar  Historial  Salir │
├────────────────────────────────┤        ├────────────────────────────────┤
│ Envías                 Soles ▾ │        │ Desde [01/12]  Hasta [31/12]   │
│ S/ 1,000.00            mostaza │        │ [ Ver operaciones ]            │
├─────────────( ⇅ )──────────────┤        │                                │
│ Recibes              Dólares ▾ │        │ ▌S/ 1,000.00    US$ 285.71 ▐   │
│ US$ 285.71               verde │        │  31 dic, 10:15 a. m.  a 3.500  │
└────────────────────────────────┘        │ ▌US$ 100.00     S/ 350.60  ▐   │
  1 dólar = S/ 3.500                      │  30 dic, 6:51 p. m.   a 3.506  │
  [ Cambiar S/ 1,000.00          ]        └────────────────────────────────┘
```

- **Registro e ingreso:** un formulario por pantalla, con los colores de ambas monedas a un lado en escritorio y arriba en celular. Tras registrarse, la persona inicia sesión con su email ya escrito, porque la API no devuelve token al registrar.
- **Cambiar:** cotizador en vivo. Al confirmar, muestra la operación registrada por la API y permite hacer otra.
- **Historial:** los últimos 30 días al entrar, con filtro por fechas. Cada fila usa los colores de sus monedas.
- **Cerrar sesión:** visible en el encabezado de toda pantalla protegida.

## Comportamiento

- **Cotización:** usa `decimal.js` con las mismas fórmulas y el mismo redondeo que la API. Es referencial: el monto definitivo es el que responde la API. Si el tipo cambió entretanto, se avisa.
- **Tipo de cambio:** se consulta al entrar y cada 30 segundos mientras la pestaña está visible.
- **Validación del monto:** obligatorio, mayor a cero, máximo 2 decimales y máximo 9,999,999.99. Se avisa al salir del campo o al enviar, no con cada tecla.
- **Monedas iguales:** se permite elegirlas y se muestra un error, como pide el enunciado.
- **Envío:** el botón se bloquea mientras la operación está en curso.
- **Sin respuesta al enviar:** como no se sabe si se registró, se pide revisar el historial antes de repetir.
- **Sesión:** el token vive en `sessionStorage`: resiste una recarga y se borra al cerrar la pestaña. Un script malicioso podría leerlo; en producción convendría una cookie `HttpOnly`. Una respuesta 401 cierra la sesión y lleva al ingreso.
- **Límite de login:** se muestra cuánto falta para reintentar.

## Endpoint nuevo en la API

`GET /v1/exchange-rate`, con token, responde `{ "compra": 3.5, "venta": 3.506, "fecha": "2026-12-31" }`. Sin tipo registrado responde 503. Hace falta porque los endpoints del enunciado solo revelan el tipo después de operar. No cambia ningún contrato existente.

## Arquitectura

```
web/src/
  app/          router, guards, layout y estilos base
  shared/       cliente HTTP, dinero, fechas y componentes comunes
  auth/         store de sesión, composables, componentes y páginas
  cambio/       store del tipo de cambio, cotizador, componentes y página
  historial/    composable, componentes y página
```

Los componentes solo presentan. La lógica vive en composables, el estado compartido en Pinia y las llamadas HTTP en un archivo de API por carpeta.

## Accesibilidad

Etiquetas visibles, errores asociados a su campo, foco visible, foco en el primer error al enviar y resultado anunciado sin repetir cada tecla. El color nunca es la única señal: siempre acompaña al nombre y al símbolo de la moneda.

## Pruebas

Vitest y Vue Test Utils. Se prueban primero la lógica, los composables y los stores; después, el comportamiento de cada pantalla. El aspecto se revisa en Chrome contra la API real, en escritorio y celular.
