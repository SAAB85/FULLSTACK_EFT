# Frontend — Ferretería Los Maestros (EFT DSY1104)

Aplicación React de la Evaluación Final Transversal de **DSY1104 Desarrollo Full Stack II**.
Consume la API REST del backend, conserva la sesión, renueva el acceso automáticamente ante un 401
y gestiona usuarios, catálogo, tienda y boletas según el rol.

## Stack

- React 19 · Vite 8 · React Router 7
- Axios · Bootstrap 5
- Vitest 5 · React Testing Library · jsdom

## Cómo ejecutar

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

- Aplicación: <http://localhost:5173>
- La URL de la API se configura con `VITE_API_URL` en `.env` (por defecto
  `http://localhost:8080/api/v1`).

## Scripts

```powershell
npm run dev        # desarrollo
npm run build      # build de producción
npm run preview    # previsualizar el build
npm run lint       # oxlint
npm run test       # Vitest en modo watch
npm run test:run   # Vitest una vez
npm run coverage   # cobertura
```

## Rutas

| Ruta | Acceso | Vista |
| --- | --- | --- |
| `/login` | Público | Inicio de sesión |
| `/registro` | Público | Registro de CLIENTE |
| `/` | Público | Inicio |
| `/tienda` | ADMIN / CLIENTE | Compra de productos |
| `/productos` | ADMIN / VENDEDOR | Catálogo; ADMIN gestiona |
| `/categorias` | ADMIN | CRUD de categorías |
| `/boletas` | Autenticado | ADMIN/VENDEDOR ven todas; CLIENTE las propias |
| `/boletas/:id` | Autenticado | Detalle; ADMIN edita, paga, anula o elimina |
| `/usuarios` | ADMIN | Gestión de cuentas |
| `/no-autorizado` | — | Aviso 403 |

## Sesión y renovación

1. `AuthProvider` lee `localStorage` (`eft.sesion`).
2. Si hay token, valida con `GET /auth/me` y muestra «Validando sesión…» en las rutas privadas.
3. El interceptor de Axios agrega `Authorization: Bearer`.
4. Ante un 401, una sola promesa de refresh atiende a todas las peticiones (single-flight); se
   guarda la sesión nueva y se reintenta la petición original una vez.
5. Si el refresh falla, se borra la sesión, se emite `eft:sesion-expirada` y se redirige al login.
6. Al cerrar sesión se llama a `/auth/logout` con el refresh token y se limpia el almacenamiento.

## Servicios

Las páginas no llaman a Axios directamente. Cada recurso tiene su servicio en `src/services/`:
`AuthService`, `UsuarioService`, `ProductoService`, `CategoriaService` y `BoletaService`.
El cliente central está en `src/api/client.js`.

## Pruebas

```powershell
npm run test:run
```

49 pruebas: cliente Axios (refresh y single-flight), contexto de sesión, rutas protegidas, Navbar,
registro, administración de usuarios y validaciones. Detalle en [docs/PRUEBAS.md](../docs/PRUEBAS.md).

## Estructura

```
src/
├── api/            Cliente Axios con interceptor de sesión y renovación
├── auth/           AuthContext, sesión y rutas protegidas
├── components/     Navbar
├── pages/          Vistas de la aplicación
├── services/       Llamadas a la API por entidad
└── validaciones/   Reglas de formulario reutilizables
```

## Documentación general

- [README del proyecto](../README.md)
- [Guía del examen](../docs/GUIA-EXAMEN.md)
- [Arquitectura](../docs/ARQUITECTURA.md)
- [Seguridad](../docs/SEGURIDAD.md)
- [Banco de preguntas](../docs/BANCO-PREGUNTAS.md)
