package cl.duoc.fullstack.eft.service;

import cl.duoc.fullstack.eft.dto.BoletaRequest;
import cl.duoc.fullstack.eft.dto.BoletaResponse;
import cl.duoc.fullstack.eft.dto.ItemBoletaRequest;
import cl.duoc.fullstack.eft.exception.RecursoNoEncontradoException;
import cl.duoc.fullstack.eft.model.Boleta;
import cl.duoc.fullstack.eft.model.Correlativo;
import cl.duoc.fullstack.eft.model.DetalleBoleta;
import cl.duoc.fullstack.eft.model.EstadoBoleta;
import cl.duoc.fullstack.eft.model.Producto;
import cl.duoc.fullstack.eft.model.Usuario;
import cl.duoc.fullstack.eft.repository.BoletaRepository;
import cl.duoc.fullstack.eft.repository.CorrelativoRepository;
import cl.duoc.fullstack.eft.repository.ProductoRepository;
import cl.duoc.fullstack.eft.repository.UsuarioRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class BoletaService {

    private static final String ROL_CLIENTE = "ROLE_CLIENTE";
    private static final String CORRELATIVO_BOLETAS = "BOLETA";

    private final BoletaRepository boletaRepository;
    private final ProductoRepository productoRepository;
    private final UsuarioRepository usuarioRepository;
    private final CorrelativoRepository correlativoRepository;

    public BoletaService(BoletaRepository boletaRepository,
                         ProductoRepository productoRepository,
                         UsuarioRepository usuarioRepository,
                         CorrelativoRepository correlativoRepository) {
        this.boletaRepository = boletaRepository;
        this.productoRepository = productoRepository;
        this.usuarioRepository = usuarioRepository;
        this.correlativoRepository = correlativoRepository;
    }

    @Transactional(readOnly = true)
    public List<BoletaResponse> listar(Authentication autenticacion) {
        List<Boleta> boletas = esCliente(autenticacion)
                ? boletaRepository.findByClienteUsernameOrderByIdDesc(autenticacion.getName())
                : boletaRepository.findAllByOrderByIdDesc();

        return boletas.stream()
                .map(BoletaResponse::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public BoletaResponse obtener(Long id, Authentication autenticacion) {
        Boleta boleta = buscar(id);

        if (esCliente(autenticacion)
                && !boleta.getCliente().getUsername().equals(autenticacion.getName())) {
            throw new AccessDeniedException("No puedes consultar boletas de otro cliente");
        }

        return BoletaResponse.desde(boleta);
    }

    @Transactional
    public BoletaResponse crear(BoletaRequest solicitud, Authentication autenticacion) {
        exigirItems(solicitud);
        Usuario cliente = usuarioRepository.findByUsernameIgnoreCase(autenticacion.getName())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));

        Map<Long, Integer> cantidades = agruparCantidades(solicitud.items());
        Map<Long, Producto> productos = bloquearProductos(cantidades.keySet());

        for (Map.Entry<Long, Integer> entrada : cantidades.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            int cantidad = entrada.getValue();
            if (producto.getStock() < cantidad) {
                throw new IllegalArgumentException("Stock insuficiente para " + producto.getNombre()
                        + ": disponible " + producto.getStock() + ", solicitado " + cantidad);
            }
        }

        Boleta boleta = new Boleta();
        boleta.setNumero(siguienteNumero());
        boleta.setCliente(cliente);
        boleta.setObservacion(limpiar(solicitud.observacion()));

        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<Long, Integer> entrada : cantidades.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            int cantidad = entrada.getValue();
            producto.setStock(producto.getStock() - cantidad);

            BigDecimal precioUnitario = producto.getPrecio();
            BigDecimal subtotal = precioUnitario.multiply(BigDecimal.valueOf(cantidad));

            DetalleBoleta detalle = new DetalleBoleta();
            detalle.setProducto(producto);
            detalle.setCantidad(cantidad);
            detalle.setPrecioUnitario(precioUnitario);
            detalle.setSubtotal(subtotal);
            boleta.agregarDetalle(detalle);

            total = total.add(subtotal);
        }

        boleta.setTotal(total);
        return BoletaResponse.desde(boletaRepository.save(boleta));
    }

    /**
     * Edita una boleta PENDIENTE: repone el stock de los ítems anteriores,
     * valida y descuenta los nuevos, y recalcula el total con los precios actuales.
     */
    @Transactional
    public BoletaResponse actualizar(Long id, BoletaRequest solicitud) {
        exigirItems(solicitud);
        Boleta boleta = buscarParaActualizar(id);

        if (boleta.getEstado() != EstadoBoleta.PENDIENTE) {
            throw new IllegalArgumentException("Solo se puede editar una boleta en estado PENDIENTE");
        }

        Map<Long, Integer> nuevas = agruparCantidades(solicitud.items());
        Map<Long, Integer> anteriores = cantidadesActuales(boleta);

        Set<Long> ids = new HashSet<>(anteriores.keySet());
        ids.addAll(nuevas.keySet());
        Map<Long, Producto> productos = bloquearProductos(ids);

        for (Map.Entry<Long, Integer> entrada : nuevas.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            int disponible = producto.getStock() + anteriores.getOrDefault(entrada.getKey(), 0);
            if (disponible < entrada.getValue()) {
                throw new IllegalArgumentException("Stock insuficiente para " + producto.getNombre()
                        + ": disponible " + disponible + ", solicitado " + entrada.getValue());
            }
        }

        for (Map.Entry<Long, Integer> entrada : anteriores.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            producto.setStock(producto.getStock() + entrada.getValue());
        }
        for (Map.Entry<Long, Integer> entrada : nuevas.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            producto.setStock(producto.getStock() - entrada.getValue());
        }

        Map<Long, DetalleBoleta> detallesExistentes = new LinkedHashMap<>();
        for (DetalleBoleta detalle : boleta.getDetalles()) {
            detallesExistentes.put(detalle.getProducto().getId(), detalle);
        }
        boleta.getDetalles().removeIf(detalle ->
                !nuevas.containsKey(detalle.getProducto().getId()));

        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<Long, Integer> entrada : nuevas.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            int cantidad = entrada.getValue();
            BigDecimal precioUnitario = producto.getPrecio();
            BigDecimal subtotal = precioUnitario.multiply(BigDecimal.valueOf(cantidad));

            DetalleBoleta detalle = detallesExistentes.get(entrada.getKey());
            if (detalle == null) {
                detalle = new DetalleBoleta();
                detalle.setProducto(producto);
                boleta.agregarDetalle(detalle);
            }
            detalle.setCantidad(cantidad);
            detalle.setPrecioUnitario(precioUnitario);
            detalle.setSubtotal(subtotal);
            total = total.add(subtotal);
        }

        boleta.setTotal(total);
        boleta.setObservacion(limpiar(solicitud.observacion()));
        return BoletaResponse.desde(boletaRepository.save(boleta));
    }

    @Transactional
    public BoletaResponse cambiarEstado(Long id, EstadoBoleta nuevoEstado) {
        Boleta boleta = buscarParaActualizar(id);
        EstadoBoleta estadoActual = boleta.getEstado();

        if (estadoActual == nuevoEstado) {
            return BoletaResponse.desde(boleta);
        }
        if (estadoActual == EstadoBoleta.ANULADA) {
            throw new IllegalArgumentException("La boleta está anulada y no admite cambios");
        }
        if (nuevoEstado == EstadoBoleta.PENDIENTE) {
            throw new IllegalArgumentException("No se puede volver al estado PENDIENTE");
        }
        if (nuevoEstado == EstadoBoleta.ANULADA) {
            reponerStock(boleta);
        }

        boleta.setEstado(nuevoEstado);
        return BoletaResponse.desde(boletaRepository.save(boleta));
    }

    /**
     * Elimina una boleta no pagada. Si está PENDIENTE, devuelve el stock;
     * si está ANULADA, el stock ya fue devuelto al anularla.
     */
    @Transactional
    public void eliminar(Long id) {
        Boleta boleta = buscarParaActualizar(id);

        if (boleta.getEstado() == EstadoBoleta.PAGADA) {
            throw new IllegalArgumentException(
                    "No se puede eliminar una boleta pagada; primero anúlela");
        }
        if (boleta.getEstado() == EstadoBoleta.PENDIENTE) {
            reponerStock(boleta);
        }

        boletaRepository.delete(boleta);
    }

    private void reponerStock(Boleta boleta) {
        Map<Long, Integer> cantidades = cantidadesActuales(boleta);
        Map<Long, Producto> productos = bloquearProductos(cantidades.keySet());
        for (Map.Entry<Long, Integer> entrada : cantidades.entrySet()) {
            Producto producto = productos.get(entrada.getKey());
            producto.setStock(producto.getStock() + entrada.getValue());
        }
    }

    private Map<Long, Producto> bloquearProductos(Set<Long> ids) {
        Map<Long, Producto> productos = new LinkedHashMap<>();
        for (Long id : ids.stream().sorted().toList()) {
            Producto producto = productoRepository.buscarParaActualizar(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException(
                            "No existe el producto con id " + id));
            productos.put(id, producto);
        }
        return productos;
    }

    private Map<Long, Integer> agruparCantidades(List<ItemBoletaRequest> items) {
        Map<Long, Integer> cantidades = new LinkedHashMap<>();
        for (ItemBoletaRequest item : items) {
            cantidades.merge(item.productoId(), item.cantidad(), Integer::sum);
        }
        return cantidades;
    }

    private Map<Long, Integer> cantidadesActuales(Boleta boleta) {
        Map<Long, Integer> cantidades = new LinkedHashMap<>();
        for (DetalleBoleta detalle : boleta.getDetalles()) {
            cantidades.merge(detalle.getProducto().getId(), detalle.getCantidad(), Integer::sum);
        }
        return cantidades;
    }

    private String siguienteNumero() {
        Correlativo correlativo = correlativoRepository.buscarParaActualizar(CORRELATIVO_BOLETAS)
                .orElseThrow(() -> new IllegalStateException(
                        "No existe el correlativo de boletas en la base de datos"));
        long siguiente = correlativo.getValor() + 1;
        correlativo.setValor(siguiente);
        correlativoRepository.save(correlativo);
        return "BOL-%05d".formatted(siguiente);
    }

    private void exigirItems(BoletaRequest solicitud) {
        if (solicitud.items() == null || solicitud.items().isEmpty()) {
            throw new IllegalArgumentException("La boleta debe tener al menos un producto");
        }
    }

    private Boleta buscar(Long id) {
        return boletaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la boleta con id " + id));
    }

    private Boleta buscarParaActualizar(Long id) {
        return boletaRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la boleta con id " + id));
    }

    private boolean esCliente(Authentication autenticacion) {
        return autenticacion.getAuthorities().stream()
                .anyMatch(autoridad -> ROL_CLIENTE.equals(autoridad.getAuthority()));
    }

    private String limpiar(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
