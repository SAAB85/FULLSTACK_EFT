# Pruebas

## Backend — 22 pruebas

Herramientas: **JUnit 5**, **MockMvc**, **Spring Boot Test** y H2 en memoria.

```powershell
cd backend
.\mvnw.cmd test
```

Las pruebas usan una base H2 en memoria (`jdbc:h2:mem:efttest`) y una clave JWT de prueba definida
en las clases de test. No usan la base `./data/eftdb` ni necesitan `JWT_SECRET` del entorno.

| Clase | Pruebas | Qué cubre |
| --- | ---: | --- |
| `AuthFlowTest` | 4 | Login correcto/incorrecto, token requerido, `/auth/me`, restricción de usuarios, VENDEDOR de solo lectura |
| `AuthRefreshFlowTest` | 3 | Refresh token guardado como hash, rotación, reutilización rechazada, logout, registro de cliente y duplicados |
| `UsuarioFlowTest` | 2 | CRUD de usuarios desde ADMIN, cambio de rol, desactivación que invalida el JWT, rechazo de auto-desactivación |
| `BoletaFlowTest` | 5 | Creación por CLIENTE, descuento de stock, visibilidad por rol, boletas ajenas, pago/anulación |
| `BoletaGestionTest` | 3 | Edición de boleta PENDIENTE, recálculo de stock y total, eliminación, reglas de estados y permisos |
| `BoletaConcurrencyTest` | 2 | Dos compras simultáneas sin sobreventa y numeración distinta |
| `CategoriaFlowTest` | 2 | CRUD de categorías, unicidad y bloqueo de eliminación con productos |
| `EftBackendApplicationTests` | 1 | Carga del contexto Spring |

### Patrones de prueba

- `ApiTestBase` autentica con MockMvc y entrega tokens para las pruebas.
- Las pruebas de integración recuerdan que el rol se carga desde la base: un usuario degradado
  pierde el acceso aunque su JWT anterior siga vigente.
- `BoletaConcurrencyTest` usa un `CountDownLatch` para lanzar dos compras a la vez y un
  `ExecutorService` para esperar los resultados.
- Se verifica el efecto en la base (stock, total, estado) además del código HTTP.

## Frontend — 49 pruebas

Herramientas: **Vitest 5**, **React Testing Library**, **user-event**, **jsdom** y
`@testing-library/jest-dom`.

```powershell
cd frontend
npm run test:run
npm run coverage
npm run build
```

| Archivo | Pruebas | Qué cubre |
| --- | ---: | --- |
| `src/api/client.test.js` | 6 | Header Authorization, refresh en 401, reintento único, refresh fallido, endpoints de credenciales, single-flight |
| `src/auth/AuthContext.test.jsx` | 6 | Sesión inicial, `/auth/me`, 401, login, logout, eventos de sesión |
| `src/auth/ProtectedRoute.test.jsx` | 5 | Estado "Validando sesión…", redirección sin sesión, acceso permitido, restricción por rol |
| `src/auth/sesion.test.js` | 4 | Guardar, leer, borrar y JSON inválido en `localStorage` |
| `src/components/Navbar.test.jsx` | 5 | Enlaces por rol, registro/login, estado de validación y cierre de sesión |
| `src/pages/AdminUsuarios.test.jsx` | 4 | Listado, desactivación, autoprotección y creación validada |
| `src/pages/Registro.test.jsx` | 3 | Validación del formulario, registro, navegación y error de API |
| `src/validaciones/validarLogin.test.js` | 3 | Campos obligatorios y usuario en blanco |
| `src/validaciones/validarRegistro.test.js` | 5 | Formato de usuario, largo de contraseña, confirmación y nombre |
| `src/validaciones/validarUsuario.test.js` | 4 | Alta, edición sin contraseña y contraseña opcional corta |
| `src/validaciones/validarProducto.test.js` | 4 | Campos obligatorios, negativos y stock no entero |

### Cobertura

El informe actual de Vitest (v8) muestra:

- `src/api`: **90,9 %** de líneas.
- `src/auth`: **97,4 %** de líneas.
- `src/validaciones`: **96,2 %** de líneas.
- Global: **40,5 %** de líneas (incluye páginas que se prueban manualmente y en la demo).

La pauta del docente del 8 de diciembre no fija un porcentaje de cobertura. Se priorizó cubrir
los flujos críticos de seguridad, sesión, renovación de token, registro, usuarios y validaciones.
Las pruebas de páginas restantes son una mejora natural si se dispone de más tiempo.

## Verificación manual de la demo

- [ ] Backend levanta con `JWT_SECRET` definido; sin la variable no inicia.
- [ ] Frontend levanta en 5173 y llega a la API en 8080.
- [ ] Login ADMIN, VENDEDOR y CLIENTE.
- [ ] Al recargar una ruta privada aparece "Validando sesión…" y luego la vista.
- [ ] Con un access token inválido en `localStorage`, la app renueva la sesión y sigue funcionando.
- [ ] Un CLIENTE no puede abrir `/usuarios`.
- [ ] Registrar un cliente desde `/registro` y entrar con esa cuenta.
- [ ] ADMIN crea, edita, cambia de rol, desactiva y reactiva un usuario.
- [ ] Un usuario desactivado recibe 401 con su JWT anterior.
- [ ] Un CLIENTE compra y ve solo sus boletas.
- [ ] ADMIN edita una boleta PENDIENTE, paga, anula, elimina y ve el stock actualizado.
- [ ] Un VENDEDOR no puede crear/editar/eliminar productos, categorías ni boletas.
- [ ] Swagger muestra el controlador de usuarios documentado.
- [ ] `npm run test:run` y `.\mvnw.cmd test` terminan en verde.

## Cómo explicar las pruebas en la defensa

1. **Qué probamos:** contrato HTTP, reglas de negocio, seguridad y flujo de datos.
2. **Cómo lo probamos:** MockMvc y H2 en memoria para el backend; componentes y hooks aislados con
   módulos simulados para el frontend.
3. **Por qué es importante:** detectan regresiones en las invariantes (stock no negativo, rol,
   refresh rotado, boleta única) antes de llegar a la demo.
4. **Ejemplo concreto:** `BoletaConcurrencyTest` demuestra la diferencia entre validar el stock
   antes o después de tomar el lock.
