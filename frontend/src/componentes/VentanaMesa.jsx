import { useEffect, useRef } from "react";

// El fondo queda inerte y el foco permanece en la ventana hasta cerrarla.
export default function VentanaMesa({ titulo, alCerrar, children, centrada = false }) {
  const fondo = useRef(null);
  useEffect(() => {
    const anterior = document.activeElement;
    const hermanos = [...fondo.current.parentElement.children]
      .filter(elemento => elemento !== fondo.current)
      .map(elemento => ({ elemento, inert: elemento.inert }));
    hermanos.forEach(({ elemento }) => { elemento.inert = true; });
    const primerControl = fondo.current.querySelector("button:not(:disabled), input:not(:disabled), a[href]");
    (primerControl ?? fondo.current).focus();
    return () => {
      hermanos.forEach(({ elemento, inert }) => { elemento.inert = inert; });
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  return <div ref={fondo} className="mesa-real-fondo" tabIndex={-1}
    onPointerDown={evento => {
      evento.stopPropagation();
      if (evento.target === evento.currentTarget) alCerrar?.();
    }}
    onKeyDown={evento => {
      if (evento.key === "Escape" && alCerrar) { evento.preventDefault(); alCerrar(); }
      if (evento.key !== "Tab") return;
      const controles = [...fondo.current.querySelectorAll("button:not(:disabled), input:not(:disabled), a[href]")];
      const primero = controles[0], ultimo = controles.at(-1);
      if (!primero) { evento.preventDefault(); return; }
      if (evento.shiftKey && document.activeElement === primero) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primero.focus(); }
    }}>
    <section className={`mesa-real-dialogo${centrada ? " mesa-real-dialogo--centrada" : ""}`} role="dialog" aria-modal="true" aria-label={titulo}>{children}</section>
  </div>;
}
