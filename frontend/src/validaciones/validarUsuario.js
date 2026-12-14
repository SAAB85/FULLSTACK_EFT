export default function validarUsuario({ username = '', nombre = '', password = '', esNuevo = false }) {
  const errores = {}
  const usuario = username.trim()

  if (esNuevo) {
    if (!usuario) {
      errores.username = 'El usuario es obligatorio.'
    } else if (!/^[A-Za-z0-9._-]{3,50}$/.test(usuario)) {
      errores.username = 'Usa entre 3 y 50 caracteres: letras, números, punto, guion o guion bajo.'
    }
    if (!password) {
      errores.password = 'La contraseña es obligatoria.'
    }
  }

  if (password && password.length < 6) {
    errores.password = 'La contraseña debe tener al menos 6 caracteres.'
  }

  if (!nombre.trim()) {
    errores.nombre = 'El nombre es obligatorio.'
  }

  return errores
}
