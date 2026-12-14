package cl.duoc.fullstack.eft.config;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {

    @Bean
    public OpenAPI eftOpenApi() {
        return new OpenAPI().info(new Info()
                .title("EFT — Ferretería Los Maestros")
                .version("v1")
                .description("""
                        API REST de la Evaluación Final Transversal de DSY1104 Desarrollo Full Stack II.
                        Autenticación con JWT y refresh token rotatorio, autorización por roles
                        ADMIN, VENDEDOR y CLIENTE, y gestión completa de usuarios, catálogo y boletas.
                        """));
    }
}
