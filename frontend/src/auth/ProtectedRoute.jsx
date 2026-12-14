import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

function ValidandoSesion() {
  return (
    <div className="info-card text-body-secondary" role="status" aria-live="polite">
      Validando sesión…
    </div>
  )
}

export function RutaProtegida() {
  const { autenticado, validando } = useAuth()
  const ubicacion = useLocation()

  if (validando) {
    return <ValidandoSesion />
  }

  if (!autenticado) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  }

  return <Outlet />
}

export function RutaConRol({ roles }) {
  const { rol, validando } = useAuth()

  if (validando) {
    return <ValidandoSesion />
  }

  if (!roles.includes(rol)) {
    return <Navigate to="/no-autorizado" replace />
  }

  return <Outlet />
}
