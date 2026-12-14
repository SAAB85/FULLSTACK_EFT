package cl.duoc.fullstack.eft.model;

/**
 * Roles disponibles en la aplicación.
 * En Spring Security cada rol se expone como authority con prefijo ROLE_.
 */
public enum Rol {
    ADMIN,
    VENDEDOR,
    CLIENTE
}
