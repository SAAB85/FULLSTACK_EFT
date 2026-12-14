import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import AuthService from '../services/AuthService.js'
import Registro from './Registro.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/AuthService.js', () => ({
  default: {
    registro: vi.fn(),
  },
}))

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/registro']}>
      <Routes>
        <Route path="/registro" element={<Registro />} />
        <Route path="/login" element={<div>Pantalla de login</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Registro', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ autenticado: false, validando: false })
    AuthService.registro.mockReset()
  })

  it('muestra los errores de validación y no llama al servicio con el formulario vacío', async () => {
    const user = userEvent.setup()
    renderizar()

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(screen.getByText('El usuario es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument()
    expect(AuthService.registro).not.toHaveBeenCalled()
  })

  it('registra al cliente y navega al login', async () => {
    const user = userEvent.setup()
    AuthService.registro.mockResolvedValue({ data: { username: 'nuevo' } })
    renderizar()

    await user.type(screen.getByLabelText('Usuario'), ' nuevo ')
    await user.type(screen.getByLabelText('Nombre'), ' Cliente Nuevo ')
    await user.type(screen.getByLabelText('Contraseña'), 'clave123')
    await user.type(screen.getByLabelText('Repetir contraseña'), 'clave123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => {
      expect(AuthService.registro).toHaveBeenCalledWith({
        username: 'nuevo',
        nombre: 'Cliente Nuevo',
        password: 'clave123',
      })
    })
    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra el error de la API cuando el registro falla', async () => {
    const user = userEvent.setup()
    AuthService.registro.mockRejectedValue({
      response: { data: { error: 'Ya existe un usuario con el username cliente' } },
    })
    renderizar()

    await user.type(screen.getByLabelText('Usuario'), 'cliente')
    await user.type(screen.getByLabelText('Nombre'), 'Cliente')
    await user.type(screen.getByLabelText('Contraseña'), 'clave123')
    await user.type(screen.getByLabelText('Repetir contraseña'), 'clave123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('Ya existe un usuario con el username cliente')).toBeInTheDocument()
  })
})
