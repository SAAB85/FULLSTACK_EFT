# Banco de preguntas técnicas

Respuestas pensadas para defender el proyecto **Ferretería Los Maestros — DSY1104**.
Se recomienda ensayar en voz alta; las respuestas están resumidas, no para leer textualmente.

## 1. Arquitectura y proyecto

**1. ¿Qué problema resuelve la aplicación?**  
Es una tienda de ferretería: administra catálogo y categorías, registra clientes, permite comprar y gestiona boletas con distintos roles (ADMIN, VENDEDOR, CLIENTE).

**2. ¿Qué cambió respecto de la EP3?**  
Se completaron los CRUD pendientes (usuarios, registro de clientes y boletas), se implementó refresh token con rotación y revocación, se endureció la configuración (JWT_SECRET obligatorio, H2 console desactivada), se validó la sesión con `/auth/me`, se separaron los servicios del frontend, se protegió la concurrencia y se agregaron pruebas y documentación.

**3. ¿Cuál es la arquitectura general?**  
SPA React en el puerto 5173 que consume una API REST Spring Boot en el puerto 8080. El backend se divide en controllers, services, repositories, entidades, seguridad y manejo de excepciones. La base es H2 en archivo.

**4. ¿Por qué separar frontend y backend?**  
Cada uno tiene una responsabilidad: React maneja la interfaz y el estado de presentación; Spring Boot concentra datos, reglas de negocio y seguridad. El frontend nunca accede directamente a la base.

**5. ¿Por qué un solo servicio Spring Boot y no varios microservicios?**  
El alcance es una API REST para una ferretería. La separación por capas mantiene el código modular y comprensible; dividir en microservicios agregaría despliegue, comunicación y consistencia distribuida sin beneficio real para este tamaño. Si escalara, se podrían separar usuarios, catálogo y ventas.

**6. ¿Qué es un DTO y por qué se usa?**  
Es un objeto de transferencia con el contrato de entrada/salida. Evita exponer entidades JPA, relaciones perezosas o campos sensibles (como `password`), y permite validar con anotaciones. Ejemplo: `UsuarioResponse` no incluye contraseña.

**7. ¿Dónde viven las reglas de negocio?**  
En los services (`BoletaService`, `UsuarioService`, `RefreshTokenService`, etc.). Los controllers reciben HTTP y delegan; los repositories solo consultan; las entidades representan el estado persistente.

**8. ¿Cómo se comunican frontend y backend?**  
Axios envía JSON a `/api/v1`; las páginas llaman a servicios (`ProductoService`, `UsuarioService`, etc.) que usan una instancia central de Axios con interceptor de token. La URL base viene de `VITE_API_URL`.

**9. ¿Qué es CORS y cómo se configuró?**  
CORS es el mecanismo del navegador que restringe peticiones entre orígenes. Se permiten los orígenes de `CORS_ORIGENES` (por defecto localhost y 127.0.0.1 en 5173 y 4173), con métodos GET/POST/PUT/PATCH/DELETE/OPTIONS y headers Authorization y Content-Type.

**10. ¿Cómo se manejan los errores en la API?**  
Con `@RestControllerAdvice` (`ApiExceptionHandler`). Traduce excepciones a JSON con códigos 400, 401, 403, 404, 409 y, en validaciones, agrega el mapa `campos`. No se exponen stack traces.

**11. ¿Qué base de datos se usa y por qué?**  
H2 en archivo (`jdbc:h2:file:./data/eftdb`) para no requerir un servidor externo en el examen. Se usa JPA, por lo que migrar a PostgreSQL o MySQL es principalmente cambiar el datasource y el driver.

**12. ¿Qué significa `spring.jpa.open-in-view=false`?**  
Cierra el contexto de persistencia al terminar la transacción; evita consultas perezosas accidentales durante la serialización JSON. Las relaciones que se devuelven se cargan dentro de la transacción.

## 2. Modelo de datos y reglas de negocio

**13. ¿Cuáles son las entidades?**  
Usuario, Categoria, Producto, Boleta, DetalleBoleta, RefreshToken y Correlativo.

**14. ¿Cómo se relacionan?**  
Un usuario tiene muchas boletas y muchos refresh tokens. Una boleta tiene muchos detalles. Un producto aparece en muchos detalles y pertenece a una categoría. El correlativo es una fila de contador para los números de boleta.

**15. ¿Qué campos tiene Usuario?**  
`id`, `username` único, `password` con hash BCrypt, `nombre`, `rol` (ADMIN/VENDEDOR/CLIENTE), `activo` y `creadoEn`.

**16. ¿Por qué RefreshToken es una entidad separada?**  
Permite múltiples sesiones, revocar por sesión, guardar fecha de expiración y rotar. Solo se guarda el hash del token, no el valor original.

**17. ¿Qué es DetalleBoleta?**  
La línea de la boleta: producto, cantidad, precio unitario y subtotal. Guarda el precio del momento de la compra para que un cambio futuro del producto no altere boletas históricas.

**18. ¿Quién calcula el total de una boleta?**  
El backend, en `BoletaService.crear/actualizar`. El frontend muestra un total estimado, pero la API recalcula con los precios de la base y no confía en el cliente.

**19. ¿Qué estados tiene una boleta?**  
`PENDIENTE`, `PAGADA` y `ANULADA`. PENDIENTE puede pasar a PAGADA o ANULADA; PAGADA puede anularse; ANULADA no admite más cambios de estado. No se vuelve a PENDIENTE.

**20. ¿Qué pasa al anular una boleta?**  
Se repone el stock de todos sus detalles y queda en estado ANULADA. Se bloquean los productos para evitar carreras.

**21. ¿Qué se puede editar en una boleta?**  
Solo ADMIN y solo si está PENDIENTE. Se reemplazan los ítems, se devuelve el stock de los anteriores, se valida/descuenta el nuevo, se recalcula el total con precios actuales y se actualiza la observación.

**22. ¿Cuándo se puede eliminar una boleta?**  
Solo ADMIN. Una boleta PAGADA no se elimina: primero se anula. Una PENDIENTE se puede eliminar y devuelve el stock. Una ANULADA ya devolvió el stock, así que se elimina sin tocarlo.

**23. ¿Cómo se gestionan los usuarios?**  
El ADMIN lista, crea, edita, cambia rol y activa/desactiva. No se borra físicamente. Un admin no puede desactivarse ni quitarse su rol; debe quedar al menos un admin activo. Al desactivar o cambiar contraseña se revocan refresh tokens.

**24. ¿Qué es el registro público de clientes?**  
`POST /api/v1/auth/registro` es público y crea siempre un usuario con rol CLIENTE y activo. No permite elegir rol. Si el username existe, responde 400.

**25. ¿Por qué no se elimina físicamente un usuario?**  
Porque las boletas referencian al cliente. Borrarlo rompería el historial. Se usa borrado lógico (`activo=false`) y se conserva la trazabilidad.

**26. ¿Cómo se evita que los usuarios repitan username?**  
`UsuarioRepository.existsByUsernameIgnoreCase` en creación y registro, más la restricción única en la tabla.

**27. ¿Qué es el correlativo?**  
Una fila en `correlativos` con nombre `BOLETA` y un valor numérico. Al crear una boleta se bloquea, se incrementa y se formatea `BOL-00001`. Si la transacción falla, el incremento también se revierte.

**28. ¿Qué pasa si dos clientes compran el último producto?**  
Los productos se bloquean con `PESSIMISTIC_WRITE` antes de validar stock. El primero descuenta; el segundo, al obtener el lock, ve el stock actualizado y recibe «Stock insuficiente».

**29. ¿Qué pasa si se agrega el mismo producto dos veces en el cuerpo?**  
`agruparCantidades` suma cantidades por `productoId` y la tabla de detalles tiene una restricción única por boleta y producto.

**30. ¿Qué pasa si se intenta eliminar una categoría con productos?**  
El service lo rechaza con 400: la integridad referencial y la regla de negocio lo impiden.

**31. ¿Qué pasa si se intenta eliminar un producto que está en boletas?**  
Se rechaza con 400 porque existe un detalle asociado. Si no tiene boletas, se elimina.

**32. ¿Qué pasa con los datos al reiniciar?**  
H2 en archivo conserva los datos en `backend/data/`. Si se borra esa carpeta, al arrancar se crean los usuarios, categorías, productos y correlativo iniciales.

**33. ¿Cómo se carga la base de demostración?**  
`DataInitializer` implementa `CommandLineRunner`; solo inserta cuando las tablas están vacías. Crea admin/vendedor/cliente, categorías y productos.

## 3. API REST y Spring Boot

**34. ¿Qué es Spring Boot?**  
Framework que simplifica Spring: autoconfiguración, servidor embebido (Tomcat), starters y manejo de dependencias. Permite ejecutar la API con `spring-boot:run` y empaquetarla como JAR.

**35. ¿Qué es la inversión de control / inyección de dependencias?**  
Spring crea y administra los objetos (beans). Las clases reciben sus dependencias por constructor; eso facilita pruebas y desacopla. Ejemplo: `BoletaService` recibe repositories por constructor.

**36. ¿Qué hace un controller?**  
Expone rutas HTTP, recibe parámetros y cuerpos validados, y delega en el service. No debería contener reglas de negocio extensas.

**37. ¿Qué hace un repository?**  
Interfaz de Spring Data JPA para consultar/guardar entidades. Puede derivar consultas por nombre (`findByUsername`) o usar `@Query` y `@Lock`.

**38. ¿Qué es JPA/Hibernate?**  
JPA es la especificación de persistencia; Hibernate es la implementación que mapea entidades Java a tablas y genera SQL.

**39. ¿Qué es `@Transactional`?**  
Define una unidad atómica: si algo falla hace rollback; si termina, hace commit. En este proyecto se usa en operaciones que modifican stock, boletas, usuarios y tokens. Importa que el proxy de Spring intercepte la llamada (por eso se llama desde otro bean, no desde el mismo método).

**40. ¿Qué validaciones se usan?**  
Anotaciones Jakarta Validation en DTOs: `@NotBlank`, `@NotNull`, `@Size`, `@Min`, `@DecimalMin`, `@Positive`, `@Pattern`, `@Valid`. El resultado se convierte en 400 con detalle por campo.

**41. ¿Cómo se documenta la API?**  
Con springdoc-openapi: `@Tag`, `@Operation`, `@SecurityRequirement`, `@SecurityScheme`; Swagger UI queda en `/swagger-ui/index.html` y el JSON OpenAPI en `/v3/api-docs`. `UsuarioController` está documentado con esas anotaciones.

**42. ¿Qué códigos HTTP usa la API?**  
200 lectura/actualización, 201 creación, 204 sin contenido, 400 validación/regla, 401 no autenticado, 403 sin permiso, 404 no encontrado, 409 conflicto de integridad.

**43. ¿Qué es un `record` de Java y por qué se usa en DTOs?**  
Es una clase inmutable y concisa con constructor, getters, equals, hashCode y toString. Los DTOs de entrada/salida son records porque representan datos sin lógica mutable.

**44. ¿Qué es BCrypt?**  
Algoritmo de hash de contraseñas con sal y factor de trabajo. `BCryptPasswordEncoder` cifra al guardar y verifica con `matches`; nunca se compara la contraseña en claro.

**45. ¿Cómo se manejan los errores de autenticación?**  
`BadCredentialsException` → 401 «Usuario o contraseña incorrectos»; `DisabledException` → 401 «La cuenta está desactivada»; token inválido/expirado → 401; sin rol → 403.

**46. ¿Cómo se configura CORS y por qué?**  
`CorsConfigurationSource` en `SecurityConfig` con orígenes desde `app.cors.origenes`. Sin CORS, el navegador bloquearía a React (5173) llamando a la API (8080).

**47. ¿Qué diferencia hay entre CORS y CSRF?**  
CORS restringe qué origen puede *leer* respuestas de otro origen. CSRF es un ataque que aprovecha cookies enviadas automáticamente. Aquí no usamos cookies de sesión y el token va en header, por eso CSRF está deshabilitado; si se usaran cookies habría que reconsiderarlo.

**48. ¿Qué es H2 console y cómo está protegida?**  
Es una consola web para ver la base. Está desactivada por defecto (`H2_CONSOLE_ENABLED=false`); si se habilita por entorno, `SecurityConfig` permite `/h2-console/**`. No debe quedar activa en producción.

**49. ¿Por qué `spring.h2.console.enabled` usa variable de entorno?**  
Para que la consola no sea un acceso accidental en producción. El valor por defecto es `false`; solo se activa explícitamente para demo o desarrollo local.

**50. ¿Qué es `springdoc`?**  
Librería que genera OpenAPI desde las anotaciones y controllers. Sirve para documentar, probar y explicar el contrato.

**51. ¿Qué es MockMvc?**  
Utilidad de Spring Test que simula peticiones HTTP contra el contexto de la aplicación sin levantar un servidor real. Permite verificar status, JSON y seguridad en las pruebas.

**52. ¿Qué es `@PreAuthorize`?**  
Anotación de Spring Security que evalúa una expresión antes de ejecutar el método; por ejemplo `hasRole('ADMIN')` o `hasAnyRole('ADMIN','CLIENTE')`.

**53. ¿Cómo se aplican las reglas de acceso de boletas?**  
El controller permite la ruta a autenticados; el service distingue si es CLIENTE (solo propias) o ADMIN/VENDEDOR (todas). El CLIENTE no puede crear como VENDEDOR por `@PreAuthorize`; y un VENDEDOR no puede crear/editar.

**54. ¿Qué diferencia hay entre un servicio y un microservicio?**  
Un servicio es una unidad lógica dentro de la aplicación (por ejemplo `BoletaService`). Un microservicio es un proceso desplegable independiente con su propia API y datos. Este proyecto tiene un solo proceso backend con varios servicios internos.

## 4. Seguridad: JWT, refresh token y roles

**55. ¿Autenticación y autorización son lo mismo?**  
No. Autenticación es «quién eres» (login/contraseña → token). Autorización es «qué puedes hacer» (rol/permisos → 403 si no alcanza).

**56. ¿Qué es un JWT?**  
JSON Web Token: un token firmado con tres partes (header, payload, firma). El payload es Base64 URL, no cifrado: cualquiera puede leerlo; la firma impide modificarlo sin la clave.

**57. ¿Qué algoritmo y clave se usan?**  
HS256 (HMAC-SHA256) con una clave simétrica de al menos 32 bytes tomada de `JWT_SECRET`. La clave no está en el repositorio.

**58. ¿Qué claims incluye el JWT?**  
`sub` (username), `nombre`, `rol`, `iat` (emitido) y `exp` (expiración). El rol del claim es informativo; la autorización efectiva usa el rol cargado de la base.

**59. ¿Dónde se guarda el access token?**  
En `localStorage`, dentro de `eft.sesion`. El interceptor de Axios lo envía como `Authorization: Bearer <token>`.

**60. ¿Cómo se valida un JWT en cada petición?**  
`JwtAuthenticationFilter` lo extrae, valida firma y expiración, consulta el usuario en la base, comprueba que esté activo, crea la autenticación con sus roles actuales y la deja en el `SecurityContext`.

**61. ¿Por qué la clave JWT es obligatoria?**  
Para que no quede una clave por defecto conocida en el repositorio. Si `JWT_SECRET` falta o mide menos de 32 bytes, `JwtService` falla al iniciar.

**62. ¿Por qué no se guarda el refresh token tal cual?**  
Porque si se filtra la base, el atacante tendría credenciales para renovar sesiones. Se guarda el hash SHA-256; el valor original solo lo tiene el cliente.

**63. ¿Por qué SHA-256 y no BCrypt para el refresh?**  
El refresh es un valor aleatorio de 256 bits, no una contraseña de baja entropía. Se puede buscar por hash directo para localizar la sesión; BCrypt con sal obligaría a recorrer todos los registros.

**64. ¿Cómo funciona el refresh token?**  
Login → recibe token opaco → lo guarda el cliente → `POST /auth/refresh` con ese token → el servidor busca el hash, verifica no revocado/no vencido, revoca ese token y emite access + refresh nuevos.

**65. ¿Qué pasa si alguien reutiliza un refresh ya rotado?**  
Está marcado como revocado; la API responde 401. El frontend, al no poder renovar, limpia la sesión y manda al login.

**66. ¿Cómo se revoca al cerrar sesión?**  
`POST /auth/logout` con el refresh token; el service lo marca `revocado=true` y registra la fecha. Responde 204 y es idempotente.

**67. ¿Se pueden revocar los access tokens?**  
No de forma individual: son stateless hasta expirar. Si se desactiva la cuenta, el filtro rechaza el JWT porque comprueba `isEnabled`. Si se cambia la contraseña, se revocan los refresh tokens, pero el access vigente sigue hasta su expiración; es un trade-off conocido.

**68. ¿Qué pasa al cambiar el rol de un usuario?**  
El siguiente request carga el rol actual de la base, porque el filtro no usa el claim `rol` para decidir. El cambio se refleja casi de inmediato.

**69. ¿Qué pasa cuando se desactiva un usuario?**  
Se revocan todos sus refresh tokens y el filtro deja de aceptar su JWT porque `isEnabled` es falso. El login también falla con 401.

**70. ¿Por qué `/auth/refresh` y `/auth/logout` son públicos?**  
Porque el access token puede estar expirado y el refresh token es la credencial que autoriza la renovación o el cierre. El endpoint de refresh valida el token opaco; el logout revoca sin necesitar acceso.

**71. ¿Qué pasa si el access token expiró?**  
La petición normal recibe 401; el interceptor pide un refresh; si lo consigue, reintenta la solicitud original con el token nuevo. Si no, la sesión se cierra.

**72. ¿Qué es el single-flight del refresh?**  
Si varias peticiones reciben 401 al mismo tiempo, comparten una sola promesa de refresh. Así no se rota dos veces el mismo token y no se pisan las sesiones.

**73. ¿Cómo evitas un bucle infinito de 401?**  
La petición reintentada lleva `_reintentado=true` y el interceptor no vuelve a renovar. Además, los endpoints de credenciales no disparan refresh.

**74. ¿Por qué `localStorage` y no una cookie httpOnly?**  
Es más simple y permite persistir la sesión sin manejar cookies. La contrapartida es que `localStorage` es accesible por JavaScript si hay XSS. Como mejora, se podría usar refresh token en cookie httpOnly/Secure/SameSite y access en memoria.

**75. ¿Qué es un ataque XSS y cómo se relaciona?**  
XSS permite inyectar JavaScript en la página y leer `localStorage`. Por eso se recomienda escapar entradas, no usar HTML no confiable y, en producción, migrar a cookies httpOnly.

**76. ¿Qué es un ataque CSRF y por qué está deshabilitado?**  
CSRF aprovecha cookies enviadas automáticamente. Como el JWT viaja en el header `Authorization` y no en una cookie de sesión, el navegador no lo envía solo; por eso no aplica el mismo riesgo. Si se usaran cookies, habría que activar CSRF.

**77. ¿Qué es `@PreAuthorize("hasRole('ADMIN')")`?**  
Una regla de autorización a nivel de método/clase que Spring Security evalúa antes de ejecutarlo. Si el rol no coincide, responde 403.

**78. ¿Por qué el controlador de usuarios está a nivel de clase con `@PreAuthorize`?**  
Porque todas sus operaciones son de administración; aplicarlo a la clase evita repetir la misma regla en cada método.

**79. ¿Qué hace `UsuarioDetailsService`?**  
Implementa `UserDetailsService`: busca el usuario por username, arma un `User` con su contraseña, rol y estado (`disabled(!activo)`), que Spring Security usa para autenticar y para el filtro.

**80. ¿Qué diferencia hay entre 401 y 403?**  
401 = no autenticado o credencial inválida. 403 = autenticado, pero sin permiso para esa operación.

**81. ¿Qué pasa si el admin intenta desactivarse a sí mismo?**  
El service lo rechaza con 400. También impide quitarse el rol ADMIN y asegura que quede al menos un administrador activo.

**82. ¿Qué pasa si se intenta acceder a `/usuarios` con rol CLIENTE?**  
El backend responde 403. En el frontend, `RutaConRol` redirige a `/no-autorizado`, pero la seguridad real es la del backend.

**83. ¿Qué se puede mejorar en seguridad?**  
Cookie httpOnly para refresh, detección de reutilización de refresh token por familia, rate limiting en login, HTTPS, política de contraseñas más fuerte, rotación de la clave JWT y una lista de revocación si se requiere invalidar access tokens.

## 5. Frontend React

**84. ¿Qué es React?**  
Una biblioteca para construir interfaces con componentes y estado. Se actualiza el DOM de forma declarativa; acá se usa React 19 con Vite y React Router 7.

**85. ¿Qué es JSX?**  
Sintaxis que permite escribir UI con etiquetas dentro de JavaScript; Vite la transforma a JavaScript.

**86. ¿Qué hooks se usan?**  
`useState` para estado local, `useEffect` para cargar datos/escuchar eventos, `useCallback` para funciones estables y `useContext` vía `useAuth` para la sesión.

**87. ¿Qué es el Context de autenticación?**  
`AuthContext` comparte sesión, rol, estado de validación, `iniciarSesion` y `cerrarSesion` con toda la app sin pasar props por cada nivel.

**88. ¿Cómo se protegen las rutas en el frontend?**  
`RutaProtegida` exige sesión y muestra «Validando sesión…» mientras se consulta `/auth/me`; `RutaConRol` exige roles específicos. Aun así, el backend vuelve a validar cada endpoint.

**89. ¿Qué hace `AuthProvider` al montar?**  
Lee `localStorage`. Si hay token, marca `validando=true` y consulta `/auth/me`. Si la sesión guardada expiró, el interceptor puede renovarla antes de que `/auth/me` responda. Al terminar, actualiza usuario/rol y desactiva el estado de validación.

**90. ¿Cómo se guarda la sesión?**  
`auth/sesion.js` usa `localStorage` con la clave `eft.sesion`; guarda token, refresh token, username, nombre, rol y duraciones. `borrarSesion()` la elimina.

**91. ¿Cómo se renueva el token en el frontend?**  
El interceptor de respuesta de `api/client.js` detecta 401, pide `/auth/refresh`, guarda los tokens nuevos, emite el evento `eft:sesion-actualizada` y reintenta la petición original.

**92. ¿Cómo se entera React de los tokens nuevos?**  
`AuthProvider` escucha `eft:sesion-actualizada` y actualiza el estado de sesión. El evento `eft:sesion-expirada` limpia la sesión y redirige.

**93. ¿Por qué las páginas no llaman a Axios directamente?**  
Para mantener una capa de servicios: centraliza rutas, payload y manejo de respuestas. Facilita cambiar la API, probar con mocks y mantener coherencia. El docente lo pidió explícitamente con `ProductoService.js` y `UsuarioService.js`.

**94. ¿Qué validaciones de formulario hay?**  
Funciones puras en `src/validaciones/` (login, registro, usuario, producto) que devuelven un objeto de errores por campo. Los componentes muestran `invalid-feedback` y bloquean el envío si hay errores.

**95. ¿Cómo se maneja el formulario de usuarios?**  
`AdminUsuarios` permite crear/editar, cambiar rol y activar/desactivar. El formulario de edición deshabilita el username y no envía contraseña si queda vacía. El propio admin no puede desactivarse (botón deshabilitado y backend lo valida).

**96. ¿Cómo se editó la boleta en el frontend?**  
`BoletaDetalle` carga todos los productos en modo edición, precarga las cantidades de la boleta y calcula el disponible como `stock actual + cantidad original`. Envía `PUT /boletas/{id}` con los ítems y la observación.

**97. ¿Qué pasa si el usuario refresca la página en una ruta privada?**  
El `AuthProvider` vuelve a validar con `/auth/me`. Mientras tanto, la ruta protegida muestra «Validando sesión…» y no la interfaz privada. Si el access expiró, el interceptor hace refresh y reintenta.

**98. ¿Por qué se muestra «Validando sesión…»?**  
Para no mostrar una pantalla privada con un token vencido o una sesión que todavía no se comprobó. Es el estado que pidió el docente.

**99. ¿Qué es `useNavigate` y dónde se usa?**  
Hook de React Router para navegar por código. Se usa en Login, Registro, Navbar y al eliminar una boleta.

**100. ¿Qué pasa al cerrar sesión?**  
Se llama a `/auth/logout` con el refresh token; el backend lo revoca; se borra `localStorage`; el estado pasa a no autenticado y se navega a `/login`.

## 6. Pruebas

**101. ¿Qué pruebas tiene el backend?**  
22 pruebas con JUnit 5 y MockMvc sobre H2 en memoria: autenticación, refresh/logout, usuarios, boletas, categorías, concurrencia y carga de contexto.

**102. ¿Qué pruebas tiene el frontend?**  
49 pruebas con Vitest y Testing Library: cliente Axios (refresh y single-flight), AuthContext, rutas protegidas, Navbar, registro, administración de usuarios y validaciones.

**103. ¿Por qué MockMvc en vez de probar solo el service?**  
Porque valida el contrato HTTP completo: status, JSON, filtros de seguridad y reglas. Es una prueba de integración liviana.

**104. ¿Cómo se prueba la concurrencia?**  
`BoletaConcurrencyTest` lanza dos hilos con `CountDownLatch`, ambos compran a la vez. Verifica que con stock 5 y dos compras de 3 solo una tenga éxito y que el stock quede en 2; con dos compras de 1 y stock 10, ambas tengan éxito, el stock quede en 8 y los números sean distintos.

**105. ¿Cómo se aísla la base en las pruebas?**  
`ApiTestBase` configura `jdbc:h2:mem:efttest` con `create-drop` y un JWT de prueba. No se toca `./data/eftdb`.

**106. ¿Cómo se prueba el refresh en el frontend?**  
`src/api/client.test.js` simula Axios, un 401 y la respuesta de `/auth/refresh`; verifica que guarde la sesión nueva, reintente la petición original y, si el refresh falla, limpie la sesión. También prueba que dos 401 simultáneos compartan una sola renovación.

**107. ¿Qué no cubren las pruebas?**  
Algunas páginas (Productos, Tienda, Boletas, Categorías, BoletaDetalle) se validan manualmente en la demo. La cobertura global ronda el 40 % de líneas; el núcleo de seguridad, sesión, API y validaciones supera el 90 %. La pauta del 8-12 no exige un porcentaje.

**108. ¿Cómo agregarías una prueba nueva?**  
Backend: extender `ApiTestBase`, hacer login con MockMvc y verificar status/JSON. Frontend: crear un `.test.js(x)` con Vitest, simular el servicio con `vi.mock` y usar `render`, `screen` y `userEvent`.

**109. ¿Por qué las pruebas no usan el `JWT_SECRET` de producción?**  
Porque las pruebas declaran su propia propiedad `app.jwt.secret` en `@SpringBootTest`; así no dependen de secretos del entorno y no tocan la configuración real.

**110. ¿Qué comando ejecuta todo?**  
Backend: `.\mvnw.cmd test` (Windows) o `./mvnw test`. Frontend: `npm run test:run`. Build: `npm run build`.

## 7. Concurrencia

**111. ¿Por qué el stock no se puede validar solo con un `if`?**  
Porque dos peticiones concurrentes podrían leer el mismo valor antes de que la otra escriba. Hace falta una transacción con bloqueo o control de versión.

**112. ¿Qué es `PESSIMISTIC_WRITE`?**  
Un lock de escritura a nivel de fila en la base: las otras transacciones que intentan bloquear/actualizar la misma fila esperan hasta el commit. En JPA se declara con `@Lock(LockModeType.PESSIMISTIC_WRITE)`.

**113. ¿Dónde se aplica?**  
En `ProductoRepository.buscarParaActualizar`, usado por `BoletaService` al crear, editar y anular, y por `ProductoService` al actualizar/eliminar. En `CorrelativoRepository.buscarParaActualizar` para la numeración.

**114. ¿Cuándo se libera el lock?**  
Al hacer commit o rollback de la transacción. Por eso las operaciones están en `@Transactional`; el lock no dura solo lo que tarda el método.

**115. ¿Cómo se evita un deadlock?**  
Los productos se bloquean en orden ascendente de ID. Si dos transacciones necesitan los mismos productos, piden los locks en el mismo orden, así no se forma un ciclo.

**116. ¿Por qué no usar `synchronized`?**  
Porque es un lock de la JVM: no funciona si hay más de una instancia del backend y no participa del rollback ni del aislamiento de la base. El lock de base de datos es el correcto.

**117. ¿Qué es `@Version` y por qué no se usó?**  
Es bloqueo optimista: cada fila tiene una versión; si dos transacciones leen la misma versión y ambas escriben, la segunda falla y debe reintentar. Se eligió pesimista por simplicidad y porque el volumen no requiere alta concurrencia; la alternativa es válida y se puede nombrar.

**118. ¿Cómo se genera el número sin duplicados?**  
La fila `BOLETA` de `correlativos` se bloquea, se incrementa y se guarda en la misma transacción. Además `numero` tiene restricción única.

**119. ¿Qué pasa si falla la creación después de consumir el correlativo?**  
La transacción hace rollback y el incremento se revierte. No queda un número consumido por una boleta que no existe.

**120. ¿Qué pasa si dos hilos compran al mismo tiempo?**  
Uno toma el lock del producto y completa; el otro espera. Cuando el primero termina, el segundo lee el stock actualizado y decide si puede o si recibe «Stock insuficiente». Está probado.

**121. ¿Qué pasa si se edita una boleta mientras otro la paga?**  
Ambas operaciones bloquean la boleta; la segunda ve el estado actualizado. Si está PAGADA, la edición se rechaza; si la edición estaba antes, el pago espera a que termine.

**122. ¿Se podían usar dos API y un `synchronized`?**  
No, `synchronized` solo coordina dentro de una JVM. Con dos instancias, el lock de base de datos es necesario. El proyecto está preparado para eso con `SELECT ... FOR UPDATE`.

## 8. Preguntas trampa y de cierre

**123. ¿La seguridad está en el frontend?**  
No. El frontend solo oculta o redirige para mejorar la experiencia. La seguridad real está en Spring Security, `@PreAuthorize`, validaciones del service y comprobaciones de propiedad.

**124. ¿Dónde está la contraseña de los usuarios?**  
En la base, como hash BCrypt. Nunca se devuelve en las respuestas. Las contraseñas de demo son solo datos de prueba.

**125. ¿Dónde está la clave JWT?**  
En la variable de entorno `JWT_SECRET`, no en el repositorio. Las pruebas usan una clave propia de test declarada en las clases de prueba.

**126. ¿Qué pasa si el backend se reinicia?**  
La base H2 en archivo conserva datos, usuarios, boletas, refresh tokens y correlativo. El frontend conserva la sesión; si el token sigue vigente, sigue funcionando. La consola H2 sigue desactivada salvo que se habilite.

**127. ¿Qué pasa si se borra `data/`?**  
Se pierde la base local. Al siguiente arranque, `DataInitializer` crea los usuarios, categorías, productos y correlativo. Las boletas desaparecen porque estaban en ese archivo.

**128. ¿Por qué no hay `DELETE /usuarios/{id}`?**  
Porque la eliminación de usuarios se resolvió como desactivación lógica para conservar las boletas. El «D» de CRUD en usuarios es el cambio de estado a inactivo. Si se requiere borrado físico, habría que definir una política para boletas históricas.

**129. ¿Por qué una boleta PAGADA no se puede editar?**  
Porque ya representa una venta cerrada; cambiar ítems después afectaría el control de ingresos y stock. Solo se puede anular (devolviendo stock) y luego eliminar. En una boleta PENDIENTE el ADMIN sí puede corregir antes del pago.

**130. ¿Cómo se maneja una compra con stock insuficiente?**  
El backend lanza una excepción de negocio, responde 400 con el nombre, el stock disponible y lo solicitado, y hace rollback. El stock queda intacto (probado en `BoletaFlowTest` y `BoletaConcurrencyTest`).

**131. ¿Cómo escalaría la aplicación?**  
Para más carga: migrar H2 a PostgreSQL/MySQL, usar pool de conexiones, considerar índices, separar el frontend en un CDN, y si se requiere, separar servicios por dominio. El bloqueo por fila se mantiene en la base.

**132. ¿Qué le falta al proyecto?**  
Cobertura de páginas frontend, detección de reutilización de refresh por familia, rate limiting, cookie httpOnly, HTTPS, más filtros y documentación formal (ERS/anexos) si el docente la exige. Se puede decir con honestidad: son mejoras, no fallas de la pauta.

**133. ¿Cuál es la diferencia entre el EFT de DSY1104 y el de DSY1105?**  
Son ramos distintos. DSY1104 es Full Stack II (web, Spring Boot + React); DSY1105 es Aplicaciones Móviles (app Android/Kotlin). La rúbrica de DSY1105 que está en el workspace no aplica a este repositorio.

**134. ¿Dónde se ve la evidencia de trabajo en equipo?**  
En el historial de commits, las ramas/PRs (si se usan) y la documentación. La base se dejó en `main`; cada integrante puede aportar una rama/PR con revisión del otro.

**135. ¿Qué harías si tuvieras 30 minutos más antes de la entrega?**  
Verificaría la demo de punta a punta, revisaría que no haya secretos en el repo, correría todas las pruebas, ensayaría las respuestas de seguridad y dejaría una copia en PDF de la presentación.
