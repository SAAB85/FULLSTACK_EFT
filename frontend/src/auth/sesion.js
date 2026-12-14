const CLAVE = 'eft.sesion'

export function leerSesion() {
  try {
    const valor = window.localStorage.getItem(CLAVE)
    if (!valor) return null
    const sesion = JSON.parse(valor)
    return sesion && typeof sesion === 'object' ? sesion : null
  } catch {
    return null
  }
}

export function guardarSesion(sesion) {
  window.localStorage.setItem(CLAVE, JSON.stringify(sesion))
}

export function borrarSesion() {
  window.localStorage.removeItem(CLAVE)
}
