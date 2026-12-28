import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Matrix4, Quaternion, Vector3 } from "three";

export default function ZonasJugadores({ jugadores }) {
  const { gl } = useThree();
  const necesitaMedir = useRef(true);
  const ultimaCamara = useRef(null);
  const ultimaProyeccion = useRef(new Matrix4());
  const ultimoMundo = useRef(new Matrix4());

  const zonas = useMemo(
    () => [
      ...jugadores.map((jugador) => ({
        id: `mano-${jugador.id}`,
        panelId: `panel-jugador-${jugador.id}`,
        equipo: false,
      })),
      {
        id: "equipo-ignacio",
        panelId: "hueco-equipo-ignacio",
        equipo: true,
      },
    ],
    [jugadores]
  );

  useLayoutEffect(() => {
    const marcarCambio = () => {
      necesitaMedir.current = true;
    };

    const observador = new ResizeObserver(marcarCambio);

    observador.observe(gl.domElement);

    for (const zona of zonas) {
      const panel = document.getElementById(zona.panelId);

      if (panel) {
        observador.observe(panel);
      }
    }

    marcarCambio();

    window.addEventListener("resize", marcarCambio);
    window.visualViewport?.addEventListener(
      "resize",
      marcarCambio
    );

    return () => {
      observador.disconnect();

      window.removeEventListener("resize", marcarCambio);
      window.visualViewport?.removeEventListener(
        "resize",
        marcarCambio
      );
    };
  }, [gl, zonas]);

  useFrame(({ camera, size, scene }) => {
    // La cámara por defecto cambia al montar CamaraPerspectiva. Medir solo
    // por ResizeObserver puede dejar anclajes calculados con la cámara anterior.
    camera.updateMatrixWorld();
    if (ultimaCamara.current !== camera
        || !ultimaProyeccion.current.equals(camera.projectionMatrix)
        || !ultimoMundo.current.equals(camera.matrixWorld)) {
      necesitaMedir.current = true;
    }
    if (!necesitaMedir.current) return;
    ultimaCamara.current = camera;
    ultimaProyeccion.current.copy(camera.projectionMatrix);
    ultimoMundo.current.copy(camera.matrixWorld);
    necesitaMedir.current = false;

    const limites = gl.domElement.getBoundingClientRect();

    if (!limites.width || !limites.height) {
      necesitaMedir.current = true;
      return;
    }

    camera.updateMatrixWorld();

    const distancia = 6;
    const escalaPantalla = limites.width / size.width;

    const centroCamara = camera.getWorldPosition(
      new Vector3()
    );

    const profundidad = camera
      .getWorldDirection(new Vector3())
      .multiplyScalar(distancia)
      .add(centroCamara)
      .project(camera).z;

    const orientacion = camera.getWorldQuaternion(
      new Quaternion()
    );

    for (const zona of zonas) {
      const panel = document.getElementById(zona.panelId);

      const referencia = scene.getObjectByName(
        `zona-${zona.id}`
      );

      if (!panel || !referencia) {
        necesitaMedir.current = true;
        continue;
      }

      const rect = panel.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        referencia.userData.zonaMovimientoLista = false;
        necesitaMedir.current = true;
        continue;
      }
      const x = rect.left + rect.width / 2;

      const y = zona.equipo
        ? rect.top + rect.height / 2
        : rect.bottom - 25 * escalaPantalla;

      const ancho = zona.equipo
        ? rect.width - 4 * escalaPantalla
        : Math.min(
            rect.width * 0.35,
            60 * escalaPantalla
          );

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

      // Una caja montada en [0,0,0] todavía no es un destino válido.
      referencia.userData.zonaMovimientoLista = true;
      referencia.updateWorldMatrix(true, true);

      if (zona.equipo) {
        const fondo = scene.getObjectByName(
          "fondo-equipo-ignacio"
        );

        if (fondo) {
          fondo.position.copy(referencia.position);
          fondo.quaternion.copy(referencia.quaternion);
          fondo.scale.copy(referencia.scale);

          // El fondo queda detrás de la carta equipada.
          fondo.translateZ(-0.04);

          // Se oculta junto con el panel durante la inspección.
          fondo.visible =
            getComputedStyle(panel).visibility !== "hidden";
        }
      }
    }
  }, -1);

  return (
    <>
      {zonas.map((zona) => (
        <mesh
          key={zona.id}
          name={`zona-${zona.id}`}
          visible={false}
        >
          <boxGeometry args={[1.36, 1.96, 0.02]} />
          <meshBasicMaterial />
        </mesh>
      ))}

      {/* Fondo opaco del espacio destinado al equipo. */}
      <mesh
        name="fondo-equipo-ignacio"
        raycast={() => null}
      >
        <planeGeometry args={[1.5, 2.15]} />
        <meshBasicMaterial
          color="#182d24"
          toneMapped={false}
        />
      </mesh>
    </>
  );
}