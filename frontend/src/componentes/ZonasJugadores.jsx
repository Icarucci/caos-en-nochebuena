import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Quaternion, Vector3 } from "three";

export default function ZonasJugadores({ jugadores }) {
  const { gl } = useThree();
  const referencias = useRef(new Map());
  const necesitaMedir = useRef(true);

  useLayoutEffect(() => {
    const marcarCambio = () => {
      necesitaMedir.current = true;
    };

    const observador = new ResizeObserver(marcarCambio);

    observador.observe(gl.domElement);

    for (const jugador of jugadores) {
      const panel = document.getElementById(
        `panel-jugador-${jugador.id}`
      );

      if (panel) {
        observador.observe(panel);
      }
    }

    marcarCambio();

    window.addEventListener("resize", marcarCambio);
    window.visualViewport?.addEventListener("resize", marcarCambio);

    return () => {
      observador.disconnect();

      window.removeEventListener("resize", marcarCambio);
      window.visualViewport?.removeEventListener(
        "resize",
        marcarCambio
      );
    };
  }, [gl, jugadores]);

  // Actualizamos las referencias antes de animar las cartas.
  useFrame(({ camera, size }) => {
    if (!necesitaMedir.current) {
      return;
    }

    necesitaMedir.current = false;

    const limites = gl.domElement.getBoundingClientRect();

    if (!limites.width || !limites.height) {
      necesitaMedir.current = true;
      return;
    }

    camera.updateMatrixWorld();

    const distancia = 6;
    const escalaPantalla = limites.width / size.width;
    const centroCamara = camera.getWorldPosition(new Vector3());

    const profundidad = camera
      .getWorldDirection(new Vector3())
      .multiplyScalar(distancia)
      .add(centroCamara)
      .project(camera).z;

    const orientacion = camera.getWorldQuaternion(
      new Quaternion()
    );

    for (const jugador of jugadores) {
      const panel = document.getElementById(
        `panel-jugador-${jugador.id}`
      );

      const referencia = referencias.current.get(jugador.id);

      if (!panel || !referencia) {
        necesitaMedir.current = true;
        continue;
      }

      const rect = panel.getBoundingClientRect();

      // Punto de salida cerca de la cantidad de cartas del jugador.
      const x = rect.left + rect.width / 2;
      const y = rect.bottom - 25 * escalaPantalla;
      const ancho = Math.min(
        rect.width * 0.35,
        60 * escalaPantalla
      );

      // Convertimos la posición del panel en una posición de la escena.
      const punto = new Vector3(
        ((x - limites.left) / limites.width) * 2 - 1,
        1 - ((y - limites.top) / limites.height) * 2,
        profundidad
      ).unproject(camera);

      referencia.position.copy(punto);
      referencia.quaternion.copy(orientacion);

      referencia.scale.setScalar(
        (ancho * 2 * distancia) /
          (
            camera.projectionMatrix.elements[0] *
            limites.width *
            1.36
          )
      );
    }
  }, -1);

  return jugadores.map((jugador) => (
    <mesh
      key={jugador.id}
      name={`zona-mano-${jugador.id}`}
      visible={false}
      ref={(objeto) => {
        if (objeto) {
          referencias.current.set(jugador.id, objeto);
        } else {
          referencias.current.delete(jugador.id);
        }
      }}
    >
      <boxGeometry args={[1.36, 1.96, 0.02]} />
      <meshBasicMaterial />
    </mesh>
  ));
}