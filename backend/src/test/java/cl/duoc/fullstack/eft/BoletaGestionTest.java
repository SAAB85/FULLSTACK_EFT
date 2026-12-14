package cl.duoc.fullstack.eft;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class BoletaGestionTest extends ApiTestBase {

    @Test
    void adminEditaBoletaPendienteYRecalculaStockYTotal() throws Exception {
        String admin = token("admin", "admin123");
        String cliente = token("cliente", "cliente123");
        long productoA = crearProducto(admin, 10, "1000");
        long productoB = crearProducto(admin, 5, "2000");

        MvcResult creada = mockMvc.perform(post("/api/v1/boletas")
                        .header("Authorization", "Bearer " + cliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(productoA, 2)))
                .andExpect(status().isCreated())
                .andReturn();

        Number boletaId = JsonPath.read(creada.getResponse().getContentAsString(), "$.id");
        assertEquals(8, stock(admin, productoA));
        assertEquals(5, stock(admin, productoB));

        mockMvc.perform(put("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productoId":%d,"cantidad":1},{"productoId":%d,"cantidad":2}],
                                 "observacion":"Boleta editada"}
                                """.formatted(productoA, productoB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(5000.0))
                .andExpect(jsonPath("$.observacion").value("Boleta editada"))
                .andExpect(jsonPath("$.detalles.length()").value(2));

        assertEquals(9, stock(admin, productoA));
        assertEquals(3, stock(admin, productoB));

        mockMvc.perform(put("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(productoB, 6)))
                .andExpect(status().isBadRequest());

        assertEquals(3, stock(admin, productoB));

        mockMvc.perform(delete("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isNoContent());

        assertEquals(10, stock(admin, productoA));
        assertEquals(5, stock(admin, productoB));
    }

    @Test
    void boletaPagadaNoSeEliminaYAnuladaSi() throws Exception {
        String admin = token("admin", "admin123");
        String cliente = token("cliente", "cliente123");
        long producto = crearProducto(admin, 5, "1000");

        MvcResult creada = mockMvc.perform(post("/api/v1/boletas")
                        .header("Authorization", "Bearer " + cliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(producto, 2)))
                .andExpect(status().isCreated())
                .andReturn();

        Number boletaId = JsonPath.read(creada.getResponse().getContentAsString(), "$.id");
        assertEquals(3, stock(admin, producto));

        mockMvc.perform(patch("/api/v1/boletas/" + boletaId.longValue() + "/estado")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"PAGADA"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(producto, 1)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/boletas/" + boletaId.longValue() + "/estado")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"ANULADA"}
                                """))
                .andExpect(status().isOk());

        assertEquals(5, stock(admin, producto));

        mockMvc.perform(delete("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void clienteNoPuedeEditarNiEliminarBoletas() throws Exception {
        String admin = token("admin", "admin123");
        String cliente = token("cliente", "cliente123");
        long producto = crearProducto(admin, 5, "1000");

        MvcResult creada = mockMvc.perform(post("/api/v1/boletas")
                        .header("Authorization", "Bearer " + cliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(producto, 1)))
                .andExpect(status().isCreated())
                .andReturn();

        Number boletaId = JsonPath.read(creada.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(put("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + cliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpoBoleta(producto, 2)))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/boletas/" + boletaId.longValue())
                        .header("Authorization", "Bearer " + cliente))
                .andExpect(status().isForbidden());
    }

    private String cuerpoBoleta(long productoId, int cantidad) {
        return """
                {"items":[{"productoId":%d,"cantidad":%d}],"observacion":"Prueba"}
                """.formatted(productoId, cantidad);
    }
}
