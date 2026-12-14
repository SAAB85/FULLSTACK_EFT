import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { RutaConRol, RutaProtegida } from './ProtectedRoute.jsx'

vi.mock('./AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

function renderizarRuta(contenido = <div>Contenido privado</div>, ruta = '/privado') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<RutaProtegida />}>
          <Route path="/privado" element={contenido} />
        </Route>
        <Route path="/login" element={<div>Pantalla de login</div>} />
        <Route path="/no-autorizado" element={<div>No autorizado</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RutaProtegida', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('muestra "Validando sesión…" mientras valida el token', () => {
    useAuth.mockReturnValue({ autenticado: false, validando: true, rol: null })
    renderizarRuta()
    expect(screen.getByText('Validando sesión…')).toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('redirige al login cuando no hay sesión', () => {
    useAuth.mockReturnValue({ autenticado: false, validando: false, rol: null })
    renderizarRuta()
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra el contenido cuando la sesión es válida', () => {
    useAuth.mockReturnValue({ autenticado: true, validando: false, rol: 'CLIENTE' })
    renderizarRuta()
    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })
})

describe('RutaConRol', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('redirige a no autorizado si el rol no está permitido', () => {
    useAuth.mockReturnValue({ autenticado: true, validando: false, rol: 'CLIENTE' })
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RutaConRol roles={['ADMIN']} />}>
            <Route path="/admin" element={<div>Panel admin</div>} />
          </Route>
          <Route path="/no-autorizado" element={<div>No autorizado</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('No autorizado')).toBeInTheDocument()
  })

  it('permite el acceso al rol autorizado', () => {
    useAuth.mockReturnValue({ autenticado: true, validando: false, rol: 'ADMIN' })
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RutaConRol roles={['ADMIN']} />}>
            <Route path="/admin" element={<div>Panel admin</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('Panel admin')).toBeInTheDocument()
  })
})
