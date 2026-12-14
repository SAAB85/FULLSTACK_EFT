# Concurrencia y numeración de boletas

## El problema

Dos compras simultáneas del mismo producto podrían leer el mismo stock, ambas pasar la validación
y dejar el stock en negativo. Además, si el número de boleta se genera con `count() + 1`, dos
transacciones podrían calcular el mismo número.

Estos son los dos riesgos que había que resolver:

1. **Sobreventa:** dos hilos descuentan stock a partir de la misma lectura.
2. **Número duplicado:** dos boletas obtienen el mismo correlativo.

## Solución 1: bloquear la fila del producto

`ProductoRepository` expone una consulta con bloqueo pesimista:

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select p from Producto p where p.id = :id")
Optional<Producto> buscarParaActualizar(@Param("id") Long id);
```

En `BoletaService`:

1. Se agrupan las cantidades por producto y se ordenan los IDs de menor a mayor.
2. Por cada ID se ejecuta `buscarParaActualizar(id)`. La fila queda bloqueada hasta el commit.
3. Recién con el lock tomado se compara `stock` contra `cantidad`.
4. Si alcanza, se descuenta. Si no, se lanza una excepción y la transacción hace rollback.
5. Al terminar, el commit libera los locks y el siguiente hilo ve el stock ya actualizado.

El orden ascendente de IDs evita un deadlock entre dos boletas que compren los mismos productos en
distinto orden: ambos hilos piden los locks en el mismo orden.

El bloqueo es de base de datos, no de Java. Un `synchronized` en un método solo protege dentro de
una instancia del proceso; si hubiera dos instancias de la API, no serviría. Con
`SELECT ... FOR UPDATE` la serialización la garantiza el motor.

### Transacciones y alcance

- `crear`, `actualizar`, `cambiarEstado` y `eliminar` son `@Transactional`.
- El lock se mantiene hasta el commit, no solo hasta que termina el método.
- `actualizar` bloquea primero la boleta y luego los productos (en orden de ID).
- `cambiarEstado` y `eliminar` bloquean la boleta antes de reponer stock.
- `ProductoService.actualizar` y `eliminar` usan el mismo lock para no pisar una compra en curso.
- El borrado de un producto con boletas asociadas se rechaza por regla de negocio.

### Alternativa: `@Version`

Se podría poner `@Version` en `Producto` para usar bloqueo optimista: dos hilos leen la misma
versión, uno gana y el otro recibe `OptimisticLockException` y debe reintentar la compra. Se eligió
`PESSIMISTIC_WRITE` porque el caso de una ferretería tiene poca concurrencia, la operación es corta
y el bloqueo pesimista evita reintentos y errores intermitentes. La contrapartida es que las compras
del mismo producto se atienden de a una.

## Solución 2: correlativo en tabla bloqueada

En vez de `count() + 1` se usa la entidad `Correlativo`:

```java
@Entity
@Table(name = "correlativos")
public class Correlativo {
    @Id
    private String nombre;   // "BOLETA"
    private long valor;
}
```

`CorrelativoRepository.buscarParaActualizar("BOLETA")` también usa `PESSIMISTIC_WRITE`. El service:

1. Bloquea la fila `BOLETA`.
2. Suma 1 al valor.
3. Devuelve `BOL-%05d` (por ejemplo `BOL-00042`).
4. La unicidad de `Boleta.numero` queda como última defensa.

`DataInitializer` crea la fila si no existe y toma como valor inicial el mayor número ya guardado en
las boletas. En una base nueva parte en 0.

Si la transacción falla por cualquier motivo, el incremento del correlativo también se revierte,
porque pertenece a la misma transacción.

## Pruebas automáticas

`BoletaConcurrencyTest` crea un producto y lanza dos compras en paralelo con un `CountDownLatch`
para que partan juntas:

- **Stock 5, dos compras de 3:** una termina con `OK` y la otra con
  `IllegalArgumentException: Stock insuficiente`. El stock final es 2, nunca negativo.
- **Stock 10, dos compras de 1:** ambas terminan `OK`, el stock final es 8 y los números de boleta
  son distintos.

Estas pruebas se ejecutan con `./mvnw test` / `.\mvnw.cmd test` y forman parte de las 22 pruebas
del backend.

## Preguntas probablemente esperadas

**¿Por qué no usar `synchronized`?** Porque no coordina múltiples instancias y no participa del
rollback de la base de datos.

**¿Por qué bloquear antes de verificar el stock?** Porque si se validara antes de tomar el lock, dos
transacciones leerían el mismo valor. El lock y la lectura deben estar en la misma transacción.

**¿Qué pasa si dos compras usan los mismos productos en distinto orden?** Se ordenan los IDs antes de
bloquear, así ambas transacciones piden los locks en el mismo orden y no se forma un ciclo.

**¿El número de boleta queda sin huecos?** No necesariamente: si una transacción falla después de
consumir el correlativo, el rollback también lo devuelve. Si se usara una secuencia de base de datos
fuera de la transacción, podrían quedar huecos. Aquí se prefirió un contador transaccional.

**¿Qué pasa con dos instancias de la API?** El bloqueo es de la base de datos, por lo que dos
instancias que apunten a la misma base se coordinan igual.
