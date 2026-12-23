import "../estilos/HabilidadesDados.css";

// Indicador persistente del escudo otorgado por Yiya.
// Su consumo se resolverá desde App.
export default function EscudoHabilidad({
  activo = false,
}) {
  if (!activo) return null;

  return (
    <span
      className="escudo-habilidad"
      role="img"
      aria-label="Escudo activo: absorbe un punto de daño"
      title="Escudo activo: absorbe un punto de daño"
    >
      <svg
        viewBox="0 0 32 36"
        aria-hidden="true"
        focusable="false"
      >
        {/* Silueta del escudo. */}
        <path
          d="m16 2 13 5v10c0 8-6 13-13 17C9 30 3 25 3 17V7l13-5Z"
          fill="#19564d"
          stroke="#b9f6ff"
          strokeWidth="2"
        />

        {/* Símbolo central. */}
        <path
          d="M16 9v16M9 13l14 8M9 21l14-8"
          stroke="#eaffff"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}