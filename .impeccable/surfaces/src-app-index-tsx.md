---
version: 1
slug: "src-app-index-tsx"
primary_target: "src/app/index.tsx"
related_targets: []
---

# Superficie: Hoy (vista principal de Faro)

Modo: Operate. Plataforma: Android (Expo, React Native). Uso a una mano, en ráfagas cortas, de día en la calle y de noche con la luz apagada.

Trabajo del usuario: saber en segundos qué sigue, marcarlo hecho o posponerlo, y ver el resto del día con sus estados. Confiar en que Faro va a avisar.

Restricciones: Material 3 manda en estructura y navegación (Atrás del sistema, gestos, barra de navegación); el mundo entra por tipo, paleta, densidad y un movimiento propio. Modo claro y oscuro. Accesibilidad: 48dp, letra grande del sistema, lector de pantalla, reducir movimiento.

Elegida por el usuario en la ronda 3 (dirigida por él: "más oscuro, partes transparentes tipo iPhone, mejores animaciones").

## Direction contract

THESIS: Faro te llama a tu hora. Lo que sigue se anuncia en una pantalla LED roja vista a través de acrílico ahumado; el resto del día son fichas de turno de vidrio. Rechaza la lista blanca con casillas y acento morado de la categoría.

OWN-WORLD: Fondo casi negro con un resplandor rojo difuso arriba; paneles de vidrio ahumado translúcido con borde de un pixel y brillo interior; un solo rojo LED reservado para lo que sigue, la acción principal y el modo alarma. Matriz de puntos (Doto) solo para la hora y el título de lo que sigue; Geist para la interfaz; Geist Mono para códigos y horas. Categorías como código de ficha (TRAB, ESTU, PERS, TRÁM). Prioridad como 1 a 3 puntos LED encendidos.

STORY: El usuario abre, lee la hora LED y lo que sigue sin buscar, lo marca Hecho o lo pospone con el pulgar, ve lo vencido arriba con su acción, y el resto del día en fichas ordenadas por hora con estados claros (pendiente, ahora, hecha, cancelada, vencida).

FIRST VIEWPORT: Arriba "Hoy" en título grande y la fecha. Debajo, el panel LED ahumado ocupa el ancho: etiqueta "SIGUE · EN 25 MIN", hora en puntos rojos a escala de cartel, título en LED, meta en Geist y los botones Hecho (rojo) y Posponer (vidrio) al alcance del pulgar. Luego la ficha vencida con su acción, y las fichas del día. Barra de navegación de vidrio flotante (Hoy, Semana, Mes, Historial) y botón + rojo a su derecha.

FORM: Pantalla de turnos tras cristal ahumado; candidata propia fusionada con el pedido del usuario (vidrio, oscuro, movimiento), ronda dirigida tras dos re-rolls. seed:6c54f8f56f33cad3. Movimiento propio: lo que sigue se "enciende" punto por punto en el LED cuando cambia; las fichas responden al toque con un hundimiento suave y háptico.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
