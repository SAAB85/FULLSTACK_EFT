export default function validarRegistro({ username = '', nombre = '', password = '', confirmar = '' }) {
  const errores = {}
  const usuario = username.trim()

  if (!usuario) {
    errores.username = 'El usuario es obligatorio.'
  } else if (!/^[A-Za-z0-9._-]{3,50}$/.test(usuario)) {
    errores.username = 'Usa entre 3 y 50 caracteres: letras, números, punto, guion o guion bajo.'
  }

  if (!nombre.trim()) {
    errores.nombre = 'El nombre es obligatorio.'
  }

  if (!password) {
    errores.password = 'La contraseña es obligatoria.'
  } else if (password.length < 6) {
    errores.password = 'La contraseña debe tener al menos 6 caracteres.'
  }

  if (!confirmar) {
    errores.confirmar = 'Repite la contraseña.'
  } else if (confirmar !== password) {
    errores.confirmar = 'Las contraseñas no coinciden.'
  }

  return errores
}
