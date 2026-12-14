package cl.duoc.fullstack.eft.service;

import cl.duoc.fullstack.eft.exception.TokenInvalidoException;
import cl.duoc.fullstack.eft.model.RefreshToken;
import cl.duoc.fullstack.eft.model.Usuario;
import cl.duoc.fullstack.eft.repository.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

/**
 * Emite y valida refresh tokens opacos.
 *
 * El cliente recibe un valor aleatorio de 256 bits. El servidor solo almacena
 * su hash SHA-256. En cada uso el token se revoca y se emite uno nuevo
 * (rotación); al cerrar sesión se revoca el token vigente.
 */
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final long expiracionMs;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository,
                               @Value("${app.jwt.refresh-expiracion-ms:604800000}") long expiracionMs) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.expiracionMs = expiracionMs;
    }

    @Transactional
    public String generar(Usuario usuario) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String valor = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken token = new RefreshToken();
        token.setUsuario(usuario);
        token.setTokenHash(hash(valor));
        token.setExpiraEn(Instant.now().plusMillis(expiracionMs));
        refreshTokenRepository.save(token);

        return valor;
    }

    @Transactional(readOnly = true)
    public RefreshToken buscarValido(String valor) {
        RefreshToken token = refreshTokenRepository.findByTokenHash(hash(valor))
                .orElseThrow(() -> new TokenInvalidoException("Refresh token inválido"));

        if (token.isRevocado() || !token.getExpiraEn().isAfter(Instant.now())) {
            throw new TokenInvalidoException("Refresh token expirado o revocado");
        }

        return token;
    }

    @Transactional
    public void revocar(RefreshToken token) {
        if (token == null || token.isRevocado()) {
            return;
        }
        token.setRevocado(true);
        token.setRevocadoEn(Instant.now());
        refreshTokenRepository.save(token);
    }

    @Transactional
    public void revocarPorValor(String valor) {
        if (valor == null || valor.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(hash(valor))
                .ifPresent(this::revocar);
    }

    @Transactional
    public void revocarTodosDe(Usuario usuario) {
        List<RefreshToken> activos =
                refreshTokenRepository.findByUsuarioIdAndRevocadoFalse(usuario.getId());
        Instant ahora = Instant.now();
        for (RefreshToken token : activos) {
            token.setRevocado(true);
            token.setRevocadoEn(ahora);
        }
        refreshTokenRepository.saveAll(activos);
    }

    public long getExpiracionMs() {
        return expiracionMs;
    }

    private String hash(String valor) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] resultado = digest.digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resultado);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("No se pudo calcular SHA-256", ex);
        }
    }
}
