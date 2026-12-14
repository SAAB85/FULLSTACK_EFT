import axios from 'axios'
import { borrarSesion, guardarSesion, leerSesion } from '../auth/sesion.js'

const URL_API = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'

const api = axios.create({
  baseURL: URL_API,
  timeout: 10000,
})

function sesionExpirada() {
  borrarSesion()
  window.dispatchEvent(new Event('eft:sesion-expirada'))
}

api.interceptors.request.use((configuracion) => {
  const sesion = leerSesion()
  if (sesion?.token) {
    configuracion.headers.Authorization = `Bearer ${sesion.token}`
  }
  return configuracion
})

// Una sola renovación a la vez: si varias peticiones reciben 401,
// todas esperan el mismo refresh y reintentan con el token nuevo.
let renovacionEnCurso = null

api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config
    const esEndpointDeCredenciales = ['/auth/login', '/auth/registro', '/auth/refresh', '/auth/logout']
      .some((ruta) => original?.url?.includes(ruta))

    if (error.response?.status !== 401 || !original || original._reintentado || esEndpointDeCredenciales) {
      return Promise.reject(error)
    }

    const sesion = leerSesion()
    if (!sesion?.refreshToken) {
      sesionExpirada()
      return Promise.reject(error)
    }

    original._reintentado = true

    try {
      renovacionEnCurso ??= axios
        .post(`${URL_API}/auth/refresh`, { refreshToken: sesion.refreshToken })
        .then(({ data }) => {
          guardarSesion(data)
          window.dispatchEvent(new CustomEvent('eft:sesion-actualizada', { detail: data }))
          return data
        })
        .finally(() => {
          renovacionEnCurso = null
        })

      const nuevaSesion = await renovacionEnCurso
      original.headers.Authorization = `Bearer ${nuevaSesion.token}`
      return api(original)
    } catch (errorRenovacion) {
      sesionExpirada()
      return Promise.reject(errorRenovacion)
    }
  },
)

export { URL_API }
export default api
