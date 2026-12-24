import { useState } from "react";
import RelojTurno from "../componentes/RelojTurno";

// Solo la demostración inventa el vencimiento.
// La clave en App remonta este adaptador al cambiar el turno o reiniciarlo.
export default function RelojTurnoDePrueba({ jugador, duracion = 120, alVencer }) {
  const [venceEn] = useState(() => Date.now() + duracion * 1000);
  return <RelojTurno jugador={jugador} venceEn={venceEn} alVencer={alVencer} />;
}
