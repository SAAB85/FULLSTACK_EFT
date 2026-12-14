export default function validarProducto({ codigo = '', nombre = '', categoriaId = '', precio = '', stock = '' }) {
  const errores = {}
  const precioNumero = Number(precio)
  const stockNumero = Number(stock)

  if (!codigo.trim()) {
    errores.codigo = 'El código es obligatorio.'
  } else if (codigo.trim().length > 30) {
    errores.codigo = 'El código admite hasta 30 caracteres.'
  }

  if (!nombre.trim()) {
    errores.nombre = 'El nombre es obligatorio.'
  }

  if (!categoriaId) {
    errores.categoriaId = 'Selecciona una categoría.'
  }

  if (precio === '' || Number.isNaN(precioNumero) || precioNumero < 0) {
    errores.precio = 'Ingresa un precio mayor o igual a 0.'
  }

  if (stock === '' || Number.isNaN(stockNumero) || stockNumero < 0 || !Number.isInteger(stockNumero)) {
    errores.stock = 'Ingresa un stock entero mayor o igual a 0.'
  }

  return errores
}
