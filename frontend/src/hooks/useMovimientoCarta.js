import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Box3,
  Euler,
  MathUtils,
  Quaternion,
  Vector3,
} from "three";

const DURACION = 0.7;

function nombreZona({ zona, jugadorId }) {
  const esMonton = zona === "MAZO" || zona === "DESCARTE";

  return `zona-${zona.toLowerCase()}${
    esMonton ? "" : `-${jugadorId}`
  }`;
}

export default function useMovimientoCarta({
  grupo,
  movimiento,
  posicionMano,
  escalaMano,
  rotacionMano,
  inclinacion,
  alFinalizar,
}) {
  const controlaTransformacion = useRef(false);

  const estado = useRef({
    id: null,
    terminada: null,
    transcurrido: 0,
    inicio: new Vector3(),
    destino: new Vector3(),
    caja: new Box3(),
    giroInicio: new Quaternion(),
    giroDestino: new Quaternion(),
    giroPadre: new Quaternion(),
    euler: new Euler(),
    escalaInicio: 1,
    escalaDestino: 1,
  });

  useFrame(({ scene }, delta) => {
    const objeto = grupo.current;

    controlaTransformacion.current =
      Boolean(objeto && movimiento);

    if (!objeto || !movimiento) return;

    const actual = estado.current;

    // Conservamos la pose final hasta que React retire el movimiento.
    if (actual.terminada === movimiento.id) return;

    function finalizar() {
      actual.terminada = movimiento.id;
      alFinalizar?.(movimiento);
    }

    function leerZona(zona, posicion, giro, margen) {
      const referencia =
        scene.getObjectByName(nombreZona(zona));

      if (!referencia) return null;

      actual.caja.setFromObject(referencia);

      if (actual.caja.isEmpty()) return null;

      actual.caja.getCenter(posicion);
      posicion.y = actual.caja.max.y + margen;

      const esMonton =
        zona.zona === "MAZO" || zona.zona === "DESCARTE";

      if (esMonton) {
        giro.setFromEuler(
          actual.euler.set(-Math.PI / 2, 0, 0)
        );
      } else {
        referencia.getWorldQuaternion(giro);
      }

      // Convertimos las coordenadas del mundo al grupo de la carta.
      if (objeto.parent) {
        objeto.parent.worldToLocal(posicion);
        objeto.parent.getWorldQuaternion(actual.giroPadre);
        giro.premultiply(actual.giroPadre.invert());
      }

      return (
        actual.caja.max.x - actual.caja.min.x
      ) / 1.36;
    }

    const haciaMano = movimiento.destino.zona === "MANO";

    if (actual.id !== movimiento.id) {
      actual.id = movimiento.id;
      actual.transcurrido = 0;

      if (haciaMano) {
        const escala = leerZona(
          movimiento.origen,
          actual.inicio,
          actual.giroInicio,
          0.03
        );

        if (escala == null) {
          finalizar();
          return;
        }

        actual.escalaInicio = escala;
      } else {
        // Una carta usada parte de donde estaba al pulsar USAR.
        if (movimiento.origenVisual) {
          const origen = movimiento.origenVisual;

          actual.inicio.fromArray(origen.posicion);
          actual.giroInicio.fromArray(origen.rotacion);
          actual.escalaInicio = origen.escala;

          if (objeto.parent) {
            objeto.parent.worldToLocal(actual.inicio);

            objeto.parent.getWorldQuaternion(
              actual.giroPadre
            );

            actual.giroInicio.premultiply(
              actual.giroPadre.invert()
            );

            actual.escalaInicio /=
              objeto.parent.getWorldScale(
                actual.destino
              ).x;
          }
        } else {
          actual.inicio.copy(objeto.position);
          actual.giroInicio.copy(objeto.quaternion);
          actual.escalaInicio = objeto.scale.x;
        }
      }

      if (!haciaMano) {
        const escala = leerZona(
          movimiento.destino,
          actual.destino,
          actual.giroDestino,
          0.015
        );

        if (escala == null) {
          finalizar();
          return;
        }

        actual.escalaDestino = escala;
      }

      objeto.position.copy(actual.inicio);
      objeto.quaternion.copy(actual.giroInicio);
      objeto.scale.setScalar(actual.escalaInicio);

      return;
    }

    // La mano puede redistribuirse mientras llegan otras cartas.
    if (haciaMano) {
      actual.destino.fromArray(posicionMano);

      actual.giroDestino.setFromEuler(
        actual.euler.set(rotacionMano, 0, inclinacion)
      );

      actual.escalaDestino = escalaMano;
    }

    actual.transcurrido += Math.min(delta, 0.05);

    const progreso = Math.min(
      1,
      actual.transcurrido / DURACION
    );

    const avance = MathUtils.smootherstep(progreso, 0, 1);

    objeto.position.lerpVectors(
      actual.inicio,
      actual.destino,
      avance
    );

    // Pequeño arco para elevar la carta durante el recorrido.
    objeto.position.setY(
      objeto.position.y + Math.sin(Math.PI * avance) * 0.5
    );

    objeto.quaternion.slerpQuaternions(
      actual.giroInicio,
      actual.giroDestino,
      avance
    );

    objeto.scale.setScalar(
      MathUtils.lerp(
        actual.escalaInicio,
        actual.escalaDestino,
        avance
      )
    );

    if (progreso === 1) {
      finalizar();
    }
  });

  return controlaTransformacion;
}