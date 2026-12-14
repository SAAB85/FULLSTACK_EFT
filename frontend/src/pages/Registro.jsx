import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import AuthService from '../services/AuthService.js'
import validarRegistro from '../validaciones/validarRegistro.js'

export default function Registro() {
  const { autenticado, validando } = useAuth()
  const navegar = useNavigate()
  const [formulario, setFormulario] = useState({
    username: '',
    nombre: '',
    password: '',
    confirmar: '',
  })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (validando) {
    return <div className="info-card text-body-secondary" role="status">Validando sesión…</div>
  }

  if (autenticado) {
    return <Navigate to="/" replace />
  }

  function cambiar(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function enviar(evento) {
    evento.preventDefault()
    setError('')
    const encontrados = validarRegistro(formulario)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    try {
      await AuthService.registro({
        username: formulario.username.trim(),
        nombre: formulario.nombre.trim(),
        password: formulario.password,
      })
      navegar('/login', { replace: true, state: { registrado: true } })
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo crear la cuenta')
      const campos = excepcion.response?.data?.campos
      if (campos) setErrores(campos)
    } finally {
      setEnviando(false)
    }
  }

  function campoError(nombre) {
    return errores[nombre] && (
      <>
        <div className="invalid-feedback">{errores[nombre]}</div>
      </>
    )
  }

  return (
    <div className="row justify-content-center py-4">
      <div className="col-md-7 col-lg-5">
        <div className="info-card">
          <h1 className="h4 mb-1">Crear cuenta de cliente</h1>
          <p className="text-body-secondary mb-4">El registro público crea siempre una cuenta con rol CLIENTE.</p>

          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

          <form onSubmit={enviar} className="d-grid gap-3" noValidate>
            <div>
              <label className="form-label" htmlFor="registro-username">Usuario</label>
              <input
                id="registro-username"
                className={`form-control ${errores.username ? 'is-invalid' : ''}`}
                autoComplete="username"
                value={formulario.username}
                onChange={(evento) => cambiar('username', evento.target.value)}
                required
              />
              {campoError('username')}
            </div>
            <div>
              <label className="form-label" htmlFor="registro-nombre">Nombre</label>
              <input
                id="registro-nombre"
                className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                autoComplete="name"
                value={formulario.nombre}
                onChange={(evento) => cambiar('nombre', evento.target.value)}
                required
              />
              {campoError('nombre')}
            </div>
            <div>
              <label className="form-label" htmlFor="registro-password">Contraseña</label>
              <input
                id="registro-password"
                type="password"
                className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                autoComplete="new-password"
                value={formulario.password}
                onChange={(evento) => cambiar('password', evento.target.value)}
                required
              />
              {campoError('password')}
            </div>
            <div>
              <label className="form-label" htmlFor="registro-confirmar">Repetir contraseña</label>
              <input
                id="registro-confirmar"
                type="password"
                className={`form-control ${errores.confirmar ? 'is-invalid' : ''}`}
                autoComplete="new-password"
                value={formulario.confirmar}
                onChange={(evento) => cambiar('confirmar', evento.target.value)}
                required
              />
              {campoError('confirmar')}
            </div>
            <button className="btn btn-brand" type="submit" disabled={enviando}>
              {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className="small mt-3 mb-0">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
