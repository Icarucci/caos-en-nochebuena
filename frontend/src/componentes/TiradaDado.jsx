import "../estilos/TiradaDado.css";

// Presenta el nombre de la habilidad y su resolución.
// El número y el efecto se revelan cuando el dado se detiene.
export default function TiradaDado({ tirada }) {
  if (!tirada) return null;

  const girando = tirada.fase === "GIRANDO";
  const retirando = tirada.fase === "RETIRANDO";

  const textoResultado =
    `Resultado: ${tirada.resultado}`
    + (
      tirada.explicacion
        ? ` · ${tirada.explicacion}`
        : ""
    );

  return (
    <section
      className={`tirada-dado-ui${
        retirando ? " tirada-dado-ui--saliendo" : ""
      }`}
      aria-label="Tirada de dado"
    >
      {/* Las tiradas de prueba conservan el título genérico. */}
      <h2>
        {tirada.nombreHabilidad ?? "Tirada de habilidad"}
      </h2>

      <p
        className="tirada-dado-resultado"
        role="status"
      >
        {girando ? "Lanzando…" : textoResultado}
      </p>
    </section>
  );
}