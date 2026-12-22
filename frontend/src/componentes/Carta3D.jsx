import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { MathUtils, Quaternion, Vector3 } from "three";

import CuerpoCarta from "./CuerpoCarta";
import BrilloCarta from "./BrilloCarta";
import { crearTexturaCarta } from "../graficos/crearTexturaCarta";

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
  inclinacion = 0,
  seleccionada,
  alSeleccionar,
  alUsar,
  puedeUsarse = false,
  escalaEnMano = 1.28,
  rotacionEnMano = -0.95,
  posicionAmpliada = [0, 2, 2.5],
  escalaAmpliada = 1.95,
  rotacionAmpliada = -1,
}) {
  const grupo = useRef();

  // Conservamos estos valores al reordenar o iniciar un movimiento.
  const [posicionInicial] = useState(() => [...posicion]);

  const [rotacionInicial] = useState(() => [
    rotacionEnMano,
    0,
    inclinacion,
  ]);

  const [sobreCarta, setSobreCarta] = useState(false);

  const enMovimiento = Boolean(movimiento);
  const inspeccionando = seleccionada && !enMovimiento;

  // Controlador compartido para entradas y salidas.
  const controlaMovimiento = useMovimientoCarta({
    grupo,
    movimiento,
    posicionMano: posicion,
    escalaMano: escalaEnMano,
    rotacionMano: rotacionEnMano,
    inclinacion,
    alFinalizar: alFinalizarMovimiento,
  });

  const { giro, iniciarGiro, girando } =
    useGiroInspeccion(inspeccionando);

  const {
    arrastrando,
    posicionArrastre,
    escalaArrastre,
    iniciarArrastre,
    ignorarClick,
  } = useReordenarCarta({
    grupo,
    cartaId: carta.id,
    indiceMano,
    posicionesMano,
    habilitado:
      !seleccionada &&
      !enMovimiento &&
      typeof alReordenar === "function",
    alReordenar,
  });

  const textura = useMemo(
    () => crearTexturaCarta(carta),
    [carta]
  );

  useEffect(() => {
    return () => textura.dispose();
  }, [textura]);

  useFrame((_, delta) => {
    const objeto = grupo.current;

    // Durante un traslado, el controlador de movimientos
    // administra por completo la posición, rotación y escala.
    if (!objeto || controlaMovimiento.current) {
      return;
    }

    const destinoX = arrastrando
      ? posicionArrastre.current.x
      : inspeccionando
        ? posicionAmpliada[0]
        : posicion[0];

    const destinoY = arrastrando
      ? posicionArrastre.current.y
      : inspeccionando
        ? posicionAmpliada[1]
        : !enMovimiento && sobreCarta
          ? posicion[1] + 0.16
          : posicion[1];

    const destinoZ = arrastrando
      ? posicionArrastre.current.z
      : inspeccionando
        ? posicionAmpliada[2]
        : posicion[2];

    const escala = arrastrando
      ? escalaArrastre.current
      : inspeccionando
        ? escalaAmpliada
        : escalaEnMano;

    const rotacionX = arrastrando
      ? rotacionAmpliada
      : inspeccionando
        ? rotacionAmpliada + giro.current.x
        : rotacionEnMano;

    const rotacionY = inspeccionando ? giro.current.y : 0;

    const rotacionZ =
      inspeccionando || arrastrando ? 0 : inclinacion;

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

  const colorBorde = carta.esDefensa
    ? "#50e5eb"
    : "#a9854f";

  function usarCarta(evento) {
    evento.stopPropagation();

    const objeto = grupo.current;

    if (!objeto || enMovimiento || !puedeUsarse) return;

    // Guardamos la pose exacta al pulsar USAR.
    // Así el vuelo comienza aquí, aunque cambie la distribución de la mano.
    const origenVisual = {
      posicion: objeto
        .getWorldPosition(new Vector3())
        .toArray(),

      rotacion: objeto
        .getWorldQuaternion(new Quaternion())
        .toArray(),

      escala: objeto.getWorldScale(new Vector3()).x,
    };

    alUsar(carta, origenVisual);
  }

  return (
    <group
      ref={grupo}
      name={`carta-${carta.id}`}
      position={posicionInicial}
      rotation={rotacionInicial}
      onPointerDown={(evento) => {
        if (inspeccionando) {
          iniciarGiro(evento);
        } else {
          iniciarArrastre(evento);
        }
      }}
      onClick={(evento) => {
        evento.stopPropagation();

        if (
          !seleccionada &&
          !enMovimiento &&
          !ignorarClick()
        ) {
          alSeleccionar(carta.id);
        }
      }}
      onPointerOver={(evento) => {
        evento.stopPropagation();

        if (!enMovimiento) {
          setSobreCarta(true);
        }
      }}
      onPointerOut={() => setSobreCarta(false)}
    >
      {puedeUsarse &&
        !seleccionada &&
        !enMovimiento &&
        !arrastrando && (
          <BrilloCarta />
        )}

      <CuerpoCarta
        colorMarco={colorBorde}
        intensidadBrillo={
          inspeccionando ? 0.45 : carta.esDefensa ? 0.2 : 0
        }
      />

      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[1.23, 1.81]} />

        <meshStandardMaterial
          map={textura}
          roughness={0.9}
        />
      </mesh>

      {inspeccionando && !girando && (
        <>
          <Html
            position={[0.68, 0.98, 0.08]}
            center
            zIndexRange={[30, 21]}
            style={{ pointerEvents: "none" }}
          >
            <button
              className="cerrar-carta"
              type="button"
              aria-label={`Cerrar vista de ${carta.nombre}`}
              onPointerDown={(evento) => {
                evento.stopPropagation();
              }}
              onClick={(evento) => {
                evento.stopPropagation();
                alSeleccionar(null);
              }}
            >
              ×
            </button>
          </Html>

          {puedeUsarse && (
            <Html
              position={[0, -0.98, 0.08]}
              center
              zIndexRange={[30, 21]}
              style={{ pointerEvents: "none" }}
            >
              <button
                className="usar-carta"
                type="button"
                onPointerDown={(evento) => {
                  evento.stopPropagation();
                }}
                onClick={usarCarta}
              >
                USAR
              </button>
            </Html>
          )}
        </>
      )}
    </group>
  );
}