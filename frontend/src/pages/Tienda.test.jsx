import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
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

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/tienda']}>
      <Routes>
        <Route path="/tienda" element={<Tienda />} />
        <Route path="/boletas/42" element={<div>Detalle de la boleta 42</div>} />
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

  it('deshabilita los productos agotados y limita la cantidad al stock disponible', async () => {
    const user = userEvent.setup()
    renderizar()
    const agotado = (await screen.findByText('Mouse')).closest('tr')
    expect(within(agotado).getByRole('spinbutton')).toBeDisabled()

    const fila = screen.getByText('Teclado').closest('tr')
    const cantidad = within(fila).getByRole('spinbutton')
    await user.type(cantidad, '9')
    expect(cantidad).toHaveValue(3)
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
