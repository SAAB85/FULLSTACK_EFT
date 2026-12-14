# Contrato de la API — `/api/v1`

API REST de **Ferretería Los Maestros**. Todas las rutas están versionadas bajo `/api/v1`.
Las respuestas y solicitudes usan JSON. Los errores tienen la forma:

```json
{ "error": "Mensaje legible" }
```

Los errores de validación agregan el detalle por campo:

```json
{
  "error": "Datos inválidos",
  "campos": { "username": "El usuario es obligatorio" }
}
```

Códigos usados: `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`,
`403 Forbidden`, `404 Not Found` y `409 Conflict`.

## Autenticación

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/login` | Público | Valida credenciales y entrega JWT + refresh token |
| POST | `/api/v1/auth/refresh` | Público | Rota el refresh token y entrega un JWT nuevo |
| POST | `/api/v1/auth/logout` | Público | Revoca el refresh token recibido |
| POST | `/api/v1/auth/registro` | Público | Registra un cliente con rol `CLIENTE` |
| GET | `/api/v1/auth/me` | Autenticado | Devuelve el usuario de la sesión actual |

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "username": "admin", "password": "admin123" }
```

Respuesta `200`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "refreshToken": "Qb4...",
  "tipo": "Bearer",
  "username": "admin",
  "nombre": "Administrador",
  "rol": "ADMIN",
  "expiraEn": 7200000,
  "refreshExpiraEn": 604800000
}
```

`expiraEn` y `refreshExpiraEn` son duraciones en milisegundos (2 horas y 7 días por defecto).
Para las pruebas se pueden cambiar con `JWT_EXPIRACION_MS` y `JWT_REFRESH_EXPIRACION_MS`.

### Refresh

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{ "refreshToken": "Qb4..." }
```

Devuelve el mismo contrato del login. El refresh token usado queda revocado y se entrega uno nuevo.
Si se intenta reutilizar un token revocado o expirado, responde `401`.

### Logout

```http
POST /api/v1/auth/logout
Content-Type: application/json

{ "refreshToken": "Qb4..." }
```

Responde `204`. El endpoint es público a propósito: el cliente puede cerrar sesión aunque su JWT
de acceso ya haya expirado. Si el token no existe o ya estaba revocado, el cierre de sesión es
idempotente.

### Registro público

```http
POST /api/v1/auth/registro
Content-Type: application/json

{ "username": "nuevo_cliente", "password": "clave123", "nombre": "Nombre Apellido" }
```

Crea un usuario activo con rol `CLIENTE` y responde `201` con el usuario sin contraseña.
El rol no se puede elegir desde este endpoint. Un username repetido responde `400`.

## Usuarios (solo ADMIN)

Todas las rutas requieren `Authorization: Bearer <token>` y rol `ADMIN`.

| Método | Ruta | Cuerpo | Descripción |
| --- | --- | --- | --- |
| GET | `/api/v1/usuarios` | — | Lista todas las cuentas, activas e inactivas |
| GET | `/api/v1/usuarios/{id}` | — | Obtiene una cuenta por ID |
| POST | `/api/v1/usuarios` | `username`, `password`, `nombre`, `rol` | Crea una cuenta con rol `ADMIN`, `VENDEDOR` o `CLIENTE` |
| PUT | `/api/v1/usuarios/{id}` | `nombre`, `rol`, `activo`, `password?` | Actualiza nombre, rol, estado y, opcionalmente, contraseña |
| PATCH | `/api/v1/usuarios/{id}/rol` | `rol` | Cambia el rol |
| PATCH | `/api/v1/usuarios/{id}/estado` | `activo` | Activa o desactiva la cuenta |

Reglas de negocio:

- El username no se modifica después de crear la cuenta.
- Un ADMIN no puede desactivarse a sí mismo ni quitarse su propio rol.
- Debe quedar al menos un administrador activo.
- Al desactivar una cuenta se revocan sus refresh tokens y su JWT deja de ser aceptado.
- Al cambiar la contraseña se revocan los refresh tokens de esa cuenta.
- No se elimina físicamente un usuario: se **desactiva**, para conservar la trazabilidad de sus boletas.

## Productos

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/api/v1/productos` | Autenticado | Lista el catálogo |
| GET | `/api/v1/productos/{id}` | Autenticado | Obtiene un producto |
| POST | `/api/v1/productos` | ADMIN | Crea un producto |
| PUT | `/api/v1/productos/{id}` | ADMIN | Actualiza un producto |
| DELETE | `/api/v1/productos/{id}` | ADMIN | Elimina un producto sin boletas asociadas |

Cuerpo de creación/actualización:

```json
{
  "codigo": "FER-006",
  "nombre": "Llave ajustable",
  "descripcion": "Llave de 10 pulgadas",
  "categoriaId": 1,
  "precio": 12990,
  "stock": 15
}
```

Validaciones: código único, precio no negativo, stock entero no negativo y categoría existente.
No se puede eliminar un producto que aparece en detalles de boletas.

## Categorías

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/api/v1/categorias` | Autenticado | Lista las categorías |
| GET | `/api/v1/categorias/{id}` | Autenticado | Obtiene una categoría |
| POST | `/api/v1/categorias` | ADMIN | Crea una categoría |
| PUT | `/api/v1/categorias/{id}` | ADMIN | Actualiza una categoría |
| DELETE | `/api/v1/categorias/{id}` | ADMIN | Elimina una categoría sin productos |

El nombre es único (sin distinguir mayúsculas/minúsculas). No se elimina una categoría con
productos asociados.

## Boletas

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/api/v1/boletas` | ADMIN / VENDEDOR / CLIENTE | ADMIN y VENDEDOR ven todas; CLIENTE solo las propias |
| GET | `/api/v1/boletas/{id}` | Autenticado | CLIENTE solo puede ver las propias |
| POST | `/api/v1/boletas` | ADMIN / CLIENTE | Crea una boleta, valida stock y calcula el total |
| PUT | `/api/v1/boletas/{id}` | ADMIN | Edita una boleta en estado `PENDIENTE` |
| PATCH | `/api/v1/boletas/{id}/estado` | ADMIN | Cambia el estado a `PAGADA` o `ANULADA` |
| DELETE | `/api/v1/boletas/{id}` | ADMIN | Elimina una boleta no pagada |

Crear o editar una boleta:

```json
{
  "items": [
    { "productoId": 1, "cantidad": 2 },
    { "productoId": 3, "cantidad": 1 }
  ],
  "observacion": "Retiro en tienda"
}
```

Reglas de negocio:

- Al crear, la API bloquea los productos, valida el stock, lo descuenta y guarda el precio
  unitario como fotografía del momento de la compra.
- El total se calcula en el servidor; el frontend solo lo muestra.
- Solo se puede editar una boleta `PENDIENTE`. Al editarla se devuelve el stock de los ítems
  anteriores, se valida y descuenta el stock nuevo y se recalcula el total con los precios actuales.
- `PENDIENTE → PAGADA`: no mueve stock.
- `PENDIENTE → ANULADA` y `PAGADA → ANULADA`: devuelven el stock de todos los detalles.
- `ANULADA` no admite cambios de estado.
- Una boleta `PAGADA` no se puede eliminar; primero debe anularse.
- Una boleta `PENDIENTE` se puede eliminar y al hacerlo devuelve el stock.
- El número de boleta se genera con el correlativo bloqueado de la tabla `correlativos`
  (`BOL-00001`, `BOL-00002`, ...).

## Swagger y OpenAPI

- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- El controlador de usuarios está documentado con `@Tag`, `@Operation` y `@SecurityRequirement`.
- Para probar endpoints protegidos en Swagger: hacer login, copiar el `token` y pulsar
  **Authorize** (sin escribir `Bearer`, Swagger lo agrega).

## Variables de entorno del backend

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `JWT_SECRET` | Clave de firma HS256; mínimo 32 bytes | **Obligatoria, sin valor por defecto** |
| `JWT_EXPIRACION_MS` | Vigencia del JWT de acceso | `7200000` (2 h) |
| `JWT_REFRESH_EXPIRACION_MS` | Vigencia del refresh token | `604800000` (7 días) |
| `H2_CONSOLE_ENABLED` | Habilita la consola H2 | `false` |
| `CORS_ORIGENES` | Orígenes permitidos, separados por coma | `http://localhost:5173,...` |

## Documentación relacionada

- [Arquitectura](ARQUITECTURA.md)
- [Seguridad](SEGURIDAD.md)
- [Concurrencia](CONCURRENCIA.md)
- [Pruebas](PRUEBAS.md)
