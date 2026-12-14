import { describe, it, expect } from 'vitest'
import validarRegistro from './validarRegistro.js'

describe('validarRegistro', () => {
  const valido = {
    username: 'nuevo.cliente',
    nombre: 'Cliente Nuevo',
    password: 'clave123',
    confirmar: 'clave123',
  }

  it('acepta un registro completo', () => {
    expect(validarRegistro(valido)).toEqual({})
  })

  it('rechaza un usuario con formato inválido', () => {
    const errores = validarRegistro({ ...valido, username: 'a b' })
    expect(errores.username).toContain('Usa entre 3 y 50 caracteres')
  })

  it('exige una contraseña de al menos 6 caracteres', () => {
    const errores = validarRegistro({ ...valido, password: '123', confirmar: '123' })
    expect(errores.password).toBe('La contraseña debe tener al menos 6 caracteres.')
  })

  it('exige que las contraseñas coincidan', () => {
    const errores = validarRegistro({ ...valido, confirmar: 'distinta' })
    expect(errores.confirmar).toBe('Las contraseñas no coinciden.')
  })

  it('exige nombre', () => {
    const errores = validarRegistro({ ...valido, nombre: '  ' })
    expect(errores.nombre).toBe('El nombre es obligatorio.')
  })
})
