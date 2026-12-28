import { useCallback, useEffect, useMemo, useState } from "react";
import EscenaJuego from "./EscenaJuego";
import FilaJugadores from "./FilaJugadores";
import PanelJugadorPropio from "./PanelJugadorPropio";
import PanelActividad from "./PanelActividad";
import PantallaAdaptable from "./PantallaAdaptable";
import RelojTurno from "./RelojTurno";
import RelojPartida from "./RelojPartida";
import AvisoAccion from "./AvisoAccion";
import InspeccionJugador from "./InspeccionJugador";
import SeleccionObjetivo from "./SeleccionObjetivo";
import VentanaMesa from "./VentanaMesa";
import BolaDeNieveEnVuelo from "./BolaDeNieveEnVuelo";
import "../estilos/App.css";
import "../estilos/CabeceraPartida.css";
import "../estilos/MesaPartida.css";
import { cantidadCartasPresentadas } from "../servicios/estadoMesa";
import { objetivosContraEquipo, comandoContraEquipo } from "../utilidades/accionesEquipo";
import { objetivosIntercambio, comandoIntercambio } from "../utilidades/intercambios";
import { puedeUsarRegaloEquivocado, comandoRegaloEquivocado } from "../utilidades/regalosEquivocados";

import { objetivosCarbon, comandoCarbon } from "../utilidades/carbones";
import { esperasRenovacionMano } from "../utilidades/renovacionMano";

const activas = new Set(["EL_MEAN_MACHINE", "HOLLY_MOLLY", "LA_TRANSA", "ZAFARONI", "LA_DEFENSORA", "ARGENTO", "EL_CHINO_CIRUJANO"]);
function presentarHabilidad(habilidad) {
  if (!habilidad) return null;
  return { ...habilidad, tipo: activas.has(habilidad.id) ? "ACTIVA" : "PASIVA", imagen: habilidad.id === "ZAFARONI" ? "/images/habilidades/zafaroni.png" : undefined };
}

// Contenedor real separado del prototipo. No importa datos ni reglas de pruebas.
export default function MesaPartida({ estado, sesion, conectado, aviso, alEnviar, alReconectar, alSalir, alFinalizarMovimiento, alFinalizarCombateVisual }) {
  const mesa = estado.mesa;
  const [seleccionada, setSeleccionada] = useState(null);
  const [inspeccionado, setInspeccionado] = useState(null);
  const [ordenLocal, setOrdenLocal] = useState([]);
  const [objetivo, setObjetivo] = useState(null);
  const [arrastreEquipo, setArrastreEquipo] = useState(null);
  const [descarteFinal, setDescarteFinal] = useState(null);
  const [confirmandoSalida, setConfirmandoSalida] = useState(false);
  const [equipoPendiente, setEquipoPendiente] = useState(null);
  useEffect(() => {
    if (!equipoPendiente) return;
    // La espera solo conserva la pose; Java sigue decidiendo si se equipa.
    // Una respuesta perdida no puede dejar la mano bloqueada indefinidamente.
    const temporizador = window.setTimeout(() => setEquipoPendiente(null), 8000);
    return () => window.clearTimeout(temporizador);
  }, [equipoPendiente]);
  const turno = mesa.turno;
  // El permiso del servidor no sustituye la identidad del jugador de turno.
  const esMiTurno = turno?.nombre === sesion.nombre;
  const terminado = Boolean(mesa.resultado);
  const listo = mesa.version >= 1 && mesa.manoRecibida && turno && estado.rol && estado.habilidad && mesa.vidas[sesion.nombre] !== undefined;
  const hayMovimientos = mesa.cartasDescartandose.length > 0 || mesa.combateVisual.length > 0 || mesa.cartasRobandose.length > 0 || mesa.cartasEquipandose.length > 0;
  const pendienteVigente = equipoPendiente && conectado && !terminado
    && equipoPendiente.rechazos === mesa.rechazosEquipo
    && mesa.mano.some(c => c.id === equipoPendiente.id) ? equipoPendiente : null;
  const bloquear = Boolean(pendienteVigente) || !conectado || terminado || !listo || mesa.eleccion || hayMovimientos;
  const miId = "ignacio"; // Identificador visual del anclaje propio, independiente del nombre real.
  const cartas = useMemo(() => {
    const posiciones = new Map(ordenLocal.map((id, indice) => [id, indice]));
    return [...mesa.mano].sort((a, b) => (posiciones.get(a.id) ?? Infinity) - (posiciones.get(b.id) ?? Infinity));
  }, [mesa.mano, ordenLocal]);
  const habilidad = presentarHabilidad(estado.habilidad);
  const equipo = mesa.equipos[sesion.nombre] ?? null;
  const identificadorVisual = useCallback(nombre => nombre === sesion.nombre ? "ignacio" : `rival-${encodeURIComponent(nombre)}`, [sesion.nombre]);
  const primerDescarte = mesa.cartasDescartandose[0];
  const primerCombate = mesa.combateVisual[0];
  const primerRobo = mesa.cartasRobandose[0];
  const primerEquipo = mesa.cartasEquipandose[0];
  // Una sola secuencia de presentación, sin cambiar el orden lógico de Java.
  const ordenActivo = Math.min(primerDescarte?.ordenVisual ?? Infinity,
    primerCombate?.ordenVisual ?? Infinity, primerRobo?.ordenVisual ?? Infinity,
    primerEquipo?.ordenVisual ?? Infinity);
  const tocaDescarte = primerDescarte?.ordenVisual === ordenActivo;
  const tocaRobo = primerRobo?.ordenVisual === ordenActivo;
  const loteActivo = tocaDescarte ? primerDescarte.lote : null;
  const combateActivo = listo && primerCombate?.ordenVisual === ordenActivo ? primerCombate : null;
  const animacionBola = useMemo(() => combateActivo?.tipo === "BOLA" ? {
    id: combateActivo.id, origenId: identificadorVisual(combateActivo.origen), destinoId: identificadorVisual(combateActivo.destino),
  } : null, [combateActivo, identificadorVisual]);
  const defensaActiva = combateActivo && combateActivo.tipo !== "BOLA" ? combateActivo : null;
  const efectosDefensa = defensaActiva ? {
    [identificadorVisual(defensaActiva.origen)]: { id: defensaActiva.id, tipo: defensaActiva.tipo },
  } : {};
  const ataqueMostrado = primerCombate?.tipo === "BOLA"
    ? { atacante: primerCombate.origen, objetivo: primerCombate.destino,
        segundos: mesa.ataque?.id === primerCombate.ataqueId ? mesa.ataque.segundos : undefined }
    : primerCombate ? null : mesa.ataque;
  const objetivoDestacado = primerCombate
    ? primerCombate.tipo === "BOLA" ? primerCombate.destino : primerCombate.origen
    : mesa.ataque?.objetivo;
  const cartasEnTransito = Object.fromEntries(mesa.cartasDescartandose.map(e => [e.carta.id, e.carta]));
  // Una salida propia conserva el mismo actor aunque el servidor ya la
  // haya retirado de nuestra mano o del equipo.
  for (const evento of mesa.cartasRobandose) {
    if (evento.saliente) cartasEnTransito[evento.carta.id] = evento.carta;
  }
  for (const evento of mesa.cartasEquipandose) cartasEnTransito[evento.carta.id] = evento.carta;
  const movimientosCartas = Object.fromEntries(mesa.cartasDescartandose.map(e => [e.carta.id, {
    id: e.id, cartaId: e.carta.id, tipo: "DESCARTE_CONFIRMADO", ordenVisual: e.ordenVisual,
    origen: { zona: e.zonaOrigen === "EQUIPO" && e.jugador === sesion.nombre ? "EQUIPO" : "MANO",
      jugadorId: identificadorVisual(e.jugador) },
    destino: { zona: "DESCARTE", alinearSuperior: true }, usarZonaOrigen: e.jugador !== sesion.nombre,
    enEspera: e.lote !== loteActivo, demora: e.demora,
    separarOrigen: e.zonaOrigen === "EQUIPO" && mesa.cartasEquipandose.some(n =>
      n.jugador === e.jugador && n.ordenVisual < e.ordenVisual),
  }]));
  for (const evento of mesa.cartasRobandose) {
    const movimiento = {
      id: evento.id, ordenVisual: evento.ordenVisual, tipo: evento.propio || evento.saliente
        ? evento.transferencia ? "TRANSFERENCIA_CONFIRMADA" : "ROBO_MAZO" : "ROBO_OCULTO",
      // El equipo rival se representa en su ficha pública; el propio tiene
      // un espacio 3D específico. Nunca fingimos un origen en el mazo.
      origen: evento.transferencia ? {
        zona: evento.zonaOrigen === "EQUIPO" && evento.origen === sesion.nombre ? "EQUIPO" : "MANO",
        jugadorId: identificadorVisual(evento.origen),
      } : { zona: "MAZO" },
      destino: { zona: "MANO", jugadorId: identificadorVisual(evento.jugador) },
      usarZonaOrigen: !evento.saliente, demora: evento.demora,
      enEspera: !tocaRobo || evento.lote !== primerRobo.lote,
    };
    // El actor propio usa la distribución final de la mano. El rival se
    // representa con CartaOcultaEnVuelo, que no recibe datos de la cara.
    if (evento.propio || evento.saliente) {
      const anterior = movimientosCartas[evento.carta.id];
      // Una carta puede volver a transferirse mientras un observador todavía
      // ve el vuelo anterior. Su único actor atiende primero el evento más viejo.
      if (!anterior || anterior.ordenVisual > movimiento.ordenVisual) movimientosCartas[evento.carta.id] = movimiento;
    }
    else movimientosCartas[evento.id] = movimiento;
  }
  for (const evento of mesa.cartasEquipandose) {
    const propio = evento.jugador === sesion.nombre;
    const movimiento = { id: evento.id, tipo: "EQUIPAR_CONFIRMADO", ordenVisual: evento.ordenVisual,
      origen: { zona: "MANO", jugadorId: identificadorVisual(evento.jugador) },
      destino: { zona: propio ? "EQUIPO" : "MANO", jugadorId: identificadorVisual(evento.jugador) },
      usarZonaOrigen: !propio,
      origenVisual: propio && equipoPendiente?.id === evento.carta.id ? equipoPendiente.origenVisual : undefined,
      cartaId: evento.carta.id,
      ajusteOrigenZ: propio && equipoPendiente?.id === evento.carta.id ? 0.025 : 0,
      // Una carta soltada en el espacio ya está apoyada: no vuelve a elevarse.
      alturaArco: propio ? equipoPendiente?.id === evento.carta.id && equipoPendiente.desdeArrastre ? 0 : 0.5 : 0.08,
      enEspera: primerEquipo?.ordenVisual !== ordenActivo || evento.lote !== primerEquipo.lote };
    const anterior = movimientosCartas[evento.carta.id];
    if (!anterior || anterior.ordenVisual > movimiento.ordenVisual) movimientosCartas[evento.carta.id] = movimiento;
  }
  if (pendienteVigente && !movimientosCartas[pendienteVigente.id]) {
    // Mantiene la carta donde se soltó o se pulsó Equipar, sin regresar a mano
    // mientras llega la confirmación. La animación real toma luego ese origen.
    movimientosCartas[pendienteVigente.id] = {
      id: `esperar-equipo-${pendienteVigente.id}`, tipo: "EQUIPAR_PENDIENTE",
      origen: { zona: "MANO", jugadorId: miId }, destino: { zona: "EQUIPO", jugadorId: miId },
      origenVisual: pendienteVigente.origenVisual, ajusteOrigenZ: 0.025, enEspera: true,
    };
  }
  // Una mano recién confirmada no debe aparecer por detrás de las cartas
  // salientes mientras todavía se está preparando su animación de entrada.
  // Los vuelos reales siempre tienen prioridad sobre esta espera visual.
  for (const espera of esperasRenovacionMano(mesa, sesion.nombre, miId)) {
    if (!movimientosCartas[espera.cartaId]) movimientosCartas[espera.cartaId] = espera;
  }
  const cartasVisuales = cartas.filter(c => !cartasEnTransito[c.id]);
  const superiorVisible = mesa.superior && !cartasEnTransito[mesa.superior.id] ? mesa.superior : null;
  const nombres = mesa.orden.length ? mesa.orden : estado.jugadores.map(j => j.nombre);
  const jugadores = nombres.map(nombre => ({
    id: identificadorVisual(nombre), nombre,
    vidas: mesa.eliminadosPresentados.includes(nombre) ? 0 : mesa.vidasPresentadas[nombre] ?? mesa.vidas[nombre] ?? 0,
    maximoVidas: (nombre === mesa.papaNoel ? 4 : 3) + (mesa.habilidades[nombre]?.id === "SARAH_KOHINOOR" ? 1 : 0),
    cartas: cantidadCartasPresentadas(mesa, nombre),
    equipo: mesa.equipos[nombre]?.nombre ?? null,
    cartaEquipo: mesa.equipos[nombre] ?? null,
    habilidad: presentarHabilidad(mesa.habilidades[nombre]),
    rolPublico: nombre === mesa.papaNoel ? "Papá Noel" : mesa.eliminadosPresentados.includes(nombre) ? mesa.revelados[nombre] ?? null : null,
  }));
  const idsVisibles = [...cartas.map(c => c.id), equipo?.id, mesa.superior?.id];
  const seleccionActual = idsVisibles.includes(seleccionada) ? seleccionada : null;
  const equipoHabilitado = !bloquear ? mesa.equipables : [];
  const puedeResponder = !bloquear && mesa.ataque?.puedeResponder;
  const utilizables = !bloquear ? cartas.filter(c =>
    mesa.comidas.includes(c.id) || equipoHabilitado.includes(c.id)
    || objetivosContraEquipo(mesa, c.id, sesion.nombre).length > 0
    || objetivosIntercambio(mesa, c.id, sesion.nombre).length > 0
    || objetivosCarbon(mesa, c.id, sesion.nombre).length > 0
    || puedeUsarRegaloEquivocado(mesa, c.id, sesion.nombre)
    || (c.tipo === "BOLA_DE_NIEVE" && turno?.puedeAtacar)
    || (puedeResponder && ["ESQUIVAR", "DEVOLVER"].includes(c.tipo))
  ).map(c => c.id) : [];
  const objetivoVigente = objetivo && objetivo.turno === turno?.numero && !bloquear
    && (objetivo.tipo === "HABILIDAD" ? mesa.activable?.puede
      : objetivo.tipo === "EQUIPO" ? objetivo.revision === mesa.revisionAccionesEquipo
        && objetivosContraEquipo(mesa, objetivo.cartaId, sesion.nombre).length > 0
      : objetivo.tipo === "CARBON" ? objetivo.revision === mesa.revisionCarbones
        && objetivosCarbon(mesa, objetivo.cartaId, sesion.nombre).length > 0
      : objetivo.tipo === "INTERCAMBIO" ? objetivo.revision === mesa.revisionIntercambios
        && objetivosIntercambio(mesa, objetivo.cartaId, sesion.nombre).length > 0
        : turno?.puedeAtacar)
    ? objetivo : null;
  const objetivos = objetivoVigente?.tipo === "HABILIDAD"
    ? mesa.activable.objetivos.map(identificadorVisual)
    : objetivoVigente?.tipo === "EQUIPO"
      ? objetivosContraEquipo(mesa, objetivoVigente.cartaId, sesion.nombre).map(identificadorVisual)
      : objetivoVigente?.tipo === "CARBON"
        ? objetivosCarbon(mesa, objetivoVigente.cartaId, sesion.nombre).map(identificadorVisual)
      : objetivoVigente?.tipo === "INTERCAMBIO"
        ? objetivosIntercambio(mesa, objetivoVigente.cartaId, sesion.nombre).map(identificadorVisual)
        : jugadores.filter(j => j.nombre !== sesion.nombre && j.vidas > 0).map(j => j.id);
  const jugadorConsultado = jugadores.find(j => j.id === inspeccionado);
  const marcadas = (descarteFinal && descarteFinal.turno === turno?.numero ? descarteFinal.ids : []).filter(id => cartas.some(c => c.id === id));
  const mostrarDescarte = esMiTurno && descarteFinal?.turno === turno?.numero && turno?.puedeFinalizar && !bloquear;

  function seleccionarCarta(id) {
    setSeleccionada(id);
    // Abrir otra inspección cancela una selección anterior, incluso si sus
    // permisos acababan de desaparecer y ya no se dibujaba la selección.
    if (id) setObjetivo(null);
  }
  function solicitar(texto) {
    if (bloquear || !alEnviar(texto)) return false;
    setSeleccionada(null); setObjetivo(null); setDescarteFinal(null);
    return true;
  }
  function equipar(id, origenVisual, desdeArrastre = true) {
    if (!equipoHabilitado.includes(id) || !solicitar(`equipar-carta:${id}`)) return;
    if (origenVisual) setEquipoPendiente({ id, origenVisual, desdeArrastre, rechazos: mesa.rechazosEquipo });
  }
  function usar(carta, origenVisual) {
    if (!utilizables.includes(carta.id)) return;
    if (mesa.equipables.includes(carta.id)) return equipar(carta.id, origenVisual, false);
    if (mesa.comidas.includes(carta.id)) return solicitar(`usar-comida:${carta.id}`);
    if (["ESQUIVAR", "DEVOLVER"].includes(carta.tipo) && puedeResponder) return solicitar(`responder-ataque:${mesa.ataque.id}\n${carta.id}`);
    const regalo = comandoRegaloEquivocado(mesa, carta.id, sesion.nombre);
    if (regalo) { solicitar(regalo); return; }
    if (objetivosCarbon(mesa, carta.id, sesion.nombre).length) {
      setSeleccionada(null); setInspeccionado(null);
      setObjetivo({ tipo: "CARBON", cartaId: carta.id,
        revision: mesa.revisionCarbones, turno: turno.numero });
      return;
    }
    if (objetivosIntercambio(mesa, carta.id, sesion.nombre).length) {
      setSeleccionada(null); setInspeccionado(null);
      setObjetivo({ tipo: "INTERCAMBIO", cartaId: carta.id,
        revision: mesa.revisionIntercambios, turno: turno.numero });
      return;
    }
    if (objetivosContraEquipo(mesa, carta.id, sesion.nombre).length) {
      setSeleccionada(null); setInspeccionado(null);
      setObjetivo({ tipo: "EQUIPO", cartaId: carta.id, tipoCarta: carta.tipo,
        revision: mesa.revisionAccionesEquipo, turno: turno.numero });
      return;
    }
    if (carta.tipo === "BOLA_DE_NIEVE" && turno.puedeAtacar) {
      setSeleccionada(null); setInspeccionado(null);
      setObjetivo({ tipo: "ATAQUE", cartaId: carta.id, turno: turno.numero });
    }
  }
  function usarHabilidad() {
    const actual = mesa.activable;
    if (bloquear || !actual?.puede) return;
    if (actual.requiereObjetivo) {
      setSeleccionada(null); setInspeccionado(null);
      setObjetivo({ tipo: "HABILIDAD", turno: turno.numero });
    } else solicitar(`usar-habilidad:${actual.id}\n${actual.turno}\n`);
  }
  function elegirObjetivo(id) {
    const jugador = jugadores.find(j => j.id === id);
    if (!objetivoVigente || !objetivos.includes(id) || !jugador) return;
    if (objetivoVigente.tipo === "CARBON") {
      // Revalidamos si el rival se quedó sin cartas mientras elegíamos.
      const comando = comandoCarbon(mesa, objetivoVigente.cartaId, jugador.nombre, sesion.nombre);
      if (comando) solicitar(comando);
    } else if (objetivoVigente.tipo === "INTERCAMBIO") {
      const comando = comandoIntercambio(mesa, objetivoVigente.cartaId, jugador.nombre, sesion.nombre);
      if (comando) solicitar(comando);
    } else if (objetivoVigente.tipo === "EQUIPO") {
      // Revalidamos al tocar: el objetivo pudo perder su equipo mientras
      // estaba abierta la selección. Java vuelve a validar la solicitud real.
      const comando = comandoContraEquipo(mesa, objetivoVigente.cartaId, jugador.nombre, sesion.nombre);
      if (comando) solicitar(comando);
    } else if (objetivoVigente.tipo === "HABILIDAD") solicitar(`usar-habilidad:${mesa.activable.id}\n${mesa.activable.turno}\n${jugador.nombre}`);
    else if (cartas.some(c => c.id === objetivoVigente.cartaId)) solicitar(`lanzar-bola:${objetivoVigente.cartaId}\n${jugador.nombre}`);
  }
  function terminar() {
    if (bloquear || !esMiTurno || !turno?.puedeFinalizar) return;
    if (cartas.length > 4) setDescarteFinal({ turno: turno.numero, ids: [] });
    else solicitar("terminar-turno:");
  }
  function pedirAbandono() {
    // Cerramos otras inspecciones antes de presentar una única confirmación.
    setSeleccionada(null); setInspeccionado(null); setObjetivo(null); setDescarteFinal(null);
    setConfirmandoSalida(true);
  }
  function reordenar(id, destino) {
    const ids = cartas.map(c => c.id), indice = ids.indexOf(id);
    if (indice < 0) return;
    ids.splice(indice, 1); ids.splice(destino, 0, id); setOrdenLocal(ids);
  }

  return <PantallaAdaptable>
    <main className={`pantalla-juego${seleccionActual ? " pantalla-juego--inspeccion" : ""}`} style={{ "--alto-superior": "200px" }}>
      {listo && <div className="escena" aria-label="Mesa real de cartas en 3D"><EscenaJuego
        jugadores={jugadores} cartas={cartasVisuales} equipo={equipo && !cartasEnTransito[equipo.id] ? equipo : null}
        altoCabecera={200}
        cartaSeleccionada={seleccionActual} alSeleccionarCarta={seleccionarCarta}
        cartasUtilizables={utilizables} cartasEquipables={equipoHabilitado}
        alUsarCarta={usar} alEquiparCarta={equipar} alReordenarCarta={reordenar}
        alCambiarArrastreEquipo={setArrastreEquipo} bloquearMano={bloquear}
        cantidadMazo={mesa.cantidadMazo} cantidadDescarte={mesa.cantidadDescarte}
        ultimaDescartada={superiorVisible}
        cartasEnTransito={cartasEnTransito} movimientosCartas={movimientosCartas}
        alFinalizarMovimiento={movimiento => {
          if (movimiento.tipo === "EQUIPAR_CONFIRMADO") {
            setEquipoPendiente(actual => actual?.id === movimiento.cartaId ? null : actual);
          }
          alFinalizarMovimiento(movimiento);
        }}
      /></div>}
      <header className="zona-superior">
        <div className="marca-juego marca-juego--real"><h1 className="logo-partida"><img src="/images/marca/logo-caos.webp" alt="Caos en Nochebuena" /></h1>
          {turno?.pausado ? <section className="reloj-turno reloj-turno--pausado" role="timer" aria-label="Turno en pausa"><div><span>Turno de {turno.nombre}</span><strong>{String(Math.floor(turno.segundos / 60)).padStart(2, "0")}:{String(turno.segundos % 60).padStart(2, "0")}</strong><small>Esperando respuesta</small></div></section>
            : <RelojTurno jugador={turno?.nombre ?? "Sin asignar"} venceEn={turno?.venceEn ?? null} />}
          <div className="controles-sala-real">
          <details className="menu-partida-real"><summary className="insignia">Sala {sesion.codigo}</summary><div>
            <a href={`/clasico/?sala=${encodeURIComponent(sesion.codigo)}`}>Abrir interfaz clásica</a>
            {!conectado && !terminado && <button onClick={alReconectar}>Reconectar</button>}
          </div></details>
          <button className="abandonar-partida-real" type="button" onClick={terminado ? alSalir : pedirAbandono}>
            {terminado ? "Volver al inicio" : "Abandonar partida"}
          </button>
          </div>
        </div>
        <div className="informacion-partida"><FilaJugadores jugadores={jugadores} jugadorActivo={identificadorVisual(turno?.nombre)}
          alInspeccionar={id => { setSeleccionada(null); setInspeccionado(id); }} jugadorInspeccionado={inspeccionado}
          seleccionando={Boolean(objetivoVigente)} objetivos={objetivos} alElegirObjetivo={elegirObjetivo}
          accionObjetivo={objetivoVigente?.tipo === "CARBON" ? "Usar Carbón contra"
            : objetivoVigente?.tipo === "INTERCAMBIO" ? "Intercambiar mano con"
            : objetivoVigente?.tipo === "EQUIPO" ? objetivoVigente.tipoCarta === "GRINCH" ? "Robar equipo a" : "Descartar equipo de"
            : "Atacar a"}
          efectosDefensa={efectosDefensa} alFinalizarDefensa={(_jugadorId, id) => alFinalizarCombateVisual(id)}
          jugadorDefendiendo={objetivoDestacado ? identificadorVisual(objetivoDestacado) : null}
          objetivoAtaque={objetivoDestacado ? identificadorVisual(objetivoDestacado) : null}
        /><RelojPartida minutos={Math.min(1440, (turno?.numero ?? 0) * 60)} /></div>
      </header>
      <section className="zona-juego" aria-label="Partida en línea"><div className="interfaz-mesa">
        {listo && <PanelJugadorPropio jugador={{ nombre: sesion.nombre, vidas: mesa.eliminadosPresentados.includes(sesion.nombre) ? 0 : mesa.vidasPresentadas[sesion.nombre] ?? mesa.vidas[sesion.nombre], rol: estado.rol.nombre }}
          efectoDefensa={efectosDefensa[miId]} alFinalizarDefensa={alFinalizarCombateVisual}
          habilidad={habilidad} equipo={equipo} arrastrandoEquipo={Boolean(arrastreEquipo)} alInspeccionarEquipo={seleccionarCarta}
          puedeUsarHabilidad={!bloquear && Boolean(mesa.activable?.puede)} alUsarHabilidad={usarHabilidad} alAbrirHabilidad={() => setSeleccionada(null)} />}
        <PanelActividad mensajes={estado.mensajes.map((m, i) => ({ ...m, id: i }))} alEnviar={texto => conectado && alEnviar(`chat:${texto}`)} />
        {ataqueMostrado && <AvisoAccion titulo={ataqueMostrado.objetivo === sesion.nombre ? "¡Te atacan!" : "Ataque en curso"} detalle={`${ataqueMostrado.atacante} ataca a ${ataqueMostrado.objetivo}`} segundos={ataqueMostrado.segundos} />}
        {primerCombate && primerCombate.tipo !== "BOLA" && <AvisoAccion titulo="¡Defensa!" detalle={`${primerCombate.origen} ${primerCombate.tipo === "DEVOLVER" ? "devolvió la bola" : "esquivó la bola"}.`} />}
        {!terminado && mesa.ataque?.objetivo === sesion.nombre && <button className="boton-recibir" disabled={bloquear || !mesa.ataque.puedeResponder} onClick={() => solicitar(`responder-ataque:${mesa.ataque.id}\n`)}>Recibir daño</button>}
        {esMiTurno && !mesa.ataque && !terminado && <button className="boton-recibir" disabled={bloquear || !turno?.puedeFinalizar} onClick={terminar}>Terminar turno</button>}
      </div></section>
      {objetivoVigente && <SeleccionObjetivo
        titulo={objetivoVigente.tipo === "CARBON" ? "Elegí quién descarta una carta"
          : objetivoVigente.tipo === "INTERCAMBIO" ? "Elegí con quién intercambiar tu mano"
          : objetivoVigente.tipo === "EQUIPO" ? objetivoVigente.tipoCarta === "GRINCH" ? "Elegí a quién robarle el equipo" : "Elegí a quién quitarle el equipo"
          : objetivoVigente.tipo === "HABILIDAD" ? "Elegí un jugador" : "Elegí a quién atacar"}
        detalle={objetivoVigente.tipo === "CARBON"
          ? "El jugador elegido descarta una carta al azar de su mano. Su equipo se mantiene."
          : objetivoVigente.tipo === "INTERCAMBIO"
          ? "Ambos recibirán la mano del otro. Los equipos se mantienen y esta carta va al descarte."
          : objetivoVigente.tipo === "EQUIPO" ? objetivoVigente.tipoCarta === "GRINCH"
            ? "El equipo elegido irá a tu mano. Tu equipo actual se mantiene."
            : "El equipo del jugador elegido irá al descarte."
          : "Tocá uno de los paneles iluminados para elegirlo."}
        alCancelar={() => setObjetivo(null)} />}
      {jugadorConsultado && !objetivoVigente && <InspeccionJugador jugador={jugadorConsultado} alCerrar={() => setInspeccionado(null)} />}
      {mostrarDescarte && <VentanaMesa titulo="Elegir descarte de fin de turno" alCerrar={() => setDescarteFinal(null)}>
        <h2>Descartá {Math.max(0, cartas.length - 4)} cartas</h2><p>Elegí las cartas que dejarás antes de terminar tu turno.</p>
        <div className="mesa-real-lista">{cartas.map(c => <label key={c.id}><input type="checkbox" checked={marcadas.includes(c.id)} onChange={() => setDescarteFinal({ turno: turno.numero, ids: marcadas.includes(c.id) ? marcadas.filter(id => id !== c.id) : [...marcadas, c.id] })} />{c.nombre}</label>)}</div>
        <button disabled={marcadas.length !== cartas.length - 4} onClick={() => solicitar(`terminar-turno:${marcadas.join(",")}`)}>Descartar y terminar</button><button onClick={() => setDescarteFinal(null)}>Cancelar</button>
      </VentanaMesa>}
      {!confirmandoSalida && (!listo || mesa.eleccion || (terminado && !hayMovimientos)) && <VentanaMesa titulo={terminado ? "Resultado de la partida" : "Estado de la partida"} centrada={terminado}>
        <h2>{terminado ? mesa.resultado.gano ? "¡Ganaste!" : "La partida terminó" : mesa.eleccion ? "Hay una elección pendiente" : "Recibiendo tu partida"}</h2>
        <p>{terminado ? mesa.resultado.motivo.replaceAll("_", " ") : mesa.eleccion ? "Continuá esta elección desde la interfaz clásica." : mesa.version < 1 ? "Actualizá y reiniciá Spring con los archivos de esta entrega." : "Esperando los datos del servidor…"}</p>
        {!terminado && <a href={`/clasico/?sala=${encodeURIComponent(sesion.codigo)}`}>Abrir interfaz clásica</a>}
        {!conectado && !terminado && <button onClick={alReconectar}>Reconectar</button>}
        <button onClick={terminado ? alSalir : pedirAbandono}>{terminado ? "Volver al inicio" : "Abandonar partida"}</button>
      </VentanaMesa>}
      {confirmandoSalida && <VentanaMesa titulo="Abandonar partida" alCerrar={() => setConfirmandoSalida(false)}>
        <h2>¿Querés abandonar la partida?</h2>
        <p>Tu jugador quedará fuera de esta partida y no podrás recuperar este asiento.</p>
        <button type="button" onClick={() => setConfirmandoSalida(false)}>Seguir jugando</button>
        <button type="button" onClick={() => { setConfirmandoSalida(false); alSalir(); }}>Sí, abandonar</button>
      </VentanaMesa>}
      {!terminado && (aviso || !conectado) && <p className="mesa-real-conexion" role="alert">{aviso || "Sin conexión"}{!conectado && !terminado && <button onClick={alReconectar}>Reconectar</button>}</p>}
      <BolaDeNieveEnVuelo animacion={animacionBola} alFinalizar={alFinalizarCombateVisual} />
      <footer className="barra-inferior">{turno?.pausado ? "Reloj en pausa hasta resolver la acción" : conectado ? "Partida en línea" : "Conexión interrumpida"}</footer>
    </main>
  </PantallaAdaptable>;
}
