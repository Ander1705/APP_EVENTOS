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

## Recordatorios y alarmas (se detalla en la Fase 3)

Cada escenario se prueba con una tarea con aviso a 2 o 3 minutos.

| Escenario | Cómo provocarlo | Qué debe pasar |
| --- | --- | --- |
| App cerrada a la fuerza | `adb shell am force-stop com.ander1705.faro` | Desde Android 15 el sistema borra los avisos de la app hasta que se vuelva a abrir (regla de Android, no de Faro). Al abrir Faro, los avisos se reprograman y suenan |
| App cerrada desde recientes | Deslizarla fuera de la lista de apps recientes | El aviso suena igual |
| Celular reiniciado | Reiniciar con avisos pendientes | Los avisos se reprograman solos y suenan |
| Reposo profundo (Doze) | `adb shell dumpsys battery unplug` y luego `adb shell dumpsys deviceidle force-idle` (al terminar: `adb shell dumpsys deviceidle unforce` y `adb shell dumpsys battery reset`) | El aviso suena a la hora exacta |
| Ahorro de batería | Activarlo en Ajustes | El aviso suena |
| No molestar | Activarlo | Los avisos normales respetan No molestar; el modo alarma suena |
| Cambio de hora manual | Ajustes > Fecha y hora, adelantar la hora | Los avisos se recalculan con la hora nueva |
| Celular bloqueado | Bloquear antes de que suene una tarea en modo alarma | Pantalla completa con sonido, vibración y botones "Hecho" y "Posponer" |
| Tarea cancelada o hecha | Cancelar o completar antes del aviso | No suena nada |
