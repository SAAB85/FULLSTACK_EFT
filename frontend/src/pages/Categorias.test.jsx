import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CategoriaService from '../services/CategoriaService.js'
import Categorias from './Categorias.jsx'

vi.mock('../services/CategoriaService.js', () => ({
  default: {
    listar: vi.fn(),
    crear: vi.fn(),
    eliminar: vi.fn(),
  },
}))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Categorias', () => {
  beforeEach(() => {
    CategoriaService.listar.mockReset().mockResolvedValue({ data: [{ id: 1, nombre: 'Accesorios' }] })
    CategoriaService.crear.mockReset()
    CategoriaService.eliminar.mockReset()
  })

  it('rechaza un nombre compuesto solo por espacios', async () => {
    const user = userEvent.setup()
    render(<Categorias />)
    await screen.findByText('Accesorios')

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }))
    await user.type(screen.getByLabelText('Nombre'), '   ')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(CategoriaService.crear).not.toHaveBeenCalled()
  })

  it('recorta los campos y agrega la categoría creada a la tabla', async () => {
    const user = userEvent.setup()
    const datos = { nombre: 'Audio', descripcion: 'Parlantes' }
    CategoriaService.crear.mockResolvedValue({ data: { id: 2, ...datos } })
    render(<Categorias />)
    await screen.findByText('Accesorios')

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }))
    await user.type(screen.getByLabelText('Nombre'), ' Audio ')
    await user.type(screen.getByLabelText('Descripción'), ' Parlantes ')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('cell', { name: 'Audio' })).toBeInTheDocument()
    expect(CategoriaService.crear).toHaveBeenCalledWith(datos)
  })

  it('conserva la categoría y muestra el error si falla la eliminación', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    CategoriaService.eliminar.mockRejectedValue({ response: { data: { error: 'Categoría en uso' } } })
    render(<Categorias />)
    await screen.findByText('Accesorios')

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Categoría en uso')).toBeInTheDocument()
    expect(CategoriaService.eliminar).toHaveBeenCalledWith(1)
    expect(screen.getByText('Accesorios')).toBeInTheDocument()
  })
})
