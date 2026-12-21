import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { MathUtils } from "three";

import CuerpoCarta from "./CuerpoCarta";
import BrilloCarta from "./BrilloCarta";
import { crearTexturaCarta } from "../graficos/crearTexturaCarta";
import useGiroInspeccion from "../hooks/useGiroInspeccion";
import useEntradaCarta from "../hooks/useEntradaCarta";

export default function Carta3D({
  carta,
  posicion,
  movimientoEntrada,
  alFinalizarEntrada,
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

  // Estos valores se fijan al crear la carta.
  // Los destinos posteriores se animan mediante useFrame.
  const [posicionInicial] = useState(() => [...posicion]);

  const [rotacionInicial] = useState(() => [
    rotacionEnMano,
    0,
    inclinacion,
  ]);

  const [sobreCarta, setSobreCarta] = useState(false);

  // Durante la entrada no se permite inspeccionar ni usar la carta.
  const enMovimiento = Boolean(movimientoEntrada);
  const inspeccionando = seleccionada && !enMovimiento;

  // Se registra antes de la animación para colocar primero la carta
  // en la posición real de su origen.
  const inicioEntrada = useEntradaCarta({
    grupo,
    movimiento: movimientoEntrada,
    destino: posicion,
    escalaDestino: escalaEnMano,
    alFinalizar: alFinalizarEntrada,
  });

  const { giro, iniciarGiro, girando } =
    useGiroInspeccion(inspeccionando);

  // Solo regeneramos la imagen si cambian los datos de la carta.
  const textura = useMemo(
    () => crearTexturaCarta(carta),
    [carta]
  );

  useEffect(() => {
    return () => textura.dispose();
  }, [textura]);

  useFrame((_, delta) => {
    const objeto = grupo.current;

    // El primer frame de entrada debe mostrar el origen.
    if (!objeto || inicioEntrada.current) {
      return;
    }

    const destinoX = inspeccionando
      ? posicionAmpliada[0]
      : posicion[0];

    const destinoY = inspeccionando
      ? posicionAmpliada[1]
      : !enMovimiento && sobreCarta
        ? posicion[1] + 0.16
        : posicion[1];

    const destinoZ = inspeccionando
      ? posicionAmpliada[2]
      : posicion[2];

    const escala = inspeccionando
      ? escalaAmpliada
      : escalaEnMano;

    // El giro de inspección modifica la orientación,
    // manteniendo el centro de la carta.
    const rotacionX = inspeccionando
      ? rotacionAmpliada + giro.current.x
      : rotacionEnMano;

    const rotacionY = inspeccionando ? giro.current.y : 0;
    const rotacionZ = inspeccionando ? 0 : inclinacion;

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

  return (
    <group
      ref={grupo}
      name={`carta-${carta.id}`}
      position={posicionInicial}
      rotation={rotacionInicial}
      onPointerDown={iniciarGiro}
      onClick={(evento) => {
        evento.stopPropagation();

        // Arrastrar la carta ampliada conserva la inspección.
        if (!seleccionada && !enMovimiento) {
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
      {/* Solo brillan las cartas disponibles para usar. */}
      {puedeUsarse && !seleccionada && !enMovimiento && (
        <BrilloCarta />
      )}

      {/* Cara con color de categoría y canto negro. */}
      <CuerpoCarta
        colorMarco={colorBorde}
        intensidadBrillo={
          inspeccionando ? 0.45 : carta.esDefensa ? 0.2 : 0
        }
      />

      {/* El texto pertenece a la superficie 3D. */}
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[1.23, 1.81]} />
        <meshStandardMaterial
          map={textura}
          roughness={0.9}
        />
      </mesh>

      {/* Los controles se ocultan mientras se gira la carta. */}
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
                onClick={(evento) => {
                  evento.stopPropagation();
                  alUsar(carta);
                }}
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