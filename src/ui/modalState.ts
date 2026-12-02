import { create } from 'zustand';

/**
 * Cuántas hojas o menús hay abiertos. La barra de pestañas se dibuja encima de las pantallas,
 * así que se oculta mientras haya uno abierto para no tapar sus botones.
 */
export const useOpenModals = create<{ count: number }>(() => ({ count: 0 }));
