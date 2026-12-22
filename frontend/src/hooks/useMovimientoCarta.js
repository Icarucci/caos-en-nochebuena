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
    control: new Vector3(),
    caja: new Box3(),
    usaControl: false,
    giroInicio: new Quaternion(),
    giroDestino: new Quaternion(),
    giroPadre: new Quaternion(),
    euler: new Euler(),
    escalaInicio: 1,
    escalaDestino: 1,
  });

  useFrame(({ scene, camera, size }, delta) => {
    const objeto = grupo.current;

    controlaTransformacion.current = Boolean(
      objeto && movimiento
    );

    if (!objeto || !movimiento) {
      return;
    }

    const actual = estado.current;

    // Conservamos la pose final hasta que React retire el movimiento.
    if (actual.terminada === movimiento.id) {
      return;
    }

    function finalizar() {
      actual.terminada = movimiento.id;
      alFinalizar?.(movimiento);
    }

    function leerZona(zona, posicion, giro, margen) {
      const referencia = scene.getObjectByName(
        nombreZona(zona)
      );

      if (!referencia) {
        return null;
      }

      actual.caja.setFromObject(referencia);

      if (actual.caja.isEmpty()) {
        return null;
      }

      actual.caja.getCenter(posicion);

      const esMonton =
        zona.zona === "MAZO" || zona.zona === "DESCARTE";

      if (esMonton) {
        // La carta comienza o termina sobre la pila.
        posicion.y = actual.caja.max.y + margen;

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
        (actual.caja.max.x - actual.caja.min.x) / 1.36
      );
    }

    const haciaMano = movimiento.destino.zona === "MANO";

    if (actual.id !== movimiento.id) {
      actual.id = movimiento.id;
      actual.transcurrido = 0;

      actual.usaControl =
        haciaMano && movimiento.origen.zona === "MANO";

      if (actual.usaControl) {
        // Guiamos la transferencia hacia el centro de la mesa.
        const profundidad = camera
          .getWorldDirection(new Vector3())
          .multiplyScalar(6)
          .add(camera.getWorldPosition(new Vector3()))
          .project(camera).z;

        const altoCabecera = -(camera.view?.offsetY ?? 0);

        actual.control
          .set(
            -0.3,
            1 - (2 * (altoCabecera + 40)) / size.height,
            profundidad
          )
          .unproject(camera);

        objeto.parent?.worldToLocal(actual.control);
      }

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
        // La salida comienza donde se estaba mostrando la carta.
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
              objeto.parent.getWorldScale(actual.destino).x;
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

    // La mano puede reorganizarse mientras llega la carta.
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

    if (actual.usaControl) {
      // Trayectoria curva desde el panel del otro jugador.
      objeto.position
        .copy(actual.inicio)
        .multiplyScalar((1 - avance) ** 2);

      objeto.position.addScaledVector(
        actual.control,
        2 * (1 - avance) * avance
      );

      objeto.position.addScaledVector(
        actual.destino,
        avance ** 2
      );
    } else {
      objeto.position.lerpVectors(
        actual.inicio,
        actual.destino,
        avance
      );
    }

    // Agregamos una pequeña elevación durante el recorrido.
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