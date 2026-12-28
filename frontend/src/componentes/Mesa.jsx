import PilaCartas from "./PilaCartas";
import ReciclajeMazo from "./ReciclajeMazo";
import { alturaPila, BASE_PILA, ESCALA_PILA } from "../graficos/pilasCartas";
import Etiqueta3D from "./Etiqueta3D";
import SuperficieMesa from "./SuperficieMesa";
import Carta3D from "./Carta3D";

export default function Mesa({
  desplazamientoMazos = 0,
  cantidadMazo = 0,
  descarte = [],
  cantidadDescarte = descarte.length,
  reciclajeMazo = null,
  alFinalizarReciclaje,
  ultimaDescartada = null,
  cartaSeleccionada,
  alSeleccionarCarta,
  posicionInspeccion = [0, 2, 2.5],
  escalaInspeccion = 1.95,
  rotacionInspeccion = -1,
}) {
  const posicionDescarte = [1.15, BASE_PILA, -2.6];
  const altoMazo = alturaPila(cantidadMazo);
  // Durante la mezcla, la carta superior conserva su altura original.
  const altoDescarte = alturaPila(reciclajeMazo ? reciclajeMazo.cartas.length + 1 : cantidadDescarte);
  // Carta3D está dentro del grupo del descarte: convertimos el destino a coordenadas locales.
  const inspeccionLocal = posicionInspeccion.map((valor, eje) =>
    valor - posicionDescarte[eje] - (eje === 2 ? desplazamientoMazos : 0)
  );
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

      {/* Montones compactos: dejan libre la zona central para las acciones. */}
      <group position={[0, 0, desplazamientoMazos]}>
        <group position={[-1.15, BASE_PILA, -2.6]}>
          {/* Referencia estable: no incluye las cartas que vuelan. */}
          <mesh name="zona-mazo" visible={false} position={[0, altoMazo / 2, 0]}>
            <boxGeometry args={[1.35, Math.max(0.001, altoMazo), 1.96 * ESCALA_PILA]} />
            <meshBasicMaterial />
          </mesh>
          <PilaCartas cantidad={cantidadMazo} />
        </group>

        <group position={posicionDescarte}>
          <mesh name="zona-descarte" visible={false} position={[0, altoDescarte / 2, 0]}>
            <boxGeometry args={[1.35, Math.max(0.001, altoDescarte), 1.96 * ESCALA_PILA]} />
            <meshBasicMaterial />
          </mesh>
          <PilaCartas cantidad={cantidadDescarte} cartas={descarte} bocaAbajo={false} ocultarSuperior />

          {/* Solo la carta superior se puede inspeccionar. */}
          {ultimaDescartada && (
            <Carta3D
              key={ultimaDescartada.id}
              carta={ultimaDescartada}
              posicion={[0, Math.max(0.01, altoDescarte - 0.007), 0]}
              inclinacion={0}
              rotacionEnMano={-Math.PI / 2}
              escalaEnMano={ESCALA_PILA}
              seleccionada={cartaSeleccionada === ultimaDescartada.id}
              alSeleccionar={alSeleccionarCarta}
              puedeUsarse={false}
              posicionAmpliada={inspeccionLocal}
              escalaAmpliada={escalaInspeccion}
              rotacionAmpliada={rotacionInspeccion}
            />
          )}
        </group>

        {reciclajeMazo && (
          <ReciclajeMazo key={reciclajeMazo.id} evento={reciclajeMazo} alFinalizar={alFinalizarReciclaje} />
        )}

        <group position={[-1.15, 0.3, -0.9]} scale={0.95}>
          <Etiqueta3D texto={`MAZO · ${cantidadMazo}`} posicion={[0, 0, 0]} />
        </group>

        <group position={[1.15, 0.3, -0.9]} scale={0.95}>
          <Etiqueta3D texto={`DESCARTE · ${cantidadDescarte}`} posicion={[0, 0, 0]} />
        </group>
      </group>
    </group>
  );
}