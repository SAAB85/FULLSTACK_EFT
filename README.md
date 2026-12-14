# Ferretería Los Maestros — Evaluación Final Transversal DSY1104

**Desarrollo Full Stack II · Sección 005V · Docente Fernando Díaz Gutiérrez**  
**Integrantes:** Sebastián Antipán · Benjamín Sandoval  
**Fecha:** diciembre de 2026

Aplicación web para una ferretería: tienda, catálogo, categorías, boletas y administración de usuarios. El frontend está hecho en React y consume una API REST en Spring Boot con autenticación JWT, refresh tokens rotatorios, autorización por roles y persistencia en H2.

## Estado

- Backend: **22 pruebas** (JUnit 5 + MockMvc) en verde.
- Frontend: **49 pruebas** (Vitest + React Testing Library) en verde.
- Build de producción de React: OK.
- Base levantada y verificada en navegador: login, validación de sesión con `/auth/me`, renovación automática de token ante 401, registro de cliente, CRUD de usuarios, compra, edición de boleta y cierre de sesión.

## Requisitos del examen cubiertos

La pauta de la evaluación final está en el mensaje del docente del 8 de diciembre (AVA → Mensajes). El detalle y la evidencia por requisito están en [docs/GUIA-EXAMEN.md](docs/GUIA-EXAMEN.md).

| Requisito | Dónde está |
| --- | --- |
| CRUD completo de usuarios, productos, categorías y boletas | `controller/`, `service/`, páginas `Productos`, `Categorias`, `AdminUsuarios`, `Boletas` |
| Registro público de clientes | `POST /api/v1/auth/registro` + `pages/Registro.jsx` |
| Refresh token con rotación, hash y logout | `RefreshToken`, `RefreshTokenService`, `AuthService`, `AuthController` |
| JWT secret obligatorio por variable de entorno | `application.properties` (`${JWT_SECRET}`) y `JwtService` |
| Consola H2 desactivada por defecto | `spring.h2.console.enabled=${H2_CONSOLE_ENABLED:false}` |
| Sesión validada y refresh automático en el frontend | `auth/AuthContext.jsx`, `api/client.js`, `auth/ProtectedRoute.jsx` |
| Capa de servicios en el frontend | `services/ProductoService.js`, `UsuarioService.js`, `AuthService.js`, `BoletaService.js`, `CategoriaService.js` |
| Swagger del controlador de usuarios | `@Tag`, `@Operation` y `@SecurityRequirement` en `UsuarioController` |
| Concurrencia de compras y número de boleta seguro | `@Lock(PESSIMISTIC_WRITE)` en `ProductoRepository` y `CorrelativoRepository` |
| Pruebas de backend y frontend | `backend/src/test/`, `frontend/src/**/*.test.*` |
| Documentación | este README + carpeta `docs/` |

## Stack

| Capa | Tecnología |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1, Spring Security, Spring Data JPA, H2, JJWT 0.12, springdoc-openapi |
| Frontend | React 19, Vite 8, React Router 7, Axios, Bootstrap 5 |
| Pruebas | JUnit 5 + MockMvc · Vitest 5 + Testing Library + jsdom |

## Estructura del repositorio

```
.
├── backend/
│   ├── src/main/java/cl/duoc/fullstack/eft/
│   │   ├── config/       Datos iniciales y OpenAPI
│   │   ├── controller/   Endpoints REST
│   │   ├── dto/          Contratos de entrada y salida
│   │   ├── exception/    Manejo uniforme de errores
│   │   ├── model/        Entidades JPA
│   │   ├── repository/   Repositorios Spring Data
│   │   ├── security/     JWT, filtro y configuración
│   │   └── service/      Reglas de negocio
│   └── src/test/         Pruebas de integración con MockMvc y concurrencia
├── frontend/
│   └── src/
│       ├── api/          Cliente Axios con interceptor de sesión
│       ├── auth/         Contexto de sesión y rutas protegidas
│       ├── components/   Navegación
│       ├── pages/        Vistas de la aplicación
│       ├── services/     Llamadas a la API por entidad
│       └── validaciones/ Reglas de formulario reutilizables
└── docs/                 Arquitectura, API, seguridad, pruebas, guion y presentación
```

## Puesta en marcha

Requisitos: JDK 21, Maven 3.10+ (o el wrapper incluido), Node.js 20+.

### Backend

La clave JWT es obligatoria. Si no se define `JWT_SECRET` (mínimo 32 bytes), la aplicación no arranca.

```powershell
cd backend
$env:JWT_SECRET = "cambia-esta-clave-por-una-de-al-menos-32-caracteres"
.\mvnw.cmd spring-boot:run
```

```bash
# Linux / macOS
cd backend
export JWT_SECRET="cambia-esta-clave-por-una-de-al-menos-32-caracteres"
./mvnw spring-boot:run
```

- API: <http://localhost:8080/api/v1>
- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- Consola H2 (solo si se habilita): `H2_CONSOLE_ENABLED=true` y luego <http://localhost:8080/h2-console>  
  JDBC: `jdbc:h2:file:./data/eftdb`, usuario `sa`, contraseña vacía.

En IntelliJ IDEA: abrir `backend/pom.xml` como proyecto Maven, crear una configuración de ejecución de Spring Boot para `EftBackendApplication` y agregar `JWT_SECRET` en *Environment variables*.

### Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

- Aplicación: <http://localhost:5173>
- Si la API está en otra URL, ajustar `VITE_API_URL` en `.env`.

### Usuarios de demostración

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| ADMIN | `admin` | `admin123` |
| VENDEDOR | `vendedor` | `vendedor123` |
| CLIENTE | `cliente` | `cliente123` |

Se crean automáticamente solo si la base está vacía. Un cliente nuevo se puede registrar desde `/registro`.

## Pruebas

```powershell
cd backend
.\mvnw.cmd test

cd ..\frontend
npm run test:run
npm run build
```

Detalle de qué cubre cada prueba en [docs/PRUEBAS.md](docs/PRUEBAS.md).

## Seguridad en una frase

El frontend guarda el JWT y el refresh token, pero **la autorización real vive en el backend**: cada petición pasa por el filtro JWT, se valida la firma y la expiración, se consulta el usuario y su rol en la base, y las reglas de acceso se aplican con `@PreAuthorize`. El refresh token se guarda como hash SHA-256 y rota en cada uso; al cerrar sesión se revoca.

Guía completa en [docs/SEGURIDAD.md](docs/SEGURIDAD.md).

## Documentación

- [Guía del examen y checklist](docs/GUIA-EXAMEN.md)
- [Arquitectura y flujos](docs/ARQUITECTURA.md)
- [Contrato de la API](docs/API.md)
- [Seguridad: JWT, refresh token y roles](docs/SEGURIDAD.md)
- [Concurrencia y numeración de boletas](docs/CONCURRENCIA.md)
- [Pruebas y cómo ejecutarlas](docs/PRUEBAS.md)
- [Guía del equipo y mensaje para el compañero](docs/GUIA-EQUIPO.md)
- [Guion de la presentación](docs/GUION-PRESENTACION.md)
- [Presentación en PowerPoint](docs/Presentacion-EFT.pptx) y [copia en PDF](docs/Presentacion-EFT.pdf)
- [Banco de preguntas técnicas](docs/BANCO-PREGUNTAS.md)
- [Repaso de materias](docs/REPASO-MATERIAS.md)
- [Convenciones y decisiones](DECISIONES.md)
- [Bitácora](LOG.md)
- [Plan de trabajo](PLAN.md)

## Equipo

- **Sebastián Antipán** — backend de autenticación y seguridad, gestión de usuarios, concurrencia, pruebas de integración y documentación técnica.
- **Benjamín Sandoval** — frontend de sesión y renovación de token, gestión de usuarios y registro, capa de servicios y pruebas con Vitest/Testing Library.

Ambos integrantes deben poder explicar el flujo completo, no solo su parte. La presentación es individual.
