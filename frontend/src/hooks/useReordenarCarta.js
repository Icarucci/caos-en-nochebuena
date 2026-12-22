import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useThree } from "@react-three/fiber";
import { MathUtils, Quaternion, Vector3 } from "three";

export default function useReordenarCarta({
  grupo,
  cartaId,
  indiceMano,
  posicionesMano = [],
  habilitado,
  alReordenar,
  puedeEquiparse = false,
  alEquipar,
  alCambiarArrastreEquipo,
}) {
  const { camera, gl, scene } = useThree();

  const [arrastrando, setArrastrando] = useState(false);
  const gesto = useRef(null);
  const bloquearClick = useRef(false);
  const posicionArrastre = useRef(new Vector3());
  const escalaArrastre = useRef(1);

  const datos = useRef({
    cartaId,
    indiceMano,
    posicionesMano,
    alReordenar,
    puedeEquiparse,
    alEquipar,
    alCambiarArrastreEquipo,
  });

  useLayoutEffect(() => {
    datos.current = {
      cartaId,
      indiceMano,
      posicionesMano,
      alReordenar,
      puedeEquiparse,
      alEquipar,
      alCambiarArrastreEquipo,
    };
  }, [
    cartaId,
    indiceMano,
    posicionesMano,
    alReordenar,
    puedeEquiparse,
    alEquipar,
    alCambiarArrastreEquipo,
  ]);

  useEffect(() => {
    if (!habilitado) {
      return;
    }

    function soltar(evento) {
      const actual = gesto.current;

      if (!actual) {
        return;
      }

      if (
        evento?.pointerId != null &&
        evento.pointerId !== actual.id
      ) {
        return;
      }

      const espacio = document.getElementById(
        "hueco-equipo-ignacio"
      );

      const rect = espacio?.getBoundingClientRect();

      const dentro =
        rect &&
        evento &&
        evento.clientX >= rect.left &&
        evento.clientX <= rect.right &&
        evento.clientY >= rect.top &&
        evento.clientY <= rect.bottom;

      const entregar =
        evento?.type === "pointerup" &&
        actual.movido &&
        dentro &&
        datos.current.puedeEquiparse;

      const objeto = grupo.current;

      const origenVisual =
        entregar && objeto
          ? {
              posicion: objeto
                .getWorldPosition(new Vector3())
                .toArray(),
              rotacion: objeto
                .getWorldQuaternion(new Quaternion())
                .toArray(),
              escala: objeto.getWorldScale(new Vector3()).x,
            }
          : null;

      espacio?.removeAttribute("data-previsualizando");

      gesto.current = null;
      datos.current.alCambiarArrastreEquipo?.(null);

      if (entregar) {
        datos.current.alEquipar?.(
          datos.current.cartaId,
          origenVisual
        );
      }

      setArrastrando(false);
      gl.domElement.style.cursor = actual.cursorAnterior;

      if (actual.capturador.hasPointerCapture(actual.id)) {
        actual.capturador.releasePointerCapture(actual.id);
      }
    }

    function mover(evento) {
      const actual = gesto.current;

      if (!actual || evento.pointerId !== actual.id) {
        return;
      }

      // Un movimiento pequeño sigue contando como clic.
      if (!actual.movido) {
        const distancia = Math.hypot(
          evento.clientX - actual.x,
          evento.clientY - actual.y
        );

        if (distancia < 6) {
          return;
        }

        actual.movido = true;
        bloquearClick.current = true;
        setArrastrando(true);

        if (datos.current.puedeEquiparse) {
          datos.current.alCambiarArrastreEquipo?.(
            datos.current.cartaId
          );
        }

        gl.domElement.style.cursor = "grabbing";
      }

      const limites = gl.domElement.getBoundingClientRect();

      const centros = datos.current.posicionesMano.map(
        (posicion) =>
          new Vector3().fromArray(posicion).project(camera).x
      );

      if (!centros.length) {
        soltar();
        return;
      }

      const cursorX =
        ((evento.clientX - limites.left) / limites.width) *
          2 -
        1;

      const cursorY =
        1 -
        ((evento.clientY - limites.top) / limites.height) *
          2;

      const fueraDeFila =
        datos.current.puedeEquiparse &&
        (
          Math.abs(
            cursorY + actual.desfaseY - actual.altura
          ) > 0.1 ||
          actual.fueraDeFila
        );

      actual.fueraDeFila = fueraDeFila;

      const centroX = fueraDeFila
        ? cursorX + actual.desfaseX
        : MathUtils.clamp(
            cursorX + actual.desfaseX,
            Math.min(...centros),
            Math.max(...centros)
          );

      posicionArrastre.current
        .set(
          centroX,
          fueraDeFila
            ? cursorY + actual.desfaseY
            : actual.altura,
          actual.profundidad
        )
        .unproject(camera);

      grupo.current?.parent?.worldToLocal(
        posicionArrastre.current
      );

      // Al salir del espacio de equipo recupera su tamaño.
      escalaArrastre.current = actual.escalaNormal;

      const espacio = document.getElementById(
        "hueco-equipo-ignacio"
      );

      const rect = espacio?.getBoundingClientRect();

      const dentro =
        datos.current.puedeEquiparse &&
        rect &&
        evento.clientX >= rect.left &&
        evento.clientX <= rect.right &&
        evento.clientY >= rect.top &&
        evento.clientY <= rect.bottom;

      const zonaEquipo = dentro
        ? scene.getObjectByName("zona-equipo-ignacio")
        : null;

      espacio?.toggleAttribute(
        "data-previsualizando",
        Boolean(zonaEquipo)
      );

      if (zonaEquipo) {
        // Previsualizamos su ubicación y tamaño final.
        // Todavía no se confirma la acción de equipar.
        zonaEquipo.getWorldPosition(
          posicionArrastre.current
        );

        escalaArrastre.current = zonaEquipo.getWorldScale(
          new Vector3()
        ).x;

        if (grupo.current?.parent) {
          grupo.current.parent.worldToLocal(
            posicionArrastre.current
          );

          escalaArrastre.current /=
            grupo.current.parent.getWorldScale(
              new Vector3()
            ).x;
        }

        return;
      }

      // Fuera de la fila no modificamos el orden de la mano.
      if (fueraDeFila) {
        return;
      }

      let destino = 0;

      for (let indice = 1; indice < centros.length; indice++) {
        if (
          Math.abs(centros[indice] - centroX) <
          Math.abs(centros[destino] - centroX)
        ) {
          destino = indice;
        }
      }

      if (destino !== actual.ultimoIndice) {
        actual.ultimoIndice = destino;

        datos.current.alReordenar?.(
          datos.current.cartaId,
          destino
        );
      }
    }

    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    window.addEventListener("lostpointercapture", soltar);
    window.addEventListener("blur", soltar);

    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      window.removeEventListener("lostpointercapture", soltar);
      window.removeEventListener("blur", soltar);

      soltar();
    };
  }, [habilitado, camera, gl, scene, grupo]);

  function iniciarArrastre(evento) {
    if (
      !habilitado ||
      evento.button !== 0 ||
      evento.isPrimary === false ||
      gesto.current ||
      !grupo.current
    ) {
      return;
    }

    evento.stopPropagation();
    bloquearClick.current = false;

    const objeto = grupo.current;
    const limites = gl.domElement.getBoundingClientRect();
    const centro = objeto.getWorldPosition(new Vector3());
    const proyectado = centro.clone().project(camera);

    const posicionCamara = camera.getWorldPosition(
      new Vector3()
    );

    const elevado = centro
      .clone()
      .sub(posicionCamara)
      .multiplyScalar(0.9)
      .add(posicionCamara);

    posicionArrastre.current.copy(elevado);
    objeto.parent?.worldToLocal(posicionArrastre.current);

    escalaArrastre.current = objeto.scale.x * 0.9;

    gesto.current = {
      id: evento.pointerId,
      x: evento.clientX,
      y: evento.clientY,
      desfaseX:
        proyectado.x -
        (
          ((evento.clientX - limites.left) / limites.width) *
            2 -
          1
        ),
      desfaseY:
        proyectado.y -
        (
          1 -
          ((evento.clientY - limites.top) / limites.height) *
            2
        ),
      escalaNormal: escalaArrastre.current,
      fueraDeFila: false,
      altura: proyectado.y,
      profundidad: elevado.project(camera).z,
      ultimoIndice: datos.current.indiceMano,
      movido: false,
      cursorAnterior: gl.domElement.style.cursor,
      capturador: evento.target,
    };

    evento.target.setPointerCapture(evento.pointerId);
  }

  return {
    arrastrando,
    posicionArrastre,
    escalaArrastre,
    iniciarArrastre,
    ignorarClick: () => bloquearClick.current,
  };
}