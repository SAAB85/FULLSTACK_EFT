import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductoService from '../services/ProductoService.js'
import CategoriaService from '../services/CategoriaService.js'
import Productos from './Productos.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/ProductoService.js', () => ({
  default: {
    listar: vi.fn(),
    crear: vi.fn(),
  },
}))

vi.mock('../services/CategoriaService.js', () => ({
  default: {
    listar: vi.fn(),
  },
}))

const PRODUCTO = { id: 7, codigo: 'T01', nombre: 'Teclado', categoria: 'Accesorios', categoriaId: 1, precio: 9000, stock: 3 }

describe('Productos', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ rol: 'ADMIN' })
    ProductoService.listar.mockReset().mockResolvedValue({ data: [PRODUCTO] })
    CategoriaService.listar.mockReset().mockResolvedValue({ data: [{ id: 1, nombre: 'Accesorios' }] })
    ProductoService.crear.mockReset()
  })

  it('muestra el catálogo sin acciones de administración al vendedor', async () => {
    useAuth.mockReturnValue({ rol: 'VENDEDOR' })
    render(<Productos />)

    expect(await screen.findByText('Teclado')).toBeInTheDocument()
    expect(screen.getByText('Accesorios')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo producto|Editar|Eliminar/ })).not.toBeInTheDocument()
  })

  it('impide crear un producto sin código ni nombre', async () => {
    const user = userEvent.setup()
    render(<Productos />)
    await screen.findByText('Teclado')

    await user.click(screen.getByRole('button', { name: 'Nuevo producto' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El código es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('Selecciona una categoría.')).toBeInTheDocument()
    expect(ProductoService.crear).not.toHaveBeenCalled()
  })

  it('crea un producto con categoría, precio y stock numéricos', async () => {
    const user = userEvent.setup()
    ProductoService.crear.mockResolvedValue({ data: { id: 8 } })
    render(<Productos />)
    await screen.findByText('Teclado')

    await user.click(screen.getByRole('button', { name: 'Nuevo producto' }))
    await user.type(screen.getByPlaceholderText('Código'), 'M02')
    await user.type(screen.getByPlaceholderText('Nombre'), 'Martillo')
    await user.selectOptions(screen.getByRole('combobox'), '1')
    await user.type(screen.getByPlaceholderText('Precio'), '7500')
    await user.type(screen.getByPlaceholderText('Stock'), '12')
    await user.type(screen.getByPlaceholderText('Descripción (opcional)'), 'Mango de madera')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(ProductoService.crear).toHaveBeenCalledWith({
        codigo: 'M02',
        nombre: 'Martillo',
        descripcion: 'Mango de madera',
        categoriaId: 1,
        precio: 7500,
        stock: 12,
      })
    })
  })
})
