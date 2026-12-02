// Agrega la firma "Hecho por Anderson Montaña" al pie de la pantalla de inicio (Android 12 o superior).
// expo-splash-screen no lo trae, así que este plugin copia la imagen y la registra en el tema
// de inicio cada vez que se regenera la carpeta android/ (npx expo prebuild).
const fs = require('fs');
const path = require('path');
const { withAndroidStyles, withDangerousMod } = require('expo/config-plugins');

const ITEM = 'android:windowSplashScreenBrandingImage';

module.exports = function withSplashBranding(config, { image, darkImage }) {
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const res = path.join(modConfig.modRequest.platformProjectRoot, 'app/src/main/res');
      // 800x320 px en xxxhdpi = la caja de 200x80 dp que Android reserva para la marca.
      for (const [folder, source] of [
        ['drawable-xxxhdpi', image],
        ['drawable-night-xxxhdpi', darkImage],
      ]) {
        fs.mkdirSync(path.join(res, folder), { recursive: true });
        fs.copyFileSync(
          path.join(modConfig.modRequest.projectRoot, source),
          path.join(res, folder, 'splashscreen_branding.png'),
        );
      }
      return modConfig;
    },
  ]);
  return withAndroidStyles(config, (modConfig) => {
    const style = modConfig.modResults.resources.style?.find(
      (item) => item.$.name === 'Theme.App.SplashScreen',
    );
    if (!style) throw new Error('with-splash-branding: no encontré Theme.App.SplashScreen');
    style.item = (style.item ?? []).filter((item) => item.$.name !== ITEM);
    style.item.push({ $: { name: ITEM }, _: '@drawable/splashscreen_branding' });
    return modConfig;
  });
};
