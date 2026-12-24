import { useRef } from "react";
import CartaApilada from "./CartaApilada";
import useMovimientoCarta from "../hooks/useMovimientoCarta";
import useRecursosPila from "../hooks/useRecursosPila";

// Recibe solamente el movimiento público: nunca el contenido de la carta.
// Ambos lados muestran el dorso y el objeto no tiene controles de inspección.
export default function CartaOcultaEnVuelo({ movimiento, alFinalizar }) {
  const grupo = useRef(null);
  const recursos = useRecursosPila();

  useMovimientoCarta({
    grupo,
    movimiento,
    posicionMano: [0, 0, 0],
    escalaMano: 1,
    rotacionMano: -Math.PI / 2,
    inclinacion: 0,
    alFinalizar,
  });

  return (
    <group ref={grupo} name={`robo-oculto-${movimiento.id}`} rotation={[-Math.PI / 2, 0, 0]}>
      <CartaApilada recursos={recursos} bocaAbajo />
    </group>
  );
}
