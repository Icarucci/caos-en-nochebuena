export default function FilaJugadores({ jugadores, jugadorActivo }) {
  return (
    <section
      className="fila-jugadores"
      aria-label="Jugadores"
      style={{
        gridTemplateColumns: `repeat(${jugadores.length}, minmax(0, 1fr))`,
      }}
    >
      {jugadores.map((jugador) => (
        <article
          key={jugador.id}
          id={`panel-jugador-${jugador.id}`}
          className={`panel-jugador${
            jugador.id === jugadorActivo ? " panel-jugador--activo" : ""
          }`}
        >
          <span className="avatar-jugador" aria-hidden="true">
            {jugador.nombre.slice(0, 1)}
          </span>

          <strong className="nombre-jugador">
            {jugador.nombre}
          </strong>

          <span
            className="vidas-jugador"
            aria-label={`${jugador.vidas} vidas`}
          >
            {"♥".repeat(jugador.vidas)}
          </span>

          <span className="cartas-jugador">
            {jugador.cartas} cartas
          </span>

          <span
            className="equipo-jugador"
            title={jugador.equipo ?? "Sin equipo"}
          >
            {jugador.equipo ?? "Sin equipo"}
          </span>

          {/* Solo se muestra un rol que ya sea público. */}
          {jugador.rolPublico && (
            <span className="rol-publico">
              {jugador.rolPublico}
            </span>
          )}
        </article>
      ))}
    </section>
  );
}