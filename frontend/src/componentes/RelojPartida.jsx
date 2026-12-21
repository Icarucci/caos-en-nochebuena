export default function RelojPartida({ minutos }) {
  const valor = Math.max(0, Math.min(1440, minutos));
  const hora = `${String(Math.floor(valor / 60)).padStart(2, "0")}:${String(valor % 60).padStart(2, "0")}`;

  return (
    <section className="reloj-partida" aria-label={`Hora de la partida: ${hora}`}>
      <div className="linea-horaria" aria-hidden="true">
        {Array.from({ length: 25 }, (_, indice) => (
          <span key={indice} className="marca-horaria" style={{ left: `${indice / 24 * 100}%` }}>
            {indice % 3 === 0 && <small>{String(indice).padStart(2, "0")}:00</small>}
          </span>
        ))}
        <span className="indicador-horario" style={{ left: `${valor / 1440 * 100}%` }}>
          <span className="hora-partida">{hora}</span>
        </span>
      </div>
    </section>
  );
}
