import { describe, it, expect } from 'vitest'
import validarUsuario from './validarUsuario.js'

describe('validarUsuario', () => {
  it('al crear exige usuario, nombre y contraseña', () => {
    const errores = validarUsuario({ esNuevo: true })
    expect(errores.username).toBe('El usuario es obligatorio.')
    expect(errores.nombre).toBe('El nombre es obligatorio.')
    expect(errores.password).toBe('La contraseña es obligatoria.')
  })

  it('al editar permite no enviar contraseña', () => {
    expect(validarUsuario({
      username: 'cliente1',
      nombre: 'Cliente Uno',
      password: '',
      esNuevo: false,
    })).toEqual({})
  })

  it('rechaza una contraseña opcional demasiado corta', () => {
    const errores = validarUsuario({
      username: 'cliente1',
      nombre: 'Cliente Uno',
      password: '123',
      esNuevo: false,
    })
    expect(errores.password).toBe('La contraseña debe tener al menos 6 caracteres.')
  })

  it('acepta un usuario nuevo válido', () => {
    expect(validarUsuario({
      username: 'nuevo',
      nombre: 'Nuevo Usuario',
      password: 'clave123',
      esNuevo: true,
    })).toEqual({})
  })
})
