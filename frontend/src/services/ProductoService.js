import api from '../api/client.js'

class ProductoService {
  listar() {
    return api.get('/productos')
  }

  obtener(id) {
    return api.get(`/productos/${id}`)
  }

  crear(datos) {
    return api.post('/productos', datos)
  }

  actualizar(id, datos) {
    return api.put(`/productos/${id}`, datos)
  }

  eliminar(id) {
    return api.delete(`/productos/${id}`)
  }
}

export default new ProductoService()
