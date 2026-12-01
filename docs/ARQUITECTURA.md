# Arquitectura

## Capas

El código se organiza en capas. Cada capa solo conoce a las que están debajo de ella, nunca a las de arriba.

```
  +--------------------------------------------------+
  |  src/app        Pantallas (Expo Router)          |
  +--------------------------------------------------+
  |  src/ui         Componentes, tokens, temas,      |
  |                 animaciones                      |
  +--------------------------------------------------+
  |  src/features   Casos de uso: tareas,            |
  |                 recordatorios, calendario,       |
  |                 ajustes, respaldo. Estado con    |
  |                 Zustand.                         |
  +------------------------+-------------------------+
  |  src/data              |  src/services           |
  |  SQLite, migraciones,  |  Notificaciones,        |
  |  repositorios          |  alarmas, calendario,   |
  |                        |  archivos               |
  +------------------------+------------+------------+
  |  src/domain   Lógica pura           | modules/   |
  |  (sin React ni Android)             | Kotlin     |
  |  scheduling/  recurrence/           | nativo     |
  +-------------------------------------+------------+
```

| Capa | Qué hace | Qué NO puede hacer |
| --- | --- | --- |
| `src/app` | Define las pantallas y la navegación. Arma la UI con componentes de `ui` y datos de `features`. | Hablar directo con SQLite o con el sistema. |
| `src/ui` | Componentes visuales reutilizables, tokens de diseño (colores, tipografía, espaciado, radios, sombras, duraciones), temas claro y oscuro, animaciones. | Conocer qué es una tarea en la base de datos. |
| `src/features` | Une todo: cuando el usuario completa una tarea, la guarda (`data`) y reprograma sus avisos (`domain` + `services`). Contiene el estado global (Zustand). | Contener cálculos de horarios (eso es de `domain`). |
| `src/domain` | Funciones puras: dado una tarea, unos ajustes y la hora actual, devuelve la lista de avisos. Calcula las próximas fechas de una tarea repetida. | Importar React, Expo o cualquier cosa de Android. Por eso se prueba sin celular. |
| `src/data` | Tablas, migraciones y repositorios (funciones como `guardarTarea`, `listarTareasDeHoy`). | Decidir reglas de negocio. |
| `src/services` | Envoltorios finos sobre el sistema: notificaciones, módulo nativo de alarmas, calendario del celular, archivos. | Decidir cuándo suena algo (eso lo decide `domain`). |
| `modules/task-alarms` | Módulo nativo en Kotlin: AlarmManager, receptor de reinicio, pantalla de alarma a pantalla completa. Se crea en la Fase 3. | Lógica de negocio: solo ejecuta lo que le pide `services`. |

## Reglas

1. **Los horarios son una función pura.** `calcularAvisos(tarea, ajustes, ahora)` devuelve una lista de avisos con hora y tipo. No lee la base de datos ni el reloj del sistema: recibe todo como parámetro. Así se prueba con Jest sin celular.
2. **El programador de avisos reconcilia.** Compara lo que *debería* estar programado (resultado de `calcularAvisos`) con lo que *está* programado (tabla `scheduled_alarms`), y corrige la diferencia: agrega, mueve o borra. Nunca "programa encima" sin mirar.
3. **Ventana de 14 días.** Android limita cuántas alarmas puede tener una app, así que solo se programan los próximos 14 días. La ventana se refresca al abrir la app, al reiniciar el celular, al cambiar la hora o la zona horaria, y con una tarea diaria en segundo plano.
4. **Toda acción sobre una tarea reprograma sus avisos.** Crear, editar, completar, posponer o cancelar pasan siempre por el programador. Una tarea cancelada o hecha nunca puede tener avisos pendientes.
5. **Los resúmenes se recalculan** cada vez que cambian las tareas del día que resumen.

## Fechas y zonas horarias

- Las tareas guardan **hora local**: fecha `YYYY-MM-DD` y hora `HH:mm` (o sin hora si son de todo el día), más la zona horaria (`America/Bogota`).
- Los avisos programados guardan **un instante en UTC** (milisegundos desde 1970), porque AlarmManager necesita un momento exacto.
- La conversión de hora local a instante se hace en `domain/scheduling`, en un solo lugar.

Por qué: "el 5 de cada mes a las 8:00 am" es una regla en hora local. Si se guardara en UTC y el celular cambiara de zona horaria, la tarea pasaría a sonar a otra hora.

## Base de datos (versión 1, Fase 2)

SQLite local con `expo-sqlite`. El archivo es `faro.db` y vive en el celular. Cada cambio de estructura es una migración numerada en `src/data/database.ts`; la base guarda en `PRAGMA user_version` cuál fue la última aplicada.

```
categories                     tasks                                   subtasks
----------                     -----                                   --------
id          TEXT (clave)  <--  category_id  TEXT (puede ser null)      id        TEXT (clave)
name        TEXT               id           TEXT (clave)          <--  task_id   TEXT
color_key   TEXT               title        TEXT                       title     TEXT
position    INTEGER            description  TEXT                       done      0 / 1
created_at  INTEGER            date         TEXT  'YYYY-MM-DD'         position  INTEGER
                               time         TEXT  'HH:mm' o null
                               timezone     TEXT  'America/Bogota'
                               priority     alta / media / baja
                               status       pendiente / hecha / cancelada
                               estimated_minutes, alarm_mode
                               completed_at, cancelled_at
                               created_at, updated_at  (ms UTC)
```

- Si se borra una categoría, sus tareas quedan sin categoría (`ON DELETE SET NULL`). Si se borra una tarea, se borran sus subtareas (`ON DELETE CASCADE`).
- "Vencida" y "ahora" no se guardan: se calculan comparando la fecha y la hora con el momento actual.
- Los identificadores son UUID (`expo-crypto`), para que un respaldo o una sincronización futura no choque con otro dispositivo.

## Avisos (versiones 3 y 4, Fase 3)

```
tasks                    reminders                     scheduled_alarms
-----                    ---------                     ----------------
id  <------------------  task_id                       key              TEXT (clave) 'idTarea|tipo|instante'
snoozed_until (ms UTC)   offset_minutes  (minutos      notification_id  TEXT
                                          antes)       task_id          TEXT (sin llave foránea)
                                                       kind             aviso / alarma / insistente / pospuesto
                                                       fire_at          INTEGER (ms UTC)
```

- `reminders` guarda cada aviso como minutos antes de la tarea (8:20 para una tarea a las 8:50 = 30). Si la tarea se mueve, los avisos se mueven con ella.
- `scheduled_alarms` es la copia de lo que está programado en Android. No tiene llave foránea a propósito: si una tarea desaparece, su fila queda y el programador cancela ese aviso en el sistema.
- `snoozed_until` es el instante de "Posponer 10 min". Se borra si cambian la fecha o la hora de la tarea.

Flujo de un aviso:

```
cambio en una tarea ──> refresh del estado ──> syncReminders (en cola, uno a la vez)
                                                   │
       tareas pendientes de la ventana ──> computeReminders (puro) ──> lo que debería estar
                                                   │
                         scheduled_alarms ──> diffSchedule ──> cancelar lo que sobra
                                                           └─> programar lo que falta (expo-notifications)

toque de "Hecho" o "Posponer" ──> app abierta: escuchador en _layout
                              └─> app cerrada: tarea en segundo plano (index.ts)
                                  ──> handleNotificationAction ──> syncReminders
```

## Modelo de datos completo (por fases)

Las tablas que faltan se agregan con su migración en la fase que las usa.

| Tabla | Para qué |
| --- | --- |
| `tasks` | La tarea: título, descripción, fecha y hora local, todo el día, prioridad, estado, tiempo estimado, modo alarma, regla de repetición. |
| `subtasks` | Checklist de cada tarea. |
| `categories` | Trabajo, estudio, personal, trámites y las que cree el usuario. |
| `attachments` | Link, foto o dirección de cada tarea. |
| `reminders` | Avisos configurados por tarea (por ejemplo: 1 día, 1 hora y 10 minutos antes). |
| `scheduled_alarms` | Lo que está programado de verdad en el sistema, para poder reconciliar. |
| `templates` | Plantillas o rutinas para crear varias tareas de una vez. |
| `settings` | Ajustes del usuario (horas de resúmenes, horario silencioso, tema, etc.). |
| `calendar_links` | Relación tarea y evento del calendario. |

## Preparado para después de la v1

- **Crear tareas con lenguaje natural**: un parser en `domain/` que convierte texto en una tarea; no toca el resto.
- **Widget, estadísticas, recordatorios por ubicación**: nuevas carpetas en `features/` y `services/`.
- **Sincronización en ambos sentidos y backend en Go**: los repositorios de `data/` son la única puerta a los datos, así que se puede agregar sincronización sin tocar pantallas.
