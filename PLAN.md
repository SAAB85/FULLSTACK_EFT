# Plan — Evaluación Final Transversal DSY1104

## Objetivo

Llegar al examen final de DSY1104 con:

1. El proyecto integrado, compilando y con los flujos principales funcionando.
2. Las pruebas de backend y frontend en verde.
3. La documentación actualizada y el repositorio con la base del equipo.
4. Una presentación individual preparada y un banco de preguntas técnico.
5. La división de trabajo acordada con el compañero.

## Datos del examen

- Asignatura: DSY1104-005V Desarrollo Full Stack II.
- Docente: Fernando Díaz Gutiérrez.
- Fecha y sala según correo del calendario: 16-12-2026, 19:01–22:30, AL-LAB-1P4.
- Instrucciones: mensaje del docente del 8-12-2026, 15:28 (AVA → Mensajes).
- Al 14-12-2026 no hay un ítem EFT con rúbrica publicada en AVA de DSY1104.
- La rúbrica de DSY1105 (Aplicaciones Móviles) no aplica a este ramo.

## Estado

| Área | Estado | Evidencia |
| --- | --- | --- |
| Backend base | En código y probado | 22 pruebas JUnit/MockMvc en verde |
| Frontend base | En código y probado | 49 pruebas Vitest/RTL en verde; build OK |
| Login + /auth/me | Probado | Pruebas y demo en navegador |
| Refresh token + logout | Probado | `AuthRefreshFlowTest`, `client.test.js`, demo |
| CRUD de usuarios | Probado | `UsuarioFlowTest`, `AdminUsuarios.test.jsx`, demo |
| Registro de clientes | Probado | `AuthRefreshFlowTest`, `Registro.test.jsx`, demo |
| CRUD de boletas y estados | Probado | `BoletaFlowTest`, `BoletaGestionTest` |
| Concurrencia y correlativo | Probado | `BoletaConcurrencyTest` |
| Swagger de usuarios | En código | Swagger UI y `docs/API.md` |
| Documentación | En código | README y carpeta `docs/` |
| PPT | En código | `docs/Presentacion-EFT.pptx` + PDF |
| Repositorio GitHub + colaborador | Hecho | `SAAB85/FULLSTACK_EFT`, rama `main` y 3 commits; invitación enviada a `BenjaminSandoval1` |
| Aporte del compañero y ensayo | Pendiente | coordinación del equipo |

## Tareas

- [x] Implementar cambios pedidos por el docente.
- [x] Agregar pruebas de backend y frontend.
- [x] Documentar arquitectura, API, seguridad, concurrencia y pruebas.
- [x] Crear la presentación y el guion.
- [x] Crear el banco de preguntas.
- [x] Verificar la app en navegador (login, refresh, usuarios, registro, compra, boleta).
- [x] Crear el repositorio `FULLSTACK_EFT` en GitHub y subir la rama `main`.
- [x] Invitar a Benjamín Sandoval como colaborador.
- [ ] Pedir a Benjamín que acepte la invitación, revise y haga un aporte verificable (PR, prueba o documentación).
- [ ] Ensayar la demo completa y las preguntas, idealmente el martes 15-12.
- [ ] Confirmar horario y sala en AVA.
- [ ] Si el docente publica una rúbrica nueva, mapear sus indicadores y agregarlos a `docs/GUIA-EXAMEN.md`.

## Riesgos

- **Sin rúbrica publicada en DSY1104:** se sigue el mensaje del 8-12. Si aparece una rúbrica, revisar y ajustar.
- **Tiempo de exposición:** el guion está pensado para 13–14 min; si el docente da menos, usar la versión corta del guion.
- **Cobertura frontend:** las páginas se prueban en la demo; el núcleo lógico está sobre 90 %. No se fijó umbral de cobertura en el mensaje del docente.
- **Dependencia de una sola persona:** la presentación es individual; ambos deben poder explicar todo.
- **Secretos:** no versionar `.env`, `JWT_SECRET` ni la base `data/`.

## Definición de terminado

- [x] `main` en GitHub con la base y la documentación.
- [ ] Colaborador aceptado y al menos un PR revisado.
- [ ] Pruebas y build en verde en las máquinas de ambos.
- [ ] Demo ensayada con la sesión limpia al inicio.
- [ ] PPT y PDF disponibles offline.
- [ ] Ningún servidor ni proceso de desarrollo queda abierto al terminar.
