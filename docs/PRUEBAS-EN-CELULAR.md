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

## Recordatorios y alarmas (se detalla en la Fase 3)

Cada escenario se prueba con una tarea con aviso a 2 o 3 minutos.

| Escenario | Cómo provocarlo | Qué debe pasar |
| --- | --- | --- |
| App cerrada a la fuerza | `adb shell am force-stop com.ander1705.faro` | El aviso suena igual |
| Celular reiniciado | Reiniciar con avisos pendientes | Los avisos se reprograman solos y suenan |
| Reposo profundo (Doze) | `adb shell dumpsys battery unplug` y luego `adb shell dumpsys deviceidle force-idle` (al terminar: `adb shell dumpsys deviceidle unforce` y `adb shell dumpsys battery reset`) | El aviso suena a la hora exacta |
| Ahorro de batería | Activarlo en Ajustes | El aviso suena |
| No molestar | Activarlo | Los avisos normales respetan No molestar; el modo alarma suena |
| Cambio de hora manual | Ajustes > Fecha y hora, adelantar la hora | Los avisos se recalculan con la hora nueva |
| Celular bloqueado | Bloquear antes de que suene una tarea en modo alarma | Pantalla completa con sonido, vibración y botones "Hecho" y "Posponer" |
| Tarea cancelada o hecha | Cancelar o completar antes del aviso | No suena nada |
