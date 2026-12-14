package cl.duoc.fullstack.eft;

import cl.duoc.fullstack.eft.dto.BoletaRequest;
import cl.duoc.fullstack.eft.dto.BoletaResponse;
import cl.duoc.fullstack.eft.dto.ItemBoletaRequest;
import cl.duoc.fullstack.eft.model.Categoria;
import cl.duoc.fullstack.eft.model.Producto;
import cl.duoc.fullstack.eft.repository.CategoriaRepository;
import cl.duoc.fullstack.eft.repository.ProductoRepository;
import cl.duoc.fullstack.eft.service.BoletaService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BoletaConcurrencyTest extends ApiTestBase {

    @Autowired
    private BoletaService boletaService;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Test
    void dosComprasSimultaneasNoSobrevendenElStock() throws Exception {
        Producto producto = crearProducto(5, "1000");
        BoletaRequest solicitud = solicitud(producto.getId(), 3);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch listos = new CountDownLatch(2);
        CountDownLatch salida = new CountDownLatch(1);

        try {
            Callable<String> tarea = () -> {
                listos.countDown();
                salida.await(5, TimeUnit.SECONDS);
                try {
                    boletaService.crear(solicitud, autenticacionCliente());
                    return "OK";
                } catch (Exception excepcion) {
                    return excepcion.getClass().getSimpleName() + ": " + excepcion.getMessage();
                }
            };

            Future<String> primera = pool.submit(tarea);
            Future<String> segunda = pool.submit(tarea);
            assertTrue(listos.await(5, TimeUnit.SECONDS));
            salida.countDown();

            List<String> resultados = List.of(
                    primera.get(15, TimeUnit.SECONDS),
                    segunda.get(15, TimeUnit.SECONDS));

            assertEquals(1, resultados.stream().filter("OK"::equals).count());
            assertTrue(resultados.stream().anyMatch(r -> r.contains("Stock insuficiente")));
            assertEquals(2, productoRepository.findById(producto.getId()).orElseThrow().getStock());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void comprasSimultaneasGeneranNumerosDistintosYDescuentanTodo() throws Exception {
        Producto producto = crearProducto(10, "1000");
        BoletaRequest solicitud = solicitud(producto.getId(), 1);
        ExecutorService pool = Executors.newFixedThreadPool(2);

        try {
            Callable<BoletaResponse> tarea = () -> {
                Thread.sleep(50);
                return boletaService.crear(solicitud, autenticacionCliente());
            };

            Future<BoletaResponse> primera = pool.submit(tarea);
            Future<BoletaResponse> segunda = pool.submit(tarea);

            BoletaResponse b1 = primera.get(15, TimeUnit.SECONDS);
            BoletaResponse b2 = segunda.get(15, TimeUnit.SECONDS);

            assertNotEquals(b1.numero(), b2.numero());
            assertEquals(8, productoRepository.findById(producto.getId()).orElseThrow().getStock());
        } finally {
            pool.shutdownNow();
        }
    }

    private Producto crearProducto(int stock, String precio) {
        Categoria categoria = categoriaRepository.findAll().getFirst();
        Producto producto = new Producto();
        producto.setCodigo("CONC-" + System.nanoTime());
        producto.setNombre("Producto de concurrencia");
        producto.setDescripcion("Creado para probar bloqueos");
        producto.setCategoria(categoria);
        producto.setPrecio(new BigDecimal(precio));
        producto.setStock(stock);
        return productoRepository.save(producto);
    }

    private BoletaRequest solicitud(Long productoId, int cantidad) {
        return new BoletaRequest(
                List.of(new ItemBoletaRequest(productoId, cantidad)),
                "Compra concurrente");
    }

    private Authentication autenticacionCliente() {
        return new UsernamePasswordAuthenticationToken(
                "cliente", null,
                List.of(new SimpleGrantedAuthority("ROLE_CLIENTE")));
    }
}
