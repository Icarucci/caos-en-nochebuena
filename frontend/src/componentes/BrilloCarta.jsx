import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { Path, Vector2 } from "three";

const CANTIDAD_PUNTOS = 24;

// El indicador no debe interceptar los clics de la carta.
function ignorarRaycast() {}

export default function BrilloCarta() {
  const destello = useRef();
  const halo = useRef();
  const avance = useRef(0);
  const animacion = useRef(null);

  const datos = useMemo(() => {
    // Contorno ligeramente exterior al borde de la carta.
    const ancho = 0.7;
    const alto = 1;
    const radio = 0.12;

    const recorrido = new Path();

    recorrido.moveTo(-ancho + radio, -alto);
    recorrido.lineTo(ancho - radio, -alto);
    recorrido.quadraticCurveTo(ancho, -alto, ancho, -alto + radio);

    recorrido.lineTo(ancho, alto - radio);
    recorrido.quadraticCurveTo(ancho, alto, ancho - radio, alto);

    recorrido.lineTo(-ancho + radio, alto);
    recorrido.quadraticCurveTo(-ancho, alto, -ancho, alto - radio);

    recorrido.lineTo(-ancho, -alto + radio);
    recorrido.quadraticCurveTo(
      -ancho, -alto, -ancho + radio, -alto
    );

    return {
      recorrido,
      iniciales: recorrido
        .getSpacedPoints(CANTIDAD_PUNTOS - 1)
        .map((punto) => [punto.x, punto.y, 0.015]),
    };
  }, []);

  useFrame((_, delta) => {
    if (!destello.current || !halo.current) {
      return;
    }

    if (!animacion.current) {
      animacion.current = {
        punto: new Vector2(),
        posiciones: new Float32Array(CANTIDAD_PUNTOS * 3),
      };
    }

    // Una vuelta completa cada 2,8 segundos.
    avance.current = (avance.current + delta / 2.8) % 1;

    for (let indice = 0; indice < CANTIDAD_PUNTOS; indice++) {
      // Los puntos forman una pequeña estela detrás de la cabeza.
      const posicion = (
        avance.current - indice * 0.0035 + 1
      ) % 1;

      datos.recorrido.getPoint(posicion, animacion.current.punto);

      animacion.current.posiciones[indice * 3] = animacion.current.punto.x;
      animacion.current.posiciones[indice * 3 + 1] = animacion.current.punto.y;
      animacion.current.posiciones[indice * 3 + 2] = 0.015;
    }

    destello.current.geometry.setPositions(animacion.current.posiciones);
    halo.current.geometry.setPositions(animacion.current.posiciones);
  });

  return (
    <group>
      {/* Halo ancho y tenue alrededor del destello. */}
      <Line
        ref={halo}
        points={datos.iniciales}
        color="#ffc65c"
        lineWidth={8}
        transparent
        opacity={0.18}
        depthWrite={false}
        toneMapped={false}
        raycast={ignorarRaycast}
      />

      {/* Trazo dorado que recorre el borde. */}
      <Line
        ref={destello}
        points={datos.iniciales}
        color="#ffe49a"
        lineWidth={2.5}
        depthWrite={false}
        toneMapped={false}
        raycast={ignorarRaycast}
      />
    </group>
  );
}