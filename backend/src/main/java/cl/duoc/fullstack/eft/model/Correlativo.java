package cl.duoc.fullstack.eft.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Contador persistente para generar números correlativos sin carreras.
 * La fila se bloquea con SELECT ... FOR UPDATE dentro de la transacción
 * que crea la boleta.
 */
@Entity
@Table(name = "correlativos")
public class Correlativo {

    @Id
    @Column(nullable = false, length = 30)
    private String nombre;

    @Column(nullable = false)
    private long valor;

    protected Correlativo() {
    }

    public Correlativo(String nombre, long valor) {
        this.nombre = nombre;
        this.valor = valor;
    }

    public String getNombre() {
        return nombre;
    }

    public long getValor() {
        return valor;
    }

    public void setValor(long valor) {
        this.valor = valor;
    }
}
