import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const requestHandlers = []
  const responseHandlers = []
  const api = vi.fn()
  api.interceptors = {
    request: { use: vi.fn((fn) => requestHandlers.push(fn)) },
    response: { use: vi.fn((ok, error) => responseHandlers.push({ ok, error })) },
  }
  return {
    api,
    requestHandlers,
    responseHandlers,
    axiosCreate: vi.fn(() => api),
    axiosPost: vi.fn(),
  }
})

vi.mock('axios', () => ({
  default: {
    create: mocks.axiosCreate,
    post: mocks.axiosPost,
  },
}))

import { URL_API } from './client.js'

const SESION = {
  token: 'access-1',
  refreshToken: 'refresh-1',
  username: 'admin',
  nombre: 'Administrador',
  rol: 'ADMIN',
}

const SESION_NUEVA = { ...SESION, token: 'access-2', refreshToken: 'refresh-2' }

function guardar(sesion) {
  window.localStorage.setItem('eft.sesion', JSON.stringify(sesion))
}

function error401(url = '/productos') {
  return {
    response: { status: 401 },
    config: { url, headers: {}, _reintentado: false },
  }
}

describe('cliente Axios', () => {
  beforeEach(() => {
    window.localStorage.clear()
    mocks.axiosPost.mockReset()
    mocks.api.mockReset()
    mocks.api.mockResolvedValue({ data: 'reintentado' })
  })

  it('agrega el token de la sesión al header Authorization', () => {
    guardar(SESION)
    const configuracion = mocks.requestHandlers[0]({ headers: {} })
    expect(configuracion.headers.Authorization).toBe('Bearer access-1')
  })

  it('no agrega Authorization cuando no hay sesión', () => {
    const configuracion = mocks.requestHandlers[0]({ headers: {} })
    expect(configuracion.headers.Authorization).toBeUndefined()
  })

  it('ante un 401 renueva el token, guarda la sesión y reintenta una vez', async () => {
    guardar(SESION)
    mocks.axiosPost.mockResolvedValue({ data: SESION_NUEVA })
    const actualizada = vi.fn()
    window.addEventListener('eft:sesion-actualizada', actualizada)

    const error = error401()
    const resultado = await mocks.responseHandlers[0].error(error)

    expect(mocks.axiosPost).toHaveBeenCalledWith(`${URL_API}/auth/refresh`, {
      refreshToken: 'refresh-1',
    })
    expect(JSON.parse(window.localStorage.getItem('eft.sesion')).token).toBe('access-2')
    expect(resultado.data).toBe('reintentado')
    expect(error.config.headers.Authorization).toBe('Bearer access-2')
    expect(error.config._reintentado).toBe(true)
    expect(actualizada).toHaveBeenCalledTimes(1)
    window.removeEventListener('eft:sesion-actualizada', actualizada)
  })

  it('si el refresh falla limpia la sesión y notifica la expiración', async () => {
    guardar(SESION)
    mocks.axiosPost.mockRejectedValue(new Error('refresh inválido'))
    const expirada = vi.fn()
    window.addEventListener('eft:sesion-expirada', expirada)

    await expect(mocks.responseHandlers[0].error(error401())).rejects.toThrow('refresh inválido')

    expect(window.localStorage.getItem('eft.sesion')).toBeNull()
    expect(expirada).toHaveBeenCalledTimes(1)
    window.removeEventListener('eft:sesion-expirada', expirada)
  })

  it('no intenta renovar en los endpoints de credenciales', async () => {
    guardar(SESION)
    await expect(
      mocks.responseHandlers[0].error(error401('/auth/login')),
    ).rejects.toBeDefined()
    expect(mocks.axiosPost).not.toHaveBeenCalled()
  })

  it('usa una sola renovación para varios 401 simultáneos', async () => {
    guardar(SESION)
    let resolver
    mocks.axiosPost.mockReturnValue(new Promise((resolve) => { resolver = resolve }))

    const error1 = error401('/productos')
    const error2 = error401('/boletas')
    const primera = mocks.responseHandlers[0].error(error1)
    const segunda = mocks.responseHandlers[0].error(error2)

    expect(mocks.axiosPost).toHaveBeenCalledTimes(1)
    resolver({ data: SESION_NUEVA })

    const [r1, r2] = await Promise.all([primera, segunda])
    expect(r1.data).toBe('reintentado')
    expect(r2.data).toBe('reintentado')
    expect(error1.config.headers.Authorization).toBe('Bearer access-2')
    expect(error2.config.headers.Authorization).toBe('Bearer access-2')
  })
})
