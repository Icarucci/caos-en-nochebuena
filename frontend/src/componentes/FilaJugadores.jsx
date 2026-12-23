import Vidas from "./Vidas";

export default function FilaJugadores({
  jugadores,
  jugadorActivo,
}) {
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
            jugador.id === jugadorActivo
              ? " panel-jugador--activo"
              : ""
          }`}
        >
          <span className="avatar-jugador" aria-hidden="true">
            {jugador.nombre.slice(0, 1)}
          </span>

          <strong className="nombre-jugador">
            {jugador.nombre}
          </strong>

          <span className="vidas-jugador">
            <Vidas cantidad={jugador.vidas} />
          </span>

          {/* Los datos y el rol comparten el mismo espacio. */}
          <div className="datos-jugador">
            <span className="cartas-jugador">
              {jugador.cartas} cartas
            </span>

            <span
              className="equipo-jugador"
              title={jugador.equipo ?? "Sin equipo"}
            >
              {jugador.equipo ?? "Sin equipo"}
            </span>

            {/* Usamos únicamente información pública. */}
            <span className="rol-revelado">
              <small>Rol</small>
              <strong>
                {jugador.rolPublico ?? "Revelando…"}
              </strong>
            </span>
          </div>

          {/* Mientras vive, conserva su distintivo público,
              como el de Papá Noel. Al eliminarse, el rol
              se muestra en el espacio inferior. */}
          {jugador.rolPublico && jugador.vidas > 0 && (
            <span className="rol-publico">
              {jugador.rolPublico}
            </span>
          )}
        </article>
      ))}
    </section>
  );
}