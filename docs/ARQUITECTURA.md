# Arquitectura

## Vista general

```mermaid
flowchart LR
    U[Usuario] -->|HTTPS localhost:5173| SPA[React 19 + Vite<br/>SPA]
    SPA -->|Axios /api/v1| API[Spring Boot 4.1<br/>API REST]
    API --> SEC[Spring Security<br/>filtro JWT + @PreAuthorize]
    SEC --> C[Controllers]
    C --> S[Services]
    S --> R[Repositories JPA]
    R --> DB[(H2 en archivo<br/>./data/eftdb)]
```

- **Frontend (puerto 5173):** aplicación SPA con React Router. Muestra la interfaz, guarda la
  sesión y llama a la API mediante su capa de servicios. No accede a la base de datos.
- **Backend (puerto 8080):** API REST en `/api/v1`. Es la única puerta de entrada a los datos.
  Contiene validaciones, reglas de negocio, transacciones, seguridad y autorización.
- **Base de datos:** H2 en archivo, declarada en `backend/src/main/resources/application.properties`.
  Los datos sobreviven al reinicio. `data/` está en `.gitignore`.

## Capas del backend

```
controller → service → repository → model
                ↓
             security / exception
```

| Capa | Responsabilidad | Ejemplo |
| --- | --- | --- |
| `controller` | Recibir HTTP, validar el cuerpo, devolver códigos y DTOs | `BoletaController`, `UsuarioController` |
| `service` | Reglas de negocio y transacciones | `BoletaService`, `RefreshTokenService` |
| `repository` | Consultas y bloqueos con Spring Data JPA | `ProductoRepository.buscarParaActualizar` |
| `model` | Entidades persistentes | `Usuario`, `Boleta`, `RefreshToken` |
| `security` | Filtro JWT, configuración de seguridad y generación de tokens | `JwtAuthenticationFilter`, `SecurityConfig` |
| `exception` | Convertir excepciones en respuestas JSON consistentes | `ApiExceptionHandler` |

La separación evita que un controller conozca detalles de JPA o que una regla de negocio viva
en una página React. El service es el lugar donde se transaccionan las operaciones.

### Flujo de una petición autenticada

1. Axios adjunta `Authorization: Bearer <jwt>` en la solicitud.
2. `JwtAuthenticationFilter` extrae el token, valida firma y expiración, consulta el usuario y
   comprueba que esté activo.
3. Spring Security deja pasar si el rol cumple el `@PreAuthorize` del controller.
4. El controller delega en el service; el service usa repositories y devuelve DTOs.
5. `ApiExceptionHandler` transforma errores en JSON con un mensaje legible.

Si el token no es válido o la cuenta está desactivada, el endpoint protegido responde `401`.
Si el rol no alcanza, responde `403`.

## Modelo de datos

```mermaid
erDiagram
    USUARIO ||--o{ BOLETA : crea
    USUARIO ||--o{ REFRESH_TOKEN : posee
    BOLETA ||--o{ DETALLE_BOLETA : contiene
    PRODUCTO ||--o{ DETALLE_BOLETA : aparece_en
    CATEGORIA ||--o{ PRODUCTO : agrupa

    USUARIO {
        Long id PK
        String username UK
        String password
        String nombre
        String rol
        boolean activo
    }
    BOLETA {
        Long id PK
        String numero UK
        Instant fecha
        String estado
        BigDecimal total
        String observacion
    }
    DETALLE_BOLETA {
        Long id PK
        int cantidad
        BigDecimal precioUnitario
        BigDecimal subtotal
    }
    PRODUCTO {
        Long id PK
        String codigo UK
        String nombre
        BigDecimal precio
        int stock
    }
    CATEGORIA {
        Long id PK
        String nombre UK
    }
    REFRESH_TOKEN {
        Long id PK
        String tokenHash UK
        Instant expiraEn
        boolean revocado
    }
```

- **Usuario** tiene rol `ADMIN`, `VENDEDOR` o `CLIENTE`. La contraseña se guarda con BCrypt.
- **RefreshToken** pertenece a un usuario y guarda solo el hash SHA-256 del valor entregado al cliente.
- **Categoría** agrupa productos. No se elimina si tiene productos.
- **Producto** tiene código único, precio y stock. El stock se modifica dentro de transacciones bloqueadas.
- **Boleta** referencia al cliente, tiene número único, fecha, estado, total y observación.
- **DetalleBoleta** guarda cantidad, precio unitario y subtotal. El precio es una fotografía del
  momento de la compra.
- **Correlativo** es una tabla de una fila (`BOLETA`) que entrega el siguiente número de boleta bajo bloqueo.

## Frontend

```
src/
├── api/client.js          Axios + interceptor de token + renovación en 401
├── auth/
│   ├── AuthContext.jsx    Estado de sesión, /auth/me al cargar, login y logout
│   ├── ProtectedRoute.jsx RutaProtegida / RutaConRol con estado "Validando sesión…"
│   └── sesion.js          Lectura, escritura y borrado de localStorage
├── services/              Una clase por recurso; ninguna página usa Axios directo
├── pages/                 Login, Registro, Inicio, Tienda, Productos, Categorías, Boletas, Usuarios
├── components/            Navbar
└── validaciones/          Reglas puras y testeables para los formularios
```

### Separación de responsabilidades

- **Página:** estado de pantalla, eventos del usuario y renderizado.
- **Servicio:** arma la llamada HTTP (`UsuarioService`, `ProductoService`, `BoletaService`...).
- **Cliente Axios:** URL base, token, timeout y manejo global del 401.
- **Contexto de sesión:** quién está autenticado, qué rol tiene y si la sesión está validando.
- **Rutas protegidas:** deciden qué se muestra; el backend sigue siendo la autoridad final.

### Flujo de compra

1. El cliente entra a `/tienda` y elige cantidades.
2. `Tienda.jsx` llama a `BoletaService.crear(items, observacion)`.
3. El backend bloquea los productos, valida stock, descuenta y calcula el total.
4. El frontend navega a `/boletas/:id` con el detalle creado.
5. El ADMIN puede pagar, anular, editar o eliminar según las reglas de estado.

### Flujo de sesión

1. El login llama a `AuthService.login` y guarda la respuesta en `localStorage` (`eft.sesion`).
2. Al recargar, `AuthProvider` muestra el estado `Validando sesión…` y consulta `/auth/me`.
3. Si el acceso expiró, el interceptor de respuesta llama a `/auth/refresh`, guarda los tokens
   nuevos y reintenta la petición original una sola vez.
4. Si el refresh falla, borra la sesión, emite el evento `eft:sesion-expirada` y las rutas
   protegidas redirigen al login.
5. Al cerrar sesión se revoca el refresh token en el backend y se limpia `localStorage`.

## Transacciones y consistencia

- `BoletaService.crear`, `actualizar`, `cambiarEstado` y `eliminar` son `@Transactional`.
- Los productos se bloquean con `PESSIMISTIC_WRITE` en orden ascendente de ID para evitar sobreventa y deadlocks.
- El correlativo de boletas se bloquea en la tabla `correlativos` para no repetir números.
- `ProductoService.actualizar` y `eliminar` también bloquean el producto para no pisar una compra en curso.
- Las reglas de usuario (último admin activo, no autodesactivarse) se validan dentro de la transacción.

Más detalle en [CONCURRENCIA.md](CONCURRENCIA.md).

## Decisiones de diseño

- **Un solo servicio Spring Boot:** el alcance del examen es una API REST con frontend separado.
  La arquitectura por capas mantiene separadas las responsabilidades; dividir en varios
  microservicios agregaría infraestructura sin aportar al caso de una ferretería.
- **DTOs en vez de entidades en la API:** evita exponer contraseñas, campos internos o relaciones
  perezosas, y hace explícito el contrato JSON.
- **Tokens opacos para refresh:** un JWT de refresh no se puede revocar fácilmente; un valor
  aleatorio guardado como hash sí.
- **H2 en archivo:** persistencia relacional sin instalar un servidor y sin secretos de conexión
  en el repositorio. Es adecuada para demo y examen; para producción se cambiaría a PostgreSQL o MySQL.
- **`spring.jpa.open-in-view=false`:** las consultas se resuelven dentro de la transacción y no
  quedan abiertas durante la serialización.
