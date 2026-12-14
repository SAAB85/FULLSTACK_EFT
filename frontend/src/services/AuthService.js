import api from '../api/client.js'

class AuthService {
  login(username, password) {
    return api.post('/auth/login', { username, password })
  }

  registro(datos) {
    return api.post('/auth/registro', datos)
  }

  me() {
    return api.get('/auth/me')
  }

  logout(refreshToken) {
    return api.post('/auth/logout', { refreshToken })
  }
}

export default new AuthService()
