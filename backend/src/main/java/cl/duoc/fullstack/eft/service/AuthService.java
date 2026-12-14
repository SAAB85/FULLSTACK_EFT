package cl.duoc.fullstack.eft.service;

import cl.duoc.fullstack.eft.dto.LoginRequest;
import cl.duoc.fullstack.eft.dto.LoginResponse;
import cl.duoc.fullstack.eft.dto.RefreshTokenRequest;
import cl.duoc.fullstack.eft.dto.RegistroRequest;
import cl.duoc.fullstack.eft.dto.UsuarioResponse;
import cl.duoc.fullstack.eft.exception.RecursoNoEncontradoException;
import cl.duoc.fullstack.eft.exception.TokenInvalidoException;
import cl.duoc.fullstack.eft.model.RefreshToken;
import cl.duoc.fullstack.eft.model.Usuario;
import cl.duoc.fullstack.eft.repository.UsuarioRepository;
import cl.duoc.fullstack.eft.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final UsuarioService usuarioService;

    public AuthService(AuthenticationManager authenticationManager,
                       UsuarioRepository usuarioRepository,
                       JwtService jwtService,
                       RefreshTokenService refreshTokenService,
                       UsuarioService usuarioService) {
        this.authenticationManager = authenticationManager;
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.usuarioService = usuarioService;
    }

    @Transactional
    public LoginResponse login(LoginRequest solicitud) {
        Authentication autenticacion = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(solicitud.username(), solicitud.password()));

        Usuario usuario = usuarioRepository.findByUsernameIgnoreCase(autenticacion.getName())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));

        return emitir(usuario);
    }

    /**
     * Rota el refresh token: el usado queda revocado y se entrega uno nuevo.
     */
    @Transactional
    public LoginResponse refrescar(RefreshTokenRequest solicitud) {
        RefreshToken actual = refreshTokenService.buscarValido(solicitud.refreshToken());
        Usuario usuario = actual.getUsuario();

        if (!usuario.isActivo()) {
            refreshTokenService.revocarTodosDe(usuario);
            throw new TokenInvalidoException("La cuenta está desactivada");
        }

        refreshTokenService.revocar(actual);
        return emitir(usuario);
    }

    @Transactional
    public void cerrarSesion(RefreshTokenRequest solicitud) {
        refreshTokenService.revocarPorValor(solicitud.refreshToken());
    }

    @Transactional
    public UsuarioResponse registrarCliente(RegistroRequest solicitud) {
        return usuarioService.registrarCliente(solicitud);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse me(Authentication autenticacion) {
        Usuario usuario = usuarioRepository.findByUsernameIgnoreCase(autenticacion.getName())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        return UsuarioResponse.desde(usuario);
    }

    private LoginResponse emitir(Usuario usuario) {
        String accessToken = jwtService.generarToken(
                usuario.getUsername(), usuario.getNombre(), usuario.getRol().name());
        String refreshToken = refreshTokenService.generar(usuario);

        return new LoginResponse(
                accessToken,
                refreshToken,
                "Bearer",
                usuario.getUsername(),
                usuario.getNombre(),
                usuario.getRol().name(),
                jwtService.getExpiracionMs(),
                refreshTokenService.getExpiracionMs());
    }
}
