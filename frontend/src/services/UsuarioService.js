import api from '../api/client.js'

class UsuarioService {
  listar() {
    return api.get('/usuarios')
  }

  obtener(id) {
    return api.get(`/usuarios/${id}`)
  }

  crear(datos) {
    return api.post('/usuarios', datos)
  }

  actualizar(id, datos) {
    return api.put(`/usuarios/${id}`, datos)
  }

  cambiarRol(id, rol) {
    return api.patch(`/usuarios/${id}/rol`, { rol })
  }

  cambiarEstado(id, activo) {
    return api.patch(`/usuarios/${id}/estado`, { activo })
  }
}

export default new UsuarioService()
