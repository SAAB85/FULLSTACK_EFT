import { describe, it, expect } from 'vitest'
import validarLogin from './validarLogin.js'

describe('validarLogin', () => {
  it('exige usuario y contraseña', () => {
    expect(validarLogin({})).toEqual({
      username: 'El usuario es obligatorio.',
      password: 'La contraseña es obligatoria.',
    })
  })

  it('trata los espacios en blanco del usuario como vacío', () => {
    expect(validarLogin({ username: '   ', password: 'clave' })).toEqual({
      username: 'El usuario es obligatorio.',
    })
  })

  it('acepta credenciales completas', () => {
    expect(validarLogin({ username: 'admin', password: 'admin123' })).toEqual({})
  })
})
