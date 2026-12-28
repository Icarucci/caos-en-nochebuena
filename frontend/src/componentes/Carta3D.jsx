import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { MathUtils, Quaternion, Vector3 } from "three";
import { crearTexturaCarta } from "../graficos/crearTexturaCarta";
import BrilloCarta from "./BrilloCarta";
import CuerpoCarta from "./CuerpoCarta";
import DorsoCarta from "./DorsoCarta";
import useGiroInspeccion from "../hooks/useGiroInspeccion";
import useMovimientoCarta from "../hooks/useMovimientoCarta";
import useReordenarCarta from "../hooks/useReordenarCarta";

export default function Carta3D({
  carta,
  posicion,
  indiceMano,
  posicionesMano,
  alReordenar,
  movimiento,
  alFinalizarMovimiento,
  inclinacion,
  seleccionada,
  alSeleccionar,
  alUsar,
  puedeUsarse = false,
  textoAccion = "USAR",
  puedeEquiparse = false,
  alEquipar,
  alCambiarArrastreEquipo,
  zonaReposo = null,
  escalaEnMano = 1.28,
  rotacionEnMano = -0.95,
  posicionAmpliada = [0, 2, 2.5],
  escalaAmpliada = 1.95,
  rotacionAmpliada = -1,
}) {
  const grupo = useRef();
  // La ubicación inicial se fija una sola vez; useFrame anima los destinos nuevos.
  const [posicionInicial] = useState(() => [...posicion]);
  const [rotacionInicial] = useState(() => [rotacionEnMano, 0, inclinacion]);
  useLayoutEffect(() => {
    const objeto = grupo.current;
    if (!objeto) return;
    // Solo el montaje aplica la pose inicial. Al pasar de la mano a equipo
    // o a tránsito, React no debe restaurar una pose vieja sobre la animada.
    objeto.position.fromArray(posicionInicial);
    objeto.rotation.fromArray(rotacionInicial);
  }, [posicionInicial, rotacionInicial]);
  const enMovimiento = Boolean(movimiento);
  const inspeccionando = seleccionada && !enMovimiento;
  const controlaMovimiento = useMovimientoCarta({
    grupo,
    movimiento,
    posicionMano: posicion,
    escalaMano: escalaEnMano,
    rotacionMano: rotacionEnMano,
    inclinacion,
    alFinalizar: alFinalizarMovimiento,
  });
  const { giro, iniciarGiro, girando } = useGiroInspeccion(inspeccionando);
  const [sobreCarta, setSobreCarta] = useState(false);
  const {
    arrastrando, posicionArrastre, escalaArrastre, iniciarArrastre, ignorarClick,
  } = useReordenarCarta({
    grupo, cartaId: carta.id, indiceMano, posicionesMano,
    habilitado: !seleccionada && !enMovimiento && typeof alReordenar === "function",
    alReordenar, puedeEquiparse, alEquipar, alCambiarArrastreEquipo,
  });

  // Solo regeneramos la imagen si cambian los datos de la carta.
  const textura = useMemo(
    () => crearTexturaCarta(carta),
    [carta]
  );

  useEffect(() => {
    // Liberamos la textura cuando deja de utilizarse.
    return () => textura.dispose();
  }, [textura]);

  useFrame(({ scene }, delta) => {
    const objeto = grupo.current;

    if (!objeto) return;
    // El vuelo controla también la visibilidad mientras espera un anclaje.
    if (controlaMovimiento.current) return;
    objeto.visible = true;

    if (zonaReposo && !inspeccionando && !arrastrando) {
      // Durante la vista previa mostramos solo la carta que se está arrastrando.
      objeto.visible = !document.getElementById("hueco-equipo-ignacio")?.hasAttribute("data-previsualizando");
      const referencia = scene.getObjectByName(zonaReposo);
      if (referencia) {
        const posicionDestino = referencia.getWorldPosition(new Vector3());
        const giroDestino = referencia.getWorldQuaternion(new Quaternion());
        let escalaDestino = referencia.getWorldScale(new Vector3()).x;

        if (objeto.parent) {
          objeto.parent.worldToLocal(posicionDestino);
          const giroPadre = objeto.parent.getWorldQuaternion(new Quaternion()).invert();
          giroDestino.premultiply(giroPadre);
          escalaDestino /= objeto.parent.getWorldScale(new Vector3()).x;
        }

        // Regresamos gradualmente al espacio de equipo al cerrar la inspección.
        const avance = 1 - Math.exp(-10 * delta);
        objeto.position.lerp(posicionDestino, avance);
        objeto.quaternion.slerp(giroDestino, avance);
        objeto.scale.setScalar(MathUtils.damp(objeto.scale.x, escalaDestino, 10, delta));
      }
      return;
    }

    const destinoX = arrastrando ? posicionArrastre.current.x
      : inspeccionando ? posicionAmpliada[0] : posicion[0];
    // La mano está elevada para poder inclinar las cartas sin atravesar la mesa.
    const destinoY = arrastrando ? posicionArrastre.current.y : inspeccionando
      ? posicionAmpliada[1]
      : !enMovimiento && sobreCarta
        ? posicion[1] + 0.16
        : posicion[1];

    const destinoZ = arrastrando ? posicionArrastre.current.z
      : inspeccionando ? posicionAmpliada[2] : posicion[2];

    // Las cartas de la mano también tienen más presencia.
    const escala = arrastrando ? escalaArrastre.current
      : inspeccionando ? escalaAmpliada : escalaEnMano;

    // Quedan inclinadas hacia el jugador en lugar de acostadas.
    // La carta ampliada orienta su cara hacia la nueva cámara.
    const rotacionX = arrastrando ? rotacionAmpliada : inspeccionando
      ? rotacionAmpliada + giro.current.x
      : rotacionEnMano;
    const rotacionY = inspeccionando ? giro.current.y : 0;
    const rotacionZ = inspeccionando || arrastrando ? 0 : inclinacion;

    objeto.position.x = MathUtils.damp(
      objeto.position.x, destinoX, 10, delta
    );
    objeto.position.y = MathUtils.damp(
      objeto.position.y, destinoY, 10, delta
    );
    objeto.position.z = MathUtils.damp(
      objeto.position.z, destinoZ, 10, delta
    );

    objeto.rotation.x = MathUtils.damp(
      objeto.rotation.x, rotacionX, 10, delta
    );
    objeto.rotation.y = MathUtils.damp(
      objeto.rotation.y, rotacionY, 10, delta
    );
    objeto.rotation.z = MathUtils.damp(
      objeto.rotation.z, rotacionZ, 10, delta
    );

    objeto.scale.setScalar(
      MathUtils.damp(objeto.scale.x, escala, 10, delta)
    );
  });

  // La selección conserva el color distintivo de la carta.
  const colorBorde = carta.esDefensa
  ? "#50e5eb"
  : "#a9854f";

  return (
    <group
      ref={grupo}
      name={`carta-${carta.id}`}
      onClick={(evento) => {
        evento.stopPropagation();
        // Arrastrar o tocar la carta ampliada conserva la inspección.
        if (!seleccionada && !enMovimiento && !ignorarClick()) alSeleccionar(carta.id);
      }}
      onPointerDown={(evento) => {
        if (inspeccionando) iniciarGiro(evento);
        else iniciarArrastre(evento);
      }}
      onPointerOver={(evento) => {
        evento.stopPropagation();
        if (!enMovimiento) setSobreCarta(true);
      }}
      onPointerOut={() => setSobreCarta(false)}
    >
      {/* Solo sugiere jugar cartas que realmente están habilitadas. */}
      {puedeUsarse && !seleccionada && !enMovimiento && !arrastrando && <BrilloCarta />}

      <CuerpoCarta
        colorMarco={colorBorde}
        intensidadBrillo={seleccionada ? 0.45 : carta.esDefensa ? 0.2 : 0}
      />

      {/* El reverso usa el mismo diseño que el mazo y los robos ocultos. */}
      <DorsoCarta />

      {/* El texto forma parte de la superficie 3D.
          Otra carta situada delante lo oculta correctamente. */}
      {/* Cara frontal, ligeramente por encima del cuerpo de la carta. */}
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[1.23, 1.81]} />
        <meshStandardMaterial map={textura} roughness={0.9} />
      </mesh>

      {/* Controles anclados a puntos de la carta, con tamaño legible en pantalla. */}
      {inspeccionando && !girando && (
        <>
          <Html position={[0.68, 0.98, 0.08]} center
            zIndexRange={[30, 21]} style={{ pointerEvents: "none" }}>
            <button className="cerrar-carta" type="button"
              aria-label={`Cerrar vista de ${carta.nombre}`}
              onPointerDown={(evento) => evento.stopPropagation()}
              onClick={(evento) => {
                evento.stopPropagation();
                alSeleccionar(null);
              }}>
              ×
            </button>
          </Html>
          {puedeUsarse && (
            <Html position={[0, -0.98, 0.08]} center
              zIndexRange={[30, 21]} style={{ pointerEvents: "none" }}>
              <button className="usar-carta" type="button"
                onPointerDown={(evento) => evento.stopPropagation()}
                onClick={(evento) => {
                  evento.stopPropagation();
                  const objeto = grupo.current;
                  if (!objeto) return;
                  alUsar(carta, {
                    posicion: objeto.getWorldPosition(new Vector3()).toArray(),
                    rotacion: objeto.getWorldQuaternion(new Quaternion()).toArray(),
                    escala: objeto.getWorldScale(new Vector3()).x,
                  });
                }}>
                {textoAccion}
              </button>
            </Html>
          )}
        </>
      )}
    </group>
  );
}
