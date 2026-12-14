package cl.duoc.fullstack.eft.controller;

import cl.duoc.fullstack.eft.dto.UsuarioCreateRequest;
import cl.duoc.fullstack.eft.dto.UsuarioEstadoRequest;
import cl.duoc.fullstack.eft.dto.UsuarioResponse;
import cl.duoc.fullstack.eft.dto.UsuarioRolRequest;
import cl.duoc.fullstack.eft.dto.UsuarioUpdateRequest;
import cl.duoc.fullstack.eft.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/usuarios")
@Tag(name = "Usuarios", description = "Gestión de cuentas por el administrador")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasRole('ADMIN')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @Operation(summary = "Listar usuarios",
            description = "Devuelve todas las cuentas, incluidas las desactivadas. Requiere rol ADMIN.")
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener un usuario por ID", description = "Requiere rol ADMIN.")
    public UsuarioResponse obtener(@PathVariable Long id) {
        return usuarioService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear un usuario",
            description = "El ADMIN crea una cuenta con rol ADMIN, VENDEDOR o CLIENTE.")
    public UsuarioResponse crear(@Valid @RequestBody UsuarioCreateRequest solicitud) {
        return usuarioService.crear(solicitud);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar un usuario",
            description = "Actualiza nombre, rol, estado y, opcionalmente, contraseña. Requiere rol ADMIN.")
    public UsuarioResponse actualizar(@PathVariable Long id,
                                      @Valid @RequestBody UsuarioUpdateRequest solicitud,
                                      Authentication autenticacion) {
        return usuarioService.actualizar(id, solicitud, autenticacion);
    }

    @PatchMapping("/{id}/rol")
    @Operation(summary = "Cambiar el rol de un usuario", description = "Requiere rol ADMIN.")
    public UsuarioResponse cambiarRol(@PathVariable Long id,
                                      @Valid @RequestBody UsuarioRolRequest solicitud,
                                      Authentication autenticacion) {
        return usuarioService.cambiarRol(id, solicitud.rol(), autenticacion);
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Activar o desactivar un usuario",
            description = "Al desactivar se revocan sus refresh tokens y su JWT deja de ser aceptado. Requiere rol ADMIN.")
    public UsuarioResponse cambiarEstado(@PathVariable Long id,
                                         @Valid @RequestBody UsuarioEstadoRequest solicitud,
                                         Authentication autenticacion) {
        return usuarioService.cambiarEstado(id, solicitud.activo(), autenticacion);
    }
}
