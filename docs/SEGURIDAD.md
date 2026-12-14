# Seguridad

## Resumen

El sistema usa dos credenciales distintas:

| Credencial | Formato | Duración | Dónde se guarda | Para qué sirve |
| --- | --- | --- | --- | --- |
| **Access token** | JWT firmado HS256 | 2 horas por defecto | `localStorage` (`eft.sesion`) | Autorizar cada petición a la API |
| **Refresh token** | Valor aleatorio opaco de 256 bits | 7 días por defecto | `localStorage` y hash SHA-256 en la base | Renovar el access token sin pedir contraseña |

El refresh token **no es un JWT**. Es un valor aleatorio que el servidor no puede reconstruir: solo
guarda su hash. Eso permite revocarlo y rotarlo.

## Login y emisión

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant DB as Base de datos
    C->>A: POST /auth/login (usuario, contraseña)
    A->>DB: Busca usuario y verifica BCrypt
    A->>DB: Guarda hash SHA-256 del refresh token
    A-->>C: access JWT + refresh token
```

1. `AuthenticationManager` verifica usuario y contraseña con `UsuarioDetailsService`.
2. Si la cuenta está desactivada, Spring Security lanza `DisabledException` y la API responde `401`.
3. `JwtService` firma un JWT HS256 con `sub`, `nombre`, `rol`, `iat` y `exp`.
4. `RefreshTokenService` genera 32 bytes aleatorios con `SecureRandom`, los codifica en Base64 URL
   y guarda únicamente su hash SHA-256 con fecha de expiración.
5. La respuesta incluye ambos tokens y sus duraciones (`expiraEn` y `refreshExpiraEn`).

## Cómo se protege cada petición

1. `JwtAuthenticationFilter` busca `Authorization: Bearer <token>`.
2. Valida la firma y la expiración con `JwtService.esValido`.
3. Carga el usuario desde la base (`UsuarioDetailsService.loadUserByUsername`).
4. **Comprueba que el usuario esté activo** (`usuario.isEnabled()`). Un JWT todavía vigente de una
   cuenta desactivada no sirve.
5. Crea la autenticación con los roles actuales de la base y la guarda en el `SecurityContext`.
6. El `@PreAuthorize` del controller o del service decide si el rol alcanza.
7. Si no hay autenticación, responde `401`; si el rol no alcanza, `403`.

El claim `rol` del JWT es informativo. La autorización efectiva usa el rol cargado desde la base, por
lo que un cambio de rol se aplica en la siguiente petición sin esperar a que expire el JWT.

## Refresh token: rotación y revocación

`RefreshToken` tiene `tokenHash` único, `expiraEn`, `revocado` y `revocadoEn`.

- **Rotación:** `POST /auth/refresh` busca el hash, valida que no esté revocado ni expirado, revoca
  el token usado y emite uno nuevo junto con un access token nuevo.
- **Reutilización:** un token ya usado queda revocado. Si alguien intenta usarlo de nuevo, la API
  responde `401`. El frontend evita reutilizarlo con una renovación *single-flight*.
- **Logout:** `POST /auth/logout` recibe el refresh token y lo revoca. Es idempotente. El endpoint es
  público para que el cierre funcione aunque el access token ya haya expirado.
- **Desactivación:** `UsuarioService.cambiarEstado(false)` revoca todos los refresh tokens activos.
- **Cambio de contraseña:** `UsuarioService.actualizar` revoca todos los refresh tokens de la cuenta.
- **Expiración:** el refresh token vence a los 7 días por defecto; el registro queda en la base con
  `revocado=false` pero ya no se acepta.
- **Hash:** se usa SHA-256. Un refresh token de 256 bits aleatorios no necesita sal; comparar el hash
  es suficiente porque no es adivinable ni reusable como contraseña.

## Sesión en el frontend

- Clave de `localStorage`: `eft.sesion`.
- Al cargar la app, `AuthProvider` lee la sesión y consulta `GET /auth/me` con el estado
  `Validando sesión…`. Las rutas privadas no se muestran hasta que termina.
- El interceptor de respuesta de Axios detecta un `401` en una petición normal:
  1. Si hay varias peticiones en vuelo, comparte una sola promesa de refresh.
  2. Llama a `POST /auth/refresh` con el refresh token guardado.
  3. Guarda la nueva sesión, emite `eft:sesion-actualizada` y reintenta la petición original una vez
     con `Authorization: Bearer <nuevo-token>`.
  4. Si el refresh falla, borra la sesión, emite `eft:sesion-expirada` y la interfaz redirige al login.
- Los endpoints de `/auth/login`, `/auth/registro`, `/auth/refresh` y `/auth/logout` no disparan el
  interceptor de renovación. `/auth/me` sí puede dispararlo, porque es una petición autenticada.
- El botón **Salir** llama a `/auth/logout` con el refresh token y luego limpia la sesión local.

## Autorización por roles

| Recurso | ADMIN | VENDEDOR | CLIENTE |
| --- | --- | --- | --- |
| Login, registro y refresh | Sí | Sí | Sí |
| Catálogo de productos (GET) | Sí | Sí | Sí |
| Crear/editar/eliminar producto | Sí | No | No |
| Consultar categorías | Sí | Sí | Sí |
| Crear/editar/eliminar categoría | Sí | No | No |
| Crear boleta | Sí | No | Sí |
| Ver todas las boletas | Sí | Sí | No |
| Ver boletas propias | Sí | Sí | Sí |
| Editar, pagar, anular o eliminar boleta | Sí | No | No |
| Gestionar usuarios | Sí | No | No |
| Registro público de cliente | Público | Público | Público |

La interfaz oculta acciones según el rol, pero **eso no es la seguridad**. La API vuelve a validar
con `@PreAuthorize` y con comprobaciones de propiedad (un CLIENTE solo ve sus boletas).

## Configuración y endurecimiento

### `JWT_SECRET` obligatorio

```properties
app.jwt.secret=${JWT_SECRET}
```

No hay valor por defecto en el repositorio. `JwtService` exige al menos 32 bytes y falla al iniciar
si la variable no está definida o es demasiado corta. En producción la clave debe generarse con un
gestor de secretos y rotarse.

### Consola H2 desactivada por defecto

```properties
spring.h2.console.enabled=${H2_CONSOLE_ENABLED:false}
```

`SecurityConfig` solo agrega el permiso de `/h2-console/**` si la consola está habilitada. Para una
demostración local se puede activar con `H2_CONSOLE_ENABLED=true`; no debe quedar activa en
producción.

### Otros controles

- **CORS:** solo los orígenes configurados en `CORS_ORIGENES` (por defecto `localhost`/`127.0.0.1`
  en 5173 y 4173).
- **CSRF deshabilitado:** la API es stateless y usa el header `Authorization`; no hay cookie de sesión
  que un sitio externo pueda enviar automáticamente. Si se migrara a cookies httpOnly habría que
  reevaluar CSRF.
- **BCrypt:** contraseñas con hash adaptativo por `BCryptPasswordEncoder`.
- **Validación:** `@Valid`, `@NotBlank`, `@Size`, `@Min`, `@DecimalMin`, `@NotNull`, `@Pattern` en DTOs.
- **Manejo uniforme de errores:** `ApiExceptionHandler` evita filtrar stack traces; distingue
  `400/401/403/404/409`.
- **`spring.jpa.open-in-view=false`:** las entidades perezosas se resuelven dentro de la transacción.
- **Contraseñas nunca se devuelven:** `UsuarioResponse` no incluye `password`.
- **Auto-protección del ADMIN:** no puede desactivarse ni quitarse su rol; debe quedar al menos un
  administrador activo.
- **Datos de demostración:** solo se insertan si las tablas están vacías.

## Límites conocidos y mejoras posibles

- `localStorage` es vulnerable a XSS. Una alternativa más robusta es guardar el refresh token en una
  cookie `httpOnly`, `Secure` y `SameSite=Strict`, y el access token solo en memoria. Para el alcance
  del ramo se priorizó la simplicidad y la persistencia de la sesión.
- Los access tokens son stateless: al desactivar una cuenta el filtro los rechaza, pero un token
  robado seguiría siendo válido hasta su expiración si la cuenta sigue activa. Se puede reducir la
  vigencia o implementar una lista de revocación.
- No hay detección de robo de refresh token por reutilización de familia (revocar todos los tokens
  del usuario si se detecta un token ya rotado). Es una mejora natural si el proyecto crece.
- Falta limitar intentos de login/rate limiting y exigir HTTPS en producción.
- La contraseña admite desde 6 caracteres; en producción conviene una política más fuerte.

Estas limitaciones son buenas respuestas para preguntas del tipo «¿qué mejorarías?».
