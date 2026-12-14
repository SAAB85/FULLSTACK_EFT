package cl.duoc.fullstack.eft.service;

import cl.duoc.fullstack.eft.dto.ProductoRequest;
import cl.duoc.fullstack.eft.dto.ProductoResponse;
import cl.duoc.fullstack.eft.exception.RecursoNoEncontradoException;
import cl.duoc.fullstack.eft.model.Categoria;
import cl.duoc.fullstack.eft.model.Producto;
import cl.duoc.fullstack.eft.repository.CategoriaRepository;
import cl.duoc.fullstack.eft.repository.DetalleBoletaRepository;
import cl.duoc.fullstack.eft.repository.ProductoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;
    private final DetalleBoletaRepository detalleBoletaRepository;

    public ProductoService(ProductoRepository productoRepository,
                           CategoriaRepository categoriaRepository,
                           DetalleBoletaRepository detalleBoletaRepository) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
        this.detalleBoletaRepository = detalleBoletaRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductoResponse> listar() {
        return productoRepository.findAll(Sort.by("id")).stream()
                .map(ProductoResponse::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtener(Long id) {
        return ProductoResponse.desde(buscar(id));
    }

    @Transactional
    public ProductoResponse crear(ProductoRequest solicitud) {
        if (productoRepository.existsByCodigo(solicitud.codigo())) {
            throw new IllegalArgumentException("Ya existe un producto con el código " + solicitud.codigo());
        }

        Producto producto = new Producto();
        aplicarCambios(producto, solicitud);
        return ProductoResponse.desde(productoRepository.save(producto));
    }

    @Transactional
    public ProductoResponse actualizar(Long id, ProductoRequest solicitud) {
        Producto producto = buscarParaActualizar(id);

        if (!producto.getCodigo().equals(solicitud.codigo())
                && productoRepository.existsByCodigo(solicitud.codigo())) {
            throw new IllegalArgumentException("Ya existe un producto con el código " + solicitud.codigo());
        }

        aplicarCambios(producto, solicitud);
        return ProductoResponse.desde(productoRepository.save(producto));
    }

    @Transactional
    public void eliminar(Long id) {
        Producto producto = buscarParaActualizar(id);

        if (detalleBoletaRepository.existsByProductoId(id)) {
            throw new IllegalArgumentException(
                    "No se puede eliminar el producto porque tiene boletas asociadas");
        }

        productoRepository.delete(producto);
    }

    private Producto buscar(Long id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el producto con id " + id));
    }

    private Producto buscarParaActualizar(Long id) {
        return productoRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el producto con id " + id));
    }

    private void aplicarCambios(Producto producto, ProductoRequest solicitud) {
        producto.setCodigo(solicitud.codigo());
        producto.setNombre(solicitud.nombre());
        producto.setDescripcion(solicitud.descripcion());
        producto.setCategoria(resolverCategoria(solicitud.categoriaId()));
        producto.setPrecio(solicitud.precio());
        producto.setStock(solicitud.stock());
    }

    private Categoria resolverCategoria(Long categoriaId) {
        return categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe la categoría con id " + categoriaId));
    }
}
