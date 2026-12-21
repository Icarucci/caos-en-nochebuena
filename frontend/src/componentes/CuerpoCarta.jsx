import { useMemo } from "react";
import { Shape } from "three";

const OPCIONES = {
  depth: 0.02,
  bevelEnabled: false,
  curveSegments: 16,
  steps: 1,
};

export default function CuerpoCarta({
  colorMarco,
  intensidadBrillo = 0,
}) {
  const forma = useMemo(() => {
    const x = 1.36 / 2;
    const y = 1.96 / 2;
    const radio = 0.1;
    const figura = new Shape();

    // Contorno de la carta con esquinas redondeadas.
    figura.moveTo(-x + radio, -y);
    figura.lineTo(x - radio, -y);
    figura.quadraticCurveTo(x, -y, x, -y + radio);

    figura.lineTo(x, y - radio);
    figura.quadraticCurveTo(x, y, x - radio, y);

    figura.lineTo(-x + radio, y);
    figura.quadraticCurveTo(-x, y, -x, y - radio);

    figura.lineTo(-x, -y + radio);
    figura.quadraticCurveTo(-x, -y, -x + radio, -y);
    figura.closePath();

    return figura;
  }, []);

  return (
    <mesh position={[0, 0, -0.01]} castShadow receiveShadow>
      <extrudeGeometry args={[forma, OPCIONES]} />

      {/* Material de las caras: conserva el color de categoría. */}
      <meshStandardMaterial
        attach="material-0"
        color={colorMarco}
        emissive={colorMarco}
        emissiveIntensity={intensidadBrillo}
        roughness={0.6}
      />

      {/* Material exclusivo del canto. */}
      <meshStandardMaterial
        attach="material-1"
        color="#111111"
        roughness={0.75}
      />
    </mesh>
  );
}