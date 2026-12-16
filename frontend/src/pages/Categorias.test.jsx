import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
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
    CategoriaService.listar.mockReset().mockResolvedValue({ data: [
      { id: 1, nombre: 'Accesorios' },
      { id: 2, nombre: 'Pinturas' },
    ] })
    CategoriaService.crear.mockReset()
    CategoriaService.eliminar.mockReset()
  })

  it('lista las categorías devueltas por el servicio', async () => {
    render(<Categorias />)

    expect(await screen.findByRole('cell', { name: 'Accesorios' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Pinturas' })).toBeInTheDocument()
    expect(CategoriaService.listar).toHaveBeenCalledTimes(1)
  })

  it('recorta los campos y agrega la categoría creada a la tabla', async () => {
    const user = userEvent.setup()
    const datos = { nombre: 'Audio', descripcion: 'Parlantes' }
    CategoriaService.crear.mockResolvedValue({ data: { id: 3, ...datos } })
    render(<Categorias />)
    await screen.findByText('Accesorios')

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }))
    await user.type(screen.getByLabelText('Nombre'), ' Audio ')
    await user.type(screen.getByLabelText('Descripción'), ' Parlantes ')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('cell', { name: 'Audio' })).toBeInTheDocument()
    expect(CategoriaService.crear).toHaveBeenCalledWith(datos)
  })

  it('elimina solo la categoría de la fila confirmada', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    CategoriaService.eliminar.mockResolvedValue({})
    render(<Categorias />)
    const fila = (await screen.findByText('Pinturas')).closest('tr')

    await user.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByText('Pinturas')).not.toBeInTheDocument())
    expect(CategoriaService.eliminar).toHaveBeenCalledWith(2)
    expect(screen.getByText('Accesorios')).toBeInTheDocument()
  })
})
