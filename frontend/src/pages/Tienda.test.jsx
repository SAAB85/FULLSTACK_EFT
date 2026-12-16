import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductoService from '../services/ProductoService.js'
import BoletaService from '../services/BoletaService.js'
import Tienda from './Tienda.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/ProductoService.js', () => ({
  default: {
    listar: vi.fn(),
  },
}))

vi.mock('../services/BoletaService.js', () => ({
  default: {
    crear: vi.fn(),
  },
}))

afterEach(() => {
  vi.restoreAllMocks()
})

function DetalleBoleta() {
  const { id } = useParams()
  return <div>Detalle de la boleta {id}</div>
}

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/tienda']}>
      <Routes>
        <Route path="/tienda" element={<Tienda />} />
        <Route path="/boletas/:id" element={<DetalleBoleta />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Tienda', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ rol: 'CLIENTE' })
    ProductoService.listar.mockReset().mockResolvedValue({ data: [
      { id: 7, nombre: 'Teclado', precio: 9000, stock: 3 },
      { id: 8, nombre: 'Mouse', precio: 5000, stock: 0 },
    ] })
    BoletaService.crear.mockReset()
  })

  it('muestra los productos y el enlace a las boletas del cliente', async () => {
    renderizar()

    expect(await screen.findByText('Teclado')).toBeInTheDocument()
    const agotado = screen.getByText('Mouse').closest('tr')
    expect(within(agotado).getByRole('spinbutton')).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Mis boletas' })).toHaveAttribute('href', '/boletas')
  })

  it('rechaza una compra sin productos seleccionados', async () => {
    const user = userEvent.setup()
    renderizar()
    await screen.findByText('Teclado')

    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }))

    expect(screen.getByText('Agrega al menos un producto con cantidad mayor a 0')).toBeInTheDocument()
    expect(BoletaService.crear).not.toHaveBeenCalled()
  })

  it('envía solo los productos seleccionados y abre la boleta creada', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    BoletaService.crear.mockResolvedValue({ data: { id: 42 } })
    renderizar()
    const fila = (await screen.findByText('Teclado')).closest('tr')

    await user.type(within(fila).getByRole('spinbutton'), '2')
    await user.type(screen.getByLabelText(/Observación/), ' retiro ')
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }))

    expect(await screen.findByText('Detalle de la boleta 42')).toBeInTheDocument()
    expect(BoletaService.crear).toHaveBeenCalledWith([{ productoId: 7, cantidad: 2 }], 'retiro')
  })
})
