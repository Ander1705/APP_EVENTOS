# Aprendizaje

Bitácora del proyecto: conceptos nuevos, decisiones con su porqué y errores que cometimos. Se actualiza en cada fase.

## Entorno de desarrollo

Lo que se instaló en la Fase 0 y para qué sirve cada cosa.

| Pieza | Versión | Dónde quedó | Para qué |
| --- | --- | --- | --- |
| Node.js | 24.15 | `C:\Program Files\nodejs` | Ejecuta las herramientas de JavaScript (Expo, Metro, ESLint) |
| Git | 2.54 | `C:\Program Files\Git` | Control de versiones |
| JDK (Microsoft OpenJDK) | 17.0.21 | `%LOCALAPPDATA%\Programs\Java\jdk-17.0.21.1+2` | Compila la parte Android (Gradle y Kotlin corren sobre Java) |
| Android SDK, command-line tools | 15859902 | `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest` | Trae `sdkmanager`, que instala el resto del SDK |
| Android SDK, platform-tools | 37.0.3 | `%LOCALAPPDATA%\Android\Sdk\platform-tools` | Trae `adb`, que habla con el celular por USB |

Variables de entorno de usuario configuradas:

- `JAVA_HOME` = carpeta del JDK
- `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
- `PATH` += `JAVA_HOME\bin`, `platform-tools`, `cmdline-tools\latest\bin`

Las terminales que ya estaban abiertas no ven estos cambios: hay que cerrar y abrir VS Code.

Las plataformas y build-tools de Android que falten (por ejemplo la API 37) las descarga Gradle solo en la primera compilación, porque las licencias del SDK ya quedaron aceptadas (`sdkmanager --licenses`).

Por qué JDK 17 y no uno más nuevo: la documentación de React Native 0.88 dice "recomendamos JDK 17" y advierte que con versiones más altas puede haber problemas. Expo instala la misma versión en su guía de Windows.

Por qué no se instaló Android Studio: para compilar solo se necesita el SDK, y con las herramientas de línea de comandos todo queda automatizado y pesa mucho menos. Si más adelante queremos depurar el módulo Kotlin con un editor visual, se puede instalar Android Studio y apuntarlo a la misma carpeta del SDK.

## Glosario

**adb (Android Debug Bridge)**: programa de la computadora que se comunica con el celular por USB. Sirve para instalar la app, ver los logs (`adb logcat`) y simular situaciones como el reposo profundo (Doze).

**Android SDK**: conjunto de herramientas y librerías de Google para compilar apps Android. Cada versión de Android tiene su "plataforma" (API level, por ejemplo API 36 = Android 16).

**compileSdk / targetSdk / minSdk**: `compileSdk` es la versión de Android contra la que se compila (Expo 58 usa la 37). `targetSdk` le dice al sistema para qué versión se diseñó la app y activa sus reglas (Expo 58 usa la 36). `minSdk` es la versión más vieja donde se puede instalar.

**Development build**: una versión de la app compilada en modo desarrollo que incluye nuestro código nativo y se conecta al servidor Metro para recargar el JavaScript al instante. Reemplaza a Expo Go, que solo trae los módulos nativos de Expo y no puede cargar los nuestros (por ejemplo, el de alarmas). La da el paquete `expo-dev-client`.

**Expo Go**: app de la tienda para probar proyectos Expo sin compilar. No la usamos porque Faro necesita código nativo propio.

**Metro**: el empaquetador de JavaScript. Junta todo el código TypeScript en un paquete y se lo sirve a la app mientras desarrollamos (`npm start`).

**Expo Router**: navegación basada en archivos. Cada archivo dentro de `src/app/` es una pantalla, y los archivos `_layout.tsx` definen cómo se agrupan (pila, pestañas).

**Continuous Native Generation (CNG) y prebuild**: en Expo no se edita la carpeta `android/` a mano. Se genera con `npx expo prebuild` a partir de `app.json` y de los "config plugins". Por eso `android/` está en `.gitignore`: se puede borrar y regenerar cuando sea.

**Identificador del paquete (`android.package`)**: el nombre único de la app en Android, `com.ander1705.faro`. No se puede cambiar después de instalar en celulares: si cambia, Android la trata como otra app distinta y no se actualiza.

**JDK (Java Development Kit)**: el kit para compilar Java y Kotlin. Gradle, el sistema de compilación de Android, lo necesita.

**Gradle**: el sistema que compila la parte Android, descarga dependencias nativas y genera el APK.

**TypeScript en modo estricto**: `strict: true` obliga a manejar los valores que pueden ser `null` o `undefined`. Además activamos `noUncheckedIndexedAccess`, que trata `lista[0]` como "puede no existir". Eso evita errores típicos al trabajar con listas de avisos.

**ESLint y Prettier**: ESLint revisa errores y malas prácticas en el código. Prettier lo formatea siempre igual (comillas, espacios, saltos de línea). Integrados, `npm run lint` marca también el formato incorrecto.

**Tokens de diseño**: los valores básicos del diseño (colores, tamaños de letra, espacios, radios, duraciones de animación) guardados en un solo archivo, `src/ui/theme/tokens.ts`. Ningún componente escribe un color o un tamaño "a mano": todos leen el token. Así, cambiar un color se hace en un solo lugar y el modo claro y el oscuro son dos juegos del mismo token.

**Tema (claro y oscuro)**: el juego de tokens que se usa según el ajuste del celular. `ThemeProvider` decide cuál aplica y `useTheme()` lo entrega a cada componente.

**Vidrio borroso (BlurView y BlurTargetView)**: `BlurView` de `expo-blur` dibuja un panel que desenfoca lo que hay detrás. En Android solo funciona si el contenido de atrás está dentro de un `BlurTargetView` y se le pasa su referencia; con `blurMethod="dimezisBlurViewSdk31Plus"` usa la API eficiente de Android 12 o superior y en celulares más viejos queda como panel semitransparente. Como el desenfoque gasta batería, solo se usa en lo que flota sobre contenido que se mueve (hojas y barras). Las fichas usan vidrio "pintado": color translúcido y borde, que sobre un fondo liso se ve igual.

**Reanimated**: librería de animaciones que corre en el hilo de la interfaz, no en el de JavaScript, para que las animaciones no se traben aunque la app esté ocupada. Usa "valores compartidos" (`useSharedValue`) y funciones como `withSpring` (resorte) y `withTiming` (duración fija).

**Gesture Handler v3**: librería para gestos (arrastrar, deslizar). La versión 3 usa hooks como `usePanGesture` con `GestureDetector`; la API anterior quedó marcada como "Legacy".

**Háptica**: la vibración corta que confirma un toque. En Android se usa `performAndroidHapticsAsync`, que se siente como la del iPhone y no necesita el permiso de vibración.

**Material Symbols**: los íconos oficiales de Android. Se usan con `SymbolView` de `expo-symbols`.

**Reducir movimiento**: ajuste de accesibilidad del celular. Si está activo, Faro no hace escalas, deslizamientos ni parpadeos: solo cambios de color o fundidos.

**SQLite**: una base de datos completa guardada en un solo archivo dentro del celular. No necesita internet ni servidor.

**Tabla, fila y columna**: una tabla es como una hoja de cálculo (`tasks`); cada fila es una tarea y cada columna un dato (`title`, `date`).

**Migración**: un cambio numerado a la estructura de la base de datos (crear una tabla, agregar una columna). La base recuerda la última aplicada en `PRAGMA user_version` y al abrir la app corre solo las que faltan, sin perder datos.

**Clave foránea (FOREIGN KEY)**: una columna que apunta a la fila de otra tabla (`tasks.category_id` apunta a `categories.id`). SQLite solo las hace cumplir si se activa `PRAGMA foreign_keys = ON` al abrir la base.

**Transacción**: un grupo de cambios que se aplica completo o no se aplica. Si una migración falla a la mitad, se deshace entera.

**Canal de notificación**: en Android (8 en adelante), cada notificación pertenece a un canal con su importancia, sonido y vibración. El usuario puede silenciar cada canal por separado en los ajustes de la app. Faro tiene dos: "Avisos de tareas" y "Modo alarma". Una vez creado, la app ya no puede cambiar el sonido ni la vibración de un canal: para cambiarlos hay que crear uno con otro nombre interno.

**Programador de avisos (reconciliación)**: en vez de programar y cancelar avisos a mano en cada pantalla, Faro calcula lo que debería estar programado, lo compara con lo que está programado (tabla `scheduled_alarms`) y corrige solo la diferencia. Es la misma idea con la que React actualiza la pantalla.

**Tarea en segundo plano (headless)**: código JavaScript que Android ejecuta sin abrir la app. Faro la usa para atender "Hecho" y "Posponer" desde la notificación con la app cerrada. Debe definirse en el punto de entrada (`index.ts`), porque Android carga solo eso.

**Punto de entrada**: el primer archivo que carga la app (`"main"` en `package.json`). Antes era el de Expo Router; ahora es `index.ts`, que define la tarea en segundo plano y luego carga Expo Router.

**Idempotente**: que hacerlo dos veces da el mismo resultado que hacerlo una. Android puede entregar el mismo toque de un botón dos veces (a la tarea en segundo plano y a la app), así que "Hecho" y "Posponer" están hechos para tolerarlo.

**setExactAndAllowWhileIdle y setAlarmClock**: dos formas de pedirle a Android que despierte la app a una hora exacta. La primera es la normal para avisos; algunos fabricantes la retrasan unos minutos para ahorrar batería. La segunda es la del despertador: nunca se retrasa, pero muestra el ícono de alarma en la barra de estado. Faro usa la segunda solo para el modo alarma.

**Módulo nativo local**: código en Kotlin que vive dentro del proyecto (`modules/task-alarms`) y que JavaScript llama como si fuera una librería. Expo lo enlaza solo al compilar. Se usa cuando algo no existe en las librerías, como la pantalla de alarma.

**Activity**: una pantalla nativa de Android. La pantalla de alarma de Faro es una Activity propia hecha en Kotlin, no en React Native, para que aparezca al instante aunque la app esté cerrada.

**Intención de pantalla completa (full-screen intent)**: una notificación que, con el celular bloqueado, enciende la pantalla y abre una Activity encima del bloqueo, como una llamada entrante o un despertador. Si el usuario está usando el celular, Android muestra en cambio un aviso arriba. Desde Android 14 requiere un permiso que se comprueba con `canUseFullScreenIntent()`.

**FLAG_INSISTENT**: marca de una notificación que hace que su sonido se repita hasta que el usuario la toque o se cancele. Faro la usa para que la alarma suene sin parar sin necesitar un servicio en primer plano.

**BroadcastReceiver**: código nativo que Android despierta cuando pasa algo: llegó la hora de una alarma, se tocó un botón de la notificación o se encendió el celular.

**SharedPreferences**: almacenamiento pequeño de clave y valor del lado nativo. El módulo guarda ahí las alarmas programadas (para volver a ponerlas al reiniciar) y los toques de "Hecho" o "Posponer" hechos con la app cerrada, que Faro aplica después a la base de datos.

**Servicio en primer plano (foreground service)**: código nativo que Android deja correr aunque la app no esté a la vista, a cambio de mostrar una notificación fija mientras dura. Faro lo usa para reproducir el tono de alarma en bucle y vibrar mientras la alarma suena, como hacen las apps de reloj, porque el sonido de un canal de notificación lo puede apagar el sistema (pasó en HyperOS).

**zIndex**: orden de apilamiento. Entre dos elementos que se superponen, el de `zIndex` mayor queda encima y recibe los toques.

**Relleno de datos (backfill)**: parte de una migración que llena la tabla nueva con datos para lo que ya existía. En la migración 3, cada tarea pendiente recibe los avisos por defecto (1 día, 1 h y 10 min).

**Repositorio**: funciones como `createTask()` o `listTasksForDate()` que son la única puerta a la base de datos. Las pantallas nunca escriben SQL.

**UUID**: un identificador aleatorio tan largo que en la práctica nunca se repite (ej. `3f1c...`). Sirve para que dos celulares no generen el mismo id.

**Estado global (Zustand)**: un "almacén" de datos que comparten varias partes de la app. La pantalla Hoy lee de ahí las tareas del día; cuando guardas o completas una tarea, el almacén se actualiza y todo lo que lo usa se vuelve a dibujar solo.

**AlarmManager**: el servicio de Android que despierta a una app a una hora exacta. Tiene varios modos: `setExactAndAllowWhileIdle` (casi exacto, funciona incluso con ahorro de batería) y `setAlarmClock` (el del despertador: el sistema nunca lo retrasa y muestra el ícono de alarma).

**Permiso de alarmas exactas (`USE_EXACT_ALARM`)**: desde Android 12 una app necesita permiso para programar a la hora exacta. `USE_EXACT_ALARM` lo concede el sistema solo, sin preguntar, y el usuario no lo puede quitar; está pensado para apps de alarmas, calendarios y recordatorios. Google Play restringe quién lo usa, pero Faro no se publica ahí.

**Doze (reposo profundo)**: cuando el celular lleva rato quieto y con la pantalla apagada, Android pospone casi todo para ahorrar batería. Las alarmas exactas y las de despertador sí lo atraviesan.

**Forzar detención**: desde Android 15, si una app se "fuerza a detener", el sistema cancela todas sus alarmas hasta que el usuario la vuelve a abrir. En Xiaomi, cerrar la app desde recientes a veces equivale a forzarla; por eso existen el inicio automático y el candado en recientes.

**Pantalla completa (full-screen intent)**: la forma en que una alarma aparece encima de todo, incluso con el celular bloqueado. Desde Android 14 solo se permite a apps de alarmas y llamadas, y el usuario puede desactivarla.

**Horario silencioso**: franja de la noche (por defecto 10:00 p. m. a 6:00 a. m.) en la que no suena ningún aviso normal; los que caen ahí se mueven a las 6:00 a. m. La alarma del modo alarma sí suena.

**Aviso insistente**: si no marcas "Hecho" después del último aviso, Faro repite cada 10 minutos hasta 3 veces.

**Reconciliación (programador de avisos)**: Faro calcula qué avisos *deberían* estar programados y los compara con los que *están* programados en el sistema; agrega los que faltan y cancela los que sobran. Así una tarea hecha o cancelada nunca deja avisos vivos.

**Deslizar para completar (gesto con dos fases)**: mientras el dedo está abajo, la ficha sigue al dedo 1:1, sin resorte ni retraso. Al soltar, la física termina el movimiento: un resorte que arranca con la misma velocidad que traía el dedo. Se completa si se desliza más del 40 % del ancho o con un movimiento rápido; si no, vuelve a su sitio.

**Snackbar**: el mensaje corto que aparece abajo después de una acción ("Tarea hecha") con un botón para deshacerla. Desaparece solo a los 5 segundos.

**Animación de diseño (layout animation)**: cuando una ficha sale de la lista, las demás suben suavemente a ocupar su lugar en vez de saltar.

**AppState**: el aviso de React Native de que la app pasó a primer plano o a segundo plano. Hoy lo usa para recargar las tareas al volver a la app (por ejemplo, si cambió el día mientras estaba cerrada).

**Prueba automática (Jest)**: un programa pequeño que llama a nuestras funciones con datos conocidos y comprueba que el resultado es el esperado (`npm test`). En las pruebas de la base de datos se usa `sql.js`, que es SQLite real compilado para correr en el computador.

**Git hook (`commit-msg`)**: un script que git ejecuta antes de aceptar un commit. El nuestro rechaza mensajes con firmas o atribuciones. Vive en `.git/hooks/`, que no se sube al repositorio, así que hay que reinstalarlo si se clona el proyecto en otro lado.

**Rutina (plantilla)**: una lista guardada de tareas con su hora ("Gimnasio 6:00 a. m.", "Desayuno 7:30 a. m."). Al usarla, Faro crea tareas normales en el día que elijas. Las tareas creadas no quedan atadas a la rutina: si después cambias o borras la rutina, las tareas siguen iguales.

**Selector de fotos del sistema (Photo Picker)**: la pantalla de Android para elegir fotos. La app solo recibe la foto que el usuario elige, así que no necesita permiso para leer la galería.

**Carpeta de documentos y carpeta de caché**: cada app tiene carpetas privadas. La de caché la puede vaciar Android cuando falta espacio; la de documentos no. Por eso Faro copia cada foto adjunta a `documentos/adjuntos/`.

**Proveedor de calendario (CalendarContract)**: la base de datos de calendarios de Android. Las apps escriben ahí con permiso de calendario y Android sincroniza esos eventos con la cuenta de Google del celular. Regla de Android: los eventos de "todo el día" van en UTC y de medianoche a medianoche.

**Intent**: un mensaje con el que una app le pide algo a otra. "Agregar también al Reloj" usa el intent `SET_ALARM`, que le pide a la app Reloj crear una alarma con hora y nombre. Requiere el permiso `SET_ALARM`, que se concede solo al instalar.

**Notificación fija (sticky u ongoing)**: una notificación que no se borra al tocarla. Desde Android 14 el usuario igual puede deslizarla para quitarla; por eso Faro la vuelve a mostrar cada vez que se abre.

**Ajustar el estado durante el render**: en vez de un `useEffect` que reacciona a un cambio y vuelve a pintar, se compara el valor nuevo con el anterior guardado en el estado y se actualiza ahí mismo. React lo recomienda para "cuando cambia X, haz Y" dentro del mismo componente; Faro lo usa para abrir la hoja "Nueva tarea" desde la notificación fija.

**Widget de inicio (AppWidget y RemoteViews)**: un widget no es una pantalla de la app: lo dibuja el lanzador del celular con una descripción limitada (RemoteViews) que solo admite algunos tipos de vista. Faro le pasa al widget sus tareas en un archivo de preferencias y el widget se dibuja en Kotlin, sin JavaScript, así funciona con la app cerrada.

**Arranque directo (Direct Boot)**: después de reiniciar, Android cifra los datos de las apps hasta el primer desbloqueo. Las apps marcadas como "direct boot aware" pueden guardar datos en un almacenamiento aparte ("protegido por dispositivo") que sí se puede leer antes. Faro guarda ahí sus alarmas para que suenen aunque no hayas desbloqueado.

**Ícono adaptable**: desde Android 8 el ícono tiene capas (símbolo y fondo) y cada fabricante lo recorta con su forma (círculo, cuadrado redondeado). Desde Android 13 hay además una capa monocromática que el sistema pinta del color del tema.

**Imagen de marca de la pantalla de inicio (branding image)**: desde Android 12, la pantalla de inicio puede mostrar una imagen pequeña abajo. Faro la usa para la firma "Hecho por Anderson".

**Plugin de configuración (config plugin)**: un archivo que modifica la carpeta `android/` cada vez que se regenera con `npx expo prebuild`. Faro tiene uno propio (`plugins/with-splash-branding.js`) para la firma, porque expo-splash-screen no trae esa opción.

**Llave de firma (keystore)**: el archivo con el que se firma el APK. Android solo acepta actualizaciones firmadas con la misma llave; si se pierde, no se puede actualizar la app ya instalada.

**GitHub Actions y secretos**: GitHub puede ejecutar pasos automáticos (un "flujo de trabajo") en sus máquinas cada vez que subes cambios. Los secretos son valores cifrados (como la contraseña de la llave) que el flujo usa sin que aparezcan en el código ni en los registros.

**Hermes y bytecode**: Hermes es el motor que ejecuta el JavaScript de Faro en Android. Para el APK final, `hermesc` convierte el código en bytecode (código precompilado) para que la app abra más rápido.

## Decisiones

| Fecha | Decisión | Por qué | Alternativa descartada |
| --- | --- | --- | --- |
| 2026-11-29 | Nombre "Faro", paquete `com.ander1705.faro` | La idea de algo que avisa a tiempo y no se apaga | Tinto, Ritmo |
| 2026-11-29 | Expo SDK 58 (React Native 0.88) | Es el SDK estable más reciente | |
| 2026-11-29 | Pantallas en `src/app/` en vez de `app/` en la raíz | Es la convención actual de la plantilla de Expo y deja todo el código dentro de `src/` | `app/` en la raíz (funciona igual, pero obliga a configurar la ruta) |
| 2026-11-29 | Compilar en local (`expo run:android`) para el día a día | Vamos a recompilar Kotlin seguido; en local es más rápido y no depende de una cola en la nube | EAS Build (queda para evaluar en el APK final) |
| 2026-11-29 | Solo Android SDK por línea de comandos, sin Android Studio | Se puede automatizar y pesa menos | Android Studio (se puede agregar después) |
| 2026-11-29 | Revisión visual con `playwright-cli` | Ya estaba instalado y consume menos contexto que el servidor MCP | Playwright MCP |
| 2026-11-29 | Fechas de tareas en hora local (fecha `YYYY-MM-DD` + hora `HH:mm`), momentos de alarma en UTC | "El 5 de cada mes a las 8 am" debe seguir siendo a las 8 am aunque cambie la zona horaria; las alarmas sí necesitan un instante exacto | Todo en UTC (las repeticiones y los "todo el día" se corren de hora) |
| 2026-11-29 | La lógica de repeticiones pasa a la Fase 3 | Los avisos de una tarea repetida dependen de calcular sus próximas fechas | Dejarla en la Fase 4 |
| 2026-11-29 | Un solo programador nativo para todos los avisos (por confirmar en la Fase 3) | Un solo sistema con hora exacta es más fácil de verificar ("nunca suena una tarea cancelada") | expo-notifications para avisos normales y nativo solo para el modo alarma |
| 2026-11-29 | Jest se configura cuando aparezca la primera lógica pura | No hay nada que probar todavía | Configurarlo vacío desde la Fase 0 |
| 2026-11-30 | Dirección visual "Turnos tras cristal ahumado": oscuro primero, vidrio translúcido, LED rojo para lo que sigue | Elegida por el usuario tras tres tandas; pidió algo oscuro, con partes transparentes y mejores animaciones | Chiva pintada, letreros de plaza, tablero de salidas, Faro de noche y otras |
| 2026-11-30 | Letras: Geist (interfaz), Geist Mono (horas y códigos), Doto (solo el LED) | Geist es limpia y legible; Doto imita una matriz de puntos LED | Roboto de serie (genérico) |
| 2026-11-30 | Rojo LED reservado para lo que sigue, la acción principal y el modo alarma | Si todo es rojo, nada parece urgente | Rojo como color general |
| 2026-11-30 | Hoja inferior propia (Reanimated + Gesture Handler) en vez de la hoja nativa de Expo Router | La nativa no permite el vidrio borroso ni controlar la animación | `presentation: 'formSheet'`, `@expo/ui` ModalBottomSheet |
| 2026-11-30 | Revisión visual con el Chromium de Playwright | El computador no tiene Chrome ni Edge | Instalar Chrome |
| 2026-11-30 | La ficha muestra el número de turno del día ("03") y la categoría completa | Los códigos tipo "P-01" o "TRÁM" no se entendían y obligaban a recordar | Códigos abreviados, solo un punto de color |
| 2026-11-30 | Vibración solo en lo importante: acción principal, completar, cancelar y soltar la hoja | Vibrar en cada toque se vuelve ruido | Vibrar en todos los toques |
| 2026-11-30 | Base de datos con expo-sqlite directo, SQL escrito a mano y migraciones con `PRAGMA user_version` | Es la API oficial y estable del SDK 58; son pocas tablas; el SQL sirve después para el backend en Go con PostgreSQL | Drizzle ORM (su guía para Expo usa versiones preliminares y más configuración) |
| 2026-11-30 | Tema elegible por el usuario (Sistema, Claro u Oscuro) y guardado en la tabla `settings` | El usuario quiere los dos modos y cambiarlos a voluntad, no solo seguir al celular | Solo seguir el modo del sistema |
| 2026-11-30 | Avisos híbridos: expo-notifications para los avisos normales y módulo nativo en Kotlin solo para el modo alarma | La documentación confirma que expo-notifications programa a la hora exacta con el permiso de alarmas exactas y se reprograma solo al reiniciar; así hay mucho menos código nativo | Todo nativo con AlarmManager (más código y más riesgo) |
| 2026-11-30 | Permiso `USE_EXACT_ALARM` | Se concede solo y no se puede quitar; Faro es una app de recordatorios y no va por Google Play | `SCHEDULE_EXACT_ALARM` (el usuario puede negarlo) |
| 2026-11-30 | Horario silencioso mueve los avisos a su final; el modo alarma suena igual | Es lo que pide el diseño de Faro: de noche nada suena salvo lo marcado como alarma | Descartar los avisos que caen de noche |
| 2026-11-30 | "El 31 de cada mes" cae el último día en meses cortos | Es lo que la mayoría espera (pagar el 28 de febrero, no saltarse el mes) | Saltarse los meses sin día 31 |
| 2026-11-30 | Deslizar a la derecha completa y a la izquierda cancela, con "Deshacer" por 5 segundos | Es el gesto más rápido para lo que más se hace; el Deshacer evita miedo a equivocarse en vez de pedir confirmación | Pedir confirmación antes de completar o cancelar |
| 2026-11-30 | Snackbar con colores invertidos y encima del botón + | Debe resaltar sin tapar la acción principal | Snackbar del mismo color que el fondo |
| 2026-11-30 | Acciones de TalkBack "Marcar como hecha" y "Cancelar tarea" en cada ficha | Un lector de pantalla no puede deslizar; sin esto la función no sería accesible | Solo el gesto |
| 2026-11-30 | Selector de fecha y hora de `@expo/ui` (`@expo/ui/community/datetime-picker`) | Ya estaba instalado, usa los diálogos Material 3 de Android (Jetpack Compose) y no obliga a recompilar | `@react-native-community/datetimepicker` (dependencia nueva) |
| 2026-11-30 | El detalle de la tarea se guarda solo, sin botón "Guardar" | Así nunca se pierde un cambio y hay un paso menos | Modo edición con Guardar y Cancelar |
| 2026-11-30 | Categorías propias con 8 colores (4 nuevos con contraste verificado) | El usuario crea las suyas; cada color tiene versión clara y oscura de al menos 4.6:1 | Colores libres (sin control de contraste) |
| 2026-11-30 | Estado global con Zustand | Varias partes de la pantalla (y después varias pantallas) leen las mismas tareas; un almacén compartido evita pasar datos de componente en componente | Estado local de React en cada pantalla |
| 2026-11-30 | No mostrar "te aviso a las…" hasta la Fase 3 | Prometer un aviso que todavía no existe rompe la confianza, que es la promesa central de Faro | Mostrar la frase desde ya |
| 2026-11-30 | Teclado con `KeyboardAvoidingView` de React Native (`behavior="padding"`) | Es lo que recomienda primero la guía de Expo para Android edge-to-edge y no agrega dependencias | `react-native-keyboard-controller` (plan B si se queda corto); `useAnimatedKeyboard` está deprecado |
| 2026-11-30 | Versión web como aplicación de una sola página (`web.output: "single"`) | El renderizado en servidor no conoce el modo oscuro del sistema y dibujaba siempre el claro | `"server"` (para sitios web) |
| 2026-11-30 | Cada aviso se guarda como "minutos antes de la tarea" en la tabla `reminders` (una fila por aviso) | Si la tarea se mueve, los avisos se mueven con ella sin recalcular nada; "a una hora exacta" se convierte a minutos antes (8:20 para una cita a las 8:50 = 30 min) | Guardar la hora exacta de cada aviso (se desfasa al mover la tarea) |
| 2026-11-30 | Panel "Así te voy a avisar" con las horas exactas que calcula Faro | El usuario ve de antemano cuándo sonará cada aviso, y si alguno se movió por el horario silencioso; genera confianza | Mostrar solo "30 min antes" sin la hora real |
| 2026-11-30 | Al abrir la app se cancelan y se reprograman todos los avisos; en cada cambio de tarea solo se corrige la diferencia | Android 15 borra las alarmas si el usuario fuerza la detención de la app; rehacer todo al abrir es barato (pocas decenas de avisos) y no deja huecos | Confiar en que lo programado sigue en el sistema |
| 2026-11-30 | "Posponer 10 min" de la notificación pospone el aviso, no la tarea | Si el aviso es "1 día antes", mover la tarea 10 minutos no tendría sentido; el aviso vuelve en 10 minutos y la tarea sigue a su hora | Mover la tarea 10 minutos |
| 2026-11-30 | Lo pospuesto no se mueve por el horario silencioso | El usuario lo pidió explícitamente hace un momento: está despierto | Moverlo al final del horario silencioso |
| 2026-11-30 | Permiso de notificaciones al guardar la primera tarea con avisos, y aviso en Hoy si falta | Android recomienda pedirlo cuando el usuario entiende para qué es; si lo niega, la app explica qué pasa y cómo activarlo | Pedirlo apenas abre la app |
| 2026-11-30 | Pantalla de alarma nativa en Kotlin (Activity), no en React Native | Aparece al instante con la app cerrada y no depende de cargar JavaScript, que puede tardar segundos | Una pantalla de React Native abierta desde la notificación |
| 2026-11-30 | Sonido continuo con `FLAG_INSISTENT` en el canal de alarma, sin servicio en primer plano | Es lo más simple que cumple: el sonido se repite hasta tocar la alarma. Un servicio en primer plano exige un tipo de servicio y permisos extra en Android 14+ | Servicio en primer plano que reproduce el tono |
| 2026-11-30 | Los toques en la alarma con la app cerrada se guardan en una cola nativa y Faro los aplica al abrirse; "Posponer" reprograma la alarma de inmediato en el lado nativo | La alarma pospuesta suena aunque Faro nunca se abra; la base de datos se pone al día después | Abrir JavaScript en segundo plano en cada toque |
| 2026-11-30 | Botones grandes "Hecho" y "Posponer 10 min" en la pantalla de alarma (aprobado por el usuario) | Son más claros y accesibles que deslizar | Deslizar para apagar, como el reloj del celular |
| 2026-11-30 | Avisos por defecto 1 día, 1 h y 10 min, ya puestos en la captura rápida | Crear una tarea sigue siendo rápido y nadie se queda sin aviso por olvido; "Cambiar" los ajusta ahí mismo | Preguntar los avisos en cada tarea |
| 2026-12-01 | Rutinas en sus propias tablas (`templates` y `template_items`); usarlas crea tareas normales | Las tareas creadas se pueden editar, completar o borrar como cualquier otra sin afectar la rutina | Tareas "hijas" atadas a la rutina |
| 2026-12-01 | Fotos solo desde la galería con el selector del sistema; cámara y micrófono bloqueados en el manifiesto | No pide ningún permiso. Tomar la foto con la cámara exige pedir permiso y manejar el "no" | Agregar también la cámara |
| 2026-12-01 | Los links adjuntos solo pueden ser `http` o `https` | Un respaldo importado no puede colar esquemas peligrosos (`javascript:`, `intent:`) que se abrirían al tocar | Aceptar cualquier texto |
| 2026-12-01 | Direcciones con la URL universal de Google Maps | Abre la app de Maps si está instalada y el navegador si no | El esquema `geo:` (depende de la app de mapas) |
| 2026-12-01 | Calendario con expo-calendar sobre el calendario del celular, de la app hacia el calendario | Sin inicio de sesión ni servidor; Android lo sube solo a Google Calendar | API de Google Calendar con inicio de sesión (más permisos, llaves y código) |
| 2026-12-01 | Eventos solo para tareas de hoy en adelante; se borran al cancelar o eliminar la tarea; al apagar la opción se borran todos | No llena el calendario con el pasado y no deja eventos huérfanos | Copiar también las tareas viejas |
| 2026-12-01 | "Agregar también al Reloj" solo dentro de las 24 horas antes de la tarea | El Reloj guarda la hora pero no la fecha: antes de eso sonaría el día equivocado | Permitirlo siempre |
| 2026-12-01 | Notificación fija en un canal de importancia baja, apagada por defecto | No suena ni vibra; es un atajo, no un aviso | Activarla para todos |
| 2026-12-02 | No hacer respaldo ni selector de sonido de alarma | El usuario prefiere el tono del celular y no lo necesita por ahora | Exportar e importar en JSON |
| 2026-12-02 | Versión global: guías de Asegura tus alarmas para cada marca y zona horaria del celular | Faro debe funcionar bien en cualquier Android; la zona fija en Bogotá corría "Hoy" y los avisos en otros países | Solo Xiaomi y zona fija |
| 2026-12-02 | La alarma del Reloj no se borra sola; el usuario la quita a mano | Android no deja borrarla y el Reloj de Xiaomi ignora la orden de apagarla por nombre (probado en el celular) | Aviso con botón "Abrir Reloj" |
| 2026-12-02 | Widget "Lo que sigue" nativo en Kotlin, translúcido, con letra Geist | Se dibuja al instante con la app cerrada y sin librerías nuevas; Android no permite desenfoque detrás de un widget, así que es un vidrio oscuro al 75-80 % | Librería react-native-android-widget (arranca JavaScript para dibujar) |
| 2026-12-02 | Alarmas guardadas en almacenamiento de arranque directo | Así suenan aunque el celular se reinicie de noche y nadie lo desbloquee | Esperar al primer desbloqueo |
| 2026-12-02 | Ícono "Faro de puntos" y pantalla de inicio oscura o clara según el celular, con la firma "Hecho por Anderson" | Elegido por el usuario entre nueve opciones; conecta con el panel LED de Hoy | Señal, F de LED, Faro sólido, Chulo de luz y otras |
| 2026-12-02 | APK de producción compilado en GitHub Actions y firmado con llave propia (secretos del repositorio; plugin `with-release-signing`) | En este Windows el Control inteligente de aplicaciones bloquea hermesc; GitHub compila gratis en Linux, en cada push, y publica Releases con una etiqueta. Si falta la llave, la compilación falla en vez de firmar con la llave de pruebas | Apagar el control de Windows; EAS Build |
| 2026-12-02 | APK único para ARM de 64 y 32 bits y x86_64, sin reducción de código (minify) | Un solo archivo sirve para cualquier celular Android; sin minify el APK final ejecuta el mismo código que se probó (con minify se cerraba al abrir) | Un APK por arquitectura; minify con reglas de excepción |
| 2026-12-02 | Firma "Hecho por Anderson Montaña" en la pantalla de inicio y en Ajustes | Pedido del dueño del proyecto | Sin firma |

## Errores y aprendizajes

- La plantilla de Expo 58 trae su propio repositorio git y un `LICENSE` con copyright de Expo. No se copiaron al proyecto: el repositorio se creó limpio y la licencia la decide el dueño del proyecto.
- `npx expo install eslint ... -- --dev` en Git Bash instaló las herramientas como dependencias normales y no como de desarrollo: el `--` no llegó a npm. En Windows la documentación de Expo indica escribirlo entre comillas (`"--" --dev`). Se corrigió con `npm install --save-dev` usando las mismas versiones. Lección: después de instalar, revisar en `package.json` que cada paquete quedó en la sección correcta. Volvió a pasar en PowerShell con `"--" --save-dev`; la forma confiable es instalar las dependencias de desarrollo con `npm install --save-dev paquete@version`, usando la versión que indica Expo.
- La primera compilación falló con `ninja: error: mkdir(...): No such file or directory`. Causa: Reanimated tiene código C++ en carpetas muy profundas y la ruta de compilación llegaba a unos 270 caracteres. Windows tenía activadas las rutas largas (`LongPathsEnabled = 1`), pero el `ninja` 1.10.2 que trae el CMake 3.22.1 del SDK no sabe usarlas. Solución: reemplazar `%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe` por la versión oficial 1.13.2 (verificada con su checksum). La versión vieja quedó guardada como `ninja-1.10.2-respaldo.exe`. Si Gradle instala otra versión de CMake, hay que repetir el cambio. Alternativa si vuelve a pasar: mover el proyecto a una ruta corta como `C:\dev\faro`.
- En el celular la pantalla no se desplazaba, aunque en la web sí. Causa: el `ScrollView` tenía `contentContainerStyle` con `flex: 1`, que fija la altura del contenido al alto de la pantalla; en Android eso impide desplazarse. Se usa `flexGrow: 1`, que deja crecer el contenido. Lección: lo que funciona en la web no está probado en el celular.
- "No vibra" no era un error: el celular tenía desactivada la opción del sistema "Respuesta háptica", y Android no deja vibrar al tocar si el usuario la apagó. Las alarmas usarán otro mecanismo que no depende de esa opción.
- En la hoja inferior no se podía escribir: el campo tenía `value=""` fijo y nadie actualizaba el valor (faltaba `onChangeText`). En React eso es un campo "controlado": cada letra se borra al instante porque el valor vuelve a ser vacío. Ahora `onChangeText` es obligatorio en `TextField`, y TypeScript no deja repetir el error.
- En Git Bash, las rutas del celular como `/sdcard/...` se convierten solas en rutas de Windows y los comandos de `adb` fallan sin avisar. Se evita con `MSYS_NO_PATHCONV=1` antes del comando.
- En el cálculo de avisos, un valor esperado de una prueba estaba mal calculado (se olvidó que el aviso insistente viene activado por defecto). La prueba falló, se revisó la regla y se encontró además un fallo de diseño: con solo "1 día antes", la insistencia molestaba el día anterior. La regla quedó así: la insistencia empieza a la hora de la tarea. Lección: una prueba que falla no siempre es un error del código; a veces revela un error en la regla. Por eso nunca se cambia una prueba solo para que pase.
- En el detalle, la barra fija de abajo ("Hecho" / "Posponer") tenía `zIndex: 2` y tapaba los botones de las hojas inferiores. No se notaba porque las hojas anteriores eran bajitas; apareció con la hoja "Agregar aviso". Ahora la barra se esconde mientras hay una hoja abierta. Lección: un `zIndex` alto "por si acaso" termina tapando cosas que llegan después.
- Al meter una transacción dentro de `createTask`, `duplicateTask` dejó de ser atómico (SQLite no permite una transacción dentro de otra, así que se quitó la de afuera). Si algo fallaba a mitad de la copia, quedaba una tarea duplicada a medias. Se separó una función interna sin transacción y cada operación pública abre la suya. Lección: "atómico" significa todo o nada; hay que pensar quién abre la transacción.
- El cálculo de avisos de la 3.1 tenía dos errores que las pruebas no veían, porque todas usaban un "ahora" anterior a los avisos: la insistencia desaparecía al recalcular después del último aviso, y un aviso movido por el horario silencioso se perdía si se recalculaba después de su hora original. Se encontraron al diseñar el programador, que recalcula cada vez que se abre la app. Lección: probar también con "ahora" en medio de la secuencia, no solo antes.
- La lista de pruebas decía que con la app cerrada a la fuerza el aviso suena igual. Desde Android 15 no es así: forzar la detención borra las alarmas hasta que la app se vuelva a abrir. Se corrigió la lista y Faro reprograma todo al abrir.
- Algunas tildes quedaron dañadas en el código ("despu?s", "forÃ¡nea") y otras escritas como códigos (`é` en vez de "é"). Causa (encontrada después): en Windows PowerShell 5.1, `Get-Content` lee los archivos con la codificación vieja de Windows y no con UTF-8; la herramienta que editaba veía "Ã±" en vez de "ñ" y escribía lo que veía. Se soluciona leyendo con `Get-Content -Encoding UTF8 -Raw`. Las pruebas pasaban porque los daños estaban en nombres de pruebas y comentarios, y porque `'é'` y `'é'` son el mismo texto para JavaScript. Se repararon con un script y ahora se revisa en cada paso que no queden. Lección: que las pruebas pasen no garantiza que el código se pueda leer; también hay que mirarlo.
- En la primera prueba del modo alarma solo hubo una vibración corta y un aviso. No era un error del código sino del alcance: en el paso 3.3 el modo alarma todavía era una notificación normal. La alarma que suena sin parar y ocupa la pantalla es el paso 3.4. Lección: decirle al usuario de antemano qué parte de una función ya está y cuál falta, para que la prueba mida lo correcto.
- La herramienta oficial `create-expo-module --local` se quedó colgada en Windows al generar los archivos. El esqueleto de un módulo local son pocos archivos (`expo-module.config.json` y `android/build.gradle`), así que se escribieron a mano copiando el formato de un módulo oficial del SDK 58 (expo-intent-launcher).
- "Las tareas desaparecen": el usuario editaba una tarea de mañana y, al terminar, tocaba el botón grande "Hecho" del detalle creyendo que significaba "terminé de editar" (el detalle se guarda solo y no tiene botón Guardar). Eso completaba la tarea y, como era de otro día, desaparecía de Hoy sin dejar rastro. Se encontró con los registros del celular (`adb logcat`: un toque abajo a la izquierda en el segundo exacto en que la tarea pasó a "hecha"). Arreglo: el botón dice "Completar" y "Hechas hoy" muestra todo lo completado hoy, de cualquier fecha, para poder restaurarlo. Lección: una palabra puede tener dos significados ("Hecho" = "listo" o "completado"); si una acción importante no deja rastro visible, el usuario cree que la app perdió sus datos.
- `.gitattributes` fija los finales de línea en LF. Sin él, git en Windows convierte los archivos a CRLF al sacarlos del repositorio y Prettier marca cada línea como error.
- La barra de pestañas (paso 4.1b) se dibujaba encima de las hojas inferiores de Hoy y Mes y tapaba sus botones de abajo ("Cancelar" y "Guardar tarea"). Se vio en una captura de la web al probar la notificación fija. Arreglo: un contador de hojas abiertas; mientras haya una, la barra se oculta (sin desmontarse, porque las pestañas deben seguir registradas). Es el mismo tipo de error que el de la barra fija del detalle. Lección: cuando se agrega algo que flota sobre todas las pantallas, hay que revisar las hojas de cada pantalla.
- En el SDK 58, expo-calendar cambió a una API con objetos (`getCalendars()`, `calendar.createEvent()`, `event.update()`). Las funciones clásicas (`getCalendarsAsync`, `createEventAsync`) siguen apareciendo en los tipos, pero fallan al ejecutarse. Se detectó leyendo los tipos de la versión instalada antes de escribir código. Lección: la documentación general puede estar un paso atrás; la fuente final es el paquete instalado.
- Al regenerar `android/` mientras Gradle seguía abierto, la regeneración falló a mitad y dejó en caché un nombre de paquete equivocado (`com.faro`); la siguiente compilación no encontraba `com.faro.BuildConfig`. Se arregló borrando la caché de autolinking (`android/build/generated/autolinking` y `android/app/build/generated/autolinking`). Lección: antes de `npx expo prebuild`, cerrar Gradle (`./gradlew --stop`).
- El plugin de la firma no aparecía en el tema de inicio: expo-splash-screen reescribía ese tema después. Los plugins de Expo que modifican el mismo archivo se ejecutan en orden inverso, así que el nuestro va antes de expo-splash-screen en `app.json`.
- En la prueba de No molestar el modo alarma no sonó. No era un error: el No molestar del celular estaba configurado para bloquear también las alarmas (solo dejaba pasar música y video), y así tampoco suena el despertador del sistema. Faro usa el canal de alarma igual que el Reloj, así que respeta esa configuración.
- En la prueba de reinicio se forzó la detención de Faro justo antes de reiniciar. Forzar la detención borra las alarmas de la app (regla de Android 15+) y además no es parte de esa prueba. Los registros del celular mostraron que Faro reprogramó sus alarmas 29 segundos después de encender, antes del desbloqueo. La prueba se repite con el APK final sin forzar la detención.
- La primera compilación del APK de producción falló: el Control inteligente de aplicaciones de Windows 11 bloqueó `hermesc.exe` (no tiene firma digital). No había pasado antes porque las versiones de prueba cargan el código desde Metro y no usan hermesc. Se movió la compilación de producción a GitHub Actions (Linux).
- La primera compilación en GitHub Actions falló en las pruebas: los servidores de GitHub están en UTC y 7 pruebas esperan horas de Bogotá. Fijar la zona en un `setupFiles` de Jest no servía, porque Jest le da a cada archivo de pruebas su propia copia de las variables de entorno. Se movió a `globalSetup` (`jest.global-setup.js`), que corre en el proceso principal antes de crear los demás. Se comprobó corriendo las pruebas con `TZ=UTC` y `TZ=Asia/Tokyo`. Lección: para probar "en otra zona" hay que verificar que la prueba falle sin el arreglo; la primera comprobación pasó por casualidad.
- El primer APK de producción se cerraba al abrirlo. El registro del celular (`adb logcat -b crash`) mostró la causa: R8, la herramienta que reduce el código del APK final, borró el constructor de `WorkDatabase_Impl`, que WorkManager (la tarea diaria en segundo plano) busca por reflexión al arrancar. Las versiones de prueba nunca pasan por R8, por eso no había salido. Se apagó la reducción (`android.enableMinifyInReleaseBuilds=false`, desde el plugin `with-release-signing`). Lección: el APK final hay que probarlo en el celular antes de publicarlo, porque se compila distinto.
