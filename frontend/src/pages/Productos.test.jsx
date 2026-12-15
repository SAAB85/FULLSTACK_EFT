import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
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
    eliminar: vi.fn(),
  },
}))

vi.mock('../services/CategoriaService.js', () => ({
  default: {
    listar: vi.fn(),
  },
}))

afterEach(() => {
  vi.restoreAllMocks()
})

const PRODUCTO = { id: 7, codigo: 'T01', nombre: 'Teclado', categoria: 'Accesorios', categoriaId: 1, precio: 9000, stock: 3 }

describe('Productos', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ rol: 'ADMIN' })
    ProductoService.listar.mockReset().mockResolvedValue({ data: [PRODUCTO] })
    CategoriaService.listar.mockReset().mockResolvedValue({ data: [{ id: 1, nombre: 'Accesorios' }] })
    ProductoService.crear.mockReset()
    ProductoService.eliminar.mockReset().mockResolvedValue({})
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
    expect(ProductoService.crear).not.toHaveBeenCalled()
  })

  it('elimina el producto confirmado y actualiza el catálogo', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<Productos />)
    await screen.findByText('Teclado')
    ProductoService.listar.mockResolvedValueOnce({ data: [] })

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('No hay productos registrados.')).toBeInTheDocument()
    expect(ProductoService.eliminar).toHaveBeenCalledWith(7)
  })
})
