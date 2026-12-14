import { createContext, useContext, useEffect, useState } from 'react'
import AuthService from '../services/AuthService.js'
import { borrarSesion, guardarSesion, leerSesion } from './sesion.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion())
  const [validando, setValidando] = useState(() => Boolean(leerSesion()?.token))
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    function alExpirar() {
      setSesion(null)
      setValidando(false)
    }

    function alActualizar(evento) {
      setSesion(evento.detail)
    }

    window.addEventListener('eft:sesion-expirada', alExpirar)
    window.addEventListener('eft:sesion-actualizada', alActualizar)
    return () => {
      window.removeEventListener('eft:sesion-expirada', alExpirar)
      window.removeEventListener('eft:sesion-actualizada', alActualizar)
    }
  }, [])

  useEffect(() => {
    let activo = true
    const inicial = leerSesion()

    if (!inicial?.token) {
      setValidando(false)
      return () => { activo = false }
    }

    setValidando(true)
    AuthService.me()
      .then(({ data }) => {
        if (!activo) return
        const actual = leerSesion()
        if (!actual) return
        const actualizada = {
          ...actual,
          username: data.username,
          nombre: data.nombre,
          rol: data.rol,
        }
        guardarSesion(actualizada)
        setSesion(actualizada)
      })
      .catch((excepcion) => {
        if (!activo) return
        if (excepcion.response?.status === 401) {
          borrarSesion()
          setSesion(null)
        }
      })
      .finally(() => {
        if (activo) setValidando(false)
      })

    return () => { activo = false }
  }, [])

  async function iniciarSesion(username, password) {
    setCargando(true)
    try {
      const { data } = await AuthService.login(username, password)
      guardarSesion(data)
      setSesion(data)
      setValidando(false)
      return data
    } finally {
      setCargando(false)
    }
  }

  async function cerrarSesion() {
    const actual = leerSesion()
    borrarSesion()
    setSesion(null)
    if (actual?.refreshToken) {
      try {
        await AuthService.logout(actual.refreshToken)
      } catch {
        // El servidor pudo no estar disponible; la sesión local ya quedó cerrada.
      }
    }
  }

  const valor = {
    sesion,
    cargando,
    validando,
    iniciarSesion,
    cerrarSesion,
    autenticado: Boolean(sesion?.token) && !validando,
    rol: sesion?.rol ?? null,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return contexto
}
