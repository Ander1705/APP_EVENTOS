# Pantallas de Faro

Propuesta de cada pantalla antes de programarla: para qué sirve, qué se ve primero, cómo está organizada, qué estados tiene y cómo se mueve. Cada pantalla se vuelve a mostrar con su boceto antes de construirla en su fase.

Dirección visual: "Turnos tras cristal ahumado". Fondo casi negro con un resplandor rojo, paneles de vidrio, un panel LED rojo para lo que sigue. Ver [ARQUITECTURA.md](ARQUITECTURA.md) para la parte técnica.

## Mapa de navegación

```
Barra inferior de vidrio:  Hoy  |  Semana  |  Mes  |  Historial        [ + ]  botón para crear
                            |
                            +-- Buscar (ícono arriba a la derecha)
                            +-- Ajustes (ícono arriba a la derecha)
                                   +-- Asegura tus alarmas
                                   +-- Rutinas
Tocar una tarea  -> Detalle de tarea -> Editar (hoja)
Botón +          -> Nueva tarea (hoja inferior, se expande a pantalla completa)
Notificación     -> Detalle de tarea (o Reprogramar)
Alarma sonando   -> pantalla completa propia, encima del bloqueo
```

El botón Atrás y el gesto de volver del sistema funcionan en todas las pantallas y cierran hojas antes de cambiar de pantalla.

## 1. Hoy (pantalla principal)

**Para qué:** saber en segundos qué sigue, marcarlo o posponerlo, y ver el resto del día.

**Qué se ve primero, en orden:**
1. "Hoy" en grande, la fecha y la carga del día ("6 tareas · 4 h 20 min"). Si la suma de tiempos estimados pasa de 8 horas aparece "Día muy lleno".
2. Si algo puede impedir un aviso (un permiso negado, la batería), una franja: "Tus alarmas pueden fallar. Revisa 2 ajustes." que lleva a Asegura tus alarmas.
3. El panel LED con lo que sigue: hora en puntos rojos, título, "Trabajo · en 25 min · avisos 9:00 y 9:50", y los botones Hecho y Posponer.
4. Vencidas de días anteriores, con acciones de un toque: Hoy, Mañana, Elegir fecha, Cancelar.
5. Las fichas del día ordenadas por hora. Las de "todo el día" van primero. Las hechas bajan a un grupo plegado "Hechas hoy (2)".

**Gestos:** deslizar una ficha a la derecha la completa; a la izquierda la cancela. Ambas muestran "Deshacer" durante 5 segundos. Tocar una ficha abre su detalle.

**Estados:**
- Sin tareas hoy: el LED muestra "--:--" apagado, el texto "Hoy está libre." y el botón "Planear algo". Si hay rutinas, también "Usar una rutina".
- Todo hecho: el LED muestra "LISTO" y debajo la primera tarea de mañana.
- Solo tareas de todo el día: el LED muestra "HOY" con la primera de ellas.

**Movimiento:** cuando cambia lo que sigue (porque se completó o pospuso algo), el LED se "enciende" punto por punto. Completar una ficha: un trazo tacha el título, la ficha se atenúa y baja al grupo de hechas. Vibración corta de confirmación.

## 2. Nueva tarea (hoja inferior)

**Para qué:** anotar algo en segundos. Lo único obligatorio es el título; todo lo demás es opcional.

**Estructura:**
1. Campo "¿Qué tienes que hacer?" con el teclado ya abierto.
2. Fichas rápidas en una fila: Hoy / Mañana / Elegir fecha, Hora, Categoría, Prioridad.
3. "Más opciones" expande la hoja a pantalla completa con: descripción, todo el día, repetir, avisos (1 día, 1 hora y 10 minutos antes, editables), modo alarma, tiempo estimado, subtareas, adjuntos y "Agregar también al Reloj".
4. Botón "Guardar tarea".

**Después de guardar:** la hoja se cierra y aparece un mensaje con las horas exactas de los avisos, por ejemplo: "Te aviso el viernes a la 1:00 p. m., 2:00 p. m. y 2:50 p. m." Así se ve que Faro lo tiene.

**Estados y errores:**
- Título vacío: el botón está desactivado y el campo dice "Escribe qué tienes que hacer".
- Hora que ya pasó: "Esa hora ya pasó. ¿La guardo para mañana a la misma hora?" con dos opciones.
- Modo alarma sin permiso de pantalla completa: aviso con el botón para activarlo.

**Movimiento:** la hoja sube con un resorte suave y se puede bajar arrastrando. Al expandirse a pantalla completa, crece desde su borde superior.

## 3. Detalle de tarea

**Para qué:** ver todo de una tarea y actuar sobre ella.

**Estructura:**
1. Título, categoría, prioridad y fecha.
2. "Así te voy a avisar": la lista de avisos con su hora exacta y su tipo (aviso normal, alarma, insistente). Si un aviso cae en horario silencioso, dice a qué hora se movió.
3. Subtareas con casillas ("2 de 3").
4. Adjuntos: link (abre el navegador), foto (abre en grande), dirección (botón "Abrir en Maps").
5. Repetición ("Cada lunes y miércoles") y notas.
6. Barra inferior fija: Hecho, Posponer, Reprogramar, y en el menú Editar, Duplicar y Cancelar tarea.

**Estados:** tarea hecha o cancelada (se puede Restaurar), tarea repetida (pregunta si el cambio es "solo esta" o "esta y las siguientes").

**Movimiento:** la ficha tocada crece hasta convertirse en la pantalla de detalle, y al volver se encoge a su lugar.

## 4. Semana

**Para qué:** planear y ver la carga de los próximos días.

**Estructura:**
1. Franja con los 7 días (lun a dom), cada uno con su número de tareas y una barra de carga según el tiempo estimado. El día con "Día muy lleno" se marca.
2. Debajo, las fichas del día elegido.
3. Deslizar la franja cambia de semana; "Hoy" vuelve a la semana actual.

**Estados:** semana vacía ("Semana libre. Toca un día para planear algo.").

## 5. Mes (calendario)

**Para qué:** ver fechas lejanas: pagos, citas, entregas.

**Estructura:** cuadrícula del mes con puntos de color por categoría en cada día (máximo 3 puntos y "+2"). Tocar un día muestra sus tareas en una hoja. Deslizar cambia de mes.

**Estados:** mes sin tareas; día de hoy resaltado con borde rojo.

## 6. Historial

**Para qué:** ver lo hecho y lo cancelado, y recuperar algo.

**Estructura:** selector "Hechas | Canceladas", agrupado por fecha ("Hoy", "Ayer", "Lunes 23 de noviembre"). Cada ficha tiene "Restaurar".

**Estados:** vacío ("Aquí vas a ver lo que completes.").

## 7. Buscar

**Para qué:** encontrar una tarea por texto y filtrar.

**Estructura:** campo de búsqueda con el teclado abierto; filtros en fichas: Categoría, Prioridad, Estado (pendiente, hecha, cancelada, vencida). Resultados como fichas, ordenados por fecha.

**Estados:** sin resultados ("No encontré tareas con "recibo". Prueba otra palabra o quita filtros.").

## 8. Ajustes

**Secciones:**
- **Asegura tus alarmas:** primera fila, con su estado ("Todo listo" o "2 pendientes").
- **Avisos:** avisos por defecto (1 día, 1 hora, 10 minutos), aviso insistente (cada 10 minutos, hasta 3 veces).
- **Resúmenes:** nocturno (9:00 p. m.), matutino (7:00 a. m., opcional) y semanal (domingo en la noche).
- **Horario silencioso:** de 10:00 p. m. a 6:00 a. m. Solo suenan las tareas en modo alarma.
- **Alarma:** sonido y vibración.
- **Apariencia:** tema Sistema, Claro u Oscuro.
- **Calendario:** sincronización con un calendario del celular.
- **Rutinas:** crear y editar plantillas.
- **Respaldo:** exportar e importar en JSON.

## 9. Asegura tus alarmas

**Para qué:** que Android (y en especial Xiaomi) no impida los avisos.

**Estructura:**
1. Panel LED con el resumen: "TODO LISTO" o "2 PENDIENTES".
2. Lista de chequeos con su estado real, leído del sistema: notificaciones, alarmas exactas, pantalla completa (Android 14 o superior), optimización de batería "Sin restricciones", y en Xiaomi: inicio automático, ahorro de batería de la app y bloquear Faro en recientes.
3. Cada chequeo pendiente trae pasos cortos según la marca y el botón "Abrir ajuste".
4. Botón "Probar un aviso": programa uno en 1 minuto para confirmar que llega.

## 10. Alarma sonando (pantalla completa)

**Para qué:** que una tarea importante no se pase, aunque el celular esté bloqueado.

**Estructura:** fondo negro con el resplandor rojo latiendo suave; hora y título en LED gigante; botones grandes "Hecho" y "Posponer 10 min". Sonido en bucle y vibración hasta que se toque algo. Se construye en Kotlin (Fase 3).

## 11. Primer uso

Tres pasos cortos, que se pueden saltar:
1. "Faro te avisa a tiempo." Qué hace la app en una frase.
2. Permisos de notificaciones y alarmas exactas, con el porqué de cada uno.
3. "Asegura tus alarmas en tu Xiaomi", con atajo a esa pantalla.

## 12. Rutinas

**Para qué:** crear varias tareas de una vez (ej. "Rutina de la mañana").

**Estructura:** lista de rutinas; cada rutina tiene nombre y tareas con hora relativa. "Usar rutina" pide la fecha y crea todas las tareas, mostrando cuántas se crearon.

## Notificaciones

- **Aviso:** "Cita EPS medicina general · a las 3:20 p. m. (en 10 min)", con los botones Hecho, Posponer 10 min y Reprogramar.
- **Resumen nocturno:** "Mañana tienes 4 tareas: Daily a las 10:00 a. m., Cita EPS a las 3:20 p. m. y 2 más."
- **Notificación fija (opcional):** "+ Nueva tarea" para crear sin abrir la app.
