import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { aplicarMensaje, borrarSesion, consultarSalas, crearSala, ERRORES_CONEXION, estadoInicialSala, guardarSesion, leerSesion, urlConexion } from "../servicios/salas";
import { obtenerRolPropio } from "../datos/roles";
import PantallaAdaptable from "./PantallaAdaptable";
import { finalizarDescarteVisual, finalizarCombateVisual, finalizarEquipoVisual, finalizarRoboVisual } from "../servicios/estadoMesa";
import "../estilos/AccesoJuego.css";

const MesaPartida = lazy(() => import("./MesaPartida"));

export default function AccesoJuego() {
  const [sesion, setSesion] = useState(leerSesion);
  const [nombre, setNombre] = useState(() => leerSesion()?.nombre ?? "");
  const [codigo, setCodigo] = useState(() => new URLSearchParams(location.search).get("sala")?.toUpperCase() ?? "");
  const [tipo, setTipo] = useState("PRIVADA");
  const [salas, setSalas] = useState([]);
  const [estado, setEstado] = useState(estadoInicialSala);
  const [conectado, setConectado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [actualizando, setActualizando] = useState(false);
  const [pendiente, setPendiente] = useState("");
  const conexion = useRef(null);
  const finalizada = useRef(false);
  const registro = useRef(null);
  const nombreInput = useRef(null);
  const finChat = useRef(null);
  const titulo = useRef(null);

  async function actualizarSalas() {
    setActualizando(true);
    try { setSalas(await consultarSalas()); setAviso(""); }
    catch (error) { setAviso(error.message); }
    finally { setActualizando(false); }
  }

  useEffect(() => {
    const controlador = new AbortController();
    consultarSalas(controlador.signal).then(setSalas).catch(error => {
      if (error.name !== "AbortError") setAviso(error.message);
    });
    return () => { controlador.abort(); conexion.current?.close(); conexion.current = null; };
  }, []);

  useEffect(() => { finChat.current?.scrollIntoView({ block: "nearest" }); }, [estado.mensajes]);
  useEffect(() => { titulo.current?.focus(); }, [estado.confirmada, estado.fase]);
  useEffect(() => {
    // Verificamos la reserva antes de ofrecer reconexión tras una recarga.
    if (!sesion || estado.confirmada) return;
    const controlador = new AbortController();
    fetch(`/api/salas/${encodeURIComponent(sesion.codigo)}/existe`, { signal: controlador.signal, cache: "no-store" })
      .then(respuesta => respuesta.ok ? respuesta.json() : Promise.reject(new Error("No se pudo comprobar la sala guardada.")))
      .then(existe => {
        if (!existe) { borrarSesion(sesion); setSesion(null); setAviso("La sala anterior ya no existe. Podés crear otra."); }
      }).catch(error => { if (error.name !== "AbortError") setAviso(error.message); });
    return () => controlador.abort();
  }, [sesion, estado.confirmada]);

  function enviar(texto) {
    if (conexion.current?.readyState !== WebSocket.OPEN) { setAviso("No hay conexión. Reconectate para continuar."); return false; }
    conexion.current.send(texto);
    return true;
  }

  function conectar(datos, accion) {
    // Cada intento invalida los eventos tardíos de la conexión anterior.
    const anterior = conexion.current;
    conexion.current = null;
    anterior?.close();
    setEstado(estadoInicialSala()); setConectado(false); setPendiente(""); setOcupado(true); setAviso("Conectando con la sala…");
    registro.current = { ...datos };
    finalizada.current = false;
    const socket = new WebSocket(urlConexion(datos, accion));
    conexion.current = socket;
    socket.onopen = () => { if (conexion.current === socket) setConectado(true); };
    socket.onmessage = evento => {
      if (conexion.current !== socket) return;
      const texto = evento.data;
      if (texto.startsWith("partida-terminada:")) finalizada.current = true;
      if (texto.startsWith("identificador:")) registro.current.identificador = texto.slice("identificador:".length);
      if (texto === "sala-confirmada") {
        guardarSesion(registro.current); setSesion({ ...registro.current }); setOcupado(false); setAviso("");
        history.replaceState(null, "", `?sala=${encodeURIComponent(datos.codigo)}`);
      }
      if (texto === "sala-abandonada") {
        borrarSesion(registro.current); setSesion(null); setEstado(estadoInicialSala()); setOcupado(false); setAviso("Saliste de la sala.");
        conexion.current = null; socket.close(); setConectado(false); history.replaceState(null, "", location.pathname); return;
      }
      if (texto.startsWith("rol-confirmado:") || texto.startsWith("habilidad-elegida:") || texto.startsWith("fase:")) setPendiente("");
      if (texto.startsWith("error:")) { setAviso(texto.slice(6)); setPendiente(""); }
      setEstado(actual => aplicarMensaje(actual, texto));
    };
    socket.onclose = evento => {
      if (conexion.current !== socket) return;
      conexion.current = null; setConectado(false); setOcupado(false); setPendiente("");
      setAviso(ERRORES_CONEXION[evento.code] ?? "Se perdió la conexión. Podés reconectarte sin perder tu lugar.");
      if (evento.code === 4014 && finalizada.current) return;
      if ([4013, 4014].includes(evento.code) || (accion && evento.code === 1008)) {
        borrarSesion(registro.current); setSesion(null); setEstado(estadoInicialSala()); history.replaceState(null, "", location.pathname);
      }
    };
    socket.onerror = () => { if (conexion.current === socket) setAviso("No pudimos conectar con el servidor Java."); };
  }

  function validarNombre() {
    if (!nombreInput.current?.reportValidity() || !nombre.trim()) { nombreInput.current?.focus(); return false; }
    return true;
  }

  async function crear() {
    if (!validarNombre()) return;
    setOcupado(true); setAviso("");
    try { const sala = await crearSala(tipo); conectar({ codigo: sala.codigo, nombre: nombre.trim() }); }
    catch (error) { setAviso(error.message); setOcupado(false); }
  }

  function ingresar(valor) {
    if (!validarNombre()) return;
    const limpio = valor.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(limpio)) { setAviso("El código debe tener 6 letras o números."); return; }
    conectar({ codigo: limpio, nombre: nombre.trim() });
  }

  function solicitar(comando) {
    if (enviar(comando)) setPendiente(comando);
  }

  const enSala = estado.confirmada;
  const enPreparacion = Boolean(estado.fase);
  const bloquear = ocupado || !conectado;

  if (estado.fase === "EN_JUEGO" || estado.mesa.resultado) {
    return <Suspense fallback={<PantallaAdaptable><p>Cargando tu mesa…</p></PantallaAdaptable>}>
      <MesaPartida estado={estado} sesion={sesion} conectado={conectado} aviso={aviso} alEnviar={enviar}
        alFinalizarMovimiento={movimiento => setEstado(actual => {
          const mesa = movimiento.tipo === "EQUIPAR_CONFIRMADO"
            ? finalizarEquipoVisual(actual.mesa, movimiento.id)
            : ["ROBO_MAZO", "ROBO_OCULTO", "TRANSFERENCIA_CONFIRMADA"].includes(movimiento.tipo)
            ? finalizarRoboVisual(actual.mesa, movimiento.id)
            : finalizarDescarteVisual(actual.mesa, movimiento.id);
          return mesa === actual.mesa ? actual : { ...actual, mesa };
        })}
        alFinalizarCombateVisual={id => setEstado(actual => {
          const mesa = finalizarCombateVisual(actual.mesa, id);
          return mesa === actual.mesa ? actual : { ...actual, mesa };
        })}
        alReconectar={() => conectar(sesion, "reconectar")}
        alSalir={() => {
          if (estado.mesa.resultado) {
            borrarSesion(sesion); conexion.current?.close(); conexion.current = null;
            setSesion(null); setEstado(estadoInicialSala()); setConectado(false); setAviso("");
            history.replaceState(null, "", location.pathname);
          } else conectar(sesion, "abandonar");
        }} />
    </Suspense>;
  }

  return (
    <PantallaAdaptable>
    <main className="acceso-juego">
      <div className="acceso-marco">
      <header className="acceso-marca">
        <img src="/images/marca/logo-caos.webp" alt="Caos en Nochebuena" />
        <p>Una noche. Muchos secretos.</p>
      </header>
      <div className="acceso-estado" role="status" aria-live="polite">{aviso}</div>
      {!enSala ? (
        <section className="acceso-ventana" aria-labelledby="acceso-titulo">
          <p className="acceso-antetitulo">Que empiece el caos</p>
          <h1 id="acceso-titulo" ref={titulo} tabIndex={-1}>Reuní a tu mesa</h1>
          {sesion ? (
            <div className="acceso-recuperar">
              <p>Tenés un lugar reservado como <strong>{sesion.nombre}</strong> en la sala <strong>{sesion.codigo}</strong>.</p>
              <button disabled={ocupado} onClick={() => conectar(sesion, "reconectar")}>Reconectar</button>
              <button className="acceso-secundario" disabled={ocupado} onClick={() => conectar(sesion, "abandonar")}>Abandonar sala</button>
            </div>
          ) : (
            <>
              <label className="acceso-nombre">¿Cómo te llamás?
                <input ref={nombreInput} value={nombre} onChange={e => setNombre(e.target.value)} required maxLength={20} pattern=".*\S.*" autoComplete="nickname" placeholder="Tu nombre" disabled={ocupado} />
              </label>
              <div className="acceso-columnas">
                <section className="acceso-bloque">
                  <h2>Crear una sala</h2><p>Invitá a tus amigos a una partida de 4 a 8 jugadores.</p>
                  <label>Visibilidad<select value={tipo} onChange={e => setTipo(e.target.value)} disabled={ocupado}><option value="PRIVADA">Privada · por código</option><option value="PUBLICA">Pública · visible para todos</option></select></label>
                  <button disabled={ocupado} onClick={crear}>{ocupado ? "Conectando…" : "Crear sala"}</button>
                </section>
                <form className="acceso-bloque" onSubmit={e => { e.preventDefault(); ingresar(codigo); }}>
                  <h2>Tengo un código</h2><p>Ingresá el código que te compartió el anfitrión.</p>
                  <label>Código de sala<input value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())} maxLength={6} minLength={6} pattern="[A-Za-z0-9]{6}" required placeholder="ABC123" autoComplete="off" disabled={ocupado} /></label>
                  <button disabled={ocupado}>Unirme a la sala</button>
                </form>
              </div>
            </>
          )}
          {!sesion && <section className="acceso-publicas">
            <div className="acceso-fila"><h2>Salas públicas</h2><button className="acceso-secundario" disabled={actualizando || ocupado} onClick={actualizarSalas}>{actualizando ? "Buscando…" : "Actualizar"}</button></div>
            {salas.length === 0 ? <p>No hay salas públicas disponibles. ¡Podés crear la primera!</p> : <ul>{salas.map(sala => <li key={sala.codigo}>
              <div><strong>Mesa de {sala.anfitrion || sala.codigo}</strong><small>{sala.ocupados}/8 jugadores · {sala.estado === "EN_ESPERA" ? "En espera" : "En partida"}</small></div>
              <button disabled={ocupado || sala.ocupados >= 8 || sala.estado !== "EN_ESPERA"} onClick={() => ingresar(sala.codigo)}>Unirme</button>
            </li>)}</ul>}
          </section>}
          <a className="acceso-demo" href="?vista=mesa">Ver mesa de prueba 3D</a>
        </section>
      ) : (
        <section className="acceso-ventana acceso-lobby" aria-labelledby="sala-titulo">
          <div className="acceso-fila"><div><p className="acceso-antetitulo">{enPreparacion ? "Preparando la partida" : "Sala de espera"}</p><h1 id="sala-titulo" ref={titulo} tabIndex={-1}>Sala {sesion.codigo}</h1></div>
            {!conectado && <button disabled={ocupado} onClick={() => conectar(sesion, "reconectar")}>Reconectar</button>}
            <button className="acceso-secundario" disabled={bloquear} onClick={() => conectar(sesion, "abandonar")}>Salir de la sala</button></div>
          <div className="acceso-columnas">
            <section className="acceso-bloque">
              <h2>Jugadores <span>{estado.jugadores.length}/8</span></h2>
              <ul className="acceso-jugadores">{estado.jugadores.map(jugador => <li key={jugador.nombre}>
                <span className="acceso-avatar" aria-hidden="true">{jugador.nombre[0]?.toUpperCase()}</span>
                <div><strong>{jugador.nombre}{jugador.nombre === sesion.nombre ? " (vos)" : ""}</strong><small>{jugador.conectado ? "Conectado" : "Reconectando…"}</small></div>
                {estado.anfitrion && !enPreparacion && jugador.nombre !== sesion.nombre && <button className="acceso-expulsar" disabled={bloquear} onClick={() => { if (window.confirm(`¿Expulsar a ${jugador.nombre} de la sala?`)) enviar(`expulsar:${jugador.nombre}`); }}>Expulsar</button>}
              </li>)}</ul>
              {!enPreparacion && <><p>{estado.anfitrion ? "Sos el anfitrión. Compartí el código. Podés iniciar cuando haya al menos 4 jugadores conectados." : "El anfitrión iniciará la partida cuando todos estén listos."}</p>
                {estado.anfitrion && <button disabled={bloquear || !estado.puedeIniciar || Boolean(pendiente)} onClick={() => solicitar("iniciar-partida")}>{pendiente ? "Iniciando…" : "Iniciar partida"}</button>}</>}
            </section>
            <section className="acceso-bloque acceso-chat"><h2>Chat de la sala</h2>
              <div className="acceso-mensajes" role="log" aria-label="Mensajes de la sala" aria-live="polite">{estado.mensajes.map((linea, indice) => <p key={indice} className={linea.tipo === "SISTEMA" ? "acceso-sistema" : ""}>{linea.texto}</p>)}<div ref={finChat} /></div>
              <form onSubmit={e => { e.preventDefault(); if (mensaje.trim() && enviar(`chat:${mensaje.trim()}`)) setMensaje(""); }}>
                <input aria-label="Mensaje para la sala" placeholder="Escribí un mensaje…" value={mensaje} onChange={e => setMensaje(e.target.value)} maxLength={200} required disabled={bloquear} /><button disabled={bloquear || !mensaje.trim()}>Enviar</button>
              </form>
            </section>
          </div>
          {estado.fase === "REPARTO_DE_ROLES" && estado.rol && <section className="acceso-preparacion">
            <p className="acceso-antetitulo">Solo vos podés verlo</p><h2>Tu rol: {estado.rol.nombre}</h2>{obtenerRolPropio(estado.rol.nombre).imagen && <img className="acceso-retrato-rol" src={obtenerRolPropio(estado.rol.nombre).imagen} alt="" />}<p>{estado.rol.objetivo}</p><p>Vidas iniciales: {estado.rol.vidas}</p>
            <button disabled={bloquear || estado.rolConfirmado || Boolean(pendiente)} onClick={() => solicitar("confirmar-rol")}>{estado.rolConfirmado ? "Rol confirmado · Esperando a los demás" : pendiente ? "Confirmando…" : "Entendí mi objetivo"}</button>
          </section>}
          {estado.fase === "ELECCION_DE_HABILIDAD" && <section className="acceso-preparacion"><h2>Elegí tu habilidad</h2>
            {estado.habilidad ? <p>Elegiste <strong>{estado.habilidad.nombre}</strong>. Esperando a los demás…</p> : <div className="acceso-columnas">{estado.opciones.map(opcion => <article className="acceso-bloque" key={opcion.id}><h3>{opcion.nombre}</h3><p>{opcion.descripcion}</p><button disabled={bloquear || Boolean(pendiente)} onClick={() => solicitar(`elegir-habilidad:${opcion.id}`)}>Elegir {opcion.nombre}</button></article>)}</div>}
          </section>}
        </section>
      )}
      </div>
    </main>
    </PantallaAdaptable>
  );
}
