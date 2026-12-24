import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import CartaApilada from "./CartaApilada";
import useRecursosPila from "../hooks/useRecursosPila";
import { BASE_PILA, capasPila, ESCALA_PILA } from "../graficos/pilasCartas";

const DURACION = 3.8;
const suave = (valor) => MathUtils.smootherstep(MathUtils.clamp(valor, 0, 1), 0, 1);

// Las cartas inferiores vuelan; la superior del descarte sigue en Mesa.
export default function ReciclajeMazo({ evento, alFinalizar }) {
  const recursos = useRecursosPila();
  const grupos = useRef([]);
  const tiempo = useRef(0);
  const terminado = useRef(false);
  const reducido = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const capas = useMemo(() => capasPila(evento.cartas.length + 1).slice(0, -1), [evento.cartas.length]);
  const destinos = useMemo(() => capasPila(evento.cartas.length), [evento.cartas.length]);

  useFrame((_, delta) => {
    if (terminado.current) return;
    tiempo.current += Math.min(delta, 0.05);
    const t = reducido.current ? DURACION : tiempo.current;
    grupos.current.forEach((grupo, indice) => {
      if (!grupo) return;
      const capa = capas[indice];
      const destino = destinos[Math.min(indice, destinos.length - 1)];
      const levantar = suave(t / 0.8);
      const girar = suave((t - 0.8) / 0.6);
      const reunir = suave((t - 2.9) / 0.9);
      // Dos paquetes alternan sus posiciones durante la mezcla.
      const mezcla = t > 1.4 && t < 2.9
        ? Math.sin((t - 1.4) / 1.5 * Math.PI * 4)
          * Math.sin((t - 1.4) / 1.5 * Math.PI)
        : 0;
      const lado = indice % 2 === 0 ? -1 : 1;
      grupo.position.set(
        MathUtils.lerp(1.15 + capa.x, 0, levantar) + lado * mezcla * 0.48,
        MathUtils.lerp(BASE_PILA + capa.y, 1.05 + indice * 0.025, levantar),
        -2.6 + Math.sin(indice * 1.7) * mezcla * 0.08
      );
      if (t > 2.9) {
        grupo.position.x = MathUtils.lerp(0, -1.15 + destino.x, reunir);
        grupo.position.y = MathUtils.lerp(1.05 + indice * 0.025, BASE_PILA + destino.y, reunir);
      }
      // El reverso termina con la misma orientación que el mazo.
      grupo.rotation.set(
        -Math.PI / 2,
        MathUtils.lerp(0, Math.PI, girar),
        capa.giro * (1 - levantar) + lado * mezcla * 0.1
      );
    });
    if (t >= DURACION) {
      terminado.current = true;
      alFinalizar?.(evento.id);
    }
  });

  return (
    <group name="reciclaje-mazo">
      {capas.map((capa, indice) => (
        <group key={capa.indiceReal} ref={(objeto) => { grupos.current[indice] = objeto; }}
          position={[1.15 + capa.x, BASE_PILA + capa.y, -2.6]}
          rotation={[-Math.PI / 2, 0, capa.giro]} scale={ESCALA_PILA}>
          <CartaApilada recursos={recursos} carta={evento.cartas[capa.indiceReal]} />
        </group>
      ))}
    </group>
  );
}
