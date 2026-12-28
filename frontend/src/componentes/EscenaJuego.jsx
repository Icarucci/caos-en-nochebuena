import { useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Plane, Ray, Vector3 } from "three";
import { PerspectiveCamera as CamaraPerspectiva } from "@react-three/drei";
import Mesa from "./Mesa";
import Dado3D from "./Dado3D";
import Carta3D from "./Carta3D";
import CartaOcultaEnVuelo from "./CartaOcultaEnVuelo";
import ZonasJugadores from "./ZonasJugadores";
import { separarCartasEscena } from "../utilidades/cartasEscena";

function ContenidoEscena({ tiradaDado = null, alFinalizarTirada, alVolverDado, bloquearMano = false, equipo = null, cartasEquipables = [], alEquiparCarta, alCambiarArrastreEquipo, jugadores = [], altoCabecera = 200, cartas, cartaSeleccionada, alSeleccionarCarta, alUsarCarta, cartasUtilizables = [], movimientosCartas = {}, cartasEnTransito = {}, alFinalizarMovimiento, alReordenarCarta, ultimaDescartada = null, cantidadMazo = 0, descarte = [], cantidadDescarte = descarte.length, reciclajeMazo = null, alFinalizarReciclaje }) {
  const { size } = useThree();
  // También protegemos la escena compartida por la partida y el prototipo:
  // ninguna carta en vuelo puede conservar una segunda copia en la mano.
  const representacion = separarCartasEscena(cartas, equipo, cartasEnTransito);
  const manoVisible = representacion.mano;
  const equipoVisible = representacion.equipo;
  const cantidadEnMano = manoVisible.length;

  const encuadre = useMemo(() => {
    const altoMesa = Math.max(1, size.height - altoCabecera);
    const aspecto = size.width / altoMesa;
    // Conserva un ancho de mesa parecido en distintas pantallas horizontales.
    const fov = MathUtils.clamp(
      MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(36) / 2) * 2.8 / aspecto)),
      18,
      65
    );
    const referencia = new PerspectiveCamera(fov, aspecto, 0.1, 50);
    referencia.position.set(0, 6.5, 7.5);
    referencia.lookAt(0, 0, 1.5);
    // Extiende la vista sobre la cabecera conservando el encuadre anterior de la mesa.
    referencia.setViewOffset(size.width, altoMesa, 0, -altoCabecera, size.width, size.height);

    const direccion = referencia.getWorldDirection(new Vector3());
    const arriba = new Vector3(0, 1, 0).applyQuaternion(referencia.quaternion);
    const altura = 2 * 6 * Math.tan(MathUtils.degToRad(fov) / 2);
    const escalaMano = altura * 0.38 / 1.96;
    const centroMano = referencia.position.clone()
      .addScaledVector(direccion, 6)
      .addScaledVector(arriba, -altura * 0.25);
    const alturaInspeccion = 2 * 4 * Math.tan(MathUtils.degToRad(fov) / 2);

    // Situamos el apoyo del dado en la zona central libre del tablero.
    const puntoDado = new Vector3(0, -0.1556, 0.5).unproject(referencia);
    const posicionDado = new Ray(referencia.position.clone(),
      puntoDado.sub(referencia.position).normalize()).intersectPlane(
        new Plane(new Vector3(0, 1, 0), -0.046), new Vector3()
      );

    const puntoReposo = new Vector3(-0.38, 0.23, 0.5).unproject(referencia);
    const reposoDado = new Ray(referencia.position.clone(),
      puntoReposo.sub(referencia.position).normalize()).intersectPlane(
        new Plane(new Vector3(0, 1, 0), -0.046), new Vector3()
      );

    return {
      posicionReposoDado: reposoDado.toArray(),
      posicionDado: posicionDado.toArray(),
      referencia,
      centroMano,
      haciaCamara: direccion.clone().negate(),
      escalaMano,
      separacion: Math.min(1.36 * escalaMano * 0.78,
        Math.max(0, (altura * aspecto * 0.49 - 1.56 * escalaMano) / Math.max(1, cantidadEnMano - 1))),
      inspeccion: referencia.position.clone().addScaledVector(direccion, 4).toArray(),
      escalaInspeccion: alturaInspeccion * 0.78 / 1.96,
    };
  }, [size.width, size.height, cantidadEnMano, altoCabecera]);


  const distribucion = manoVisible.map((carta, indice) => {
        const desplazamiento = indice - (cantidadEnMano - 1) / 2;
        // Limitamos la profundidad total para que una mano grande no se acerque a la cámara.
        const pasoProfundidad = Math.min(
          encuadre.escalaMano * 0.12,
          0.6 / Math.max(1, cantidadEnMano - 1)
        );
        const profundidad = desplazamiento * pasoProfundidad;
        const factorPerspectiva = (6 - profundidad) / 6;
        const posicion = encuadre.centroMano.clone()
          .addScaledVector(encuadre.haciaCamara, profundidad);
        posicion.x += desplazamiento * encuadre.separacion * factorPerspectiva;
    return { carta, posicion: posicion.toArray(),
      escala: encuadre.escalaMano * factorPerspectiva,
      inclinacion: MathUtils.clamp(-desplazamiento * 0.045, -0.09, 0.09) };
  });
  const posicionesMano = distribucion.map((elemento) => elemento.posicion);
  // Una sola lista con claves estables: salir de la mano no recrea la carta en vuelo.
  const cartasVisibles = [
    ...distribucion.map((elemento, indiceMano) => ({ ...elemento, indiceMano })),
    ...(equipoVisible ? [{ carta: equipoVisible, posicion: [0, 0, 0], escala: 1,
      inclinacion: 0, indiceMano: -1, zonaReposo: "zona-equipo-ignacio" }] : []),
    ...representacion.transito.map((carta) => ({
      carta, posicion: [0, 0, 0], escala: 1, inclinacion: 0, indiceMano: -1,
    })),
  ];

  return (
    <>
      <CamaraPerspectiva makeDefault manual aspect={encuadre.referencia.aspect}
        view={encuadre.referencia.view} position={[0, 6.5, 7.5]}
        rotation={[encuadre.referencia.rotation.x, 0, 0]}
        fov={encuadre.referencia.fov} near={0.1} far={50} />
      <color attach="background" args={["#101e20"]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[-4, 9, 5]} intensity={2.4} castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-9} shadow-camera-right={9}
        shadow-camera-top={9} shadow-camera-bottom={-9}
        shadow-normalBias={0.04} />
      {/* En pantallas muy anchas acercamos los montones para mantenerlos visibles. */}
      <Mesa
        desplazamientoMazos={MathUtils.clamp((size.width / Math.max(1, size.height - altoCabecera) - 2.4) * 4, 0, 2.5)}
        cantidadMazo={cantidadMazo}
        descarte={descarte} cantidadDescarte={cantidadDescarte}
        reciclajeMazo={reciclajeMazo}
        alFinalizarReciclaje={alFinalizarReciclaje}
        ultimaDescartada={ultimaDescartada}
        cartaSeleccionada={cartaSeleccionada}
        alSeleccionarCarta={alSeleccionarCarta}
        posicionInspeccion={encuadre.inspeccion}
        escalaInspeccion={encuadre.escalaInspeccion}
        rotacionInspeccion={encuadre.referencia.rotation.x}
      />
      <ZonasJugadores jugadores={jugadores} />
      <Dado3D tirada={tiradaDado}
        posicionReposo={encuadre.posicionReposoDado}
        posicionCentro={encuadre.posicionDado}
        alFinalizar={alFinalizarTirada} alVolver={alVolverDado} />

      {/* Los robos ajenos usan un actor sin datos de la cara de la carta. */}
      {Object.values(movimientosCartas)
        .filter((movimiento) => movimiento.tipo === "ROBO_OCULTO")
        .map((movimiento) => (
          <CartaOcultaEnVuelo key={movimiento.id} movimiento={movimiento}
            alFinalizar={alFinalizarMovimiento} />
        ))}

      {cartasVisibles.map(({ carta, posicion, escala, inclinacion, indiceMano, zonaReposo }) => (
        <Carta3D key={carta.id} carta={carta} posicion={posicion}
          indiceMano={indiceMano} posicionesMano={posicionesMano}
          alReordenar={indiceMano >= 0 && !bloquearMano ? alReordenarCarta : undefined}
          zonaReposo={zonaReposo}
          puedeEquiparse={cartasEquipables.includes(carta.id)}
          alEquipar={alEquiparCarta}
          alCambiarArrastreEquipo={alCambiarArrastreEquipo}
          textoAccion={carta.id === equipoVisible?.id ? "DESEQUIPAR" : carta.categoria === "EQUIPO" ? "EQUIPAR" : "USAR"}
          movimiento={movimientosCartas[carta.id]}
          alFinalizarMovimiento={alFinalizarMovimiento}
          inclinacion={inclinacion}
          rotacionEnMano={encuadre.referencia.rotation.x - 0.07}
          seleccionada={cartaSeleccionada === carta.id}
          alSeleccionar={alSeleccionarCarta} alUsar={alUsarCarta}
          puedeUsarse={cartasUtilizables.includes(carta.id)}
          escalaEnMano={escala}
          posicionAmpliada={encuadre.inspeccion}
          escalaAmpliada={encuadre.escalaInspeccion}
          rotacionAmpliada={encuadre.referencia.rotation.x} />
      ))}
    </>
  );
}

export default function EscenaJuego(props) {
  return (
    <Canvas style={{ pointerEvents: props.reciclajeMazo ? "none" : "auto" }} shadows dpr={[1, 1.5]} camera={{ near: 0.1, far: 50 }}
      resize={{ offsetSize: true }}
      onPointerMissed={() => props.alSeleccionarCarta(null)}>
      <ContenidoEscena {...props} />
    </Canvas>
  );
}
