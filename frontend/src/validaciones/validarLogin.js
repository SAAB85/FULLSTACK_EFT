export default function validarLogin({ username = '', password = '' }) {
  const errores = {}
  if (!username.trim()) {
    errores.username = 'El usuario es obligatorio.'
  }
  if (!password) {
    errores.password = 'La contraseña es obligatoria.'
  }
  return errores
}
