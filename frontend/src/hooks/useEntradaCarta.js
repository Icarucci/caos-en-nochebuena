import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Box3, Vector3 } from "three";

// Coloca la carta en su origen.
// Carta3D anima después el recorrido hacia la mano.
export default function useEntradaCarta({
  grupo,
  movimiento,
  destino,
  escalaDestino,
  alFinalizar,
}) {
  const inicioEsteFrame = useRef(false);
  const iniciada = useRef(null);
  const terminada = useRef(null);
  const caja = useRef(new Box3());
  const punto = useRef(new Vector3());

  useFrame(({ scene }) => {
    inicioEsteFrame.current = false;

    const objeto = grupo.current;

    if (
      !objeto ||
      !movimiento ||
      terminada.current === movimiento.id
    ) {
      return;
    }

    function finalizar() {
      terminada.current = movimiento.id;
      alFinalizar?.(movimiento);
    }

    if (iniciada.current !== movimiento.id) {
      iniciada.current = movimiento.id;

      const { zona, jugadorId } = movimiento.origen;
      const esMonton = zona === "MAZO" || zona === "DESCARTE";

      const nombre =
        `zona-${zona.toLowerCase()}` +
        (esMonton ? "" : `-${jugadorId}`);

      const origen = scene.getObjectByName(nombre);

      // Sin un origen visible, la carta aparece en su destino.
      if (!origen) {
        finalizar();
        return;
      }

      caja.current.setFromObject(origen);

      if (caja.current.isEmpty()) {
        finalizar();
        return;
      }

      caja.current.getCenter(punto.current);
      punto.current.y = caja.current.max.y + 0.03;

      objeto.position.copy(punto.current);

      if (esMonton) {
        objeto.rotation.set(-Math.PI / 2, 0, 0);
      } else {
        origen.getWorldQuaternion(objeto.quaternion);
      }

      // Utilizamos el ancho real del origen.
      objeto.scale.setScalar(
        (caja.current.max.x - caja.current.min.x) / 1.36
      );

      // Mostramos primero la carta en su origen.
      inicioEsteFrame.current = true;
      return;
    }

    punto.current.fromArray(destino);

    const llego =
      objeto.position.distanceTo(punto.current) < 0.015;

    const alcanzoEscala =
      Math.abs(objeto.scale.x - escalaDestino) < 0.015;

    if (llego && alcanzoEscala) {
      finalizar();
    }
  });

  return inicioEsteFrame;
}