# Decisiones

Cada decisión se registra con su estado y el lugar donde vive.

| ID | Decisión | Estado | Dónde |
| --- | --- | --- | --- |
| D1 | Un solo repositorio con `backend/` y `frontend/` (monorepo) para el equipo de dos personas | Probado | raíz del repositorio |
| D2 | Mantener Spring Boot + JPA + H2 en archivo para no depender de un motor externo | Probado | `backend/pom.xml`, `application.properties` |
| D3 | Versionar la API en `/api/v1` y usar DTOs en vez de exponer entidades | Probado | `controller/`, `dto/` |
| D4 | Access token JWT HS256 de 2 h; refresh token opaco de 256 bits, hash SHA-256, 7 días | Probado | `JwtService`, `RefreshTokenService`, `application.properties` |
| D5 | Rotación del refresh en cada uso, revocación en logout y revocación masiva al desactivar o cambiar contraseña | Probado | `AuthService`, `RefreshTokenService`, `UsuarioService` |
| D6 | Los endpoints `/auth/refresh` y `/auth/logout` son públicos; el refresh token es la credencial | Probado | `AuthController`, `SecurityConfig` |
| D7 | `JWT_SECRET` obligatorio, sin valor por defecto; mínimo 32 bytes | En código | `application.properties`, `JwtService` |
| D8 | Consola H2 desactivada por defecto y habilitable solo por `H2_CONSOLE_ENABLED` | En código | `application.properties`, `SecurityConfig` |
| D9 | La gestión de usuarios es con desactivación lógica, no con borrado físico, para conservar boletas | Probado | `UsuarioService`, `UsuarioFlowTest` |
| D10 | El ADMIN no puede desactivarse ni quitarse el rol; debe quedar al menos un admin activo | Probado | `UsuarioService`, `UsuarioFlowTest` |
| D11 | Las boletas se editan solo en PENDIENTE; se pueden eliminar si no están PAGADAS; anular repone stock | Probado | `BoletaService`, `BoletaGestionTest` |
| D12 | Concurrencia de compras con `@Lock(PESSIMISTIC_WRITE)` en Producto y bloqueo en orden ascendente de ID | Probado | `ProductoRepository`, `BoletaService`, `BoletaConcurrencyTest` |
| D13 | Número de boleta con tabla `correlativos` bloqueada en la misma transacción | Probado | `Correlativo`, `CorrelativoRepository`, `BoletaService` |
| D14 | Sesión del frontend en `localStorage` (`eft.sesion`), validada con `/auth/me` y estado «Validando sesión…» | Probado | `AuthContext`, `ProtectedRoute`, demo |
| D15 | Renovación automática en 401 con interceptor de Axios, single-flight y reintento único | Probado | `api/client.js`, `client.test.js` |
| D16 | Capa de servicios en el frontend (`AuthService`, `UsuarioService`, `ProductoService`, `BoletaService`, `CategoriaService`) | Probado | `frontend/src/services/` |
| D17 | Pruebas: JUnit 5 + MockMvc en backend; Vitest + Testing Library en frontend | Probado | `backend/src/test/`, `frontend/src/**/*.test.*` |
| D18 | No fijar umbral de cobertura porque el mensaje del docente no lo exige; priorizar flujos críticos | Decidido | `docs/PRUEBAS.md` |
| D19 | Presentación individual: ambos deben explicar todo; la división es de preparación | Decidido | `docs/GUIA-EQUIPO.md` |
| D20 | El equipo trabaja con ramas y PR revisados; cada integrante firma sus commits | Decidido | `docs/GUIA-EQUIPO.md` |
| D21 | La presentación se proyecta con la copia PDF en Firefox (no hay PowerPoint instalado); el `.pptx` queda como fuente | Probado | `docs/Presentacion-EFT.pdf`; bitácora 14-12 |

## Pendientes asociados

- D7 y D8 están implementados, pero la prueba de arranque sin `JWT_SECRET` se hace manualmente.
- La cobertura de páginas del frontend y la detección de reutilización de refresh por familia quedan como mejoras posibles, no como requisitos de la pauta.
