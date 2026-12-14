package cl.duoc.fullstack.eft.service;

import cl.duoc.fullstack.eft.dto.RegistroRequest;
import cl.duoc.fullstack.eft.dto.UsuarioCreateRequest;
import cl.duoc.fullstack.eft.dto.UsuarioResponse;
import cl.duoc.fullstack.eft.dto.UsuarioUpdateRequest;
import cl.duoc.fullstack.eft.exception.RecursoNoEncontradoException;
import cl.duoc.fullstack.eft.model.Rol;
import cl.duoc.fullstack.eft.model.Usuario;
import cl.duoc.fullstack.eft.repository.UsuarioRepository;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public UsuarioService(UsuarioRepository usuarioRepository,
                          PasswordEncoder passwordEncoder,
                          RefreshTokenService refreshTokenService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return usuarioRepository.findAll(Sort.by("id")).stream()
                .map(UsuarioResponse::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return UsuarioResponse.desde(buscar(id));
    }

    @Transactional
    public UsuarioResponse crear(UsuarioCreateRequest solicitud) {
        return crearUsuario(solicitud.username(), solicitud.password(),
                solicitud.nombre(), solicitud.rol());
    }

    /**
     * Registro público: siempre crea un usuario con rol CLIENTE y activo.
     */
    @Transactional
    public UsuarioResponse registrarCliente(RegistroRequest solicitud) {
        return crearUsuario(solicitud.username(), solicitud.password(),
                solicitud.nombre(), Rol.CLIENTE);
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioUpdateRequest solicitud,
                                      Authentication autenticacion) {
        Usuario usuario = buscar(id);
        boolean esLaMismaCuenta = usuario.getUsername().equalsIgnoreCase(autenticacion.getName());
        boolean quedaInactivo = !solicitud.activo();
        boolean dejaDeSerAdmin = solicitud.rol() != Rol.ADMIN;

        if (esLaMismaCuenta && (quedaInactivo || dejaDeSerAdmin)) {
            throw new IllegalArgumentException(
                    "No puedes desactivar tu propia cuenta ni quitarte el rol ADMIN");
        }
        if (usuario.isActivo() && usuario.getRol() == Rol.ADMIN
                && (quedaInactivo || dejaDeSerAdmin) && esUltimoAdminActivo(usuario)) {
            throw new IllegalArgumentException("Debe quedar al menos un administrador activo");
        }

        usuario.setNombre(limpiar(solicitud.nombre()));
        usuario.setRol(solicitud.rol());
        usuario.setActivo(solicitud.activo());

        boolean cambiaPassword = solicitud.password() != null && !solicitud.password().isBlank();
        if (cambiaPassword) {
            usuario.setPassword(passwordEncoder.encode(solicitud.password()));
        }
        if (cambiaPassword || !solicitud.activo()) {
            refreshTokenService.revocarTodosDe(usuario);
        }

        return UsuarioResponse.desde(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse cambiarRol(Long id, Rol rol, Authentication autenticacion) {
        Usuario usuario = buscar(id);
        if (usuario.getUsername().equalsIgnoreCase(autenticacion.getName()) && rol != Rol.ADMIN) {
            throw new IllegalArgumentException("No puedes quitarte tu propio rol ADMIN");
        }
        if (rol != Rol.ADMIN && usuario.isActivo() && usuario.getRol() == Rol.ADMIN
                && esUltimoAdminActivo(usuario)) {
            throw new IllegalArgumentException("Debe quedar al menos un administrador activo");
        }

        usuario.setRol(rol);
        return UsuarioResponse.desde(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse cambiarEstado(Long id, boolean activo, Authentication autenticacion) {
        Usuario usuario = buscar(id);
        if (!activo && usuario.getUsername().equalsIgnoreCase(autenticacion.getName())) {
            throw new IllegalArgumentException("No puedes desactivar tu propia cuenta");
        }
        if (!activo && usuario.isActivo() && usuario.getRol() == Rol.ADMIN
                && esUltimoAdminActivo(usuario)) {
            throw new IllegalArgumentException("Debe quedar al menos un administrador activo");
        }
        if (usuario.isActivo() == activo) {
            return UsuarioResponse.desde(usuario);
        }

        usuario.setActivo(activo);
        if (!activo) {
            refreshTokenService.revocarTodosDe(usuario);
        }
        return UsuarioResponse.desde(usuarioRepository.save(usuario));
    }

    private UsuarioResponse crearUsuario(String username, String password,
                                         String nombre, Rol rol) {
        String usernameNormalizado = normalizarUsername(username);
        if (usuarioRepository.existsByUsernameIgnoreCase(usernameNormalizado)) {
            throw new IllegalArgumentException("Ya existe un usuario con el username " + usernameNormalizado);
        }

        Usuario usuario = new Usuario();
        usuario.setUsername(usernameNormalizado);
        usuario.setPassword(passwordEncoder.encode(password));
        usuario.setNombre(limpiar(nombre));
        usuario.setRol(rol);
        usuario.setActivo(true);
        return UsuarioResponse.desde(usuarioRepository.save(usuario));
    }

    private boolean esUltimoAdminActivo(Usuario usuario) {
        return usuarioRepository.countByRolAndActivoTrue(Rol.ADMIN) <= 1;
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el usuario con id " + id));
    }

    private String normalizarUsername(String username) {
        String limpio = limpiar(username);
        if (limpio == null) {
            throw new IllegalArgumentException("El usuario es obligatorio");
        }
        return limpio.toLowerCase(Locale.ROOT);
    }

    private String limpiar(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
