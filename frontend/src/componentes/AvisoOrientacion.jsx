import { useEffect, useRef } from "react";

export default function AvisoOrientacion() {
  const aviso = useRef(null);

  useEffect(() => {
    const anterior = document.activeElement;
    aviso.current?.focus();
    return () => {
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  return (
    <section
      ref={aviso}
      className="aviso-orientacion"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orientacion-titulo"
      aria-describedby="orientacion-descripcion"
      tabIndex={-1}
    >
      <div className="aviso-orientacion-contenido">
        <svg className="aviso-orientacion-icono" viewBox="0 0 120 120" aria-hidden="true">
          <g className="aviso-orientacion-telefono" fill="none" stroke="currentColor" strokeWidth="3">
            <rect x="39" y="19" width="42" height="82" rx="8" />
            <path d="M53 27h14M56 92h8" strokeLinecap="round" />
          </g>
          <path d="M17 55A45 45 0 0 1 77 17M77 17l-4-11m4 11-12 3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 id="orientacion-titulo">Girá tu celular</h1>
        <p id="orientacion-descripcion">Caos en Nochebuena se juega en horizontal.</p>
        <span>Al girarlo, continuás donde estabas.</span>
      </div>
    </section>
  );
}
