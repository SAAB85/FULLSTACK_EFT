package cl.duoc.fullstack.eft.dto;

import cl.duoc.fullstack.eft.model.EstadoBoleta;
import jakarta.validation.constraints.NotNull;

public record EstadoBoletaRequest(
        @NotNull(message = "El estado es obligatorio")
        EstadoBoleta estado) {
}
