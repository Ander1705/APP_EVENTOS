# Faro

Gestor de tareas y eventos para Android, con recordatorios y alarmas pensados para que nunca se pierda un aviso. Funciona sin internet y se distribuye como APK directo.

> Estado: en desarrollo (Fase 0, preparación del entorno). Todavía no hay una versión instalable.

## Qué hará

- Tareas con fecha y hora (o todo el día), categoría, prioridad, tiempo estimado, subtareas y adjuntos.
- Tareas que se repiten: diario, semanal, mensual y personalizado.
- Avisos escalonados (por defecto 1 día, 1 hora y 10 minutos antes), aviso insistente y horario silencioso.
- Modo alarma en pantalla completa para lo importante, incluso con el celular bloqueado.
- Resúmenes nocturno, matutino y semanal.
- Vistas Hoy, Semana, Calendario mensual e Historial, con búsqueda y filtros.
- Sincronización hacia Google Calendar y respaldo en un archivo JSON.

## Tecnología

| Área | Herramienta |
| --- | --- |
| App | React Native 0.88 + Expo SDK 58 + TypeScript (modo estricto) |
| Navegación | Expo Router (rutas en `src/app/`) |
| Datos locales | SQLite (expo-sqlite) |
| Estado | Zustand |
| Animaciones y gestos | react-native-reanimated, react-native-gesture-handler |
| Alarmas exactas | Módulo nativo propio en Kotlin (AlarmManager) |
| Calidad | ESLint, Prettier, Jest |

## Requisitos para compilar

- Node.js 22.13 o superior
- JDK 17
- Android SDK con `platform-tools` (adb), y las variables `JAVA_HOME` y `ANDROID_HOME` configuradas
- Un celular Android con depuración USB activada

La guía paso a paso está en [docs/APRENDIZAJE.md](docs/APRENDIZAJE.md#entorno-de-desarrollo).

## Cómo ejecutarlo

```bash
npm install
npm run android   # compila el development build y lo instala en el celular conectado
npm start         # solo arranca el servidor de desarrollo (si la app ya está instalada)
npm run web       # versión web, usada para revisar el diseño con capturas
```

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run android` | Compila e instala la app en el celular por USB |
| `npm start` | Servidor de desarrollo (Metro) |
| `npm run web` | Versión web para revisar diseño |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm run lint` | Revisa el código con ESLint y Prettier |
| `npm run format` | Formatea todo el código con Prettier |

## Estructura

```
src/
  app/        pantallas (Expo Router)
  ui/         componentes, tokens de diseño, temas, animaciones
  features/   tareas, recordatorios, calendario, ajustes, respaldo
  domain/     lógica pura: horarios de avisos y repeticiones
  data/       SQLite, migraciones y repositorios
  services/   notificaciones, alarmas nativas, calendario, respaldo
modules/      módulos nativos locales (Kotlin)
docs/         documentación del proyecto
```

El detalle de cada capa está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md): capas, reglas y modelo de datos.
- [Aprendizaje](docs/APRENDIZAJE.md): glosario, decisiones y errores cometidos.
- [Pruebas en el celular](docs/PRUEBAS-EN-CELULAR.md): lista de verificación manual.
