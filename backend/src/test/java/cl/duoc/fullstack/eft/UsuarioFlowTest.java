package cl.duoc.fullstack.eft;

import cl.duoc.fullstack.eft.model.Usuario;
import cl.duoc.fullstack.eft.repository.UsuarioRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UsuarioFlowTest extends ApiTestBase {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Test
    void adminCreaEditaCambiaRolYDesactivaUnUsuario() throws Exception {
        String admin = token("admin", "admin123");
        String username = "gestion" + System.nanoTime();

        MvcResult creado = mockMvc.perform(post("/api/v1/usuarios")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"clave123","nombre":"Usuario de gestión","rol":"VENDEDOR"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.rol").value("VENDEDOR"))
                .andReturn();

        Number id = JsonPath.read(creado.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(get("/api/v1/usuarios/" + id.longValue())
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Usuario de gestión"));

        mockMvc.perform(put("/api/v1/usuarios/" + id.longValue())
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Usuario editado","rol":"ADMIN","activo":true,"password":"nueva123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Usuario editado"))
                .andExpect(jsonPath("$.rol").value("ADMIN"));

        String tokenGestor = token(username, "nueva123");
        mockMvc.perform(get("/api/v1/usuarios")
                        .header("Authorization", "Bearer " + tokenGestor))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/usuarios/" + id.longValue() + "/estado")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"activo":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(false));

        mockMvc.perform(get("/api/v1/usuarios")
                        .header("Authorization", "Bearer " + tokenGestor))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"nueva123"}
                                """.formatted(username)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/v1/usuarios/" + id.longValue() + "/estado")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"activo":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(true));

        mockMvc.perform(patch("/api/v1/usuarios/" + id.longValue() + "/rol")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"rol":"VENDEDOR"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("VENDEDOR"));

        String vendedor = token(username, "nueva123");
        mockMvc.perform(get("/api/v1/usuarios")
                        .header("Authorization", "Bearer " + vendedor))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminNoPuedeQuitarseSuPropioRolNiDesactivarse() throws Exception {
        String admin = token("admin", "admin123");
        Usuario usuarioAdmin = usuarioRepository.findByUsernameIgnoreCase("admin").orElseThrow();

        mockMvc.perform(patch("/api/v1/usuarios/" + usuarioAdmin.getId() + "/rol")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"rol":"CLIENTE"}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/usuarios/" + usuarioAdmin.getId() + "/estado")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"activo":false}
                                """))
                .andExpect(status().isBadRequest());
    }
}
