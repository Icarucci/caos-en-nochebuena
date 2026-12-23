import { useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  MathUtils,
  PerspectiveCamera,
  Plane,
  Ray,
  Vector3,
} from "three";
import {
  PerspectiveCamera as CamaraPerspectiva,
} from "@react-three/drei";

import Mesa from "./Mesa";
import Dado3D from "./Dado3D";
import Carta3D from "./Carta3D";
import ZonasJugadores from "./ZonasJugadores";

function ContenidoEscena({
  tiradaDado = null,
  alFinalizarTirada,
  alVolverDado,
  bloquearMano = false,
  equipo = null,
  cartasEquipables = [],
  alEquiparCarta,
  alCambiarArrastreEquipo,
  jugadores = [],
  altoCabecera = 200,
  cartas,
  cartaSeleccionada,
  alSeleccionarCarta,
  alUsarCarta,
  cartasUtilizables = [],
  movimientosCartas = {},
  cartasEnTransito = {},
  alFinalizarMovimiento,
  alReordenarCarta,
  ultimaDescartada = null,
}) {
  const { size } = useThree();

  const encuadre = useMemo(() => {
    const altoMesa = Math.max(1, size.height - altoCabecera);
    const aspecto = size.width / altoMesa;

    // Conservamos un ancho de mesa parecido entre pantallas.
    const fov = MathUtils.clamp(
      MathUtils.radToDeg(
        2 * Math.atan(
          Math.tan(MathUtils.degToRad(36) / 2)
          * 2.8 / aspecto
        )
      ),
      18,
      65
    );

    const referencia = new PerspectiveCamera(
      fov,
      aspecto,
      0.1,
      50
    );

    referencia.position.set(0, 6.5, 7.5);
    referencia.lookAt(0, 0, 1.5);

    // Extendemos la vista sobre la cabecera sin cambiar
    // el encuadre que ya tiene la mesa.
    referencia.setViewOffset(
      size.width,
      altoMesa,
      0,
      -altoCabecera,
      size.width,
      size.height
    );

    const direccion = referencia.getWorldDirection(
      new Vector3()
    );

    const arriba = new Vector3(0, 1, 0)
      .applyQuaternion(referencia.quaternion);

    const altura =
      2 * 6 * Math.tan(MathUtils.degToRad(fov) / 2);

    const escalaMano = altura * 0.38 / 1.96;

    const centroMano = referencia.position.clone()
      .addScaledVector(direccion, 6)
      .addScaledVector(arriba, -altura * 0.25);

    const alturaInspeccion =
      2 * 4 * Math.tan(MathUtils.degToRad(fov) / 2);

    // Proyectamos el centro de la tirada sobre la superficie del paño.
    const puntoDado = new Vector3(
      0,
      -0.1556,
      0.5
    ).unproject(referencia);

    const posicionDado = new Ray(
      referencia.position.clone(),
      puntoDado.sub(referencia.position).normalize()
    ).intersectPlane(
      new Plane(new Vector3(0, 1, 0), -0.046),
      new Vector3()
    );

    // El lugar de reposo queda a la izquierda del mazo.
    // También lo proyectamos sobre el paño para mantenerlo apoyado.
    const puntoReposo = new Vector3(
      -0.38,
      0.23,
      0.5
    ).unproject(referencia);

    const reposoDado = new Ray(
      referencia.position.clone(),
      puntoReposo.sub(referencia.position).normalize()
    ).intersectPlane(
      new Plane(new Vector3(0, 1, 0), -0.046),
      new Vector3()
    );

    return {
      posicionReposoDado: reposoDado.toArray(),
      posicionDado: posicionDado.toArray(),
      referencia,
      centroMano,
      haciaCamara: direccion.clone().negate(),
      escalaMano,
      separacion: Math.min(
        1.36 * escalaMano * 0.78,
        Math.max(
          0,
          (
            altura * aspecto * 0.49
            - 1.56 * escalaMano
          ) / Math.max(1, cartas.length - 1)
        )
      ),
      inspeccion: referencia.position.clone()
        .addScaledVector(direccion, 4)
        .toArray(),
      escalaInspeccion:
        alturaInspeccion * 0.78 / 1.96,
    };
  }, [
    size.width,
    size.height,
    cartas.length,
    altoCabecera,
  ]);

  const distribucion = cartas.map((carta, indice) => {
    const desplazamiento =
      indice - (cartas.length - 1) / 2;

    // Limitamos la profundidad total de las manos grandes.
    const pasoProfundidad = Math.min(
      encuadre.escalaMano * 0.12,
      0.6 / Math.max(1, cartas.length - 1)
    );

    const profundidad =
      desplazamiento * pasoProfundidad;

    const factorPerspectiva =
      (6 - profundidad) / 6;

    const posicion = encuadre.centroMano.clone()
      .addScaledVector(
        encuadre.haciaCamara,
        profundidad
      );

    posicion.x +=
      desplazamiento
      * encuadre.separacion
      * factorPerspectiva;

    return {
      carta,
      posicion: posicion.toArray(),
      escala: encuadre.escalaMano * factorPerspectiva,
      inclinacion: MathUtils.clamp(
        -desplazamiento * 0.045,
        -0.09,
        0.09
      ),
    };
  });

  const posicionesMano = distribucion.map(
    (elemento) => elemento.posicion
  );

  // Las claves estables conservan el objeto de cada carta
  // cuando pasa de la mano a una animación.
  const cartasVisibles = [
    ...distribucion.map((elemento, indiceMano) => ({
      ...elemento,
      indiceMano,
    })),
    ...(equipo
      ? [{
          carta: equipo,
          posicion: [0, 0, 0],
          escala: 1,
          inclinacion: 0,
          indiceMano: -1,
          zonaReposo: "zona-equipo-ignacio",
        }]
      : []),
    ...Object.values(cartasEnTransito).map((carta) => ({
      carta,
      posicion: [0, 0, 0],
      escala: 1,
      inclinacion: 0,
      indiceMano: -1,
    })),
  ];

  return (
    <>
      <CamaraPerspectiva
        makeDefault
        manual
        aspect={encuadre.referencia.aspect}
        view={encuadre.referencia.view}
        position={[0, 6.5, 7.5]}
        rotation={[
          encuadre.referencia.rotation.x,
          0,
          0,
        ]}
        fov={encuadre.referencia.fov}
        near={0.1}
        far={50}
      />

      <color
        attach="background"
        args={["#101e20"]}
      />

      <ambientLight intensity={1.1} />

      <directionalLight
        position={[-4, 9, 5]}
        intensity={2.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-normalBias={0.04}
      />

      {/* Acercamos los montones en pantallas muy anchas. */}
      <Mesa
        desplazamientoMazos={MathUtils.clamp(
          (
            size.width
            / Math.max(1, size.height - altoCabecera)
            - 2.4
          ) * 4,
          0,
          2.5
        )}
        ultimaDescartada={ultimaDescartada}
        cartaSeleccionada={cartaSeleccionada}
        alSeleccionarCarta={alSeleccionarCarta}
        posicionInspeccion={encuadre.inspeccion}
        escalaInspeccion={encuadre.escalaInspeccion}
        rotacionInspeccion={
          encuadre.referencia.rotation.x
        }
      />

      <ZonasJugadores jugadores={jugadores} />

      {/* El dado permanece montado: no usamos una condición ni
          una clave distinta por tirada, para conservar el mismo objeto. */}
      <Dado3D
        tirada={tiradaDado}
        posicionReposo={encuadre.posicionReposoDado}
        posicionCentro={encuadre.posicionDado}
        alFinalizar={alFinalizarTirada}
        alVolver={alVolverDado}
      />

      {cartasVisibles.map(({
        carta,
        posicion,
        escala,
        inclinacion,
        indiceMano,
        zonaReposo,
      }) => (
        <Carta3D
          key={carta.id}
          carta={carta}
          posicion={posicion}
          indiceMano={indiceMano}
          posicionesMano={posicionesMano}
          alReordenar={
            indiceMano >= 0 && !bloquearMano
              ? alReordenarCarta
              : undefined
          }
          zonaReposo={zonaReposo}
          puedeEquiparse={
            cartasEquipables.includes(carta.id)
          }
          alEquipar={alEquiparCarta}
          alCambiarArrastreEquipo={
            alCambiarArrastreEquipo
          }
          textoAccion={
            carta.id === equipo?.id
              ? "DESEQUIPAR"
              : carta.categoria === "EQUIPO"
                ? "EQUIPAR"
                : "USAR"
          }
          movimiento={movimientosCartas[carta.id]}
          alFinalizarMovimiento={
            alFinalizarMovimiento
          }
          inclinacion={inclinacion}
          rotacionEnMano={
            encuadre.referencia.rotation.x - 0.07
          }
          seleccionada={
            cartaSeleccionada === carta.id
          }
          alSeleccionar={alSeleccionarCarta}
          alUsar={alUsarCarta}
          puedeUsarse={
            cartasUtilizables.includes(carta.id)
          }
          escalaEnMano={escala}
          posicionAmpliada={encuadre.inspeccion}
          escalaAmpliada={
            encuadre.escalaInspeccion
          }
          rotacionAmpliada={
            encuadre.referencia.rotation.x
          }
        />
      ))}
    </>
  );
}

export default function EscenaJuego(props) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        near: 0.1,
        far: 50,
      }}
      resize={{
        offsetSize: true,
      }}
      onPointerMissed={() =>
        props.alSeleccionarCarta(null)
      }
    >
      <ContenidoEscena {...props} />
    </Canvas>
  );
}