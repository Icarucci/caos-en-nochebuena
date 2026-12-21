import { useEffect, useRef, useState } from "react";

// El transporte de mensajes queda fuera del panel: se recibe como una función.
export default function PanelActividad({ mensajes, alEnviar }) {
  const [texto, setTexto] = useState("");
  const lista = useRef(null);
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes]);

  function enviar(evento) {
    evento.preventDefault();
    const contenido = texto.trim();
    if (!contenido) return;
    alEnviar(contenido);
    setTexto("");
  }

  return (
    <aside className="panel-actividad panel-mesa" aria-labelledby="titulo-actividad">
      <h2 id="titulo-actividad"><span aria-hidden="true">☰</span> Chat y actividad</h2>
      <ol className="mensajes-actividad" ref={lista} aria-live="polite" aria-relevant="additions text">
        {mensajes.map((mensaje) => (
          <li key={mensaje.id} className={mensaje.tipo === "SISTEMA" ? "evento-sistema" : ""}>
            {mensaje.autor && <strong>{mensaje.autor}: </strong>}{mensaje.texto}
          </li>
        ))}
      </ol>
      <form onSubmit={enviar} className="formulario-actividad">
        <label className="solo-lectores" htmlFor="mensaje-vista">Mensaje</label>
        <input id="mensaje-vista" value={texto} onChange={(evento) => setTexto(evento.target.value)}
          maxLength={200} placeholder="Escribí un mensaje…" autoComplete="off" required />
        <button type="submit" aria-label="Enviar mensaje" disabled={!texto.trim()}>➤</button>
      </form>
    </aside>
  );
}
