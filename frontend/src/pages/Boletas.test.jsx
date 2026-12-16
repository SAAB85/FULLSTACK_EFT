import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import BoletaService from '../services/BoletaService.js'
import Boletas from './Boletas.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/BoletaService.js', () => ({
  default: {
    listar: vi.fn(),
  },
}))

describe('Boletas', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ rol: 'CLIENTE' })
    BoletaService.listar.mockReset()
  })

  it('muestra el estado y el enlace al detalle de la boleta', async () => {
    BoletaService.listar.mockResolvedValue({ data: [
      { id: 42, numero: 'B-042', fecha: '2026-12-10T12:00:00', clienteNombre: 'Ana', total: 9000, estado: 'PAGADA' },
    ] })
    render(<MemoryRouter><Boletas /></MemoryRouter>)

    const fila = (await screen.findByText('B-042')).closest('tr')
    expect(screen.getByText('Tus compras registradas en la tienda.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nueva compra' })).toHaveAttribute('href', '/tienda')
    expect(within(fila).getByText('PAGADA')).toBeInTheDocument()
    expect(within(fila).getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/boletas/42')
  })

  it('muestra todas las boletas al vendedor sin ofrecer una nueva compra', async () => {
    useAuth.mockReturnValue({ rol: 'VENDEDOR' })
    BoletaService.listar.mockResolvedValue({ data: [] })
    render(<MemoryRouter><Boletas /></MemoryRouter>)

    await screen.findByText('Todavía no hay boletas registradas.')
    expect(screen.getByText('Todas las boletas de la tienda.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Nueva compra' })).not.toBeInTheDocument()
  })
})
