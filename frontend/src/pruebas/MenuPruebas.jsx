import { useEffect, useId, useRef } from "react";

// Agrupa los controles temporales sin ocupar el espacio del logo ni del reloj.
export default function MenuPruebas({ children }) {
  const menu = useRef(null);
  const resumen = useRef(null);
  const panelId = useId();

  useEffect(() => {
    function cerrarAlTocarFuera(evento) {
      if (menu.current?.open && !menu.current.contains(evento.target)) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", cerrarAlTocarFuera, true);
    return () => document.removeEventListener("pointerdown", cerrarAlTocarFuera, true);
  }, []);

  function cerrar() {
    menu.current.open = false;
    resumen.current?.focus();
  }

  return (
    <details ref={menu} className="menu-pruebas" onKeyDown={(evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        evento.stopPropagation();
        cerrar();
      }
    }}>
      <summary ref={resumen} aria-controls={panelId}>
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M2 5h16M2 10h16M2 15h16" />
          <circle cx="6" cy="5" r="2" /><circle cx="14" cy="10" r="2" /><circle cx="8" cy="15" r="2" />
        </svg>
        Pruebas
      </summary>
      <section className="menu-pruebas-panel" id={panelId} aria-label="Controles de prueba">
        <header><h2>Controles de prueba</h2>
          <button type="button" aria-label="Cerrar controles de prueba" onClick={cerrar}>×</button>
        </header>
        <div className="menu-pruebas-contenido">{children}</div>
      </section>
    </details>
  );
}
