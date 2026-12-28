// Mide una referencia incluso antes del primer render de Three.
// Box3 actualiza el objeto, pero no garantiza matrices actuales de sus padres.
export function medirZonaMovimiento({ scene, objeto, zona, posicion, giro,
  margen = 0, caja, euler, giroPadre, bocaAbajo = false }) {
  const esMonton = zona.zona === "MAZO" || zona.zona === "DESCARTE";
  const nombre = `zona-${zona.zona.toLowerCase()}${esMonton ? "" : `-${zona.jugadorId}`}`;
  const referencia = scene.getObjectByName(nombre);
  if (!referencia) return null;
  // Los anclajes de jugadores se proyectan desde el DOM. Hasta que terminen
  // de medirse no usamos su posición inicial [0,0,0] como destino de un vuelo.
  if (!esMonton && referencia.userData.zonaMovimientoLista !== true) return null;

  // Al montar la escena, el mazo está dentro de grupos desplazados. Sin
  // actualizar los ancestros, la caja puede quedar en el centro de la mesa.
  referencia.updateWorldMatrix(true, true);
  caja.setFromObject(referencia);
  if (caja.isEmpty()) return null;
  caja.getCenter(posicion);
  if (esMonton) {
    posicion.y = zona.alinearSuperior
      ? Math.max(caja.min.y + 0.01, caja.max.y - 0.007)
      : caja.max.y + margen;
    // Carta3D tiene cara delante y dorso detrás. En un robo propio el dorso
    // queda hacia arriba al despegar, conservando la orientación del regalo.
    giro.setFromEuler(euler.set(-Math.PI / 2, bocaAbajo ? Math.PI : 0, 0));
  } else referencia.getWorldQuaternion(giro);
  const ancho = caja.max.x - caja.min.x;
  if (objeto.parent) {
    objeto.parent.worldToLocal(posicion);
    objeto.parent.getWorldQuaternion(giroPadre);
    giro.premultiply(giroPadre.invert());
  }
  return ancho / 1.36;
}
