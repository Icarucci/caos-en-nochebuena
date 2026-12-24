import useRecursosPila from "../hooks/useRecursosPila";

// Superficie redondeada, detrás del cuerpo de la carta.
// Desde el frente queda oculta; al girar aparece el dorso compartido.
export default function DorsoCarta() {
  const { cara, dorso } = useRecursosPila({ soloCara: true });

  return (
    <mesh geometry={cara} position={[0, 0, -0.011]} rotation={[0, Math.PI, 0]}>
      <meshStandardMaterial map={dorso} roughness={0.85} />
    </mesh>
  );
}
