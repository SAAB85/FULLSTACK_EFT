# Backend — Ferretería Los Maestros (EFT DSY1104)

API REST de la Evaluación Final Transversal de **DSY1104 Desarrollo Full Stack II**.
Implementa autenticación JWT, refresh tokens rotatorios, autorización por roles, CRUD de usuarios,
catálogo, categorías y boletas, con persistencia en H2.

## Stack

- Java 21 · Spring Boot 4.1
- Spring Security · Spring Data JPA · H2
- JJWT 0.12 · springdoc-openapi
- JUnit 5 · MockMvc

## Cómo ejecutar

La clave JWT es obligatoria (mínimo 32 bytes). Si no se define `JWT_SECRET`, la aplicación no
arranca.

```powershell
cd backend
$env:JWT_SECRET = "cambia-esta-clave-por-una-de-al-menos-32-caracteres"
.\mvnw.cmd spring-boot:run
```

```bash
# Linux / macOS
export JWT_SECRET="cambia-esta-clave-por-una-de-al-menos-32-caracteres"
./mvnw spring-boot:run
```

- API: <http://localhost:8080/api/v1>
- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- Consola H2: desactivada por defecto. Activar con `H2_CONSOLE_ENABLED=true` y abrir
  <http://localhost:8080/h2-console>  
  JDBC: `jdbc:h2:file:./data/eftdb`, usuario `sa`, contraseña vacía.

## Usuarios demo

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| ADMIN | `admin` | `admin123` |
| VENDEDOR | `vendedor` | `vendedor123` |
| CLIENTE | `cliente` | `cliente123` |

Se insertan solo si la base está vacía. El registro público (`POST /api/v1/auth/registro`) crea
siempre un CLIENTE activo.

## Pruebas

```powershell
.\mvnw.cmd test
```

22 pruebas: autenticación, refresh/logout, usuarios, boletas, categorías, concurrencia y contexto.
Usan H2 en memoria y una clave JWT propia de test; no tocan `./data/eftdb`.

## Endpoints

El contrato completo está en [docs/API.md](../docs/API.md). Resumen:

- `/api/v1/auth`: login, refresh, logout, registro, me.
- `/api/v1/usuarios`: solo ADMIN; crear, leer, actualizar, cambiar rol y activar/desactivar.
- `/api/v1/productos` y `/api/v1/categorias`: lectura autenticada; escritura ADMIN.
- `/api/v1/boletas`: creación para ADMIN/CLIENTE; gestión completa para ADMIN; lectura según rol.

## Seguridad

- JWT HS256 firmado con `JWT_SECRET`; el filtro valida firma, expiración y cuenta activa.
- Refresh token opaco de 256 bits; en la base solo se guarda su hash SHA-256.
- Rotación en cada refresh, revocación en logout, desactivación o cambio de contraseña.
- BCrypt para contraseñas, `@PreAuthorize` para autorización, CORS por variable.
- Consola H2 desactivada por defecto.

Detalle en [docs/SEGURIDAD.md](../docs/SEGURIDAD.md) y [docs/CONCURRENCIA.md](../docs/CONCURRENCIA.md).

## Estructura

```
src/main/java/cl/duoc/fullstack/eft/
├── config/        Datos iniciales y OpenAPI
├── controller/    Endpoints REST
├── dto/           Contratos de entrada y salida
├── exception/     Manejo uniforme de errores
├── model/         Entidades JPA
├── repository/    Repositorios Spring Data
├── security/      JWT, filtro y configuración
└── service/       Reglas de negocio y transacciones
```

## Documentación general

- [README del proyecto](../README.md)
- [Guía del examen](../docs/GUIA-EXAMEN.md)
- [Arquitectura](../docs/ARQUITECTURA.md)
- [Pruebas](../docs/PRUEBAS.md)
- [Banco de preguntas](../docs/BANCO-PREGUNTAS.md)
