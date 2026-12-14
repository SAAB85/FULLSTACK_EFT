# Repaso de materias para la defensa

Resumen de los conceptos que el docente puede preguntar, conectados con el código del proyecto.

## 1. HTTP y REST

- **Método HTTP:** indica la acción. `GET` leer, `POST` crear, `PUT` reemplazar/actualizar, `PATCH` modificar parcialmente, `DELETE` eliminar.
- **Ruta:** identifica el recurso. Acá todo cuelga de `/api/v1`.
- **Status:** 200 OK, 201 Created, 204 No Content, 400 datos inválidos, 401 no autenticado, 403 sin permiso, 404 no encontrado, 409 conflicto.
- **JSON:** formato de intercambio. El backend devuelve DTOs, no entidades.
- **Header `Authorization: Bearer <jwt>`:** transporta la credencial.
- **Idempotencia:** repetir una operación no cambia el resultado más de una vez. Un GET no debería modificar; un DELETE de una boleta ya eliminada devuelve 404, no vuelve a descontar stock.
- **CORS:** el navegador solo permite que una página de un origen llame a otro si la API lo autoriza. Se configura en `SecurityConfig`.
- **CSRF:** ataque con cookies. Acá no se usan cookies de sesión; el token va en header.
- **Swagger/OpenAPI:** documentación viva del contrato. Se genera con springdoc.

**En el proyecto:** los controllers definen las rutas, el service las reglas y el `ApiExceptionHandler` traduce errores a status + JSON.

## 2. Java y Spring Boot

- **POO:** encapsulamiento, herencia, polimorfismo. En el proyecto se ve en entidades, DTOs, exceptions y la interfaz de `UserDetailsService`.
- **Inyección de dependencias:** Spring construye los beans y los pasa por constructor. Ejemplo: `BoletaService` recibe repositorios.
- **Anotaciones clave:** `@RestController`, `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping`, `@Service`, `@Repository`, `@Entity`, `@Transactional`, `@Valid`.
- **Controller:** recibe HTTP y delega.
- **Service:** reglas de negocio; ahí se transacciona.
- **Repository:** acceso a datos con Spring Data JPA.
- **Entity:** tabla/objeto JPA. **DTO:** contrato externo.
- **JPA:** mapea objetos a tablas; Hibernate genera el SQL. `ddl-auto=update` agrega columnas, pero no borra datos.
- **Transacción:** todo o nada. Si falla una validación o una escritura, se revierte el stock y la boleta.
- **Excepción de negocio:** `IllegalArgumentException` → 400; `RecursoNoEncontradoException` → 404; `TokenInvalidoException` → 401; `AccessDeniedException` → 403.
- **Bean Validation:** `@NotBlank`, `@NotNull`, `@Size`, `@Min`, `@DecimalMin`, `@Positive`, `@Pattern`.
- **Spring Security:** filtros, autenticación, autorización, sesión stateless. `SecurityFilterChain` configura el acceso.

**En el proyecto:** `BoletaService`, `UsuarioService`, `ProductoService`, `CategoriaService`, `RefreshTokenService`, `AuthService`. El controller de usuarios está documentado con OpenAPI.

## 3. JWT, autenticación y autorización

- **Autenticación:** verificar identidad. **Autorización:** verificar permisos.
- **JWT:** header + payload + firma. El payload se lee; la firma protege la integridad. No es cifrado.
- **HS256:** HMAC con SHA-256 y clave simétrica. La clave debe tener al menos 32 bytes.
- **Claims:** `sub`, `nombre`, `rol`, `iat`, `exp`. La autorización efectiva usa el rol de la base.
- **Filtro JWT:** se ejecuta antes del controller; valida firma, expiración, usuario y cuenta activa.
- **`@PreAuthorize`:** autorización declarativa por rol o expresión.
- **BCrypt:** hash lento con sal para contraseñas. Nunca se guarda la contraseña en claro.
- **Refresh token:** credencial opaca para renovar sesión. Se guarda su hash. No es JWT porque se necesita revocar.
- **Rotación:** cada uso invalida el anterior y emite uno nuevo.
- **Revocación:** logout, desactivación de cuenta y cambio de contraseña.
- **`localStorage`:** persistencia del cliente; riesgo XSS. Alternativa: cookie httpOnly.
- **Single-flight:** una sola renovación compartida por varias peticiones 401.

**En el proyecto:** `JwtService`, `JwtAuthenticationFilter`, `SecurityConfig`, `RefreshTokenService`, `AuthService` y el interceptor de `frontend/src/api/client.js`.

## 4. React

- **SPA:** una sola página; React Router cambia componentes sin recargar el documento.
- **Componente:** función que devuelve JSX. Recibe props y maneja estado.
- **Estado:** `useState`; se actualiza de forma inmutable (`setFormulario((actual) => ({...actual}))`).
- **Props:** datos que bajan del padre; los callbacks suben eventos.
- **Efectos:** `useEffect` para cargar datos al montar o escuchar eventos; cleanup con función de retorno.
- **Contexto:** `AuthContext` comparte sesión y rol sin prop drilling.
- **Router:** `BrowserRouter`, `Routes`, `Route`, `Outlet`, `Link`, `NavLink`, `Navigate`, `useNavigate`, `useParams`, `useLocation`.
- **Formularios controlados:** el valor del input viene del estado y `onChange` lo actualiza.
- **Validación:** en el cliente para feedback; el backend igual valida.
- **Axios:** cliente HTTP; instancia con `baseURL`; interceptores de request y response.
- **Interceptor de request:** agrega `Authorization`.
- **Interceptor de response:** detecta 401, renueva y reintenta.
- **Servicios:** clases con métodos por recurso; las páginas no llaman a Axios directo.
- **Pruebas:** Vitest, Testing Library, user-event, mocks de módulos.

**En el proyecto:** `AuthContext.jsx`, `ProtectedRoute.jsx`, `api/client.js`, `services/*`, `validaciones/*`, páginas `AdminUsuarios`, `Registro`, `BoletaDetalle`, etc.

## 5. Pruebas y calidad

- **Prueba unitaria:** prueba una función/componente aislado.
- **Prueba de integración:** prueba varias capas juntas; `MockMvc` recorre filtros, controller, service, repository y H2.
- **Mock:** reemplaza una dependencia para controlar el caso; `vi.mock` en frontend.
- **Cobertura:** porcentaje de líneas/ramas ejecutadas; no garantiza calidad por sí sola.
- **Casos borde:** stock 0, credenciales inválidas, token expirado, refresh reutilizado, último admin, boleta pagada, cantidad duplicada.
- **Prueba de concurrencia:** dos hilos con `CountDownLatch` y `ExecutorService`.
- **Comandos:** `.\mvnw.cmd test`, `npm run test:run`, `npm run build`.

**En el proyecto:** 22 pruebas backend y 49 frontend. El detalle está en `docs/PRUEBAS.md`.

## 6. Git y trabajo en equipo

- **Commit:** unidad de cambio con mensaje descriptivo.
- **Rama:** línea aislada de trabajo; `feature/…`, `fix/…`, `docs/…`.
- **Pull Request:** revisión del cambio por el otro integrante antes de integrar.
- **Conflicto:** dos cambios sobre las mismas líneas; se resuelve manualmente.
- **`.gitignore`:** no versionar `target/`, `node_modules/`, `dist/`, `data/` ni `.env`.
- **Evidencia de colaboración:** commits de ambos, PRs revisados y documentación.
- **Regla del equipo:** cada integrante firma sus commits con su identidad; no se agregan firmas de herramientas.

## 7. Cómo conectar todo en una frase

> El navegador (React) solo pinta y llama a la API; la API (Spring Boot) autentica con JWT, decide permisos con roles, aplica reglas de negocio en services transaccionales, bloquea productos para no sobrevender y persiste en H2. El frontend guarda la sesión, la valida con `/auth/me` y renueva el token con un refresh rotatorio cuando la API responde 401.
