# Guía del equipo

**Proyecto:** Ferretería Los Maestros — Evaluación Final Transversal DSY1104  
**Integrantes:** Sebastián Antipán · Benjamín Sandoval  
**Docente:** Fernando Díaz Gutiérrez — Sección 005V

## Lo primero

La presentación es **individual**. Cada integrante debe poder explicar por sí solo:

- el modelo de datos y las reglas de negocio;
- los endpoints CRUD y su documentación en Swagger;
- el flujo de datos entre React y Spring Boot;
- la autenticación con JWT y roles, incluida la renovación;
- la persistencia de la sesión;
- las restricciones de acceso.

La división de abajo es de **preparación y responsabilidad principal**, no una excusa para no saber
la parte del otro. Antes de la defensa, ambos deben poder mostrar el flujo completo sin leer.

## División de preparación

| Área | Responsable principal | Qué debe dominar |
| --- | --- | --- |
| Backend: JWT, refresh tokens, logout | Sebastián | Firma, claims, filtro, hash SHA-256, rotación, revocación, `/auth/me` |
| Backend: usuarios y registro | Sebastián | CRUD, roles, activo/inactivo, autoprotección del admin, último admin |
| Backend: boletas y stock | Sebastián + Benjamín | Estados, descuento y reposición de stock, precio histórico, edición y borrado |
| Concurrencia y correlativo | Sebastián | Bloqueo pesimista, orden de locks, tabla `correlativos`, pruebas |
| Frontend: sesión y refresh | Benjamín | `AuthContext`, `localStorage`, `/auth/me`, interceptor 401, single-flight |
| Frontend: usuarios y registro | Benjamín | `AdminUsuarios.jsx`, `Registro.jsx`, servicios, validaciones |
| Frontend: catálogo y boletas | Benjamín | `Productos`, `Tienda`, `Boletas`, `BoletaDetalle`, servicios |
| Pruebas | Sebastián + Benjamín | 22 backend, 49 frontend, qué cubre cada una |
| Presentación | Ambos | Guion, demo, banco de preguntas |
| Documentación | Ambos | README, docs, PPT, bitácora |

## Estado de la base

La rama `main` ya tiene una base funcional:

- Backend con 22 pruebas en verde.
- Frontend con 49 pruebas en verde.
- Build de producción del frontend correcto.
- Flujos principales verificados en navegador.

Por lo tanto, la reunión de trabajo no es para «programar desde cero», sino para:

1. Aceptar la invitación de colaborador en GitHub.
2. Revisar cada integrante su parte y detectar dudas.
3. Hacer al menos un aporte verificable (PR, prueba o mejora de documentación) para dejar
   evidencia de trabajo en equipo.
4. Ensayar la demo completa y las preguntas técnicas.

## Flujo de trabajo en GitHub

- No trabajar directo en `main` si se va a cambiar código.
- Crear una rama por cambio: `feature/benjamin-prueba-tienda`, `fix/…`, `docs/…`.
- Abrir Pull Request, pedir revisión al otro y mergear.
- Los commits deben quedar con la identidad de cada integrante. No usar trailers de herramientas
  ni firmar como un asistente.
- Los cambios de documentación también cuentan como aporte.
- Evitar subir `data/`, `target/`, `node_modules/`, `dist/` o archivos `.env`.

## Mensaje para enviarle a Benjamín

```text
Hola Benja, ya dejé armado el repo del examen:
https://github.com/SAAB85/FULLSTACK_EFT

Tiene la base con JWT + refresh token rotatorio, CRUD de usuarios, registro de clientes,
boletas completas, pruebas (22 backend, 49 frontend) y la presentación.

El examen es el miércoles 16/12 a las 19:01 en AL-LAB-1P4 (confirmemos en AVA).
Te invité como colaborador en GitHub: acepta la invitación.

La idea es que tú revises y te prepares en la parte de frontend (sesión, refresh,
usuarios/registro y pruebas) y yo en backend/seguridad/concurrencia, pero ambos
tenemos que poder explicar todo porque la presentación es individual.

¿Puedes revisar el README y docs/GUIA-EXAMEN.md antes del martes en la noche?
Hagamos una pasada juntos el martes para ensayar la demo y las preguntas.
Si alcanzas, agrega una prueba o una mejora en una rama y abres un PR; así queda
evidencia de que trabajamos los dos.
```

## Reparto sugerido para el ensayo

1. **Sebastián:** arquitectura, modelo de datos, JWT/refresh, usuarios, concurrencia, Swagger.
2. **Benjamín:** sesión en el frontend, pantallas de usuarios/registro, tienda/boletas, pruebas.
3. **Ambos:** reglas de boletas, demo en vivo, preguntas técnicas.

Aunque el ensayo se divida, cada uno debe ser capaz de presentar todas las secciones. Una forma
práctica es que cada uno exponga la sección del otro una vez.

## Checklist antes de la evaluación

- [ ] Ambos aceptaron la invitación de colaborador.
- [ ] Ambos pueden levantar backend y frontend desde su máquina.
- [ ] Ambos conocen el usuario y contraseña de demo.
- [ ] Ambos pueden explicar `AuthContext` y el interceptor de Axios sin leer.
- [ ] Ambos pueden explicar el bloqueo de producto y el correlativo.
- [ ] Ambos pueden mostrar Swagger y las pruebas en ejecución.
- [ ] La PPT y el guion están revisados.
- [ ] El banco de preguntas está repasado.
- [ ] Hay una copia de la presentación en PDF por si falla PowerPoint.
- [ ] No quedan servidores ni túneles abiertos al terminar.
