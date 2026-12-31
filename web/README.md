# Web de cambio de divisas

Página web para cotizar y registrar cambios entre soles y dólares. Está hecha con Vue 3, TypeScript, Pinia, Vue Router y Tailwind CSS. «Vuelto» es un nombre inventado para esta prueba.

## Pantallas

| Ruta | Qué permite |
|---|---|
| `/registro` | Crear una cuenta |
| `/ingresar` | Iniciar sesión |
| `/cambiar` | Cotizar en vivo y registrar un cambio (requiere sesión) |
| `/historial` | Ver las operaciones entre dos fechas (requiere sesión) |

El botón «Salir» está en todas las pantallas que requieren sesión.

## Requisitos previos

- Node.js 20.19 o superior, con npm
- La API en marcha: sigue los pasos del [README de la raíz](../README.md)

## Levantar en local

```bash
npm install
cp .env.example .env
npm run dev
```

En PowerShell, usa `Copy-Item .env.example .env`. Luego abre <http://localhost:5173>.

## Variables de entorno

| Variable | Uso | Ejemplo |
|---|---|---|
| `VITE_API_URL` | Dirección base de la API | `http://localhost:3000/v1` |

Si la web corre en otra dirección o puerto, agrégala a los orígenes CORS permitidos de la API.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm test` | Corre las pruebas, sin necesidad de la API |
| `npm run lint` | Revisa el código con ESLint |
| `npm run build` | Revisa los tipos y genera `dist/` |

## Estructura

```text
src/
  app/        Rutas, protección de sesión y estilos globales
  auth/       Registro, ingreso y sesión
  cambio/     Tipo de cambio en vivo y cotizador
  historial/  Consulta por fechas
  shared/     Dinero, fechas, cliente HTTP y componentes comunes
```

## Decisiones

- **La lógica vive en composables y stores.** Los componentes solo presentan datos. ESLint impide que un archivo `.vue` llame a la API directamente.
- **La cotización es referencial.** La web calcula con `decimal.js` y las mismas reglas de la API para responder al instante. El monto definitivo es el que devuelve la API al registrar la operación, y la web avisa si el tipo de cambio varió.
- **El tipo de cambio se actualiza cada 30 segundos**, el mismo ritmo de la API. La consulta se pausa si la pestaña está oculta. Si una actualización falla, se sigue cotizando con el último tipo recibido.
- **No se repite una operación a ciegas.** Si se corta la conexión al confirmar, la operación pudo haberse registrado. La web lo dice y lleva al historial. En producción agregaría una clave de idempotencia en la API.
- **No se convierte un monto de otra moneda en silencio.** Si se pega `US$ 100` con soles elegidos, la web pide revisar la moneda y no cotiza.
- **El historial llega de 20 en 20.** El botón «Ver más» trae la página siguiente del mismo rango, sin repetir operaciones si se registró otra entre medio.
- **El token se guarda en `sessionStorage`.** Resiste una recarga y se borra al cerrar la pestaña, pero un script malicioso podría leerlo. En producción usaría una cookie `HttpOnly`.
- **Las fechas usan la hora de Lima**, sin importar la zona horaria del dispositivo.
- **Accesibilidad:** los errores están unidos a su campo y reciben el foco, el resultado se anuncia a lectores de pantalla y las animaciones se desactivan con `prefers-reduced-motion`.
