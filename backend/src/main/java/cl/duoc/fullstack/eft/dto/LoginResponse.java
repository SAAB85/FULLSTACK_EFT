package cl.duoc.fullstack.eft.dto;

public record LoginResponse(
        String token,
        String refreshToken,
        String tipo,
        String username,
        String nombre,
        String rol,
        long expiraEn,
        long refreshExpiraEn) {
}
