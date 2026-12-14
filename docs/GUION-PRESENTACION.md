# Guion de la presentación — Presentacion-EFT.pptx

**Duración objetivo:** 13–14 minutos + preguntas.  
**Formato:** presentación individual; cualquiera de los dos integrantes debe poder usarla completa.  
**Regla:** no leer las diapositivas; usarlas como apoyo. Los números y nombres de archivo son evidencia.

## Diapositiva 1 — Portada (0:00–0:30)

> Buenas tardes. Somos Sebastián Antipán y Benjamín Sandoval. Presentamos **Ferretería Los Maestros**, la Evaluación Final Transversal de DSY1104. La presentación recorre los nueve puntos que el docente pidió en el mensaje del 8 de diciembre: CRUD completo, refresh tokens, seguridad, sesión, servicios, Swagger, concurrencia, pruebas y documentación.

## Diapositiva 2 — De la EP3 a la EFT (0:30–1:30)

> Partimos de la EP3, que ya tenía catálogo, categorías y boletas con JWT. El mensaje del docente agregó una lista concreta: completar los CRUD, implementar renovación de tokens, endurecer la configuración, validar la sesión, separar servicios y ordenar la concurrencia. La base actual cubre los nueve puntos con evidencia en código y pruebas.

> No voy a leer las nueve tarjetas; destaco las tres que más cambiaron el diseño: **refresh tokens con rotación**, **protección de concurrencia** y **sesión validada con `/auth/me`**.

## Diapositiva 3 — Arquitectura (1:30–2:30)

> La aplicación tiene dos procesos. React corre en el puerto 5173 y Spring Boot en el 8080. El navegador nunca accede a la base: pasa por Axios, luego por el filtro de Spring Security, después por controllers, services y repositories, y recién ahí llega a H2.

> Los controllers reciben HTTP y delegan. Los services contienen las reglas: stock, totales, estados, usuarios, refresh tokens. Los repositories usan JPA. La seguridad es una capa transversal; el filtro JWT se ejecuta antes del controller.

> La base es H2 en archivo, en `backend/data/eftdb`. Es una decisión de simplicidad para el examen; con JPA, cambiar a PostgreSQL o MySQL es principalmente cambiar el datasource.

## Diapositiva 4 — Modelo de datos (2:30–3:30)

> La cadena principal es Usuario → Boleta → DetalleBoleta → Producto → Categoría. Un usuario tiene muchas boletas; una boleta tiene muchos detalles; cada detalle referencia un producto y una categoría.

> Hay dos entidades de apoyo. **RefreshToken** cuelga de Usuario y guarda solo el hash SHA-256, la expiración y el estado de revocación. **Correlativo** es una fila que genera el número de boleta.

> Dos reglas importantes: el detalle guarda el precio unitario del momento de la compra, para que un cambio posterior de precio no altere una boleta histórica; y el stock y el total se validan y calculan en el servidor. El frontend puede mostrar un total estimado, pero el definitivo es del backend.

## Diapositiva 5 — Roles y permisos (3:30–4:15)

> Hay tres roles. El ADMIN administra todo. El VENDEDOR consulta catálogo y ve todas las boletas, pero no modifica. El CLIENTE compra y solo ve sus propias boletas.

> La autorización real está en el backend: `@PreAuthorize` en los controllers y comprobaciones de propiedad en los services. El frontend oculta botones y redirige, pero eso es experiencia de usuario, no seguridad. Si un CLIENTE llama directamente a `/usuarios`, la API responde 403.

## Diapositiva 6 — JWT + refresh token (4:15–5:30)

> Hay dos credenciales. El access token es un JWT HS256 con `sub`, `nombre`, `rol`, `iat` y `exp`; dura dos horas. El refresh token es un valor opaco aleatorio de 256 bits; en la base se guarda su hash SHA-256 y dura siete días.

> El login emite ambos. En cada petición, el filtro valida firma, expiración y que la cuenta esté activa. Si el access expira, el cliente llama a `/auth/refresh`. El servicio busca el hash, comprueba que no esté revocado ni vencido, **revoca el usado** y emite un par nuevo. Si se reutiliza un token ya rotado, responde 401.

> Al cerrar sesión, `/auth/logout` revoca el refresh. También se revocan todos los refresh de una cuenta cuando se desactiva o cambia su contraseña. El rol efectivo se lee de la base; el claim del JWT no manda. Por eso un usuario desactivado deja de pasar el filtro.

## Diapositiva 7 — Sesión en el frontend (5:30–6:30)

> Al cargar la página, `AuthProvider` lee `localStorage` y, si hay token, activa el estado `validando` y llama a `/auth/me`. Mientras dura, las rutas privadas muestran **«Validando sesión…»** y no la interfaz.

> Si el access expiró, el interceptor de respuesta detecta el 401, pide un refresh y reintenta la petición original una sola vez. Si varias peticiones fallan a la vez, comparten una única renovación: eso es el *single-flight*. Así no se rota dos veces el mismo refresh.

> Si el refresh falla, se borra la sesión, se emite un evento y las rutas protegidas redirigen al login. La petición reintentada lleva una marca para no entrar en un bucle.

## Diapositiva 8 — Gestión de usuarios (6:30–7:15)

> El ADMIN puede crear, editar, cambiar rol y activar o desactivar. No borramos usuarios: los desactivamos para conservar la trazabilidad de las boletas. El borrado físico rompería el historial.

> El registro público es `POST /auth/registro`; siempre crea un CLIENTE activo. Hay dos reglas de protección: un admin no puede desactivarse a sí mismo y siempre debe quedar al menos un admin activo. Al desactivar o cambiar contraseña se revocan los refresh tokens. El controlador está documentado en Swagger.

## Diapositiva 9 — Boletas (7:15–8:15)

> Crear una boleta valida stock, lo descuenta, guarda el precio unitario y calcula el total. La boleta puede estar PENDIENTE, PAGADA o ANULADA. Anular repone el stock; ANULADA es final. No se vuelve a PENDIENTE.

> Editar solo se permite en PENDIENTE: se devuelve el stock de los ítems anteriores, se valida el nuevo, se descuenta y se recalcula el total. Eliminar solo se permite si no está pagada; una PAGADA primero se anula. El CLIENTE ve solo sus boletas; el VENDEDOR ve todas; el ADMIN gestiona.

> El número de boleta sale del correlativo bloqueado: `BOL-00001`, `BOL-00002`, etc.

## Diapositiva 10 — Concurrencia (8:15–9:00)

> El problema es la sobreventa: dos hilos leen el mismo stock, ambos creen que hay 3 disponibles y venden 3; el stock termina en negativo. La solución es bloquear el producto con `PESSIMISTIC_WRITE` antes de leer el stock. Los productos se bloquean en orden ascendente de ID para evitar deadlocks. El segundo hilo espera, y cuando entra ve el stock actualizado.

> El número de boleta se protege con la fila `BOLETA` de la tabla `correlativos`, bloqueada en la misma transacción. Si la transacción falla, el incremento se revierte.

> La prueba automatizada lo confirma: con stock 5 y dos compras de 3, una responde OK y la otra «Stock insuficiente», y el stock queda en 2. Con stock 10 y dos compras de 1, ambas avanzan, los números son distintos y el stock queda en 8.

## Diapositiva 11 — Configuración segura (9:00–9:45)

> La clave JWT no tiene valor por defecto: se exige `JWT_SECRET` y el servicio falla al iniciar si falta o mide menos de 32 bytes. La consola H2 está apagada por defecto; se habilita solo con `H2_CONSOLE_ENABLED=true`. CORS está restringido a orígenes configurados. CSRF está desactivado porque la API es stateless y usa Bearer, no cookies de sesión.

> Las contraseñas usan BCrypt, los DTOs se validan y los errores no exponen stack traces. Tampoco versionamos `data/`, `target/`, `node_modules/`, `dist/`, `.env` ni claves. Las pruebas usan una clave de test declarada en las clases de test, no la de producción.

## Diapositiva 12 — Contrato y servicios (9:45–10:30)

> Swagger está en `/swagger-ui/index.html` y el JSON OpenAPI en `/v3/api-docs`. El controlador de usuarios está documentado con `@Tag`, `@Operation` y `@SecurityRequirement`. En total son 27 endpoints.

> En el frontend hay una capa de servicios: Auth, Usuario, Producto, Categoría y Boleta. Las páginas no llaman a Axios directo; el cliente centraliza base URL, token y manejo del 401. Los DTOs evitan exponer la contraseña o relaciones internas.

## Diapositiva 13 — Pruebas (10:30–11:15)

> Tenemos 22 pruebas de backend con JUnit 5 y MockMvc sobre H2 en memoria, y 49 de frontend con Vitest y Testing Library. Cubren login, refresh, logout, usuarios, registro, boletas, categorías, concurrencia, cliente Axios, contexto de sesión, rutas, y validaciones.

> El núcleo lógico tiene cobertura alta: API 91%, auth 97% y validaciones 96% de líneas. Las páginas restantes se validan en la demo y en pruebas manuales. Se ejecutan con `.\mvnw.cmd test`, `npm run test:run` y `npm run build`.

## Diapositiva 14 — Demo (11:15–12:00)

> La demo sigue este orden. Login admin y recarga de `/productos`: se ve el estado «Validando sesión…». Luego cambio el access token en `localStorage` y recargo; el interceptor hace refresh y la app sigue. Después alta/edición/desactivación de usuario, registro de cliente, compra, edición de una boleta PENDIENTE, pago, anulación, stock repuesto y Swagger.

> Antes de mostrar: backend con `JWT_SECRET`, frontend en 5173, consola H2 apagada. Usuarios demo: `admin/admin123`, `vendedor/vendedor123`, `cliente/cliente123`.

## Diapositiva 15 — Trabajo en equipo (12:00–12:30)

> Nos dividimos la preparación: yo backend y seguridad; Benjamín frontend y pruebas. Pero la presentación es individual, así que ambos podemos explicar el flujo completo. Compartimos modelo de datos, reglas de boletas, documentación y demo. En GitHub trabajamos con ramas y PR revisados, y cada uno firma sus commits con su identidad.

## Diapositiva 16 — Cierre y preguntas (12:30–13:00)

> Para cerrar: dos tokens, refresh guardado como hash, lock pesimista para el stock, renovación single-flight y seguridad en el backend. El repositorio y la documentación están en `github.com/SAAB85/FULLSTACK_EFT`. Gracias. ¿Preguntas?

## Diapositiva 17 — Anexo (no se presenta)

Usarla solo si piden ubicar un archivo o un comando. Tiene el mapa de backend y frontend, y las variables de entorno.

## Si el tiempo es más corto

Para 7–8 minutos, presentar en este orden: 1, 2 (solo lo esencial), 3, 6, 7, 9, 10, 13 y 16. Omitir 4, 5, 8, 11, 12, 14 y 15, pero tenerlas listas para preguntas.

## Cómo responder preguntas

1. Escuchar completa.
2. Responder en una frase y luego dar la evidencia (archivo, prueba o demo).
3. Si no se sabe, decir que no se recuerda el detalle y ofrecer buscarlo en el código; no inventar.
4. Si piden modificar algo, seguir el reto correspondiente de `GUIA-EXAMEN.md`.
