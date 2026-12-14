import { beforeEach, describe, it, expect } from 'vitest'
import { borrarSesion, guardarSesion, leerSesion } from './sesion.js'

describe('sesion', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('guarda y lee la sesión con la clave eft.sesion', () => {
    const sesion = { token: 'abc', refreshToken: 'def', rol: 'ADMIN' }
    guardarSesion(sesion)
    expect(leerSesion()).toEqual(sesion)
    expect(window.localStorage.getItem('eft.sesion')).toContain('refreshToken')
  })

  it('devuelve null cuando no hay sesión', () => {
    expect(leerSesion()).toBeNull()
  })

  it('devuelve null si el contenido guardado no es JSON válido', () => {
    window.localStorage.setItem('eft.sesion', '{no-json')
    expect(leerSesion()).toBeNull()
  })

  it('borra la sesión', () => {
    guardarSesion({ token: 'abc' })
    borrarSesion()
    expect(leerSesion()).toBeNull()
  })
})
