# Instalar Faro

Faro se distribuye como un archivo APK, sin Google Play. Funciona en Android 7.0 o superior, de cualquier marca.

## Instalar por primera vez

1. Pasa el archivo `Faro-<versión>.apk` al celular: por Google Drive, WhatsApp, correo o cable USB.
2. Ábrelo desde la app Archivos o desde la notificación de descarga.
3. Android pide permitir "Instalar apps desconocidas" para la app desde la que lo abriste (Archivos, Chrome, Drive, WhatsApp). Actívalo y vuelve.
4. Toca **Instalar**. Si Play Protect dice que no reconoce la app, toca **Más detalles** y luego **Instalar de todas formas**.
5. Abre Faro, crea una tarea y acepta las notificaciones.
6. Entra a **Ajustes > Asegura tus alarmas** y completa lo que esté pendiente: batería sin restricciones, pantalla completa, volumen de alarma y los pasos propios de tu marca (Xiaomi, Samsung, Huawei, Oppo, Vivo y otras).

Si en tu celular quieres que las alarmas suenen con No molestar activado, permite las alarmas en las excepciones de No molestar del sistema. Faro respeta esa configuración igual que el despertador del celular.

## Si tenías una versión de pruebas

Las versiones de pruebas están firmadas con otra llave, y Android no deja instalar encima una app con firma distinta. Desinstala primero la versión de pruebas. Las tareas de esa versión se borran.

## Actualizar

En el celular: abre el APK nuevo y toca **Actualizar**. Las tareas, los ajustes y los avisos se conservan.

Si Android dice que la app "no se instaló porque el paquete entra en conflicto", el APK está firmado con otra llave. Solo se puede actualizar con la misma llave (ver abajo).

## Compilar el APK (dueño del proyecto)

El APK de producción lo compila GitHub Actions (`.github/workflows/apk.yml`) en una máquina Linux de GitHub. En este computador no se puede compilar en local: el Control inteligente de aplicaciones de Windows 11 bloquea `hermesc.exe`, el compilador que prepara el código JavaScript del APK, porque no tiene firma digital.

### Configurar una sola vez: los secretos del repositorio

En GitHub: repositorio > **Settings > Secrets and variables > Actions > New repository secret**. Crea estos dos:

| Nombre | Valor |
| --- | --- |
| `FARO_KEYSTORE_BASE64` | Todo el contenido del archivo `faro-release.jks.base64.txt` (la llave convertida a texto) |
| `FARO_KEYSTORE_PASSWORD` | La contraseña de la llave |

GitHub los guarda cifrados: no se ven en el código ni en los registros de la compilación.

### Sacar una versión nueva

1. Sube la versión en `app.json`: `version` (lo que ve el usuario, por ejemplo `1.0.1`) y `android.versionCode` (un número entero que siempre aumenta: 1, 2, 3...). Android rechaza una actualización con un `versionCode` igual o menor.
2. Haz commit y `git push`. En la pestaña **Actions** aparece "APK de producción"; tarda unos 20 minutos. Al terminar, el archivo `Faro-<versión>.apk` queda para descargar en la sección **Artifacts** de esa ejecución durante 30 días.
3. Para publicarlo como descarga permanente, crea una etiqueta y súbela:

```
git tag v1.0.1
git push origin v1.0.1
```

El flujo crea una **Release** en GitHub con el APK adjunto. Como el repositorio es público, cualquiera con el enlace puede descargarlo.

Si falta el secreto de la llave, la compilación se detiene con un mensaje claro: nunca sale un APK firmado con la llave de pruebas.

### Compilar en local (otro computador)

Si algún día compilas en un computador sin ese bloqueo: crea `~/.gradle/gradle.properties` con las líneas `FARO_UPLOAD_STORE_FILE`, `FARO_UPLOAD_KEY_ALIAS` (`faro`), `FARO_UPLOAD_STORE_PASSWORD` y `FARO_UPLOAD_KEY_PASSWORD`, y luego ejecuta `npx expo prebuild --platform android` y `cd android && ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64`.

## Publicar una versión para descargar

El APK no se guarda dentro del código del repositorio: pesa decenas de MB y quedaría para siempre en el historial de git. Se publica como **Release** de GitHub, que aparece en la página del repositorio con un enlace de descarga permanente: `https://github.com/Ander1705/APP_EVENTOS/releases/latest`.

Para publicar la versión que está en `app.json`:

```
git tag v1.0.0
git push origin v1.0.0
```

El número de la etiqueta debe coincidir con `version` de `app.json`.

## La llave de firma

El archivo `faro-release.jks` es la identidad de Faro. Android solo acepta una actualización si viene firmada con la misma llave que la versión instalada.

- Si se pierde la llave, no hay forma de actualizar Faro en los celulares donde ya está instalada: tocaría desinstalar (y perder las tareas) e instalar una app nueva.
- Guárdala en al menos dos lugares además del computador (por ejemplo, una USB y una nube personal) y la contraseña en un gestor de contraseñas.
- Nunca la subas al repositorio. La carpeta `android/` y el archivo `gradle.properties` personal no están en git.
- Los secretos de GitHub no sirven de respaldo: se pueden escribir pero nunca volver a leer. Si se pierde la copia local, la llave se pierde.

## Por qué GitHub Actions

| | GitHub Actions (el que usamos) | Local en Windows | EAS Build (nube de Expo) |
| --- | --- | --- | --- |
| Costo | Gratis en repositorios públicos | Gratis | Plan gratis con cupo mensual y cola |
| Cuenta extra | No (ya está GitHub) | No | Cuenta de Expo |
| Llave | Secreto cifrado en GitHub | En el computador | En los servidores de Expo |
| Funciona aquí | Sí | No: Windows bloquea hermesc | Sí |

## Verificación de desarrolladores de Android

Google está pidiendo que toda app instalada en celulares Android certificados venga de un desarrollador verificado, también las que se instalan con APK fuera de Google Play.

- Desde el 30 de septiembre de 2026 aplica en Brasil, Indonesia, Singapur y Tailandia, en Android 8 o superior.
- En 2027 se extiende al resto del mundo, incluida Colombia. Hasta entonces Faro se instala como hoy.
- Para los usuarios avanzados habrá un flujo para instalar apps no verificadas, con más pasos.

Tipos de cuenta en la Android Developer Console:

- **Distribución limitada**: gratis, sin documento de identidad (solo un correo) y permite compartir la app con hasta 20 dispositivos. Es la que conviene a Faro mientras se use con familia y amigos.
- **Completa**: pago único de 25 dólares y documento de identidad. Sirve para distribuir a cualquier número de personas o publicar en Google Play.

Al verificarse se registra el nombre del paquete (`com.ander1705.faro`) junto con el certificado de la llave de firma. Es otra razón para no perder la llave: el registro queda atado a ella.

Fuente: [Android developer verification](https://developer.android.com/developer-verification).
