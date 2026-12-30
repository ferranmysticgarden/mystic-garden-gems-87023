/** Qué hace el botón Atrás de Android según dónde está el jugador. */
export type BackAction = 'to_menu' | 'to_home' | 'exit';

export const resolveBackAction = (
  screen: string,
  menuView: 'home' | 'map',
  homeEnabled: boolean,
): BackAction => {
  // Cualquier pantalla que no sea el menú vuelve al menú (incluye Personalizar y Cómo se juega).
  if (screen !== 'menu') return 'to_menu';
  // En el mapa, con la pantalla de inicio activa, Atrás vuelve a la pantalla de inicio.
  if (homeEnabled && menuView === 'map') return 'to_home';
  // En la pantalla de inicio (o en el mapa sin ella): ventana de salir.
  return 'exit';
};
