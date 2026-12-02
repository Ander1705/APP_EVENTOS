# Pruebas en el celular

Lista de verificación manual. Lo nativo (notificaciones, alarmas, pantalla completa, gestos reales) no se puede probar en la versión web: se prueba aquí, en un celular real. Ninguna fase de recordatorios se da por terminada sin pasar esta lista.

Celular de pruebas: Redmi Note 13 Pro+ (modelo 23090RA98G), Android 16 (API 36), HyperOS 3.0, procesador arm64-v8a.

## Preparar el celular (una sola vez)

### 1. Activar las opciones de desarrollador

1. Ajustes > Acerca del teléfono.
2. Tocar 7 veces "Versión de HyperOS" (en Xiaomi no se llama "Número de compilación").
3. Aparece el mensaje "Ya eres desarrollador".

### 2. Activar la depuración USB

En Ajustes > Ajustes adicionales > Opciones de desarrollador, activar:

- **Depuración USB**: permite que la computadora hable con el celular.
- **Instalar vía USB**: permite instalar la app desde la computadora. Xiaomi pide haber iniciado sesión con una cuenta Mi y a veces tener SIM con datos activos.
- **Depuración USB (ajustes de seguridad)**: permite simular toques y cambiar permisos desde la computadora.

### 3. Conectar y autorizar

1. Conectar el celular con un cable USB de datos (algunos cables solo cargan).
2. En la notificación de USB del celular elegir "Transferencia de archivos".
3. Aceptar el aviso "¿Permitir depuración USB?" y marcar "Permitir siempre desde esta computadora".
4. En la computadora: `adb devices`. Debe aparecer una línea con el número de serie y la palabra `device`. Si dice `unauthorized`, falta aceptar el aviso del paso 3.

## Fase 0: app vacía

- [ ] `adb devices` muestra el celular como `device`.
- [ ] `npm run android` compila e instala Faro (la primera vez tarda varios minutos).
- [ ] La app abre y muestra "Faro" y "Proyecto base listo."
- [ ] Al cambiar el tema del celular entre claro y oscuro, los colores de la app cambian.
- [ ] Con la letra del sistema en tamaño máximo, el texto crece y no se corta.
- [ ] Al editar `src/app/index.tsx` y guardar, el cambio aparece en el celular sin recompilar.

## Fase 3.3: avisos con notificaciones

Para probar rápido, crear la tarea para dentro de 5 a 10 minutos y agregarle un aviso con "A una hora exacta" a 2 o 3 minutos.

- [ ] Al guardar la primera tarea, Android pregunta si Faro puede enviar notificaciones. Si se niega, en Hoy aparece "Faro no puede avisarte" y el botón "Activar" abre los ajustes de notificaciones de Faro.
- [ ] El aviso llega a la hora con el título de la tarea, un texto como "Hoy a las 3:00 p. m. · en 3 min" y los botones "Hecho", "Posponer 10 min" y "Reprogramar".
- [ ] "Hecho" con Faro cerrada desde recientes: la notificación se quita, la tarea aparece hecha al abrir Faro y no llegan más avisos de esa tarea.
- [ ] "Posponer 10 min": la notificación se quita y vuelve a llegar 10 minutos después.
- [ ] "Reprogramar": abre Faro en esa tarea con la hoja "Posponer" abierta.
- [ ] Tocar la notificación abre la tarea.
- [ ] Sin tocar nada: a la hora de la tarea llega "Es ahora" y después dos repeticiones cada 10 minutos ("Sigue pendiente").
- [ ] Tarea en modo alarma: a la hora llega un aviso del canal "Modo alarma" y, mientras está programada, se ve el ícono de alarma en la barra de estado. La pantalla completa llega en el paso 3.4.
- [ ] Completar o cancelar la tarea en la app antes del aviso: no llega nada.
- [ ] Cambiar la hora de la tarea: el aviso llega a la hora nueva y no a la vieja.
- [ ] Puntualidad: con la pantalla apagada más de 10 minutos, anotar con cuántos segundos de retraso llega cada aviso. Si en este Xiaomi llegan con más de un minuto de retraso, los avisos normales pasan a usar `setAlarmClock` (como el modo alarma).
- [ ] Reinicio: con un aviso pendiente, reiniciar el celular y no abrir Faro. El aviso llega.

## Fase 3.4: modo alarma

Crear una tarea en modo alarma para dentro de 3 a 5 minutos.

- [ ] Si en el detalle aparece "Android necesita un permiso", tocar "Permitir", activar "Notificaciones de pantalla completa" y volver. El texto desaparece.
- [ ] Celular bloqueado y con la pantalla apagada: a la hora, la pantalla se enciende sola y aparece la alarma encima del bloqueo, con la hora en LED rojo, el nombre de la tarea y los botones "Hecho" y "Posponer 10 min".
- [ ] Suena el tono de alarma del celular sin parar y vibra en ciclos, también con el celular en modo vibración.
- [ ] "Hecho": la alarma se calla y se cierra. Al abrir Faro, la tarea aparece hecha.
- [ ] "Posponer 10 min": la alarma se calla y vuelve a sonar 10 minutos después, aunque Faro siga cerrada.
- [ ] Usando el celular (por ejemplo, en otra app): aparece un aviso arriba con los mismos botones y el tono suena hasta tocar uno.
- [ ] Sin tocar nada: a los 10 minutos se calla sola y queda una notificación "Alarma perdida".
- [ ] El botón Atrás no cierra la alarma.
- [ ] Con "Quitar animaciones" activado en Accesibilidad, el brillo rojo queda quieto.
- [ ] Con la letra del sistema en tamaño máximo, la hora y los botones se ven completos.
- [ ] Reinicio: programar una alarma, reiniciar el celular sin abrir Faro. La alarma suena a su hora. (En Xiaomi puede requerir activar "Inicio automático" para Faro; eso lo guía el paso 3.6.)
- [ ] Mientras hay una alarma programada, se ve el ícono de alarma en la barra de estado.

## Fase 4 y 5: rutinas, adjuntos e integraciones

Rutinas:
- [ ] Ajustes > Rutinas > "Crear rutina": cambiar el nombre, agregar tres tareas (una sin hora) y volver con el botón Atrás del celular. El nombre nuevo queda guardado.
- [ ] "Usar rutina" > Mañana > "Crear 3 tareas": aparecen mañana con sus horas y los avisos por defecto.
- [ ] Con Hoy vacío, aparece "Usar una rutina" debajo de "Planear algo".

Adjuntos (en el detalle de una tarea):
- [ ] "+ Link" con `pagina.com`: se guarda como `https://pagina.com` y "Abrir link" abre el navegador.
- [ ] "+ Dirección": "Abrir en Maps" abre Google Maps con la dirección.
- [ ] "+ Foto": se abre el selector de fotos sin pedir permiso. La miniatura aparece y al tocarla se ve en grande; el botón Atrás cierra el visor.
- [ ] Quitar la foto pide confirmación y la foto de la galería sigue ahí.
- [ ] Cerrar Faro (deslizarla de recientes) y volver: la foto sigue en la tarea.

Calendario:
- [ ] Ajustes > Calendario > activar: pide permiso de calendario, muestra los calendarios y marca uno.
- [ ] Crear una tarea para mañana a las 3:00 p. m.: aparece en Google Calendar de 3:00 a 3:30 p. m. (o con su tiempo estimado). Una de "todo el día" aparece como evento de todo el día en la fecha correcta.
- [ ] Cambiar el título o la hora: el evento se actualiza. Cancelarla: el evento desaparece.
- [ ] Revisar que el evento no traiga una notificación propia de Google Calendar (si la trae, avisar: se duplicaría con los avisos de Faro).
- [ ] Apagar la opción: pide confirmación y borra los eventos creados.

Reloj:
- [ ] Tarea de hoy con hora: "Agregar también al Reloj" crea la alarma en la app Reloj con el nombre de la tarea y muestra el mensaje de que no se borra sola.
- [ ] Tarea de pasado mañana: el botón está desactivado y explica por qué.

Notificación fija:
- [ ] Ajustes > Acceso rápido > activar: aparece una notificación silenciosa "Anota una tarea".
- [ ] Tocarla o tocar "+ Nueva tarea" abre Faro con la hoja "Nueva tarea" abierta.
- [ ] Deslizarla para quitarla y volver a abrir Faro: aparece otra vez. Apagarla en Ajustes: desaparece.

Widget "Lo que sigue":
- [ ] Agregarlo desde Widgets > Faro. Con tareas hoy muestra la siguiente arriba y las demás debajo; sin tareas, "Hoy está libre" y la primera de mañana.
- [ ] Tocar la tarea principal o una fila abre su detalle; tocar el resto del widget abre Faro; "+" abre "Nueva tarea".
- [ ] Completar una tarea en Faro: el widget se actualiza. Pasada la medianoche, cambia de día sin abrir Faro.

Ícono e inicio:
- [ ] El ícono es el faro de puntos en círculo o cuadrado según el lanzador; con íconos temáticos activados se ve en un solo color.
- [ ] Al abrir Faro en frío se ve el faro y abajo "Hecho por Anderson" (Android 12 o superior), oscuro o claro según el modo del celular.

Marcas (otros celulares):
- [ ] En un Samsung, Huawei, Oppo/Realme/OnePlus o Vivo, Asegura tus alarmas muestra "En tu <marca>" con sus pasos, y "Abrir ajuste" abre la pantalla correcta o, si no existe, la información de Faro.

Barra de pestañas:
- [ ] Con la hoja "Nueva tarea" abierta en Hoy, se ven "Cancelar" y "Guardar tarea" y no aparece la barra de pestañas. Al cerrar la hoja, la barra vuelve.

## Recordatorios y alarmas (se detalla en la Fase 3)

Cada escenario se prueba con una tarea con aviso a 2 o 3 minutos.

| Escenario | Cómo provocarlo | Qué debe pasar |
| --- | --- | --- |
| App cerrada a la fuerza | `adb shell am force-stop com.ander1705.faro` | Desde Android 15 el sistema borra los avisos de la app hasta que se vuelva a abrir (regla de Android, no de Faro). Al abrir Faro, los avisos se reprograman y suenan |
| App cerrada desde recientes | Deslizarla fuera de la lista de apps recientes | El aviso suena igual |
| Celular reiniciado sin desbloquear | Con No molestar apagado, crear una tarea en modo alarma para dentro de 4 minutos, reiniciar SIN forzar la detención antes y NO desbloquear | La alarma suena a su hora aunque el celular siga bloqueado desde el reinicio. Los avisos normales llegan después del primer desbloqueo (así funciona Android). Si la hora cae mientras el celular está reiniciando, aparece "Alarma perdida" |
| Reposo profundo (Doze) | `adb shell dumpsys battery unplug` y luego `adb shell dumpsys deviceidle force-idle` (al terminar: `adb shell dumpsys deviceidle unforce` y `adb shell dumpsys battery reset`) | El aviso suena a la hora exacta |
| Ahorro de batería | Activarlo en Ajustes | El aviso suena |
| No molestar | Activarlo | Los avisos normales respetan No molestar. El modo alarma suena solo si No molestar permite las alarmas (Ajustes > No molestar > Excepciones > Alarmas), igual que el despertador del celular |
| Cambio de hora manual | Ajustes > Fecha y hora, adelantar la hora | Los avisos se recalculan con la hora nueva |
| Celular bloqueado | Bloquear antes de que suene una tarea en modo alarma | Pantalla completa con sonido, vibración y botones "Hecho" y "Posponer" |
| Tarea cancelada o hecha | Cancelar o completar antes del aviso | No suena nada |
