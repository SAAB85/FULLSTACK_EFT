package cl.duoc.fullstack.eft.controller;

import cl.duoc.fullstack.eft.dto.LoginRequest;
import cl.duoc.fullstack.eft.dto.LoginResponse;
import cl.duoc.fullstack.eft.dto.RefreshTokenRequest;
import cl.duoc.fullstack.eft.dto.RegistroRequest;
import cl.duoc.fullstack.eft.dto.UsuarioResponse;
import cl.duoc.fullstack.eft.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Login, refresh token, logout y registro de clientes")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión y obtener un JWT y un refresh token")
    public LoginResponse login(@Valid @RequestBody LoginRequest solicitud) {
        return authService.login(solicitud);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renovar el JWT usando un refresh token",
            description = "El refresh token usado se revoca y se entrega uno nuevo (rotación).")
    public LoginResponse refrescar(@Valid @RequestBody RefreshTokenRequest solicitud) {
        return authService.refrescar(solicitud);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cerrar sesión y revocar el refresh token")
    public void cerrarSesion(@Valid @RequestBody RefreshTokenRequest solicitud) {
        authService.cerrarSesion(solicitud);
    }

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registrar un nuevo cliente",
            description = "Endpoint público: crea un usuario activo con rol CLIENTE.")
    public UsuarioResponse registrar(@Valid @RequestBody RegistroRequest solicitud) {
        return authService.registrarCliente(solicitud);
    }

    @GetMapping("/me")
    @Operation(summary = "Consultar el usuario autenticado")
    @SecurityRequirement(name = "bearerAuth")
    public UsuarioResponse me(Authentication autenticacion) {
        return authService.me(autenticacion);
    }
}
