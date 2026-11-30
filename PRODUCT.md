# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Una sola persona: el dueño del proyecto, en Colombia (zona America/Bogota), que la usa en su propio celular (Redmi Note 13 Pro+, Android 16, HyperOS). No se diseña para otros usuarios por ahora, aunque el texto debe entenderse sin explicación.

Nunca ha usado en serio una app de tareas o recordatorios: siempre termina anotando en otro lado o se le olvidan las cosas. El reto no es reemplazar otra app, es crear el hábito.

Momentos de uso, todos confirmados:

- Planear el día: en la mañana o la noche anterior, revisar qué toca.
- Revisar rápido: mirar en segundos qué sigue, entre clases, trabajo o diligencias.
- Trabajo o estudio: entregas, reuniones, parciales, horarios.
- Trámites y pagos: recibos, citas, papeles, fechas límite.
- Tareas y mandados del día a día.

## Product Purpose

Gestor personal de tareas y eventos con recordatorios y alarmas que no fallan. Que nada importante se pase por no haber avisado, o por haber avisado tarde.

Éxito: el usuario abre Faro todos los días sin esfuerzo, anota las cosas ahí en vez de en otro lado, y confía en que si Faro tiene la tarea, Faro le va a avisar.

## Positioning

La confiabilidad de los avisos es la promesa central. Faro programa alarmas exactas a nivel del sistema (no solo notificaciones), reprograma todo al reiniciar el celular, guía para que el sistema no la mate y nunca avisa de algo ya hecho o cancelado. Una app genérica de listas no puede prometer eso con honestidad.

## Operating Context

- Funciona sin internet. Todo vive en el celular (SQLite).
- Uso en ráfagas cortas con una mano, en movimiento, y sesiones más largas para planear.
- El celular es un Xiaomi con gestión de batería agresiva: la app debe guiar los permisos y ajustes del sistema.
- Se distribuye como APK directo, sin Google Play.
- Idioma: español de Colombia.

## Capabilities and Constraints

- Tareas con fecha y hora (o todo el día), categoría, prioridad (alta, media, baja), tiempo estimado, subtareas, adjuntos (link, foto, dirección).
- Repeticiones: diario, semanal por días, mensual por día del mes, personalizado.
- Avisos escalonados configurables (por defecto 1 día, 1 hora y 10 minutos antes), aviso insistente, horario silencioso, modo alarma a pantalla completa, resúmenes nocturno, matutino y semanal.
- Vistas: Hoy (principal), Semana, Calendario mensual, Historial. Búsqueda y filtros.
- Tareas vencidas arriba al día siguiente para reprogramar o cancelar con un toque.
- Plantillas o rutinas. Sincronización hacia el calendario del celular. Respaldo en JSON.
- Pendiente para después de la v1: lenguaje natural, widget, estadísticas, recordatorios por ubicación, backend propio.

## Brand Commitments

- Nombre: Faro. La idea de algo que avisa a tiempo y no se apaga.
- No debe parecer la típica app o página generada por IA ni una plantilla de Material.
- Respeta las convenciones de Android (botón atrás, gestos del sistema) sin verse genérica.
- Modo claro y oscuro desde el inicio.

## Evidence on Hand

No hay logo, ícono, fotos ni material de marca. No hay usuarios, testimonios ni métricas, y no deben inventarse.

## Product Principles

1. **Confianza antes que funciones.** Cada pantalla deja claro qué va a sonar y cuándo. Si algo puede impedir un aviso (un permiso, la batería), se dice sin rodeos y con el paso para arreglarlo.
2. **Anotar tiene que ser más fácil que olvidar.** Crear una tarea debe tomar segundos; los detalles son opcionales y vienen después.
3. **Hoy primero.** La pregunta principal es "¿qué sigue?". Lo demás (semana, calendario, historial) está a un paso, no compitiendo por la atención.
4. **Ganas de volver.** Completar algo se siente bien. La app debe dar gusto abrirla, porque el hábito es el producto.

## Accessibility & Inclusion

Contraste suficiente, áreas táctiles de mínimo 48dp, soporte para letra grande del sistema, etiquetas para lector de pantalla y respeto de "reducir movimiento".
