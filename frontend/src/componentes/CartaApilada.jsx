import { useEffect, useMemo } from "react";
import { crearTexturaCarta } from "../graficos/crearTexturaCarta";

// Carta decorativa: no tiene controles ni permite consultar cartas ocultas.
export default function CartaApilada({ carta, bocaAbajo = false, recursos }) {
  const textura = useMemo(() => (
    !bocaAbajo && carta ? crearTexturaCarta(carta) : null
  ), [carta, bocaAbajo]);
  useEffect(() => () => textura?.dispose(), [textura]);

  return (
    <group>
      <mesh geometry={recursos.cuerpo} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" color="#eee0c5" roughness={0.85} />
        <meshStandardMaterial attach="material-1" color="#b4a78f" roughness={0.9} />
      </mesh>
      <mesh geometry={recursos.cara} position={[0, 0, 0.0078]}>
        <meshStandardMaterial map={bocaAbajo ? recursos.dorso : textura}
          color={bocaAbajo || textura ? "#ffffff" : "#eee0c5"} roughness={0.85} />
      </mesh>
      <mesh geometry={recursos.cara} position={[0, 0, -0.0078]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial map={recursos.dorso} roughness={0.85} />
      </mesh>
    </group>
  );
}
