package cl.duoc.fullstack.eft.dto;

import cl.duoc.fullstack.eft.model.Rol;
import jakarta.validation.constraints.NotNull;

public record UsuarioRolRequest(
        @NotNull(message = "El rol es obligatorio")
        Rol rol) {
}
