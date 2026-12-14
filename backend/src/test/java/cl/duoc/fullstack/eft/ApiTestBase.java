package cl.duoc.fullstack.eft;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:efttest;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.jwt.secret=test-secret-key-para-pruebas-1234567890",
        "spring.h2.console.enabled=false"
})
@AutoConfigureMockMvc
abstract class ApiTestBase {

    @Autowired
    protected MockMvc mockMvc;

    protected String token(String username, String password) throws Exception {
        return JsonPath.read(loginBody(username, password), "$.token");
    }

    protected String refreshToken(String username, String password) throws Exception {
        return JsonPath.read(loginBody(username, password), "$.refreshToken");
    }

    protected String loginBody(String username, String password) throws Exception {
        MvcResult resultado = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"%s"}
                                """.formatted(username, password)))
                .andExpect(status().isOk())
                .andReturn();

        return resultado.getResponse().getContentAsString();
    }

    protected long primeraCategoria(String token) throws Exception {
        MvcResult resultado = mockMvc.perform(get("/api/v1/categorias")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();

        Number id = JsonPath.read(resultado.getResponse().getContentAsString(), "$[0].id");
        return id.longValue();
    }

    protected long crearProducto(String token, int stock, String precio) throws Exception {
        long categoriaId = primeraCategoria(token);
        String codigo = "P-" + System.nanoTime();

        MvcResult creado = mockMvc.perform(post("/api/v1/productos")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"codigo":"%s","nombre":"Producto de prueba","descripcion":"Temporal",
                                 "categoriaId":%d,"precio":%s,"stock":%d}
                                """.formatted(codigo, categoriaId, precio, stock)))
                .andExpect(status().isCreated())
                .andReturn();

        Number id = JsonPath.read(creado.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    protected int stock(String token, long productoId) throws Exception {
        MvcResult resultado = mockMvc.perform(get("/api/v1/productos/" + productoId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();

        Number stock = JsonPath.read(resultado.getResponse().getContentAsString(), "$.stock");
        return stock.intValue();
    }
}
