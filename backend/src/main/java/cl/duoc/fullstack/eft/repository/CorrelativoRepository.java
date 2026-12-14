package cl.duoc.fullstack.eft.repository;

import cl.duoc.fullstack.eft.model.Correlativo;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CorrelativoRepository extends JpaRepository<Correlativo, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Correlativo c where c.nombre = :nombre")
    Optional<Correlativo> buscarParaActualizar(@Param("nombre") String nombre);
}
