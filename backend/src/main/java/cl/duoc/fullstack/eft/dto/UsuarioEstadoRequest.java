package cl.duoc.fullstack.eft.dto;

import jakarta.validation.constraints.NotNull;

public record UsuarioEstadoRequest(
        @NotNull(message = "El estado es obligatorio")
        Boolean activo) {
}
