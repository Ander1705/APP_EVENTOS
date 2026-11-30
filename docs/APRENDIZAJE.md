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

**Git hook (`commit-msg`)**: un script que git ejecuta antes de aceptar un commit. El nuestro rechaza mensajes con firmas o atribuciones. Vive en `.git/hooks/`, que no se sube al repositorio, así que hay que reinstalarlo si se clona el proyecto en otro lado.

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

## Errores y aprendizajes

- La plantilla de Expo 58 trae su propio repositorio git y un `LICENSE` con copyright de Expo. No se copiaron al proyecto: el repositorio se creó limpio y la licencia la decide el dueño del proyecto.
- `npx expo install eslint ... -- --dev` en Git Bash instaló las herramientas como dependencias normales y no como de desarrollo: el `--` no llegó a npm. En Windows la documentación de Expo indica escribirlo entre comillas (`"--" --dev`). Se corrigió con `npm install --save-dev` usando las mismas versiones. Lección: después de instalar, revisar en `package.json` que cada paquete quedó en la sección correcta.
- La primera compilación falló con `ninja: error: mkdir(...): No such file or directory`. Causa: Reanimated tiene código C++ en carpetas muy profundas y la ruta de compilación llegaba a unos 270 caracteres. Windows tenía activadas las rutas largas (`LongPathsEnabled = 1`), pero el `ninja` 1.10.2 que trae el CMake 3.22.1 del SDK no sabe usarlas. Solución: reemplazar `%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe` por la versión oficial 1.13.2 (verificada con su checksum). La versión vieja quedó guardada como `ninja-1.10.2-respaldo.exe`. Si Gradle instala otra versión de CMake, hay que repetir el cambio. Alternativa si vuelve a pasar: mover el proyecto a una ruta corta como `C:\dev\faro`.
- `.gitattributes` fija los finales de línea en LF. Sin él, git en Windows convierte los archivos a CRLF al sacarlos del repositorio y Prettier marca cada línea como error.
