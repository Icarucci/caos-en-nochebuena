import { useMemo } from "react";
import { Path, Shape } from "three";

// Construye el contorno redondeado de una superficie.
function crearContorno(ancho, fondo, radio) {
  const mitadAncho = ancho / 2;
  const mitadFondo = fondo / 2;
  const curva = Math.min(radio, mitadAncho, mitadFondo);

  const figura = new Shape();

  figura.moveTo(-mitadAncho + curva, -mitadFondo);
  figura.lineTo(mitadAncho - curva, -mitadFondo);

  figura.quadraticCurveTo(
    mitadAncho, -mitadFondo,
    mitadAncho, -mitadFondo + curva
  );

  figura.lineTo(mitadAncho, mitadFondo - curva);

  figura.quadraticCurveTo(
    mitadAncho, mitadFondo,
    mitadAncho - curva, mitadFondo
  );

  figura.lineTo(-mitadAncho + curva, mitadFondo);

  figura.quadraticCurveTo(
    -mitadAncho, mitadFondo,
    -mitadAncho, mitadFondo - curva
  );

  figura.lineTo(-mitadAncho, -mitadFondo + curva);

  figura.quadraticCurveTo(
    -mitadAncho, -mitadFondo,
    -mitadAncho + curva, -mitadFondo
  );

  figura.closePath();

  return figura;
}

// Puede representar una superficie completa o un marco con hueco.
export default function SuperficieMesa({
  ancho,
  fondo,
  radio,
  grosor,
  posicion,
  color,
  hueco = null,
}) {
  const anchoHueco = hueco?.ancho ?? 0;
  const fondoHueco = hueco?.fondo ?? 0;
  const radioHueco = hueco?.radio ?? 0;

  const forma = useMemo(() => {
    const figura = crearContorno(ancho, fondo, radio);

    if (anchoHueco > 0 && fondoHueco > 0) {
      const interior = crearContorno(
        anchoHueco,
        fondoHueco,
        radioHueco
      );

      // El recorrido del hueco va en sentido contrario al exterior.
      const puntos = interior.getPoints(16).reverse();
      const perforacion = new Path(puntos);

      figura.holes.push(perforacion);
    }

    return figura;
  }, [
    ancho,
    fondo,
    radio,
    anchoHueco,
    fondoHueco,
    radioHueco,
  ]);

  const opciones = useMemo(() => ({
    depth: grosor,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 16,
  }), [grosor]);

  return (
    <mesh
      position={posicion}
      rotation={[-Math.PI / 2, 0, 0]}
      castShadow
      receiveShadow
    >
      <extrudeGeometry args={[forma, opciones]} />

      <meshStandardMaterial
        color={color}
        roughness={0.8}
      />
    </mesh>
  );
}