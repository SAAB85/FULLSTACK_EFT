import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductoService from '../services/ProductoService.js'
import CategoriaService from '../services/CategoriaService.js'
import validarProducto from '../validaciones/validarProducto.js'

const FORMULARIO_VACIO = {
  codigo: '',
  nombre: '',
  descripcion: '',
  categoriaId: '',
  precio: '',
  stock: '',
}

export default function Productos() {
  const { rol } = useAuth()
  const puedeGestionar = rol === 'ADMIN'
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [formulario, setFormulario] = useState(null)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [{ data: productosData }, { data: categoriasData }] = await Promise.all([
        ProductoService.listar(),
        CategoriaService.listar(),
      ])
      setProductos(productosData)
      setCategorias(categoriasData)
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo cargar el catálogo')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  function abrirNuevo() {
    setFormulario({ ...FORMULARIO_VACIO })
    setErrores({})
  }

  function abrirEdicion(producto) {
    setFormulario({
      id: producto.id,
      codigo: producto.codigo,
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? '',
      categoriaId: String(producto.categoriaId),
      precio: String(producto.precio),
      stock: String(producto.stock),
    })
    setErrores({})
  }

  function cambiar(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardar(evento) {
    evento.preventDefault()
    setError('')
    const encontrados = validarProducto(formulario)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setGuardando(true)
    const cuerpo = {
      codigo: formulario.codigo.trim(),
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim(),
      categoriaId: Number(formulario.categoriaId),
      precio: Number(formulario.precio),
      stock: Number(formulario.stock),
    }
    try {
      if (formulario.id) {
        await ProductoService.actualizar(formulario.id, cuerpo)
      } else {
        await ProductoService.crear(cuerpo)
      }
      setFormulario(null)
      setErrores({})
      await cargar()
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo guardar el producto')
      if (excepcion.response?.data?.campos) setErrores(excepcion.response.data.campos)
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(producto) {
    if (!window.confirm(`¿Eliminar ${producto.nombre}?`)) return
    setError('')
    try {
      await ProductoService.eliminar(producto.id)
      await cargar()
    } catch (excepcion) {
      setError(excepcion.response?.data?.error ?? 'No se pudo eliminar el producto')
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Productos</h1>
          <p className="text-body-secondary mb-0">Catálogo protegido por token; solo ADMIN administra productos y categorías.</p>
        </div>
        {puedeGestionar && (
          <button className="btn btn-brand" type="button" onClick={abrirNuevo}>
            Nuevo producto
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      {formulario && (
        <form className="info-card mb-3" onSubmit={guardar} noValidate>
          <h2 className="h6 mb-3">{formulario.id ? 'Editar producto' : 'Nuevo producto'}</h2>
          <div className="row g-2">
            <div className="col-md-3">
              <input
                className={`form-control ${errores.codigo ? 'is-invalid' : ''}`}
                placeholder="Código"
                value={formulario.codigo}
                onChange={(e) => cambiar('codigo', e.target.value)}
                maxLength={30}
              />
              {errores.codigo && <div className="invalid-feedback">{errores.codigo}</div>}
            </div>
            <div className="col-md-5">
              <input
                className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                placeholder="Nombre"
                value={formulario.nombre}
                onChange={(e) => cambiar('nombre', e.target.value)}
                maxLength={120}
              />
              {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
            </div>
            <div className="col-md-4">
              <select
                className={`form-select ${errores.categoriaId ? 'is-invalid' : ''}`}
                value={formulario.categoriaId}
                onChange={(e) => cambiar('categoriaId', e.target.value)}
              >
                <option value="">Categoría…</option>
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                ))}
              </select>
              {errores.categoriaId && <div className="invalid-feedback">{errores.categoriaId}</div>}
            </div>
            <div className="col-md-3">
              <input
                className={`form-control ${errores.precio ? 'is-invalid' : ''}`}
                placeholder="Precio"
                type="number"
                min="0"
                step="1"
                value={formulario.precio}
                onChange={(e) => cambiar('precio', e.target.value)}
              />
              {errores.precio && <div className="invalid-feedback">{errores.precio}</div>}
            </div>
            <div className="col-md-3">
              <input
                className={`form-control ${errores.stock ? 'is-invalid' : ''}`}
                placeholder="Stock"
                type="number"
                min="0"
                step="1"
                value={formulario.stock}
                onChange={(e) => cambiar('stock', e.target.value)}
              />
              {errores.stock && <div className="invalid-feedback">{errores.stock}</div>}
            </div>
            <div className="col-md-6">
              <input
                className="form-control"
                placeholder="Descripción (opcional)"
                value={formulario.descripcion}
                onChange={(e) => cambiar('descripcion', e.target.value)}
                maxLength={500}
              />
            </div>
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
          <div className="p-4 text-body-secondary">Cargando productos…</div>
        ) : productos.length === 0 ? (
          <div className="p-4 text-body-secondary">No hay productos registrados.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th className="text-end">Precio</th>
                  <th className="text-end">Stock</th>
                  {puedeGestionar && <th className="text-end">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {productos.map((producto) => (
                  <tr key={producto.id}>
                    <td><code>{producto.codigo}</code></td>
                    <td>
                      <div className="fw-semibold">{producto.nombre}</div>
                      {producto.descripcion && (
                        <div className="small text-body-secondary">{producto.descripcion}</div>
                      )}
                    </td>
                    <td>{producto.categoria}</td>
                    <td className="text-end">${Number(producto.precio).toLocaleString('es-CL')}</td>
                    <td className="text-end">{producto.stock}</td>
                    {puedeGestionar && (
                      <td className="text-end text-nowrap">
                        <button className="btn btn-outline-secondary btn-sm me-1" type="button"
                          onClick={() => abrirEdicion(producto)}>
                          Editar
                        </button>
                        <button className="btn btn-outline-danger btn-sm" type="button"
                          onClick={() => eliminar(producto)}>
                          Eliminar
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
