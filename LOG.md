# Bitácora — FULLSTACK_EFT

Una entrada por sesión, la más reciente arriba. Al empezar: leer esta entrada y `DECISIONES.md`.

---

## 2026-12-14 — Demo local montada para la presentación

**Qué se hizo**

- Se levantó el backend con `.\mvnw.cmd spring-boot:run` (puerto 8080) y un
  `JWT_SECRET` aleatorio de la sesión, sin guardarlo en archivos.
- Se levantó el frontend con `npm run dev` (puerto 5173).
- Se verificó el flujo conectado: login `admin/admin123`, `/auth/me`, productos,
  categorías, usuarios, boletas y tienda; Swagger responde en
  `http://localhost:8080/swagger-ui/index.html`.
- La base local se creó desde cero en `backend/data/eftdb`: 3 usuarios demo,
  4 categorías y 5 productos. No hay boletas hasta que el cliente compre.
- Firefox quedó maximizado en `http://localhost:5173/login`, con la presentación
  (`docs/Presentacion-EFT.pdf`, 17 páginas) en la pestaña anterior y Swagger en
  otra ventana. El Explorador quedó abierto en `docs/`.
- No se modificó el código ni los datos demo, y no se agregó `.env`.

**Estado al cerrar**

- Backend y frontend quedan corriendo a propósito mientras la sesión de DSH siga
  abierta. Si se detienen, se vuelven a levantar con los comandos del README.
- La demo arranca en el login; los botones ADMIN/VENDEDOR/CLIENTE llenan las
  credenciales de prueba.

**Pendientes**

- Ensayar la demo completa y cerrar los procesos al terminar la presentación.

---

## 2026-12-14 — Revisión del correo de correcciones

**Qué se hizo**

- Se revisó en Gmail el hilo del docente Fernando Díaz del 8-12-2026. Contiene dos mensajes:
  - 15:27: retroalimentación de la EP3 (tokens, logout, H2, validación de sesión).
  - 15:28: lista de nueve correcciones para el examen final.
- Se verificó que no hay un correo más nuevo del docente ni un anuncio nuevo en AVA al 14-12.
- Se confirmó que la base de `FULLSTACK_EFT` cubre las nueve correcciones.
- Se agregó a `docs/GUIA-EXAMEN.md` la tabla que relaciona la retroalimentación de la EP3 con la
  solución implementada.

**Matiz detectado**

- El logout revoca el refresh token en el servidor, pero el access JWT ya emitido sigue siendo
  válido hasta su expiración (2 h por defecto). Queda como mejora posible agregar `tokenVersion` o
  una lista de revocación de `jti` si se exige invalidarlo en el mismo instante.

**Pendientes**

- Sin cambios de código en esta revisión.
- Se mantienen los pendientes del equipo: aceptación de Benjamín, aporte de pruebas, ensayo y
  confirmación de hora/sala en AVA.

---

## 2026-12-14 — Base del examen transversal

**Qué se hizo**

- Se creó el proyecto `02-Proyectos/FULLSTACK_EFT` a partir del código de la EP3, con paquete
  `cl.duoc.fullstack.eft` y carpetas `backend/`, `frontend/` y `docs/`.
- Backend:
  - Se agregó el modelo `RefreshToken` y `Correlativo` con sus repositorios.
  - Se implementó `RefreshTokenService` (hash SHA-256, rotación, revocación y expiración) y
    `AuthService` (login, refresh, logout, registro de cliente y `/auth/me`).
  - Se implementó la gestión completa de usuarios: listar, obtener, crear, actualizar, cambiar rol
    y activar/desactivar, con validación de auto-protección del admin y último admin activo.
  - Se agregó la edición y eliminación de boletas según estado, y la protección de concurrencia con
    locks pesimistas y correlativo bloqueado.
  - Se endureció la configuración: `JWT_SECRET` obligatorio, consola H2 desactivada por defecto,
    CORS por variable, verificación de usuario habilitado en el filtro JWT.
  - Se documentó el controlador de usuarios en Swagger.
  - Se agregó el manejo de `TokenInvalidoException`, `AuthenticationException`,
    `DisabledException` y conflictos de integridad.
- Frontend:
  - Se crearon `AuthService`, `ProductoService`, `UsuarioService` y se amplió `BoletaService`.
  - Se reemplazaron las llamadas directas a Axios de las páginas por servicios.
  - Se implementó el contexto de sesión con `/auth/me`, estado «Validando sesión…», eventos de
    sesión y logout que revoca el refresh.
  - Se implementó el interceptor de Axios con single-flight, reintento único y renovación en 401.
  - Se agregó la página pública de registro de cliente.
  - Se completó la pantalla de usuarios (crear, editar, rol, estado) y la edición/eliminación de
    boletas desde el detalle.
  - Se agregaron validaciones reutilizables para login, registro, usuario y producto.
  - Se agregaron 49 pruebas con Vitest y Testing Library.
- Documentación:
  - README, arquitectura, API, seguridad, concurrencia, pruebas, guía de equipo, guía de examen,
    banco de preguntas, repaso de materias, guion de presentación y PPT + PDF.
  - Se tomaron capturas de la app para la presentación.
- Se registraron las decisiones D1–D20 en `DECISIONES.md`.

**Verificación**

- Backend: 22 pruebas en verde (`.\mvnw.cmd test`).
- Frontend: 49 pruebas en verde (`npm run test:run`).
- Build de producción de React: correcto.
- Demo manual en navegador: login, validación con `/auth/me`, refresh forzando un token inválido en
  `localStorage`, registro de cliente, CRUD de usuarios, compra, edición de boleta, pago, anulación,
  cierre de sesión y restricción por rol en `/usuarios`.
- Base local `backend/data/` generada durante las pruebas: no se versiona.

**Estado al cerrar**

- La base funciona y está documentada.
- El código no tiene la EP3 como dependencia: es un proyecto nuevo en `FULLSTACK_EFT`.
- `JWT_SECRET` no está en el repositorio; debe configurarse en el entorno.

**Publicación**

- Repositorio creado en <https://github.com/SAAB85/FULLSTACK_EFT> (público, rama `main`).
- Commits iniciales, todos con autoría de Sebastián Antipán:
  1. `Base backend EFT: JWT, refresh tokens, CRUD y pruebas`
  2. `Base frontend EFT: sesion, refresh, usuarios y pruebas`
  3. `Documentacion, guia de examen y presentacion EFT`
  4. `Actualiza plan y bitacora con la publicacion del repositorio`
- Invitación de colaborador enviada a `BenjaminSandoval1` con permiso de escritura (pendiente de
  aceptación).

**Pendientes**

1. Que Benjamín acepte la invitación, revise y haga un aporte verificable (PR, prueba o
   documentación).
2. Ensayar la demo y las preguntas del banco, idealmente el martes 15-12.
3. Confirmar fecha, hora y sala en AVA; si aparece una rúbrica nueva de DSY1104, mapearla en
   `docs/GUIA-EXAMEN.md`.
