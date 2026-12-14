import { describe, it, expect } from 'vitest'
import validarProducto from './validarProducto.js'

describe('validarProducto', () => {
  const valido = {
    codigo: 'FER-001',
    nombre: 'Taladro',
    categoriaId: '1',
    precio: '45990',
    stock: '12',
  }

  it('acepta un producto completo', () => {
    expect(validarProducto(valido)).toEqual({})
  })

  it('exige código, nombre y categoría', () => {
    const errores = validarProducto({ ...valido, codigo: '  ', nombre: '', categoriaId: '' })
    expect(errores.codigo).toBe('El código es obligatorio.')
    expect(errores.nombre).toBe('El nombre es obligatorio.')
    expect(errores.categoriaId).toBe('Selecciona una categoría.')
  })

  it('rechaza precio y stock negativos', () => {
    const errores = validarProducto({ ...valido, precio: '-1', stock: '-2' })
    expect(errores.precio).toBe('Ingresa un precio mayor o igual a 0.')
    expect(errores.stock).toBe('Ingresa un stock entero mayor o igual a 0.')
  })

  it('rechaza stock no entero', () => {
    const errores = validarProducto({ ...valido, stock: '1.5' })
    expect(errores.stock).toBe('Ingresa un stock entero mayor o igual a 0.')
  })
})
