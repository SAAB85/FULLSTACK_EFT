import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import UsuarioService from '../services/UsuarioService.js'
import validarUsuario from '../validaciones/validarUsuario.js'

const FORMULARIO_VACIO = {
  id: null,
  username: '',
  nombre: '',
  password: '',
  rol: 'CLIENTE',
  activo: true,
}

export default function AdminUsuarios() {
  const { sesion } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [formulario, setFormulario] = useState(null)
  const [errores, setErrores] = useState({})
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  async function cargar() {
    setCargando(true)
    setError('')
    try {
      const { data } = await UsuarioService.listar()
      setUsuarios(data)
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudieron cargar los usuarios')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function abrirNuevo() {
    setFormulario({ ...FORMULARIO_VACIO })
    setErrores({})
    setMensaje('')
  }

  function abrirEdicion(usuario) {
    setFormulario({
      id: usuario.id,
      username: usuario.username,
      nombre: usuario.nombre,
      password: '',
      rol: usuario.rol,
      activo: usuario.activo,
    })
    setErrores({})
    setMensaje('')
  }

  function cambiar(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardar(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    const esNuevo = !formulario.id
    const encontrados = validarUsuario({
      username: formulario.username,
      nombre: formulario.nombre,
      password: formulario.password,
      esNuevo,
    })
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setGuardando(true)
    try {
      if (esNuevo) {
        await UsuarioService.crear({
          username: formulario.username.trim(),
          password: formulario.password,
          nombre: formulario.nombre.trim(),
          rol: formulario.rol,
        })
        setMensaje('Usuario creado correctamente.')
      } else {
        const datos = {
          nombre: formulario.nombre.trim(),
          rol: formulario.rol,
          activo: formulario.activo,
        }
        if (formulario.password) datos.password = formulario.password
        await UsuarioService.actualizar(formulario.id, datos)
        setMensaje('Usuario actualizado correctamente.')
      }
      setFormulario(null)
      await cargar()
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo guardar el usuario')
      if (excepcion.response?.data?.campos) setErrores(excepcion.response.data.campos)
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarEstado(usuario) {
    setError('')
    setMensaje('')
    const accion = usuario.activo ? 'desactivar' : 'activar'
    if (!window.confirm(`¿${accion === 'desactivar' ? 'Desactivar' : 'Activar'} a ${usuario.nombre}?`)) return

    try {
      const { data } = await UsuarioService.cambiarEstado(usuario.id, !usuario.activo)
      setUsuarios((actuales) => actuales.map((item) => item.id === usuario.id ? data : item))
      setMensaje(`Usuario ${data.activo ? 'activado' : 'desactivado'} correctamente.`)
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo cambiar el estado')
    }
  }

  const esMiCuenta = Boolean(formulario?.id && formulario.username === sesion?.username)

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Usuarios</h1>
          <p className="text-body-secondary mb-0">Gestión de cuentas, roles y estados. Solo ADMIN.</p>
        </div>
        <button className="btn btn-brand" type="button" onClick={abrirNuevo}>
          Nuevo usuario
        </button>
      </div>

      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}

      {formulario && (
        <form className="info-card mb-3" onSubmit={guardar} noValidate>
          <h2 className="h6 mb-3">{formulario.id ? 'Editar usuario' : 'Nuevo usuario'}</h2>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="usuario-username">Usuario</label>
              <input
                id="usuario-username"
                className={`form-control ${errores.username ? 'is-invalid' : ''}`}
                value={formulario.username}
                disabled={Boolean(formulario.id)}
                onChange={(evento) => cambiar('username', evento.target.value)}
                autoComplete="off"
              />
              {errores.username && <div className="invalid-feedback">{errores.username}</div>}
              {formulario.id && <div className="form-text">El nombre de usuario no se modifica.</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="usuario-nombre">Nombre</label>
              <input
                id="usuario-nombre"
                className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                value={formulario.nombre}
                onChange={(evento) => cambiar('nombre', evento.target.value)}
              />
              {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="usuario-rol">Rol</label>
              <select
                id="usuario-rol"
                className="form-select"
                value={formulario.rol}
                disabled={esMiCuenta}
                onChange={(evento) => cambiar('rol', evento.target.value)}
              >
                <option value="CLIENTE">CLIENTE</option>
                <option value="VENDEDOR">VENDEDOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              {esMiCuenta && <div className="form-text">No puedes cambiar tu propio rol.</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="usuario-password">
                Contraseña {formulario.id ? '(opcional)' : ''}
              </label>
              <input
                id="usuario-password"
                type="password"
                className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                value={formulario.password}
                onChange={(evento) => cambiar('password', evento.target.value)}
                autoComplete="new-password"
              />
              {errores.password && <div className="invalid-feedback">{errores.password}</div>}
            </div>
            {formulario.id && (
              <div className="col-md-4 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input
                    id="usuario-activo"
                    type="checkbox"
                    className="form-check-input"
                    checked={formulario.activo}
                    disabled={esMiCuenta}
                    onChange={(evento) => cambiar('activo', evento.target.checked)}
                  />
                  <label className="form-check-label" htmlFor="usuario-activo">
                    Cuenta activa
                  </label>
                </div>
              </div>
            )}
          </div>
          <div className="d-flex gap-2 mt-3">
            <button className="btn btn-brand btn-sm" type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
            <button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => setFormulario(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="info-card p-0 overflow-hidden">
        {cargando ? (
          <div className="p-4 text-body-secondary">Cargando usuarios…</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Usuario</th>
                  <th>Nombre</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((usuario) => {
                  const esYo = usuario.username === sesion?.username
                  return (
                    <tr key={usuario.id}>
                      <td>{usuario.id}</td>
                      <td><code>{usuario.username}</code></td>
                      <td>{usuario.nombre}</td>
                      <td><span className="badge text-bg-light border">{usuario.rol}</span></td>
                      <td>
                        <span className={`badge ${usuario.activo ? 'text-bg-success' : 'text-bg-secondary'}`}>
                          {usuario.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-outline-secondary btn-sm me-1" type="button"
                          onClick={() => abrirEdicion(usuario)}>
                          Editar
                        </button>
                        <button
                          className={`btn btn-sm ${usuario.activo ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          type="button"
                          disabled={esYo}
                          title={esYo ? 'No puedes desactivar tu propia cuenta' : undefined}
                          onClick={() => cambiarEstado(usuario)}
                        >
                          {usuario.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
