import { lazy, Suspense } from "react";
import AccesoJuego from "./componentes/AccesoJuego";

// La escena pesada solo se descarga si se abre la vista de prueba.
const MesaDePrueba = lazy(() => import("./App.jsx"));

export default function Inicio() {
  const mostrarMesa = new URLSearchParams(location.search).get("vista") === "mesa";
  return <Suspense fallback={<p>Cargando mesa…</p>}>
    {mostrarMesa ? <MesaDePrueba /> : <AccesoJuego />}
  </Suspense>;
}
