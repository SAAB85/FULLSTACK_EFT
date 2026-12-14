import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

function enlaceNav({ isActive }) {
  return `nav-link${isActive ? ' active' : ''}`
}

export default function Navbar() {
  const { autenticado, sesion, rol, cerrarSesion, validando } = useAuth()
  const navegar = useNavigate()

  async function salir() {
    await cerrarSesion()
    navegar('/login')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark app-navbar">
      <div className="container flex-wrap gap-2">
        <Link className="navbar-brand" to="/">
          Ferretería <span className="brand-dot">Los Maestros</span>
        </Link>

        <div className="d-flex align-items-center gap-3 flex-wrap">
          {validando && (
            <span className="navbar-text small" role="status">Validando sesión…</span>
          )}
          {!validando && autenticado && (
            <>
              {(rol === 'ADMIN' || rol === 'CLIENTE') && (
                <NavLink className={enlaceNav} to="/tienda">Tienda</NavLink>
              )}
              {(rol === 'ADMIN' || rol === 'VENDEDOR') && (
                <NavLink className={enlaceNav} to="/productos">Productos</NavLink>
              )}
              {rol === 'ADMIN' && <NavLink className={enlaceNav} to="/categorias">Categorías</NavLink>}
              <NavLink className={enlaceNav} to="/boletas">Boletas</NavLink>
              {rol === 'ADMIN' && <NavLink className={enlaceNav} to="/usuarios">Usuarios</NavLink>}
              <span className="badge text-bg-warning">{rol}</span>
              <span className="navbar-text small d-none d-md-inline">{sesion?.nombre}</span>
              <button className="btn btn-outline-light btn-sm" type="button" onClick={salir}>
                Salir
              </button>
            </>
          )}
          {!validando && !autenticado && (
            <>
              <NavLink className="nav-link" to="/registro">Registrarse</NavLink>
              <NavLink className="btn btn-outline-light btn-sm" to="/login">
                Iniciar sesión
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
