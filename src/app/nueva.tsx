import { useState } from 'react';
import { Redirect, type Href } from 'expo-router';

/** Atajo faro://nueva (botón + del widget): abre Hoy con la hoja "Nueva tarea". */
export default function NewTaskShortcut() {
  // Un valor nuevo en cada toque, para que Hoy abra la hoja aunque ya estuviera abierta antes.
  const [at] = useState(() => Date.now());
  return <Redirect href={`/?nueva=${at}` as Href} />;
}
