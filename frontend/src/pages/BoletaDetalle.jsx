import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import BoletaService from '../services/BoletaService.js'
import ProductoService from '../services/ProductoService.js'
import { useAuth } from '../auth/AuthContext.jsx'

const COLOR_ESTADO = {
  PENDIENTE: 'text-bg-warning',
  PAGADA: 'text-bg-success',
  ANULADA: 'text-bg-secondary',
}

function formatearPrecio(valor) {
  return `$${Number(valor).toLocaleString('es-CL', { maximumFractionDigits: 2 })}`
}

function formatearFecha(valor) {
  return new Date(valor).toLocaleString('es-CL')
}

export default function BoletaDetalle() {
  const { id } = useParams()
  const { rol } = useAuth()
  const ubicacion = useLocation()
  const navegar = useNavigate()
  const [boleta, setBoleta] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState(
    ubicacion.state?.creada ? 'Boleta creada correctamente.' : '',
  )
  const [cambiando, setCambiando] = useState(false)
  const [modoEdicion, setModoEdicion] = useState(false)
  const [productos, setProductos] = useState([])
  const [cantidades, setCantidades] = useState({})
  const [observacionEdit, setObservacionEdit] = useState('')
  const [cargandoProductos, setCargandoProductos] = useState(false)
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [errorEdicion, setErrorEdicion] = useState('')

  useEffect(() => {
    let activo = true

    BoletaService.obtener(id)
      .then(({ data }) => { if (activo) setBoleta(data) })
      .catch((excepcion) => {
        if (activo) setError(excepcion.response?.data?.error ?? 'No se pudo cargar la boleta')
      })
      .finally(() => { if (activo) setCargando(false) })

    return () => { activo = false }
  }, [id])

  async function cambiarEstado(estado) {
    if (!window.confirm(`¿Cambiar la boleta a ${estado}?`)) return

    setCambiando(true)
    setError('')

    try {
      const { data } = await BoletaService.cambiarEstado(id, estado)
      setBoleta(data)
      setMensaje(`Boleta actualizada a ${estado}.`)
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo cambiar el estado')
    } finally {
      setCambiando(false)
    }
  }

  async function iniciarEdicion() {
    setCargandoProductos(true)
    setError('')
    setErrorEdicion('')
    try {
      const { data } = await ProductoService.listar()
      setProductos(data)
      const mapa = {}
      boleta.detalles.forEach((detalle) => {
        mapa[detalle.productoId] = detalle.cantidad
      })
      setCantidades(mapa)
      setObservacionEdit(boleta.observacion ?? '')
      setModoEdicion(true)
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudieron cargar los productos')
    } finally {
      setCargandoProductos(false)
    }
  }

  function cantidadOriginal(productoId) {
    return boleta?.detalles.find((detalle) => detalle.productoId === productoId)?.cantidad ?? 0
  }

  function disponible(producto) {
    return producto.stock + cantidadOriginal(producto.id)
  }

  function cambiarCantidad(productoId, valor) {
    setCantidades((actual) => ({ ...actual, [productoId]: valor }))
  }

  async function guardarEdicion(evento) {
    evento.preventDefault()
    setErrorEdicion('')

    const items = []
    for (const producto of productos) {
      const cantidad = Number(cantidades[producto.id] || 0)
      if (!Number.isInteger(cantidad) || cantidad < 0) {
        setErrorEdicion(`La cantidad de ${producto.nombre} debe ser un entero mayor o igual a 0.`)
        return
      }
      if (cantidad === 0) continue
      if (cantidad > disponible(producto)) {
        setErrorEdicion(
          `La cantidad de ${producto.nombre} supera el stock disponible (${disponible(producto)}).`,
        )
        return
      }
      items.push({ productoId: producto.id, cantidad })
    }

    if (items.length === 0) {
      setErrorEdicion('La boleta debe tener al menos un producto.')
      return
    }

    setGuardandoEdicion(true)
    try {
      const { data } = await BoletaService.actualizar(id, items, observacionEdit.trim())
      setBoleta(data)
      setModoEdicion(false)
      setMensaje('Boleta actualizada correctamente.')
    } catch (excepcion) {
      setErrorEdicion(excepcion.response?.data?.error ?? 'No se pudo actualizar la boleta')
    } finally {
      setGuardandoEdicion(false)
    }
  }

  async function eliminarBoleta() {
    if (!window.confirm('¿Eliminar esta boleta? Si está pendiente se devolverá el stock.')) return
    setEliminando(true)
    setError('')
    try {
      await BoletaService.eliminar(id)
      navegar('/boletas')
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo eliminar la boleta')
    } finally {
      setEliminando(false)
    }
  }

  if (cargando) {
    return <div className="info-card text-body-secondary">Cargando boleta…</div>
  }

  if (!boleta) {
    return (
      <div className="row justify-content-center py-4">
        <div className="col-md-7">
          <div className="info-card text-center">
            <h1 className="h4">No se pudo abrir la boleta</h1>
            <p className="text-body-secondary">{error}</p>
            <Link className="btn btn-brand" to="/boletas">Volver a boletas</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Boleta {boleta.numero}</h1>
          <p className="text-body-secondary mb-0">
            {formatearFecha(boleta.fecha)} · Cliente: {boleta.clienteNombre}
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className={`badge ${COLOR_ESTADO[boleta.estado] ?? 'text-bg-light'}`}>
            {boleta.estado}
          </span>
          <Link className="btn btn-outline-secondary btn-sm" to="/boletas">Volver</Link>
        </div>
      </div>

      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      <div className="info-card p-0 overflow-hidden mb-3">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th className="text-end">Cantidad</th>
                <th className="text-end">Precio unitario</th>
                <th className="text-end">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {boleta.detalles.map((detalle) => (
                <tr key={detalle.productoId}>
                  <td><code>{detalle.codigo}</code></td>
                  <td>{detalle.nombre}</td>
                  <td className="text-end">{detalle.cantidad}</td>
                  <td className="text-end">{formatearPrecio(detalle.precioUnitario)}</td>
                  <td className="text-end">{formatearPrecio(detalle.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan="4" className="text-end">Total</th>
                <th className="text-end">{formatearPrecio(boleta.total)}</th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {boleta.observacion && (
        <div className="info-card mb-3">
          <div className="small text-body-secondary mb-1">Observación</div>
          <div>{boleta.observacion}</div>
        </div>
      )}

      {rol === 'ADMIN' && modoEdicion && (
        <form className="info-card" onSubmit={guardarEdicion}>
          <h2 className="h6 mb-1">Editar boleta</h2>
          <p className="small text-body-secondary">
            Solo se puede editar una boleta PENDIENTE. La cantidad máxima incluye lo que ya tiene esta boleta.
          </p>
          {errorEdicion && <div className="alert alert-danger py-2" role="alert">{errorEdicion}</div>}
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="text-end">Stock actual</th>
                  <th className="text-end">Disponible</th>
                  <th className="text-center">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((producto) => (
                  <tr key={producto.id}>
                    <td>
                      <div className="fw-semibold">{producto.nombre}</div>
                      <div className="small text-body-secondary">{producto.codigo}</div>
                    </td>
                    <td className="text-end">{producto.stock}</td>
                    <td className="text-end">{disponible(producto)}</td>
                    <td className="text-center">
                      <input
                        type="number"
                        min="0"
                        max={disponible(producto)}
                        className="form-control form-control-sm cantidad-input mx-auto"
                        value={cantidades[producto.id] ?? ''}
                        onChange={(evento) => cambiarCantidad(producto.id, evento.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <label className="form-label" htmlFor="boleta-observacion">Observación</label>
            <input
              id="boleta-observacion"
              className="form-control"
              maxLength={300}
              value={observacionEdit}
              onChange={(evento) => setObservacionEdit(evento.target.value)}
            />
          </div>
          <div className="d-flex gap-2 mt-3">
            <button className="btn btn-brand" type="submit" disabled={guardandoEdicion}>
              {guardandoEdicion ? 'Guardando…' : 'Guardar cambios'}
            </button>
            <button className="btn btn-outline-secondary" type="button"
              onClick={() => setModoEdicion(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {rol === 'ADMIN' && !modoEdicion && (
        <div className="info-card">
          <div className="small text-body-secondary mb-2">Acciones de administrador</div>
          {boleta.estado === 'ANULADA' ? (
            <p className="mb-0 text-body-secondary">La boleta está anulada y no admite cambios de estado.</p>
          ) : (
            <div className="d-flex gap-2 flex-wrap">
              {boleta.estado === 'PENDIENTE' && (
                <>
                  <button className="btn btn-brand" type="button" disabled={cambiando || cargandoProductos}
                    onClick={() => cambiarEstado('PAGADA')}>
                    Marcar pagada
                  </button>
                  <button className="btn btn-outline-secondary" type="button"
                    disabled={cargandoProductos || guardandoEdicion}
                    onClick={iniciarEdicion}>
                    {cargandoProductos ? 'Cargando…' : 'Editar boleta'}
                  </button>
                </>
              )}
              <button className="btn btn-outline-danger" type="button" disabled={cambiando}
                onClick={() => cambiarEstado('ANULADA')}>
                Anular boleta
              </button>
              {boleta.estado === 'PENDIENTE' && (
                <button className="btn btn-outline-danger" type="button" disabled={eliminando}
                  onClick={eliminarBoleta}>
                  {eliminando ? 'Eliminando…' : 'Eliminar boleta'}
                </button>
              )}
            </div>
          )}
          {boleta.estado === 'ANULADA' && (
            <button className="btn btn-outline-danger mt-3" type="button" disabled={eliminando}
              onClick={eliminarBoleta}>
              {eliminando ? 'Eliminando…' : 'Eliminar boleta'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
