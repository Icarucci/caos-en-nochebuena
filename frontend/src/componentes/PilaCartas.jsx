import CartaApilada from "./CartaApilada";
import useRecursosPila from "../hooks/useRecursosPila";
import { capasPila, ESCALA_PILA } from "../graficos/pilasCartas";

export default function PilaCartas({ cantidad, cartas = [], bocaAbajo = true, ocultarSuperior = false }) {
  const recursos = useRecursosPila();
  const capas = capasPila(cantidad);
  return (
    <group>
      {capas.filter((_, indice) => !ocultarSuperior || indice < capas.length - 1)
        .map((capa) => (
          <group key={capa.indiceReal} position={[capa.x, capa.y, 0]}
            rotation={[-Math.PI / 2, 0, capa.giro]} scale={ESCALA_PILA}>
            <CartaApilada recursos={recursos} bocaAbajo={bocaAbajo}
              carta={cartas[capa.indiceReal]} />
          </group>
        ))}
    </group>
  );
}
