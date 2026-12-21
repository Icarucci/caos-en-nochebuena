import { RoundedBox } from "@react-three/drei";
import Etiqueta3D from "./Etiqueta3D";
import SuperficieMesa from "./SuperficieMesa";

export default function Mesa({ desplazamientoMazos = 0 }) {
  return (
    <group>
      {/* El tablero se prolonga hacia el jugador: el frente queda fuera del encuadre.
          Los mazos conservan sus proporciones porque están fuera de este grupo. */}
      <group scale={[1, 1, 1.5]} position={[0, 0, 2.5]}>
        {/* Base estructural debajo de la mesa. */}
        <SuperficieMesa
          ancho={16}
          fondo={10}
          radio={1.65}
          grosor={0.45}
          posicion={[0, -0.45, 0]}
          color="#70452e"
        />

        {/* Franja plana de madera alrededor del paño.
            Su superficie termina a la misma altura que el verde. */}
        <SuperficieMesa
          ancho={15.1}
          fondo={9.1}
          radio={1.2}
          grosor={0.045}
          posicion={[0, 0, 0]}
          color="#855438"
          hueco={{
            ancho: 13.6,
            fondo: 7.6,
            radio: 0.9,
          }}
        />

        {/* Paño verde: misma altura que la franja plana de madera. */}
        <SuperficieMesa
          ancho={13.6}
          fondo={7.6}
          radio={0.9}
          grosor={0.045}
          posicion={[0, 0, 0]}
          color="#124b40"
        />

        {/* Reborde exterior elevado, por fuera de la madera plana. */}
        <SuperficieMesa
          ancho={16}
          fondo={10}
          radio={1.65}
          grosor={0.35}
          posicion={[0, 0.025, 0]}
          color="#633c28"
          hueco={{
            ancho: 15.1,
            fondo: 9.1,
            radio: 1.2,
          }}
        />

        {/* Filete fino entre el paño y la madera plana. */}
        <SuperficieMesa
          ancho={13.72}
          fondo={7.72}
          radio={0.96}
          grosor={0.003}
          posicion={[0, 0.046, 0]}
          color="#c5a163"
          hueco={{
            ancho: 13.6,
            fondo: 7.6,
            radio: 0.9,
          }}
        />

      </group>

      {/* Mazo y descarte con mayor presencia sobre la mesa. */}
      <group position={[0, 0, desplazamientoMazos]}>
        <RoundedBox
          args={[1.35, 0.4, 1.8]}
          radius={0.05}
          position={[-1.15, 0.22, -2.6]}
          castShadow
          name="zona-mazo"
        >
          <meshStandardMaterial color="#802e36" />
        </RoundedBox>

        <RoundedBox
          args={[1.35, 0.1, 1.8]}
          radius={0.04}
          position={[1.15, 0.08, -2.6]}
          castShadow
          name="zona-descarte"
        >
          <meshStandardMaterial color="#e7d6b7" />
        </RoundedBox>

        <group position={[-1.15, 0.3, -0.9]} scale={0.95}>
          <Etiqueta3D texto="MAZO" posicion={[0, 0, 0]} />
        </group>

        <group position={[1.15, 0.3, -0.9]} scale={0.95}>
          <Etiqueta3D texto="DESCARTE" posicion={[0, 0, 0]} />
        </group>
      </group>
    </group>
  );
}