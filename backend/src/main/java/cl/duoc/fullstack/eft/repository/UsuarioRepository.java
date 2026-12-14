package cl.duoc.fullstack.eft.repository;

import cl.duoc.fullstack.eft.model.Rol;
import cl.duoc.fullstack.eft.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByUsername(String username);

    Optional<Usuario> findByUsernameIgnoreCase(String username);

    boolean existsByUsername(String username);

    boolean existsByUsernameIgnoreCase(String username);

    long countByRolAndActivoTrue(Rol rol);
}
