import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import Navbar from './Navbar.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

function renderizar() {
  return render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>,
  )
}

describe('Navbar', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('muestra los enlaces permitidos para ADMIN', () => {
    useAuth.mockReturnValue({
      autenticado: true,
      validando: false,
      sesion: { nombre: 'Administrador' },
      rol: 'ADMIN',
      cerrarSesion: vi.fn(),
    })
    renderizar()

    expect(screen.getByRole('link', { name: 'Productos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Categorías' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument()
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
  })

  it('muestra los enlaces permitidos para CLIENTE', () => {
    useAuth.mockReturnValue({
      autenticado: true,
      validando: false,
      sesion: { nombre: 'Cliente' },
      rol: 'CLIENTE',
      cerrarSesion: vi.fn(),
    })
    renderizar()

    expect(screen.getByRole('link', { name: 'Tienda' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Productos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
  })

  it('muestra registro e inicio de sesión cuando no hay sesión', () => {
    useAuth.mockReturnValue({
      autenticado: false,
      validando: false,
      sesion: null,
      rol: null,
      cerrarSesion: vi.fn(),
    })
    renderizar()

    expect(screen.getByRole('link', { name: 'Registrarse' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('muestra el estado de validación de sesión', () => {
    useAuth.mockReturnValue({
      autenticado: false,
      validando: true,
      sesion: null,
      rol: null,
      cerrarSesion: vi.fn(),
    })
    renderizar()

    expect(screen.getByText('Validando sesión…')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
  })

  it('llama a cerrarSesion al pulsar Salir', async () => {
    const user = userEvent.setup()
    const cerrarSesion = vi.fn().mockResolvedValue()
    useAuth.mockReturnValue({
      autenticado: true,
      validando: false,
      sesion: { nombre: 'Administrador' },
      rol: 'ADMIN',
      cerrarSesion,
    })
    renderizar()

    await user.click(screen.getByRole('button', { name: 'Salir' }))
    expect(cerrarSesion).toHaveBeenCalledTimes(1)
  })
})
