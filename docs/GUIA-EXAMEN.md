# Guía del examen — Evaluación Final Transversal DSY1104

**Estado de esta guía:** 14-12-2026  
**Examen, según correo del calendario de exámenes:** miércoles **16-12-2026**, **19:01–22:30**, **AL-LAB-1P4**, asignatura **DSY1104-005V Desarrollo Full Stack II**. Confirmar la hora y sala en AVA.

## Hallazgo importante sobre la pauta

En AVA de **DSY1104** no aparece un ítem llamado «Evaluación Final Transversal» con rúbrica publicada
al 14-12-2026. La instrucción vigente está en el **mensaje del docente Fernando Díaz del 8-12-2026,
15:28** (AVA → Mensajes). Ese mensaje enumera nueve puntos.

La rúbrica de **DSY1105 (Aplicaciones Móviles)** que aparece en el workspace es de otro ramo y de
otro examen (17-12-2026). No se debe usar para justificar este proyecto: aquí el examen es de
**DSY1104 Full Stack II**, con frontend React y backend Spring Boot.

Si el docente publica una rúbrica nueva, revisarla y agregar los indicadores a esta guía.

El correo se revisó de nuevo el **14-12-2026**: el hilo del 8-12 incluye la retroalimentación de la
EP3 (15:27) y la lista de nueve correcciones (15:28). No hay un correo más nuevo ni un anuncio en
AVA a esa fecha.

## Retroalimentación de la EP3 que originó las correcciones (8-12, 15:27)

El mismo hilo del correo incluye las observaciones que dieron origen a la lista de correcciones:

| Observación de la EP3 | Cómo quedó en la EFT |
| --- | --- |
| Sin refresh token; el JWT no se renovaba | Se implementó refresh token opaco, guardado como hash SHA-256, con rotación en cada uso |
| Logout solo local; el token seguía válido hasta vencer | `/auth/logout` revoca el refresh token en el servidor; el frontend limpia la sesión |
| Consola H2 abierta sin autenticación | `spring.h2.console.enabled=${H2_CONSOLE_ENABLED:false}` y permiso condicional en `SecurityConfig` |
| Sin validación al recargar: no se usaba `/auth/me` ni `expiraEn` | `AuthContext` valida con `/auth/me` y `RutaProtegida` muestra «Validando sesión…» |
| La sesión terminaba a las 2 horas | El interceptor renueva el access token ante un 401 y la sesión continúa |
| El cierre de sesión no se comunicaba al servidor | El botón Salir llama a `/auth/logout` antes de limpiar el `localStorage` |

**Matiz de seguridad:** el logout revoca el refresh token y el cliente ya no puede renovar, pero el
access JWT que ya estaba emitido sigue siendo válido hasta su expiración (2 h por defecto). Si se
exige invalidarlo en el mismo instante del logout, la mejora es agregar `tokenVersion` en `Usuario`
y en el JWT, o una lista de revocación de `jti`. No se implementó en esta base para no cambiar el
alcance; está anotado como mejora posible.

## Los nueve puntos del docente y cómo están cubiertos

| # | Lo que pide el mensaje del 8-12 | Implementación | Evidencia |
| --- | --- | --- | --- |
| 1 | CRUD completo de todas las entidades: usuarios (crear, editar, cambiar rol, activar/desactivar), registro de clientes y gestión completa de boletas | `UsuarioController` + `UsuarioService`; `AuthController./registro`; `BoletaController` + `BoletaService`. Productos y categorías ya tenían CRUD completo | Pruebas `UsuarioFlowTest`, `AuthRefreshFlowTest`, `BoletaFlowTest`, `BoletaGestionTest`, `CategoriaFlowTest` |
| 2 | Renovación de tokens: refresh token guardado como hash en la base, rotación en cada uso y revocación en `/auth/logout`; el frontend renueva automáticamente ante un 401 | `RefreshToken`, `RefreshTokenService`, `AuthService`, `AuthController`; interceptor de Axios con single-flight | `AuthRefreshFlowTest`, `client.test.js`, `AuthContext.test.jsx`; demo en navegador |
| 3 | Seguridad de la configuración: quitar la clave JWT por defecto y exigir `JWT_SECRET`; desactivar la consola H2 o habilitarla solo con variable de entorno | `application.properties`: `app.jwt.secret=${JWT_SECRET}` y `spring.h2.console.enabled=${H2_CONSOLE_ENABLED:false}`. `JwtService` valida 32 bytes; `SecurityConfig` solo permite `/h2-console/**` si está habilitada | Revisión de `application.properties`, `SecurityConfig`, `JwtService` |
| 4 | Sesión en el frontend: al recargar, validar con `/auth/me` o `expiraEn` antes de mostrar rutas privadas, con estado «validando sesión» | `AuthContext` consulta `/auth/me`; `RutaProtegida` y `RutaConRol` muestran «Validando sesión…»; el interceptor renueva si el acceso expiró | `ProtectedRoute.test.jsx`, `AuthContext.test.jsx`; demo recargando la página |
| 5 | Consistencia del código: crear `ProductoService.js` y `UsuarioService.js`, evitar Axios directo en páginas y documentar el controlador de usuarios en Swagger | `frontend/src/services/` tiene `ProductoService`, `UsuarioService`, `AuthService`, `BoletaService`, `CategoriaService`. Las páginas solo usan servicios. `UsuarioController` tiene `@Tag`, `@Operation` y `@SecurityRequirement` | Búsqueda de `api.get` en `pages/` (no hay); Swagger UI; `docs/API.md` |
| 6 | Concurrencia: proteger la creación de boletas ante compras simultáneas y generar el número de boleta de forma segura | `@Lock(PESSIMISTIC_WRITE)` en `ProductoRepository.buscarParaActualizar`, locks en orden de ID; `Correlativo` + `CorrelativoRepository` con bloqueo; número `BOL-00001` | `BoletaConcurrencyTest`; `docs/CONCURRENCIA.md` |
| 7 | Pruebas: frontend con Vitest y Testing Library; mantener y ampliar las pruebas del backend | **22 pruebas backend** (JUnit 5 + MockMvc) y **49 pruebas frontend** (Vitest + RTL) | `backend/src/test/`, `frontend/src/**/*.test.*`; `docs/PRUEBAS.md` |
| 8 | Documentación actualizada | README, arquitectura, API, seguridad, concurrencia, pruebas, guía de equipo, guion y presentación | Carpeta `docs/`; este archivo |
| 9 | Presentación individual: cada uno debe poder explicar modelo, CRUD, flujo, JWT/roles/renovación, sesión y restricciones | PPT, guion, banco de preguntas y checklist de equipo | `docs/Presentacion-EFT.pptx`, `docs/GUION-PRESENTACION.md`, `docs/BANCO-PREGUNTAS.md`, `docs/GUIA-EQUIPO.md` |

### Sobre los usuarios y el «delete»

Los usuarios no se borran físicamente: se **desactivan**. Esa es la regla de negocio que pidió el
docente («activar o desactivar») y además conserva la integridad de las boletas históricas. La API
expone `PATCH /api/v1/usuarios/{id}/estado`. Si en la defensa preguntan por el «D» de CRUD en
usuarios, la respuesta es: el borrado lógico es la desactivación; el borrado físico rompería las
boletas que referencian al cliente. Los productos, categorías y boletas sí tienen eliminación
cuando las reglas lo permiten.

## Demo en vivo: guion de 8–10 minutos

1. **Arranque controlado** (30 s)
   - Backend con `JWT_SECRET` definido; mostrar que sin la variable no inicia.
   - Frontend con `npm run dev`.
   - Abrir `http://localhost:5173`.
2. **Login y sesión** (1 min)
   - Entrar como `admin/admin123`.
   - Mostrar en DevTools → Application → Local Storage la clave `eft.sesion` con access y refresh.
   - Recargar `/productos`: debe aparecer «Validando sesión…» y luego la vista.
3. **Renovación automática** (1 min)
   - En DevTools, cambiar solo el `token` guardado por un valor inválido.
   - Recargar `/productos`: la app llama a `/auth/refresh`, guarda tokens nuevos y sigue funcionando.
   - Si se revoca el refresh (por ejemplo, con logout desde otra pestaña o borrando el refresh), la app
     limpia la sesión y redirige al login.
4. **Usuarios y registro** (1.5 min)
   - `/usuarios`: crear un usuario, editar nombre/rol, desactivar y reactivar.
   - Mostrar que el botón de desactivar está deshabilitado para la propia cuenta.
   - Cerrar sesión y registrar un cliente en `/registro`; entrar con ese cliente.
   - Intentar `/usuarios` con el cliente: redirige a No autorizado (403).
5. **Compra y boleta** (2 min)
   - Como cliente, comprar en `/tienda`.
   - Como admin, abrir la boleta: editar cantidades (si está PENDIENTE), marcar pagada, anular.
   - Mostrar que el stock cambia y que al anular se repone.
6. **Swagger** (1 min)
   - Abrir `http://localhost:8080/swagger-ui/index.html`.
   - Mostrar el controlador de usuarios documentado.
7. **Pruebas** (1 min)
   - Ejecutar `.\mvnw.cmd test` y mostrar 22 en verde.
   - Ejecutar `npm run test:run` y mostrar 49 en verde.
8. **Cierre** (30 s)
   - Repo: <https://github.com/SAAB85/FULLSTACK_EFT>
   - Documentación en `docs/`.

## Retos de modificación en vivo

Aunque el mensaje del docente no los detalla, conviene estar preparado. Si piden modificar algo,
primero explicar en voz alta el archivo y el flujo, luego hacer el cambio mínimo y probarlo.

### Reto 1: agregar un campo `marca` a Producto

1. `model/Producto.java`: agregar `private String marca;` con getter/setter.
2. `dto/ProductoRequest.java`: agregar `marca` opcional con `@Size(max=60)`.
3. `dto/ProductoResponse.java`: agregar `marca` y pasarlo en `desde`.
4. `service/ProductoService.java`: `aplicarCambios` debe copiar `producto.setMarca(solicitud.marca())`.
5. Frontend: agregar `marca` al `FORMULARIO_VACIO`, al `abrirEdicion`, al cuerpo que se envía y a
   la tabla de `Productos.jsx`.
6. `DataInitializer` opcionalmente asigna marcas a los productos demo.
7. Probar con Swagger y con `npm run test:run` / `.\mvnw.cmd test`.

La base de datos H2 usa `ddl-auto=update`, por lo que agregará la columna al reiniciar. En una base
con datos existentes, la columna quedará nula; para este proyecto es aceptable.

### Reto 2: filtrar boletas por estado

1. `BoletaRepository`: agregar `List<Boleta> findByEstadoOrderByIdDesc(EstadoBoleta estado);`.
2. `BoletaService.listar`: aceptar un parámetro opcional `EstadoBoleta` y aplicar el filtro,
   manteniendo la regla de que un CLIENTE solo ve las propias.
3. `BoletaController`: agregar `@RequestParam(required = false) EstadoBoleta estado`.
4. Frontend: `BoletaService.listar(estado)` y un `<select>` en `Boletas.jsx`.
5. Probar con Swagger: `GET /api/v1/boletas?estado=PENDIENTE`.

### Reto 3: cambiar la regla de acceso

Ejemplo: permitir que VENDEDOR también cree boletas.

1. `BoletaController.crear`: cambiar `@PreAuthorize("hasAnyRole('ADMIN', 'CLIENTE')")` por
   `hasAnyRole('ADMIN', 'CLIENTE', 'VENDEDOR')`.
2. `BoletaService.crear`: no necesita cambios (usa el usuario autenticado).
3. Frontend: mostrar el enlace de Tienda para VENDEDOR en `Navbar.jsx` y ajustar `App.jsx`.
4. Prueba: extender `BoletaFlowTest` para un VENDEDOR.
5. Recordar que el backend y el frontend deben quedar coherentes; ocultar en el frontend no es
   seguridad.

### Reto 4: agregar una prueba de frontend

1. Crear `src/validaciones/validarAlgo.test.js`.
2. Importar la función, escribir casos borde y ejecutar `npm run test:run`.
3. Si es una página, simular el servicio correspondiente con `vi.mock` y usar
   `@testing-library/user-event`.

### Reto 5: acortar la vigencia del token para ver el refresh

1. Reiniciar backend con `JWT_EXPIRACION_MS=60000` (1 minuto).
2. Iniciar sesión, esperar 1 minuto y hacer una petición normal.
3. Mostrar en la pestaña Network: primera petición 401, `POST /auth/refresh` 200, reintento 200.
4. Volver a la configuración normal.

## Preguntas rápidas de repaso

| Pregunta | Respuesta corta |
| --- | --- |
| ¿Dónde se valida el rol? | En el backend con `@PreAuthorize` y en `SecurityConfig`; el frontend solo oculta acciones. |
| ¿Por qué dos tokens? | El access token es de corta vida y viaja en cada petición; el refresh token permite renovarlo sin guardar la contraseña. |
| ¿Por qué el refresh no es JWT? | Porque se puede revocar: el servidor guarda su hash y puede marcar `revocado`. |
| ¿Por qué el refresh se guarda como hash? | Si se filtra la base, el atacante no obtiene el valor original; solo un hash SHA-256. |
| ¿Qué pasa si uso un refresh token ya usado? | Está revocado; responde 401. |
| ¿Cómo se evita sobreventa? | `PESSIMISTIC_WRITE` sobre el producto dentro de la transacción; se valida el stock después del lock. |
| ¿Cómo se evita repetir boleta? | Tabla `correlativos` bloqueada; además `numero` es único. |
| ¿Qué pasa si se cae el backend? | El frontend limpia la sesión cuando el refresh falla; el usuario vuelve al login. |
| ¿Qué se guarda en `localStorage`? | La sesión: access token, refresh token, usuario, nombre, rol y duraciones. |
| ¿Qué se guarda de la contraseña? | Su hash BCrypt en la base; nunca la contraseña en claro. |
| ¿Por qué H2 y no MySQL? | Para el examen no requiere servidor externo; la capa JPA permite cambiar el motor. |
| ¿Qué es `spring.jpa.open-in-view=false`? | Cierra la sesión JPA al terminar la transacción; evita consultas perezosas fuera de tiempo. |
| ¿Qué es CORS? | Es un mecanismo del navegador que restringe qué origen puede llamar a la API; se configura `CORS_ORIGENES`. |
| ¿Por qué CSRF está deshabilitado? | Porque la API es stateless y usa token en header, no cookies de sesión. |
| ¿Qué pasa si el admin se desactiva a sí mismo? | Se rechaza con 400; debe quedar al menos un admin activo. |

El banco completo y las respuestas largas están en [BANCO-PREGUNTAS.md](BANCO-PREGUNTAS.md).

## Checklist de entorno para el día del examen

- [ ] JDK 21 disponible.
- [ ] Maven o `mvnw.cmd` disponible.
- [ ] Node y npm disponibles.
- [ ] `JWT_SECRET` definido (no dejarlo en el historial ni en un archivo versionado).
- [ ] Puertos 8080 y 5173 libres.
- [ ] Base local con `data/` o base limpia; saber que al primer arranque se crean admin/vendedor/cliente.
- [ ] Consola H2 desactivada; activarla solo si se va a mostrar.
- [ ] Swagger accesible.
- [ ] Pruebas en verde.
- [ ] PPT abierto y copia en PDF.
- [ ] `localStorage` limpio antes de la demo (o saber borrar la sesión).
- [ ] Los dos integrantes presentes y con el repo abierto.

## Cómo responder si el docente pide algo que no está

- Escuchar completa la condición.
- Decir qué archivo y qué capa se toca.
- Hacer el cambio mínimo.
- Probar con una petición o con la prueba correspondiente.
- Explicar el resultado y, si algo queda pendiente, decirlo con honestidad.

No inventar que una funcionalidad existe. Si se pide algo que no está, se implementa o se explica
el trade-off.
