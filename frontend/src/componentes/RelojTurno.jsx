import { useEffect, useRef, useState } from "react";
import { estadoTiempoTurno, formatearTiempoTurno, segundosHastaVencimiento } from "../utilidades/tiempoTurno";
import "../estilos/RelojTurno.css";

// Recibe el vencimiento del turno. En una partida real lo proporcionará el servidor.
// Este reloj muestra el tiempo: no decide el avance de turno ni las sanciones.
export default function RelojTurno({ jugador, venceEn = null, alVencer }) {
  const [ahora, setAhora] = useState(() => Date.now());
  const notificado = useRef(null);
  const segundos = segundosHastaVencimiento(venceEn, ahora);
  const tiempo = formatearTiempoTurno(segundos);
  const estado = estadoTiempoTurno(segundos);

  useEffect(() => {
    if (!Number.isFinite(venceEn)) return;
    function actualizar() {
      const instante = Date.now();
      setAhora(instante);
      if (instante >= venceEn) clearInterval(intervalo);
    }
    const intervalo = setInterval(actualizar, 250);
    // Al volver a la pestaña consultamos la fecha real: no acumulamos retraso.
    window.addEventListener("focus", actualizar);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener("focus", actualizar);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [venceEn]);

  useEffect(() => {
    if (segundos !== 0 || notificado.current === venceEn) return;
    notificado.current = venceEn;
    alVencer?.();
  }, [segundos, venceEn, alVencer]);

  return (
    <section className={`reloj-turno reloj-turno--${estado}`} role="timer" aria-live="off"
      aria-label={`Turno de ${jugador}. ${segundos === 0 ? "Tiempo agotado" : "Tiempo restante: " + tiempo}`}
      data-segundos={segundos ?? ""} data-vence-en={venceEn ?? ""}>
      <svg className="reloj-turno-icono" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle cx="18" cy="19" r="12" />
        <path d="M18 11v9l6 4M6 7l4-3m16 0 4 3" />
      </svg>
      <div className="reloj-turno-texto">
        <span title={`Turno de ${jugador}`}>Turno de {jugador}</span>
        <strong title={segundos === 0 ? "Tiempo agotado" : "Tiempo restante del turno"}>{tiempo}</strong>
      </div>
    </section>
  );
}
