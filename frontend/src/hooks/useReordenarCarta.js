import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

export default function useReordenarCarta({
  grupo,
  cartaId,
  indiceMano,
  posicionesMano = [],
  habilitado,
  alReordenar,
}) {
  const { camera, gl } = useThree();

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
  });

  // Cambiar el orden actualiza los destinos sin interrumpir el gesto.
  useLayoutEffect(() => {
    datos.current = {
      cartaId,
      indiceMano,
      posicionesMano,
      alReordenar,
    };
  }, [cartaId, indiceMano, posicionesMano, alReordenar]);

  useEffect(() => {
    if (!habilitado) return;

    function soltar(evento) {
      const actual = gesto.current;

      if (!actual) return;

      if (
        evento?.pointerId != null &&
        evento.pointerId !== actual.id
      ) {
        return;
      }

      gesto.current = null;
      setArrastrando(false);

      gl.domElement.style.cursor = actual.cursorAnterior;

      if (actual.capturador.hasPointerCapture(actual.id)) {
        actual.capturador.releasePointerCapture(actual.id);
      }
    }

    function mover(evento) {
      const actual = gesto.current;

      if (!actual || evento.pointerId !== actual.id) return;

      // Una pequeña vibración del mouse o dedo sigue siendo un clic.
      if (!actual.movido) {
        const distancia = Math.hypot(
          evento.clientX - actual.x,
          evento.clientY - actual.y
        );

        if (distancia < 6) return;

        actual.movido = true;
        bloquearClick.current = true;
        setArrastrando(true);

        gl.domElement.style.cursor = "grabbing";
      }

      const limites = gl.domElement.getBoundingClientRect();

      // Proyectamos los lugares de la mano sobre la pantalla.
      const centros = datos.current.posicionesMano.map(
        (posicion) =>
          new Vector3()
            .fromArray(posicion)
            .project(camera)
            .x
      );

      if (!centros.length) {
        soltar();
        return;
      }

      const cursorX =
        (evento.clientX - limites.left)
        / limites.width * 2 - 1;

      // La carta permanece dentro de los extremos de la mano.
      const centroX = MathUtils.clamp(
        cursorX + actual.desfaseX,
        Math.min(...centros),
        Math.max(...centros)
      );

      posicionArrastre.current
        .set(centroX, actual.altura, actual.profundidad)
        .unproject(camera);

      grupo.current?.parent?.worldToLocal(
        posicionArrastre.current
      );

      // Encontramos el lugar más cercano al centro de la carta.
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
  }, [habilitado, camera, gl, grupo]);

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

    const posicionCamara =
      camera.getWorldPosition(new Vector3());

    // Adelantamos ligeramente la carta conservando su tamaño visual.
    const elevado = centro.clone()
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

      // Conserva el punto por donde agarramos la carta.
      desfaseX: proyectado.x - (
        (evento.clientX - limites.left)
        / limites.width * 2 - 1
      ),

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