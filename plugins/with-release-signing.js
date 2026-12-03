// Firma el APK de producción con la llave propia de Faro. La ruta y las contraseñas NO están en
// el repositorio: Gradle las lee de ~/.gradle/gradle.properties (FARO_UPLOAD_...). Si faltan,
// la compilación de producción falla en vez de firmar a escondidas con la llave de pruebas.
const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const RELEASE_CONFIG = `    signingConfigs {
        release {
            if (findProperty('FARO_UPLOAD_STORE_FILE')) {
                storeFile file(findProperty('FARO_UPLOAD_STORE_FILE'))
                storePassword findProperty('FARO_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('FARO_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('FARO_UPLOAD_KEY_PASSWORD')
            }
        }
        debug {`;

// Sin reducción de código (R8/minify): borraba el constructor que WorkManager busca por reflexión
// (WorkDatabase_Impl) y el APK se cerraba al abrir. Así el APK final ejecuta el mismo código probado.
const NO_MINIFY = 'android.enableMinifyInReleaseBuilds';

module.exports = function withReleaseSigning(config) {
  config = withGradleProperties(config, (modConfig) => {
    const props = modConfig.modResults.filter((item) => item.key !== NO_MINIFY);
    props.push({ type: 'property', key: NO_MINIFY, value: 'false' });
    modConfig.modResults = props;
    return modConfig;
  });
  return withAppBuildGradle(config, (modConfig) => {
    let gradle = modConfig.modResults.contents;
    if (gradle.includes('FARO_UPLOAD_STORE_FILE')) return modConfig;
    const signing = '    signingConfigs {\n        debug {';
    const release =
      '            signingConfig signingConfigs.debug\n            def enableShrinkResources';
    if (!gradle.includes(signing) || !gradle.includes(release))
      throw new Error('with-release-signing: cambió la plantilla de app/build.gradle; revisar.');
    gradle = gradle
      .replace(signing, RELEASE_CONFIG)
      .replace(
        release,
        '            signingConfig signingConfigs.release\n            def enableShrinkResources',
      );
    modConfig.modResults.contents = gradle;
    return modConfig;
  });
};
