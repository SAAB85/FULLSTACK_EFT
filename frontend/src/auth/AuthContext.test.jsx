import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AuthService from '../services/AuthService.js'
import { AuthProvider, useAuth } from './AuthContext.jsx'

vi.mock('../services/AuthService.js', () => ({
  default: {
    login: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
    registro: vi.fn(),
  },
}))

const SESION_INICIAL = {
  token: 'access-1',
  refreshToken: 'refresh-1',
  username: 'admin',
  nombre: 'Administrador',
  rol: 'ADMIN',
}

function Consumidor() {
  const { autenticado, validando, rol, sesion, iniciarSesion, cerrarSesion } = useAuth()
  return (
    <div>
      <span data-testid="validando">{String(validando)}</span>
      <span data-testid="autenticado">{String(autenticado)}</span>
      <span data-testid="rol">{rol ?? 'ninguno'}</span>
      <span data-testid="token">{sesion?.token ?? 'ninguno'}</span>
      <button type="button" onClick={() => iniciarSesion('admin', 'admin123')}>Ingresar</button>
      <button type="button" onClick={() => cerrarSesion()}>Salir</button>
    </div>
  )
}

function renderizar() {
  return render(
    <AuthProvider>
      <Consumidor />
    </AuthProvider>,
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    window.localStorage.clear()
    AuthService.login.mockReset()
    AuthService.logout.mockReset()
    AuthService.me.mockReset()
  })

  it('sin sesión no consulta /auth/me y queda no autenticado', () => {
    renderizar()
    expect(screen.getByTestId('validando')).toHaveTextContent('false')
    expect(screen.getByTestId('autenticado')).toHaveTextContent('false')
    expect(AuthService.me).not.toHaveBeenCalled()
  })

  it('con sesión guardada valida con /auth/me antes de quedar autenticado', async () => {
    window.localStorage.setItem('eft.sesion', JSON.stringify(SESION_INICIAL))
    AuthService.me.mockResolvedValue({
      data: { username: 'admin', nombre: 'Administrador', rol: 'ADMIN' },
    })
    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('validando')).toHaveTextContent('false')
      expect(screen.getByTestId('autenticado')).toHaveTextContent('true')
    })
    expect(AuthService.me).toHaveBeenCalledTimes(1)
    expect(JSON.parse(window.localStorage.getItem('eft.sesion')).token).toBe('access-1')
  })

  it('si /auth/me devuelve 401 limpia la sesión', async () => {
    window.localStorage.setItem('eft.sesion', JSON.stringify(SESION_INICIAL))
    AuthService.me.mockRejectedValue({ response: { status: 401 } })
    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('autenticado')).toHaveTextContent('false')
    })
    expect(window.localStorage.getItem('eft.sesion')).toBeNull()
  })

  it('inicia sesión y guarda los tokens', async () => {
    const user = userEvent.setup()
    AuthService.login.mockResolvedValue({ data: SESION_INICIAL })
    renderizar()

    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => {
      expect(screen.getByTestId('autenticado')).toHaveTextContent('true')
      expect(screen.getByTestId('rol')).toHaveTextContent('ADMIN')
    })
    expect(AuthService.login).toHaveBeenCalledWith('admin', 'admin123')
    expect(JSON.parse(window.localStorage.getItem('eft.sesion')).refreshToken).toBe('refresh-1')
  })

  it('cerrar sesión revoca el refresh token y limpia el almacenamiento', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('eft.sesion', JSON.stringify(SESION_INICIAL))
    AuthService.me.mockResolvedValue({
      data: { username: 'admin', nombre: 'Administrador', rol: 'ADMIN' },
    })
    AuthService.logout.mockResolvedValue({})
    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('autenticado')).toHaveTextContent('true')
    })
    await user.click(screen.getByRole('button', { name: 'Salir' }))

    await waitFor(() => {
      expect(AuthService.logout).toHaveBeenCalledWith('refresh-1')
    })
    expect(window.localStorage.getItem('eft.sesion')).toBeNull()
    expect(screen.getByTestId('autenticado')).toHaveTextContent('false')
  })

  it('reacciona a los eventos de sesión expirada y actualizada', async () => {
    window.localStorage.setItem('eft.sesion', JSON.stringify(SESION_INICIAL))
    AuthService.me.mockResolvedValue({
      data: { username: 'admin', nombre: 'Administrador', rol: 'ADMIN' },
    })
    renderizar()
    await waitFor(() => {
      expect(screen.getByTestId('autenticado')).toHaveTextContent('true')
    })

    act(() => {
      window.dispatchEvent(new CustomEvent('eft:sesion-actualizada', {
        detail: { ...SESION_INICIAL, token: 'access-2', refrescar: true },
      }))
    })
    expect(screen.getByTestId('token')).toHaveTextContent('access-2')

    act(() => {
      window.dispatchEvent(new Event('eft:sesion-expirada'))
    })
    expect(screen.getByTestId('autenticado')).toHaveTextContent('false')
  })
})
