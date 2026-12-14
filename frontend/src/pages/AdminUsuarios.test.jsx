import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useAuth } from '../auth/AuthContext.jsx'
import UsuarioService from '../services/UsuarioService.js'
import AdminUsuarios from './AdminUsuarios.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/UsuarioService.js', () => ({
  default: {
    listar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    cambiarRol: vi.fn(),
    cambiarEstado: vi.fn(),
  },
}))

const USUARIOS = [
  { id: 1, username: 'admin', nombre: 'Administrador', rol: 'ADMIN', activo: true },
  { id: 2, username: 'juan', nombre: 'Juan Pérez', rol: 'VENDEDOR', activo: true },
]

describe('AdminUsuarios', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ sesion: { username: 'admin' } })
    UsuarioService.listar.mockReset().mockResolvedValue({ data: USUARIOS })
    UsuarioService.crear.mockReset().mockResolvedValue({ data: { id: 3 } })
    UsuarioService.actualizar.mockReset()
    UsuarioService.cambiarEstado.mockReset()
  })

  it('lista usuarios y desactiva a un usuario distinto', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    UsuarioService.cambiarEstado.mockResolvedValue({
      data: { ...USUARIOS[1], activo: false },
    })
    render(<AdminUsuarios />)

    const filaJuan = (await screen.findByText('juan')).closest('tr')
    const botonDesactivar = within(filaJuan).getByRole('button', { name: 'Desactivar' })
    await user.click(botonDesactivar)

    await waitFor(() => {
      expect(UsuarioService.cambiarEstado).toHaveBeenCalledWith(2, false)
    })
    const filaActualizada = (await screen.findByText('juan')).closest('tr')
    expect(within(filaActualizada).getByText('Inactivo')).toBeInTheDocument()
  })

  it('deshabilita el botón para desactivar la propia cuenta', async () => {
    render(<AdminUsuarios />)

    const filaAdmin = (await screen.findByText('admin')).closest('tr')
    expect(within(filaAdmin).getByRole('button', { name: 'Desactivar' })).toBeDisabled()
  })

  it('valida el formulario de creación antes de llamar al servicio', async () => {
    const user = userEvent.setup()
    render(<AdminUsuarios />)
    await screen.findByText('juan')

    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El usuario es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument()
    expect(UsuarioService.crear).not.toHaveBeenCalled()
  })

  it('crea un usuario con los datos del formulario', async () => {
    const user = userEvent.setup()
    render(<AdminUsuarios />)
    await screen.findByText('juan')

    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    await user.type(screen.getByLabelText('Usuario'), 'nuevo')
    await user.type(screen.getByLabelText('Nombre'), 'Nuevo Usuario')
    await user.selectOptions(screen.getByLabelText('Rol'), 'ADMIN')
    await user.type(screen.getByLabelText('Contraseña'), 'clave123')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(UsuarioService.crear).toHaveBeenCalledWith({
        username: 'nuevo',
        password: 'clave123',
        nombre: 'Nuevo Usuario',
        rol: 'ADMIN',
      })
    })
  })
})
