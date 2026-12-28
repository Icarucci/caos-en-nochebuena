/* eslint-disable react-hooks/immutability -- useFrame anima un Object3D mutable de Three a través de una ref; no modifica props de React. */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Box3,
  Euler,
  MathUtils,
  Quaternion,
  Vector3,
} from "three";

import { medirZonaMovimiento } from "../utilidades/zonasMovimientoCarta";

const DURACION = 0.7;

export default function useMovimientoCarta({
  grupo,
  movimiento,
  posicionMano,
  escalaMano,
  rotacionMano,
  inclinacion,
  alFinalizar,
  jugadorPropioId = "ignacio",
}) {
  const controlaTransformacion = useRef(false);

  const estado = useRef({
    id: null,
    terminada: null,
    transcurrido: 0,
    espera: 0,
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

    if (actual.terminada === movimiento.id) {
      return;
    }

    function finalizar() {
      actual.terminada = movimiento.id;
      alFinalizar?.(movimiento);
    }

    function leerZona(zona, posicion, giro, margen) {
      return medirZonaMovimiento({
        scene, objeto, zona, posicion, giro, margen,
        caja: actual.caja, euler: actual.euler, giroPadre: actual.giroPadre,
        bocaAbajo: zona.zona === "MAZO" && haciaMano,
      });
    }

    const haciaMano =
      movimiento.destino.zona === "MANO" &&
      movimiento.destino.jugadorId === jugadorPropioId;

    // Una entrada futura no pertenece todavía a la mano visible. Ocultarla
    // antes de inicializar evita el destello en su posición final mientras
    // las cartas anteriores siguen viajando al descarte.
    if (haciaMano && movimiento.enEspera) {
      objeto.visible = false;
      return;
    }

    if (actual.id !== movimiento.id) {
      actual.id = movimiento.id;
      actual.transcurrido = 0;
      actual.espera = 0;

      actual.usaControl =
        movimiento.origen.zona === "MANO" &&
        movimiento.destino.zona === "MANO" &&
        movimiento.origen.jugadorId !== movimiento.destino.jugadorId;

      if (actual.usaControl) {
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

      // Las cartas recibidas y las defensas rivales comienzan
      // desde la zona de origen indicada por el movimiento.
      if (haciaMano || movimiento.usarZonaOrigen) {
        const escala = leerZona(
          movimiento.origen, actual.inicio, actual.giroInicio, 0.03
        );

        if (escala == null) {
          // Esperamos el anclaje; confirmar la llegada aquí haría aparecer
          // la carta en su mano sin haber recorrido el trayecto correcto.
          actual.id = null;
          objeto.visible = false;
          return;
        }

        actual.escalaInicio = escala;
      } else if (movimiento.origenVisual) {
        const origen = movimiento.origenVisual;

        actual.inicio.fromArray(origen.posicion);
        actual.giroInicio.fromArray(origen.rotacion);
        actual.escalaInicio = origen.escala;

        if (objeto.parent) {
          objeto.parent.worldToLocal(actual.inicio);
          objeto.parent.getWorldQuaternion(actual.giroPadre);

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

      if (!haciaMano) {
        const escala = leerZona(
          movimiento.destino,
          actual.destino,
          actual.giroDestino,
          0.015
        );

        if (escala == null) {
          // Esperamos el anclaje; confirmar la llegada aquí haría aparecer
          // la carta en su mano sin haber recorrido el trayecto correcto.
          actual.id = null;
          objeto.visible = false;
          return;
        }

        actual.escalaDestino = escala;
      }

      const ajusteOrigenZ = movimiento.ajusteOrigenZ ?? (movimiento.separarOrigen ? -0.025 : 0);
      if (ajusteOrigenZ) {
        // El equipo anterior queda detrás; la carta recién soltada, delante.
        // La separación evita parpadeos de dos caras en el mismo plano.
        actual.inicio.add(new Vector3(0, 0, ajusteOrigenZ).applyQuaternion(actual.giroInicio));
      }
      objeto.visible = true;
      objeto.position.copy(actual.inicio);
      objeto.quaternion.copy(actual.giroInicio);
      objeto.scale.setScalar(actual.escalaInicio);

      return;
    }

    // Las salidas que esperan su turno conservan la pose anterior.
    // Las entradas propias en espera ya se ocultaron más arriba.
    if (movimiento.enEspera) {
      return;
    }

    objeto.visible = true;
    if (haciaMano) {
      actual.destino.fromArray(posicionMano);

      actual.giroDestino.setFromEuler(
        actual.euler.set(rotacionMano, 0, inclinacion)
      );

      actual.escalaDestino = escalaMano;
    }

    // El montón puede crecer durante el vuelo. El aterrizaje coincide
    // con la posición exacta de la carta superior que mostrará Mesa.
    if (!haciaMano) {
      // Las fichas pueden terminar de acomodarse después del primer frame,
      // o cambiar al girar el teléfono. El vuelo sigue su anclaje vigente.
      const escala = leerZona(movimiento.destino, actual.destino, actual.giroDestino, 0.015);
      if (escala == null) return;
      actual.escalaDestino = escala;
    }

    // Las salidas múltiples despegan con un pequeño desfase, sin retener
    // el turno del servidor. Los lotes posteriores esperan al anterior.
    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    actual.espera += Math.min(delta, 0.05);
    if (!reducirMovimiento && actual.espera < (movimiento.demora ?? 0)) return;
    actual.transcurrido += reducirMovimiento ? DURACION : Math.min(delta, 0.05);

    const progreso = Math.min(
      1,
      actual.transcurrido / DURACION
    );

    const avance = MathUtils.smootherstep(progreso, 0, 1);

    if (actual.usaControl) {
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

    objeto.position.setY(
      objeto.position.y + Math.sin(Math.PI * avance) * (movimiento.alturaArco ?? 0.5)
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