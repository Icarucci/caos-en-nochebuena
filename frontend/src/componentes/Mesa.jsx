import { RoundedBox } from "@react-three/drei";

import Etiqueta3D from "./Etiqueta3D";
import SuperficieMesa from "./SuperficieMesa";
import Carta3D from "./Carta3D";

export default function Mesa({
  desplazamientoMazos = 0,
  ultimaDescartada = null,
  cartaSeleccionada,
  alSeleccionarCarta,
  posicionInspeccion = [0, 2, 2.5],
  escalaInspeccion = 1.95,
  rotacionInspeccion = -1,
}) {
  const posicionDescarte = [1.15, 0.08, -2.6];

  // La carta está dentro del grupo del descarte.
  // Convertimos el destino de inspección a coordenadas locales.
  const inspeccionLocal = posicionInspeccion.map(
    (valor, eje) =>
      valor
      - posicionDescarte[eje]
      - (eje === 2 ? desplazamientoMazos : 0)
  );

  return (
    <group>
      {/* El tablero se prolonga hacia el jugador. */}
      <group scale={[1, 1, 1.5]} position={[0, 0, 2.5]}>
        {/* Base estructural. */}
        <SuperficieMesa
          ancho={16}
          fondo={10}
          radio={1.65}
          grosor={0.45}
          posicion={[0, -0.45, 0]}
          color="#70452e"
        />

        {/* Franja plana de madera. */}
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

        {/* Paño verde. */}
        <SuperficieMesa
          ancho={13.6}
          fondo={7.6}
          radio={0.9}
          grosor={0.045}
          posicion={[0, 0, 0]}
          color="#124b40"
        />

        {/* Reborde exterior elevado. */}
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

        {/* Filete entre el paño y la madera. */}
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

      <group position={[0, 0, desplazamientoMazos]}>
        {/* Mazo y referencia para las animaciones de robo. */}
        <RoundedBox
          name="zona-mazo"
          args={[1.35, 0.4, 1.8]}
          radius={0.05}
          position={[-1.15, 0.22, -2.6]}
          castShadow
        >
          <meshStandardMaterial color="#802e36" />
        </RoundedBox>

        {/* Zona de descarte. */}
        <group position={posicionDescarte}>
          {/*
            La referencia permanece aunque el descarte esté vacío.
            Así una carta puede animarse desde aquí al retirar la última.
          */}
          <RoundedBox
            name="zona-descarte"
            args={[1.35, 0.1, 1.8]}
            radius={0.04}
            visible={Boolean(ultimaDescartada)}
            castShadow
          >
            <meshStandardMaterial color="#e7d6b7" />
          </RoundedBox>

          {/* Solo mostramos e inspeccionamos la carta superior. */}
          {ultimaDescartada && (
            <Carta3D
              key={ultimaDescartada.id}
              carta={ultimaDescartada}
              posicion={[0, 0.065, 0]}
              inclinacion={0}
              rotacionEnMano={-Math.PI / 2}
              escalaEnMano={1.35 / 1.36}
              seleccionada={
                cartaSeleccionada === ultimaDescartada.id
              }
              alSeleccionar={alSeleccionarCarta}
              puedeUsarse={false}
              posicionAmpliada={inspeccionLocal}
              escalaAmpliada={escalaInspeccion}
              rotacionAmpliada={rotacionInspeccion}
            />
          )}
        </group>

        <group
          position={[-1.15, 0.3, -0.9]}
          scale={0.95}
        >
          <Etiqueta3D
            texto="MAZO"
            posicion={[0, 0, 0]}
          />
        </group>

        <group
          position={[1.15, 0.3, -0.9]}
          scale={0.95}
        >
          <Etiqueta3D
            texto="DESCARTE"
            posicion={[0, 0, 0]}
          />
        </group>
      </group>
    </group>
  );
}