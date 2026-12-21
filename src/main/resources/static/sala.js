const porId = (id) => document.getElementById(id);
const acceso = porId("acceso");
const formularioIngreso = porId("formulario-ingreso");
const botonCrear = porId("crear-sala");
const campoNombre = porId("nombre");
const campoCodigo = porId("codigo");
const estado = porId("estado");
const panelRecuperar = porId("recuperar-partida");
const mesa = porId("mesa");
const lobby = porId("lobby");
const vistaPartida = porId("partida");
const botonIniciar = porId("iniciar-partida");
const formularioChat = porId("formulario-chat");
const campoChat = porId("mensaje-chat");
const chat = porId("chat");

const claveActual = "caos:sesion-actual";
const codigoEnUrl = new URLSearchParams(location.search).get("sala")?.trim().toUpperCase();
const nombreEnPestana = sessionStorage.getItem("nombreJugador") ?? "";
const claveJugador = (codigo, nombre) => `caos:jugador:${codigo}:${nombre.toLowerCase()}`;

let socket;
let jugador;
let iniciada = false;
let soyAnfitrion = false;
let nombrePapaNoel = "";
// El servidor informa el orden después de la elección de habilidades.
let ordenDeTurnos = [];
// Solo contiene cantidades públicas, nunca las cartas ajenas.
let cantidadesDeCartas = new Map();
// Conservamos la última lista para poder dibujarla al recibir el orden.
let ultimoTextoJugadores = "";
// Lista pública informada por el servidor.
let jugadoresEliminados = [];
// Solo contiene los roles que el servidor ya hizo públicos.
let rolesRevelados = new Map();
// Datos recibidos del servidor para dibujar los controles de combate.
let manoActual = [];
// El servidor informa cuáles de nuestras comidas podemos usar.
let comidasDisponibles = new Set();
// Permisos privados para equipar cartas de nuestra mano.
let equiposDisponibles = new Set();
// Información pública: nombre del jugador y nombre de su equipo activo.
let equiposPorNombre = new Map();
// Identificadores de nuestras cartas Regalo equivocado utilizables.
let regalosEquivocadosDisponibles = new Set();
// Relaciona cada carta de Intercambio con sus objetivos permitidos.
let intercambiosDisponibles = new Map();
// Relaciona cada Carbón propio con sus objetivos permitidos.
let carbonesDisponibles = new Map();
// Acción → comida propia → objetivos permitidos por el servidor.
let platosDisponibles = new Map();
// Relaciona cada carta propia con los objetivos permitidos por Java.
let accionesEquipoDisponibles = new Map();
// Cartas propias que el servidor permite jugar.
let amigosInvisiblesDisponibles = new Set();
// Solo contiene la elección privada que nos envió el servidor.
let eleccionActual = null;
let firmaEleccionMostrada = "";
// Cartas propias de Guerra de nieve que podemos utilizar.
let guerrasDisponibles = new Set();
// Apagones propios que el servidor permite utilizar en el ataque actual.
let apagonesDisponibles = new Set();

// Información privada de activación recibida del servidor.
let habilidadActivable = null;
let panelHabilidadAbierto = false;
let solicitudHabilidadEnviada = false;
let cartasPoloDisponibles = new Set();
let vidasPorNombre = new Map();
let ataqueActual = null;
let permisoParaAtacar = false;
let faseActual = "";
// Distingue el cierre definitivo de una desconexión recuperable.
let partidaFinalizada = false;

// Guardamos una copia por pestaña y otra por sala y nombre dentro del navegador.
// Así podemos probar varios nombres en pestañas del mismo navegador.
function guardarSesion(sesion) {
  const datos = JSON.stringify(sesion);
  sessionStorage.setItem(claveActual, datos);
  localStorage.setItem(claveActual, datos);
  localStorage.setItem(claveJugador(sesion.codigo, sesion.nombre), datos);
}

function leerSesion(almacenamiento, clave) {
  try {
    return JSON.parse(almacenamiento.getItem(clave) ?? "null");
  } catch {
    return null;
  }
}

function borrarAccesosDeSala(codigo) {
  // Quitamos los accesos de esta sala que conoce este navegador.
  // No borramos accesos correspondientes a otras salas.
  for (const almacenamiento of [sessionStorage, localStorage]) {
    for (const clave of Object.keys(almacenamiento)) {
      if (!clave.startsWith("caos:")) {
        continue;
      }

      const datos = leerSesion(almacenamiento, clave);

      if (datos?.codigo === codigo) {
        almacenamiento.removeItem(clave);
      }
    }
  }
}

function mostrarResultadoPartida(resultado, gano) {
  partidaFinalizada = true;
  limpiarHabilidadEnPantalla();
  // Cerramos la elección antes de abrir el cartel de resultado.
  limpiarEleccionEnPantalla();
  amigosInvisiblesDisponibles.clear();
  regalosEquivocadosDisponibles.clear();
  actualizarControlesAcciones();
  equiposDisponibles.clear();
  actualizarVistaEquipamiento();
  // Al terminar, ninguna comida debe seguir habilitada.
  comidasDisponibles.clear();
  // Evitamos conservar equipos o permisos de la sala anterior.
  equiposDisponibles.clear();
  equiposPorNombre.clear();
  actualizarVistaEquipamiento();
  actualizarControlesComida();
  faseActual = "TERMINADA";
  permisoParaAtacar = false;
  ataqueActual = null;

  actualizarControlesCombate();

  porId("confirmar-rol").hidden = true;
  porId("seleccion-habilidad").hidden = true;
  porId("controles-turno").hidden = true;
    porId("terminar-turno").disabled = true;
  panelRecuperar.hidden = true;

  porId("mano-propia")
    .querySelectorAll("input[data-descarte]")
    .forEach((casilla) => {
      casilla.disabled = true;
    });

  if (jugador?.codigo) {
    borrarAccesosDeSala(jugador.codigo);
  }

  // La URL deja de apuntar a una sala que ya terminó.
  history.replaceState(null, "", location.pathname);

  const explicaciones = {
    VICTORIA_PAPA_NOEL: "Ganó el bando de Papá Noel.",
    VICTORIA_LADRONES: "Ganaron los Ladrones de la Navidad.",
    VICTORIA_KRAMPUS: "Ganó Krampus.",
    SIN_PARTICIPANTES: "La partida terminó sin participantes."
  };

  const resumen = explicaciones[resultado]
    ?? "La partida terminó y la sala ya no está disponible.";

  porId("resumen-resultado").textContent = resumen;
  porId("resultado-personal").textContent =
    resultado === "SIN_PARTICIPANTES" || gano == null
      ? ""
      : gano === "true" ? "¡Ganaste!" : "Perdiste.";

  estado.textContent = resumen;

  const cartel = porId("resultado-partida");

  if (!cartel.open) {
    cartel.showModal();
  }
}

function salirDePartidaFinalizada() {
  // Invalidamos el socket antes de cerrarlo para ignorar eventos tardíos.
  const conexion = socket;
  socket = null;

  if (conexion && conexion.readyState < WebSocket.CLOSING) {
    conexion.close(1000, "Salida de la partida finalizada");
  }

  if (jugador?.codigo) {
    borrarAccesosDeSala(jugador.codigo);
  }

  jugador = null;
  iniciada = false;
  faseActual = "";

  porId("resultado-partida").close();
  mesa.hidden = true;
  panelRecuperar.hidden = true;
  acceso.hidden = false;
  porId("salas-publicas").hidden = false;
  campoCodigo.value = "";

  history.replaceState(null, "", location.pathname);
  estado.textContent = "Creá una sala o ingresá un código.";

  actualizarSalasPublicas();
}

function borrarSesion(sesion) {
  const entradas = [
    [sessionStorage, claveActual],
    [localStorage, claveActual],
    [localStorage, claveJugador(sesion.codigo, sesion.nombre)],
  ];
  for (const [almacenamiento, clave] of entradas) {
    if (leerSesion(almacenamiento, clave)?.identificador === sesion.identificador) {
      almacenamiento.removeItem(clave);
    }
  }
}

async function mostrarRecuperacion(sesion) {
  jugador = sesion;
  mesa.hidden = true;
  panelRecuperar.hidden = true;
  estado.textContent = "Comprobando la sala guardada…";

  try {
    // Consultamos al servidor antes de ofrecer recuperar la partida.
    const respuesta = await fetch(
      `/api/salas/${encodeURIComponent(sesion.codigo)}/existe`,
      { cache: "no-store" }
    );

    if (!respuesta.ok) {
      throw new Error(`El servidor respondió con ${respuesta.status}`);
    }

    const existe = await respuesta.json();

    if (!existe) {
      // El servidor perdió la sala, por ejemplo, después de un reinicio.
      // Quitamos también su acceso guardado en este navegador.
      // También limpia accesos antiguos de una partida finalizada.
      borrarAccesosDeSala(sesion.codigo);
      jugador = null;
      acceso.hidden = false;
      campoCodigo.value = "";
      history.replaceState(null, "", location.pathname);
      estado.textContent = "La sala anterior ya no existe. Podés crear otra.";
      return;
    }

    // Solo mostramos los botones después de confirmar que la sala existe.
    panelRecuperar.hidden = false;
    porId("titulo-recuperacion").textContent = sesion.iniciada
      ? "Tenés una partida en curso"
      : "Tenés una sala de espera guardada";

    porId("detalle-partida").textContent =
      `${sesion.nombre} · Sala ${sesion.codigo}`;

    estado.textContent = "Tu lugar está guardado. Podés reconectar o abandonar.";
  } catch (error) {
    // Si falla la conexión, conservamos los datos para poder intentar después.
    console.error(error);
    acceso.hidden = false;
    estado.textContent =
      "No se pudo comprobar la sala. Revisá que el servidor esté encendido y recargá.";
  }
}

function marcarUrl(codigo) {
  history.replaceState(null, "", `?${new URLSearchParams({ sala: codigo })}`);
}

function pedirIngreso(codigo, nombre) {
  // Si volvés a ingresar el mismo código y nombre desde este navegador,
  // ofrecemos recuperar el lugar original.
  const conocida = leerSesion(localStorage, claveJugador(codigo, nombre));

  if (conocida) {
    mostrarRecuperacion(conocida);
    estado.textContent = "Podés recuperar tu lugar en esta sala.";
    return;
  }

  conectar({ codigo, nombre });
}

botonCrear.addEventListener("click", async () => {
  const nombre = campoNombre.value.trim();
  if (!campoNombre.reportValidity() || !nombre) {
    estado.textContent = "Escribí tu nombre para crear una sala.";
    return;
  }

  botonCrear.disabled = true;
  try {
    // Enviamos a Java el tipo seleccionado antes de crear la sala.
    const parametros = new URLSearchParams({
      tipo: porId("tipo-sala").value,
    });

    const respuesta = await fetch(`/api/salas?${parametros}`, {
      method: "POST",
    });
    if (!respuesta.ok) {
      throw new Error(`El servidor respondió con ${respuesta.status}`);
    }
    const { codigo } = await respuesta.json();
    conectar({ codigo, nombre });
  } catch (error) {
    console.error(error);
    estado.textContent = "No se pudo crear la sala. Probá de nuevo.";
  } finally {
    botonCrear.disabled = false;
  }
});

formularioIngreso.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const nombre = campoNombre.value.trim();
  if (!nombre) {
    estado.textContent = "Escribí tu nombre para entrar.";
    campoNombre.focus();
    return;
  }

  pedirIngreso(campoCodigo.value.trim().toUpperCase(), nombre);
});

porId("reconectar").addEventListener("click", () => conectar(jugador, "reconectar"));
porId("abandonar").addEventListener("click", () => conectar(jugador, "abandonar"));

function conectar(sesion, accion) {
  limpiarHabilidadEnPantalla();
  // Recordamos el asiento anterior antes de reemplazar al jugador actual.
  const sesionAnterior = jugador;
  jugador = sesion;
  // El servidor recuperará la elección vigente si estamos reconectando.
  limpiarEleccionEnPantalla();
  amigosInvisiblesDisponibles.clear();
  // No conservamos permisos de una conexión anterior.
  regalosEquivocadosDisponibles.clear();
  intercambiosDisponibles.clear();
  carbonesDisponibles.clear();
  platosDisponibles.clear();
  cartasPoloDisponibles.clear();
  guerrasDisponibles.clear();
  apagonesDisponibles.clear();
  actualizarControlesAcciones();
  // No conservamos permisos de una conexión anterior.
  comidasDisponibles.clear();
  actualizarControlesComida();
  partidaFinalizada = false;
  iniciada = false;
  soyAnfitrion = false;
  // Limpiamos el nombre al abrir una conexión.
  nombrePapaNoel = "";
  // Una conexión nueva debe recuperar sus permisos del servidor.
  manoActual = [];
  vidasPorNombre = new Map();
  ataqueActual = null;
  permisoParaAtacar = false;
  faseActual = "";

  porId("controles-ataque").hidden = true;
  porId("ataque-pendiente").hidden = true;
  porId("tirar").disabled = true;
  porId("usar-defensa").disabled = true;
  porId("recibir-danio").disabled = true;
  // Evitamos mostrar las cartas o cantidades de una sala anterior.
  cantidadesDeCartas = new Map();
  porId("zona-cartas").hidden = true;
  porId("mano-propia").replaceChildren();
  porId("estado-mazo").textContent = "";
  // Limpiamos los datos de participación de la conexión anterior.
  ordenDeTurnos = [];
  ultimoTextoJugadores = "";
  jugadoresEliminados = [];
  porId("estado-participacion").hidden = true;
  porId("estado-participacion").textContent = "";
  // Esperamos el estado del servidor antes de habilitar controles.
  porId("controles-turno").hidden = true;
  porId("terminar-turno").disabled = true;
  porId("detalle-turno").textContent = "";
  porId("tiempo-turno").textContent = "01:00";
  panelRecuperar.hidden = true;
  acceso.hidden = true;
  porId("salas-publicas").hidden = true;
  // Ocultamos el rol y las habilidades mientras se establece la conexión.
  porId("rol-privado").hidden = true;
  porId("seleccion-habilidad").hidden = true;
  porId("opciones-habilidad").replaceChildren();
  porId("habilidad-confirmada").textContent = "";
  mesa.hidden = true;
  botonIniciar.disabled = true;
  estado.textContent = accion === "abandonar" ? "Abandonando…" : "Conectando…";

  const protocolo = location.protocol === "https:" ? "wss:" : "ws:";
  const consulta = new URLSearchParams({ sala: sesion.codigo, nombre: sesion.nombre });
  // Si cambiamos de sala, Java recibe el acceso del asiento que debe liberar.
  // La salida se procesa después de aceptar el ingreso a la nueva sala.
  if (sesionAnterior?.identificador && sesionAnterior.codigo !== sesion.codigo) {
    consulta.set("salaAnterior", sesionAnterior.codigo);
    consulta.set("identificadorAnterior", sesionAnterior.identificador);
  }
  if (accion) {
    consulta.set("accion", accion);
    consulta.set("identificador", sesion.identificador);
  }

  // Cada intento reemplaza el anterior. Sus eventos tardíos se ignoran.
  const anterior = socket;
  const conexion = new WebSocket(`${protocolo}//${location.host}/ws?${consulta}`);
  socket = conexion;
  if (anterior && anterior.readyState < WebSocket.CLOSING) {
    anterior.close();
  }

  conexion.addEventListener("message", (evento) => {
    if (socket !== conexion) {
      return;
    }

    const mensaje = evento.data;
    if (mensaje.startsWith("habilidad-activable:")) {
      if (mensaje === "habilidad-activable:ninguna") {
        limpiarHabilidadEnPantalla();
        return;
      }

      const [
        identificador,
        nombre,
        turno,
        puedeUsarse,
        requiereObjetivo,
        ...objetivos
      ] = mensaje.slice("habilidad-activable:".length).split("\n");

      const numeroDeTurno = Number(turno);

      // No conservamos abierto un panel de otra habilidad o de otro turno.
      if (habilidadActivable?.identificador !== identificador
          || habilidadActivable?.numeroDeTurno !== numeroDeTurno) {
        panelHabilidadAbierto = false;
      }

      habilidadActivable = {
        identificador,
        nombre,
        numeroDeTurno,
        puedeUsarse: puedeUsarse === "true",
        requiereObjetivo: requiereObjetivo === "true",
        objetivos: objetivos.filter((objetivo) => objetivo !== ""),
      };

      // El servidor devuelve los permisos reales después de cada solicitud.
      solicitudHabilidadEnviada = false;

      if (!habilidadActivable.puedeUsarse) {
        panelHabilidadAbierto = false;
      }

      actualizarControlesHabilidad();
      return;
    }
    if (mensaje.startsWith("roles-revelados:")) {
      const texto = mensaje.slice("roles-revelados:".length);
      const datos = texto === "" ? [] : texto.split("\n");

      rolesRevelados = new Map();

      for (let posicion = 0; posicion < datos.length; posicion += 2) {
        rolesRevelados.set(datos[posicion], datos[posicion + 1]);
      }

      mostrarJugadores(ultimoTextoJugadores);
      return;
    }
    if (mensaje.startsWith("vidas:")) {
      const texto = mensaje.slice("vidas:".length);
      const datos = texto === "" ? [] : texto.split("\n");

      vidasPorNombre = new Map();

      for (let posicion = 0; posicion < datos.length; posicion += 2) {
        vidasPorNombre.set(datos[posicion], Number(datos[posicion + 1]));
      }

      if (vidasPorNombre.has(jugador.nombre)) {
        porId("rol-vidas").textContent =
          `Vidas: ${vidasPorNombre.get(jugador.nombre)}`;
      }

      mostrarJugadores(ultimoTextoJugadores);
      return;
    }

    if (mensaje.startsWith("ataque:")) {
      if (mensaje === "ataque:ninguno") {
        ataqueActual = null;
      } else {
        const [
          identificador,
          atacante,
          objetivo,
          tiempo,
          puedeResponder,
          sinDefensaPropia
        ] = mensaje.slice("ataque:".length).split("\n");

        ataqueActual = {
          identificador,
          atacante,
          objetivo,
          segundos: Number(tiempo),
          puedeResponder: puedeResponder === "true",
          sinDefensaPropia: sinDefensaPropia === "true"
        };
      }
      // Recalculamos Apagón al comenzar, cambiar o cerrar una bola.
      actualizarControlesAcciones();
      actualizarControlesCombate();
      return;
    }
    if (mensaje.startsWith("comidas-disponibles:")) {
      const texto = mensaje.slice("comidas-disponibles:".length);

      // Los identificadores corresponden únicamente a nuestras cartas.
      comidasDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesComida();
      return;
    }
        if (mensaje.startsWith("equipos-disponibles:")) {
      const texto = mensaje.slice("equipos-disponibles:".length);

      equiposDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      accionesEquipoDisponibles.clear();
      actualizarVistaEquipamiento();
      return;
    }

    if (mensaje.startsWith("equipos:")) {
      const texto = mensaje.slice("equipos:".length);
      const campos = texto === "" ? [] : texto.split("\n");

      // Reemplazamos el estado completo para quitar equipos retirados.
      equiposPorNombre = new Map();

      for (let indice = 0; indice + 1 < campos.length; indice += 2) {
        equiposPorNombre.set(campos[indice], campos[indice + 1]);
      }

      actualizarVistaEquipamiento();

      // Redibujamos la información pública de los participantes.
      if (ultimoTextoJugadores !== "") {
        mostrarJugadores(ultimoTextoJugadores);
      }

      return;
    }

    if (mensaje.startsWith("acciones-equipo-disponibles:")) {
      const texto = mensaje.slice(
        "acciones-equipo-disponibles:".length
      );
      const campos = texto === "" ? [] : texto.split("\n");

      accionesEquipoDisponibles = new Map();

      // Cada grupo contiene una carta propia y un objetivo permitido.
      for (let indice = 0; indice + 1 < campos.length; indice += 2) {
        const carta = campos[indice];
        const objetivo = campos[indice + 1];

        if (!accionesEquipoDisponibles.has(carta)) {
          accionesEquipoDisponibles.set(carta, []);
        }

        accionesEquipoDisponibles.get(carta).push(objetivo);
      }

      actualizarControlesContraEquipo();
      return;
    }

    if (mensaje.startsWith("regalos-equivocados-disponibles:")) {
      const texto = mensaje.slice(
        "regalos-equivocados-disponibles:".length
      );

      regalosEquivocadosDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("intercambios-disponibles:")) {
      const texto = mensaje.slice("intercambios-disponibles:".length);
      const campos = texto === "" ? [] : texto.split("\n");

      intercambiosDisponibles = new Map();

      // Cada grupo contiene una carta propia y un objetivo válido.
      for (let indice = 0; indice + 1 < campos.length; indice += 2) {
        const carta = campos[indice];
        const objetivo = campos[indice + 1];

        if (!intercambiosDisponibles.has(carta)) {
          intercambiosDisponibles.set(carta, []);
        }

        intercambiosDisponibles.get(carta).push(objetivo);
      }

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("carbones-disponibles:")) {
      const texto = mensaje.slice("carbones-disponibles:".length);
      const campos = texto === "" ? [] : texto.split("\n");

      carbonesDisponibles = new Map();

      for (let indice = 0; indice + 1 < campos.length; indice += 2) {
        const carta = campos[indice];
        const objetivo = campos[indice + 1];

        if (!carbonesDisponibles.has(carta)) {
          carbonesDisponibles.set(carta, []);
        }

        carbonesDisponibles.get(carta).push(objetivo);
      }

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("platos-disponibles:")) {
      const texto = mensaje.slice("platos-disponibles:".length);
      const campos = texto === "" ? [] : texto.split("\n");

      platosDisponibles = new Map();

      // Cada grupo contiene acción, comida y objetivo.
      for (let indice = 0; indice + 2 < campos.length; indice += 3) {
        const accion = campos[indice];
        const comida = campos[indice + 1];
        const objetivo = campos[indice + 2];

        if (!platosDisponibles.has(accion)) {
          platosDisponibles.set(accion, new Map());
        }

        const comidas = platosDisponibles.get(accion);

        if (!comidas.has(comida)) {
          comidas.set(comida, []);
        }

        comidas.get(comida).push(objetivo);
      }

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("cartas-polo-disponibles:")) {
      const texto = mensaje.slice("cartas-polo-disponibles:".length);

      cartasPoloDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("amigos-invisibles-disponibles:")) {
      const texto = mensaje.slice(
        "amigos-invisibles-disponibles:".length
      );

      amigosInvisiblesDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("eleccion:")) {
      // Java solo envía las opciones privadas a quien debe responder.
      recibirEleccion(mensaje.slice("eleccion:".length));
      return;
    }

    if (mensaje.startsWith("guerras-disponibles:")) {
      const texto = mensaje.slice("guerras-disponibles:".length);

      guerrasDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("apagones-disponibles:")) {
      const texto = mensaje.slice("apagones-disponibles:".length);

      apagonesDisponibles = new Set(
        texto === "" ? [] : texto.split("\n")
      );

      actualizarControlesAcciones();
      return;
    }

    if (mensaje.startsWith("mano:")) {
      const texto = mensaje.slice("mano:".length);
      const datos = texto === "" ? [] : texto.split("\n");
      const elementos = [];
      // Conservamos las cartas propias para los selectores de ataque y defensa.
      manoActual = [];

      // Cada grupo describe una copia individual de carta.
      for (let posicion = 0; posicion < datos.length; posicion += 4) {
        const identificador = datos[posicion];
        const tipo = datos[posicion + 1];
        const nombre = datos[posicion + 2];
        const categoria = datos[posicion + 3];
        manoActual.push({ identificador, tipo, nombre, categoria });

        const elemento = crearLinea(`${nombre} · ${categoria}`);

        // Conservamos la identidad para seleccionar esa copia cuando
        // implementemos jugar y descartar cartas.
        elemento.dataset.identificador = identificador;
        elemento.dataset.tipo = tipo;

        if (tipo === "APAGON_NAVIDENO") {
          const boton = document.createElement("button");

          boton.type = "button";
          boton.textContent = "Provocar apagón";
          boton.dataset.apagonNavideno = identificador;
          boton.disabled = true;

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada || !ataqueActual) {
              return;
            }

            // Identificamos la bola visible para que una solicitud
            // atrasada no cancele otra que haya comenzado después.
            const identificadorAtaque = ataqueActual.identificador;

            if (enviar(
              `usar-apagon-navideno:${identificador}\n${identificadorAtaque}`
            )) {
              boton.disabled = true;
            }
          });

          elemento.append(" ", boton);
        }        

        if (tipo === "GUERRA_DE_NIEVE") {
          const boton = document.createElement("button");

          boton.type = "button";
          boton.textContent = "Iniciar Guerra de nieve";
          boton.dataset.guerraNieve = identificador;
          boton.disabled = true;

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            // El servidor establece el orden y genera cada ataque.
            // No enviamos cartas de Bola de nieve ni objetivos.
            if (enviar(`usar-guerra-de-nieve:${identificador}`)) {
              boton.disabled = true;
            }
          });

          elemento.append(" ", boton);
        }

        if (tipo === "AMIGO_INVISIBLE") {
          const boton = document.createElement("button");

          boton.type = "button";
          boton.textContent = "Jugar Amigo invisible";
          boton.dataset.amigoInvisible = identificador;
          boton.disabled = true;

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            if (enviar(`usar-amigo-invisible:${identificador}`)) {
              boton.disabled = true;
            }
          });

          elemento.append(" ", boton);
        }

        if (tipo === "CARTA_AL_POLO_NORTE") {
          const boton = document.createElement("button");

          boton.type = "button";
          boton.textContent = "Enviar al Polo Norte";
          boton.dataset.poloNorte = identificador;
          boton.disabled = true;

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            // Java determina quién aporta, sortea las cartas,
            // mezcla el mazo y reparte únicamente a los aportantes.
            if (enviar(`usar-carta-al-polo-norte:${identificador}`)) {
              boton.disabled = true;
            }
          });

          elemento.append(" ", boton);
        }

        if (tipo === "TE_GUARDE_UN_PLATO") {
          const selectorComida = document.createElement("select");
          selectorComida.dataset.comidaPlato = identificador;
          selectorComida.setAttribute("aria-label", "Comida para compartir");
          selectorComida.disabled = true;

          const selectorObjetivo = document.createElement("select");
          selectorObjetivo.dataset.objetivoPlato = identificador;
          selectorObjetivo.setAttribute("aria-label", "Jugador que recibe la comida");
          selectorObjetivo.disabled = true;

          const boton = document.createElement("button");
          boton.type = "button";
          boton.dataset.compartirPlato = identificador;
          boton.textContent = "Compartir comida";
          boton.disabled = true;

          selectorComida.addEventListener(
            "change",
            actualizarControlesPlatos
          );

          selectorObjetivo.addEventListener(
            "change",
            actualizarControlesPlatos
          );

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            const comida = selectorComida.value;
            const objetivo = selectorObjetivo.value;

            // Java valida las dos cartas y el objetivo antes de consumirlas.
            if (comida && objetivo && enviar(
              `usar-te-guarde-un-plato:${identificador}\n${comida}\n${objetivo}`
            )) {
              boton.disabled = true;
              selectorComida.disabled = true;
              selectorObjetivo.disabled = true;
            }
          });

          elemento.append(
            " ", selectorComida,
            " ", selectorObjetivo,
            " ", boton
          );
        }

        if (tipo === "CARBON") {
          const selector = document.createElement("select");
          selector.dataset.objetivoCarbon = identificador;
          selector.setAttribute("aria-label", "Objetivo de Carbón");
          selector.disabled = true;

          const boton = document.createElement("button");
          boton.type = "button";
          boton.dataset.carbon = identificador;
          boton.textContent = "Usar Carbón";
          boton.disabled = true;

          selector.addEventListener(
            "change",
            actualizarControlesCarbon
          );

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            const objetivo = selector.value;

            // El servidor sortea la carta que se descartará.
            if (objetivo && enviar(
              `usar-carbon:${identificador}\n${objetivo}`
            )) {
              boton.disabled = true;
              selector.disabled = true;
            }
          });

          elemento.append(" ", selector, " ", boton);
        }

        if (tipo === "INTERCAMBIO_DE_REGALOS") {
          const selector = document.createElement("select");
          selector.dataset.objetivoIntercambio = identificador;
          selector.setAttribute(
            "aria-label",
            "Jugador con quien intercambiar la mano"
          );
          selector.disabled = true;

          const boton = document.createElement("button");
          boton.type = "button";
          boton.dataset.intercambio = identificador;
          boton.textContent = "Intercambiar manos";
          boton.disabled = true;

          selector.addEventListener(
            "change",
            actualizarControlesIntercambio
          );

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            const objetivo = selector.value;

            // Solo enviamos la carta propia y el objetivo.
            // El servidor obtiene e intercambia las manos reales.
            if (objetivo && enviar(
              `usar-intercambio-de-regalos:${identificador}\n${objetivo}`
            )) {
              boton.disabled = true;
              selector.disabled = true;
            }
          });

          elemento.append(" ", selector, " ", boton);
        }

        if (tipo === "REGALO_EQUIVOCADO") {
          const boton = document.createElement("button");

          boton.type = "button";
          boton.textContent = "Renovar mano";
          boton.dataset.regaloEquivocado = identificador;
          boton.disabled = true;

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            // No enviamos cantidades ni selecciones desde el navegador.
            // Java descarta la mano restante y determina el robo.
            if (enviar(`usar-regalo-equivocado:${identificador}`)) {
              boton.disabled = true;
            }
          });

          elemento.append(" ", boton);
        }

        if (tipo === "GRINCH" || tipo === "EN_TARLIPES") {
          const selector = document.createElement("select");
          selector.dataset.objetivoEquipo = identificador;
          selector.setAttribute(
            "aria-label",
            `Objetivo para ${nombre}`
          );
          selector.disabled = true;

          const boton = document.createElement("button");
          boton.type = "button";
          boton.dataset.cartaContraEquipo = identificador;
          boton.textContent = tipo === "GRINCH"
            ? "Robar equipo"
            : "Desequipar";
          boton.disabled = true;

          selector.addEventListener(
            "change",
            actualizarControlesContraEquipo
          );

          boton.addEventListener("click", () => {
            if (boton.disabled || partidaFinalizada) {
              return;
            }

            const objetivo = selector.value;

            if (objetivo && enviar(
              `usar-carta-contra-equipo:${identificador}\n${objetivo}`
            )) {
              // Esperamos la actualización del servidor.
              boton.disabled = true;
              selector.disabled = true;
            }
          });

          elemento.append(" ", selector, " ", boton);
        }

        if (categoria === "EQUIPO") {
          const botonEquipar = document.createElement("button");

          botonEquipar.type = "button";
          botonEquipar.textContent = "Equipar";
          botonEquipar.dataset.equipar = identificador;
          botonEquipar.disabled = true;

          botonEquipar.addEventListener("click", () => {
            if (botonEquipar.disabled || partidaFinalizada) {
              return;
            }

            // Java decide si corresponde reemplazar un equipo anterior.
            // Desde el navegador solo enviamos la carta seleccionada.
            if (enviar(`equipar-carta:${identificador}`)) {
              botonEquipar.disabled = true;
            }
          });

          elemento.append(" ", botonEquipar);
        }

        if (categoria === "COMIDA") {
          const botonComida = document.createElement("button");

          botonComida.type = "button";
          botonComida.textContent = "Usar comida";
          botonComida.dataset.comida = identificador;
          botonComida.disabled = true;

          botonComida.addEventListener("click", () => {
            if (botonComida.disabled || partidaFinalizada) {
              return;
            }

            // Enviamos el identificador del ejemplar, sin indicar
            // cantidades de curación ni destinatarios desde el navegador.
            if (enviar(`usar-comida:${identificador}`)) {
              // Evitamos repetir el clic mientras llega la actualización.
              botonComida.disabled = true;
            }
          });

          elemento.append(" ", botonComida);
        }

        // Marcar una carta no la descarta inmediatamente.
        // La selección se envía recién al tocar Terminar turno.
        const etiqueta = document.createElement("label");
        const casilla = document.createElement("input");

        casilla.type = "checkbox";
        casilla.dataset.descarte = identificador;

        // El siguiente mensaje de turno habilita las casillas si corresponde.
        casilla.disabled = true;

        etiqueta.append(casilla, " Descartar al terminar");
        elemento.append(" ", etiqueta);
        elementos.push(elemento);
      }

      porId("mano-propia").replaceChildren(
        ...elementos.length > 0
          ? elementos
          : [crearLinea("No tenés cartas en la mano.")]
      );

      const exceso = Math.max(0, elementos.length - 4);

      porId("aviso-descarte").textContent = exceso > 0
        ? `Para terminar tu turno, marcá ${exceso} carta(s) para descartar.`
        : "No necesitás descartar para terminar tu turno.";

      porId("zona-cartas").hidden = false;
      // Los botones recién creados recuperan los permisos del servidor.
      actualizarControlesComida();
      actualizarControlesAcciones();
      // Habilitamos los botones recién creados según los permisos recibidos.
      actualizarVistaEquipamiento();
      actualizarControlesCombate();
      return;
    }

    if (mensaje.startsWith("cantidades-cartas:")) {
      const texto = mensaje.slice("cantidades-cartas:".length);
      const datos = texto === "" ? [] : texto.split("\n");
      cantidadesDeCartas = new Map();

      // Cada jugador llega como nombre y cantidad, en dos líneas.
      for (let posicion = 0; posicion < datos.length; posicion += 2) {
        cantidadesDeCartas.set(datos[posicion], Number(datos[posicion + 1]));
      }

      mostrarJugadores(ultimoTextoJugadores);
      return;
    }

    if (mensaje.startsWith("mazo:")) {
      const [cantidadMazo, cantidadDescarte] =
        mensaje.slice("mazo:".length).split("\n");

      porId("estado-mazo").textContent =
        `Mazo: ${cantidadMazo} cartas · Descarte: ${cantidadDescarte} cartas`;

      return;
    }
    if (mensaje.startsWith("jugadores-eliminados:")) {
      const texto = mensaje.slice("jugadores-eliminados:".length);
      jugadoresEliminados = texto === "" ? [] : texto.split("\n");

      const estoyEliminado = jugadoresEliminados.includes(jugador.nombre);
      const aviso = porId("estado-participacion");

      aviso.hidden = !estoyEliminado;
      aviso.textContent = estoyEliminado
        ? "Quedaste eliminado. Podés seguir mirando y compartir la victoria de tu bando."
        : "";

      if (estoyEliminado) {
        porId("terminar-turno").disabled = true;
      }

      // Actualizamos las marcas sin cambiar el orden sorteado.
      mostrarJugadores(ultimoTextoJugadores);
      return;
    }
    if (mensaje.startsWith("turno:")) {
      const [numero, nombre, puedeFinalizar, tiempo, puedeAtacar, pausado] =
        mensaje.slice("turno:".length).split("\n");

      const segundos = Number(tiempo);
      permisoParaAtacar = puedeAtacar === "true";

      porId("controles-turno").hidden = false;
      porId("detalle-turno").textContent =
        `Turno ${numero}/24 · Juega ${nombre}`
        + (pausado === "true" ? " · Esperando respuesta" : "");

      // El tiempo queda fijo mientras se resuelve el ataque.
      porId("tiempo-turno").textContent = formatearTiempo(segundos);
      // La elección utiliza el mismo tiempo restante del turno.
      porId("tiempo-eleccion").textContent = formatearTiempo(segundos);

      porId("terminar-turno").disabled =
        puedeFinalizar !== "true"
        || segundos <= 0
        || jugadoresEliminados.includes(jugador.nombre);

      // Conservamos las marcas de descarte al actualizar el reloj.
      const puedeSeleccionar = !porId("terminar-turno").disabled;

      porId("mano-propia")
        .querySelectorAll("input[data-descarte]")
        .forEach((casilla) => {
          casilla.disabled = !puedeSeleccionar;
        });

      actualizarControlesCombate();
      return;
    }
    if (mensaje.startsWith("orden-turnos:")) {
      const texto = mensaje.slice("orden-turnos:".length);

      // Guardamos el orden enviado por Java. El navegador no lo sortea.
      ordenDeTurnos = texto === "" ? [] : texto.split("\n");

      // Actualizamos la lista aunque todavía no haya llegado
      // otro mensaje de conexión o desconexión.
      mostrarJugadores(ultimoTextoJugadores);
      return;
    }
    if (mensaje.startsWith("partida-terminada:")) {
      const [resultado, gano] =
        mensaje.slice("partida-terminada:".length).split("\n");

      mostrarResultadoPartida(resultado, gano);
      return;
    }
    if (mensaje.startsWith("opciones-habilidad:")) {
      const datos = mensaje.slice("opciones-habilidad:".length).split("\n");
      const contenedor = porId("opciones-habilidad");
      contenedor.replaceChildren();

      // Cada opción llega como identificador, nombre y descripción.
      for (let posicion = 0; posicion < datos.length; posicion += 3) {
        const identificador = datos[posicion];
        const nombre = datos[posicion + 1];
        const descripcion = datos[posicion + 2];

        const opcion = document.createElement("div");

        const titulo = document.createElement("h4");
        titulo.textContent = nombre;

        const explicacion = document.createElement("p");
        explicacion.textContent = descripcion;

        const boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = `Elegir ${nombre}`;

        // Mandamos el identificador. Java comprueba que sea una opción asignada.
        boton.addEventListener("click", () => {
          enviar(`elegir-habilidad:${identificador}`);
        });

        opcion.append(titulo, explicacion, boton);
        contenedor.append(opcion);
      }

      porId("habilidad-confirmada").textContent = "";
      porId("seleccion-habilidad").hidden = false;
      return;
    }

    if (mensaje.startsWith("habilidad-elegida:")) {
      const [, nombre, descripcion] =
        mensaje.slice("habilidad-elegida:".length).split("\n");

      // Solo reemplazamos las opciones después de la confirmación del servidor.
      porId("opciones-habilidad").replaceChildren();
      porId("habilidad-confirmada").textContent =
        `Elegiste ${nombre}. ${descripcion}`;

      porId("seleccion-habilidad").hidden = false;
      return;
    }
    if (mensaje.startsWith("rol-confirmado:")) {
      const confirmado = mensaje === "rol-confirmado:true";

      porId("confirmar-rol").disabled = confirmado;
      porId("estado-confirmacion").textContent = confirmado
        ? "Confirmaste tu rol. Esperando a los demás…"
        : "Leé tu objetivo y tocá Continuar.";
      return;
    }

    if (mensaje.startsWith("fase:")) {
      const fase = mensaje.slice("fase:".length);

      // El servidor controla cuándo termina cada etapa.
      faseActual = fase;
      actualizarControlesCombate();
      porId("confirmar-rol").hidden = fase !== "REPARTO_DE_ROLES";

      if (fase === "ELECCION_DE_HABILIDAD") {
        porId("estado-confirmacion").textContent =
          "Elegí tu habilidad. Esperamos a que todos confirmen su elección.";
      } else if (fase === "EN_JUEGO") {
        porId("estado-confirmacion").textContent =
          "¡Todos eligieron! La partida está en juego.";
      }
      return;
    }
    if (mensaje.startsWith("rol-propio:")) {
      // Java envía el nombre, las vidas iniciales y el objetivo en ese orden.
      const [nombreRol, vidas, objetivo] = mensaje.slice("rol-propio:".length).split("\n");

      porId("rol-nombre").textContent = `Tu rol: ${nombreRol}`;
      porId("rol-objetivo").textContent = objetivo;
      // Al reconectarse, priorizamos las vidas actuales si ya llegaron.
      porId("rol-vidas").textContent = `Vidas: ${vidasPorNombre.get(jugador.nombre) ?? vidas}`;
      porId("rol-privado").hidden = false;
      return;
    }
    if (mensaje.startsWith("identificador:")) {
      jugador.identificador = mensaje.slice("identificador:".length);
    } else if (mensaje === "sala-abandonada") {
      borrarSesion(jugador);
      socket = null;
      history.replaceState(null, "", location.pathname);
      acceso.hidden = false;
      estado.textContent = "Abandonaste la sala.";
    } else if (mensaje === "sala-confirmada") {
      // Guardamos el acceso en el mismo momento de entrar al lobby.
      guardarSesion(jugador);
      sessionStorage.setItem("nombreJugador", jugador.nombre);
      marcarUrl(jugador.codigo);
      porId("titulo-sala").textContent = `Sala ${jugador.codigo}`;
      campoCodigo.value = jugador.codigo;
      // Limpiamos la vista antes de recuperar el historial de esta sala.
      chat.replaceChildren();
      mesa.hidden = false;
      lobby.hidden = false;
      vistaPartida.hidden = true;
      estado.textContent = `Conectado como ${jugador.nombre}.`;
    } else if (mensaje === "partida-iniciada") {
      iniciada = true;
      soyAnfitrion = false;
      jugador.iniciada = true;
      guardarSesion(jugador);
      lobby.hidden = true;
      vistaPartida.hidden = false;
      estado.textContent = "¡Partida iniciada!";
    } else if (mensaje.startsWith("anfitrion:")) {
      // Java nos informa el permiso de esta pestaña, incluso si cambia el anfitrión.
      soyAnfitrion = mensaje === "anfitrion:true";
    } else if (mensaje.startsWith("puede-iniciar:")) {
      botonIniciar.disabled = mensaje !== "puede-iniciar:true";
    } else if (mensaje.startsWith("papa-noel:")) {
      nombrePapaNoel = mensaje.slice("papa-noel:".length);
    } else if (mensaje.startsWith("jugadores:")) {
      mostrarJugadores(mensaje.slice("jugadores:".length));
    } else if (mensaje.startsWith("historial-sala:")) {
      // El servidor entrega el historial completo en su orden original.
      chat.replaceChildren();
      agregarMensajesDeSala(mensaje.slice("historial-sala:".length));
    } else if (mensaje.startsWith("mensaje-sala:")) {
      // Los mensajes nuevos se agregan después de los anteriores.
      agregarMensajesDeSala(mensaje.slice("mensaje-sala:".length));
    }
  });

  conexion.addEventListener("close", (evento) => {
    if (socket !== conexion) {
      return;
    }

    socket = null;
    limpiarHabilidadEnPantalla();
    limpiarEleccionEnPantalla();
    amigosInvisiblesDisponibles.clear();
    actualizarControlesAcciones();

    // El cierre posterior al resultado no debe ofrecer reconexión
    // ni ocultar el cartel que el jugador todavía está leyendo.
    if (partidaFinalizada) {
      return;
    }

    // Respaldo si se recibió el cierre definitivo sin el mensaje de resultado.
    if (evento.code === 4014) {
      mostrarResultadoPartida(null, null);
      return;
    }
    mesa.hidden = true;
    acceso.hidden = false;
    porId("salas-publicas").hidden = false;

    const mensajes = {
      1008: "La sala o el acceso guardado ya no están disponibles.",
      4008: "La sala está llena. El máximo es de 8 jugadores.",
      4009: "Ingresá un nombre válido de hasta 20 caracteres.",
      4010: "La partida ya empezó.",
      4011: "El jugador continuó en otra pestaña o abandonó.",
      4012: "Ese nombre ya pertenece a un jugador de esta sala.",
    };
    estado.textContent = mensajes[evento.code] ?? "Se cerró la conexión con el servidor.";

    if (evento.code === 4013) {
      // El acceso quedó invalidado. Volvemos al inicio y quitamos Reconectar.
      borrarSesion(jugador);
      jugador = null;
      panelRecuperar.hidden = true;
      campoCodigo.value = "";
      history.replaceState(null, "", location.pathname);
      estado.textContent = "El anfitrión te expulsó de la sala.";
      return;
    }

    if (accion && evento.code === 1008) {
      borrarSesion(jugador);
      return;
    }

    if (jugador.identificador && (evento.code === 1006 || evento.code === 4008
      || evento.code === 1011 || evento.code === 1001)) {
      mostrarRecuperacion(jugador);
    }
  });
}

function actualizarControlesComida() {
  document.querySelectorAll("button[data-comida]").forEach((boton) => {
    // La interfaz refleja el permiso recibido.
    // Java vuelve a validarlo cuando intentamos jugar la carta.
    boton.disabled = partidaFinalizada
      || !comidasDisponibles.has(boton.dataset.comida);
  });
}

function actualizarVistaEquipamiento() {
  const equipo = equiposPorNombre.get(jugador?.nombre);

  porId("equipo-propio").textContent =
    `Tu equipo: ${equipo ?? "ninguno"}.`;

  document.querySelectorAll("button[data-equipar]").forEach((boton) => {
    // Estos permisos solo controlan la presentación.
    // Java vuelve a comprobar cada solicitud.
    boton.disabled = partidaFinalizada
      || !equiposDisponibles.has(boton.dataset.equipar);
  });

  // También actualiza los controles recién creados en la mano
  // y los deshabilita al finalizar la partida.
  actualizarControlesContraEquipo();
}

function actualizarControlesContraEquipo() {
  document.querySelectorAll(
    "select[data-objetivo-equipo]"
  ).forEach((selector) => {
    const carta = selector.dataset.objetivoEquipo;
    const objetivos = accionesEquipoDisponibles.get(carta) ?? [];

    const actuales = [...selector.options]
      .map((opcion) => opcion.value);

    // No reconstruimos el selector en cada actualización del reloj.
    // Conservamos la elección mientras siga siendo válida.
    if (JSON.stringify(actuales) !== JSON.stringify(objetivos)) {
      const seleccionAnterior = selector.value;

      const opciones = objetivos.map((nombre) => {
        const opcion = document.createElement("option");
        opcion.value = nombre;
        opcion.textContent = nombre;
        return opcion;
      });

      selector.replaceChildren(...opciones);

      if (objetivos.includes(seleccionAnterior)) {
        selector.value = seleccionAnterior;
      }
    }

    selector.disabled = partidaFinalizada || objetivos.length === 0;

    const boton = selector.closest("li").querySelector(
      "button[data-carta-contra-equipo]"
    );

    if (boton) {
      boton.disabled = selector.disabled
        || !objetivos.includes(selector.value);
    }
  });
}

function actualizarControlesAcciones() {
  document.querySelectorAll(
    "button[data-regalo-equivocado]"
  ).forEach((boton) => {
    // Java vuelve a validar el permiso al recibir la solicitud.
    boton.disabled = partidaFinalizada
      || !regalosEquivocadosDisponibles.has(
        boton.dataset.regaloEquivocado
      );
  });

  // También actualiza los selectores recién creados
  // y deshabilita sus controles al finalizar la partida.
  document.querySelectorAll(
    "button[data-polo-norte]"
  ).forEach((boton) => {
    boton.disabled = partidaFinalizada
      || !cartasPoloDisponibles.has(boton.dataset.poloNorte);
  });
  document.querySelectorAll(
    "button[data-amigo-invisible]"
  ).forEach((boton) => {
    boton.disabled = partidaFinalizada
      || !amigosInvisiblesDisponibles.has(
        boton.dataset.amigoInvisible
      );
  });
  document.querySelectorAll(
    "button[data-guerra-nieve]"
  ).forEach((boton) => {
    boton.disabled = partidaFinalizada
      || !guerrasDisponibles.has(boton.dataset.guerraNieve);
  });
  document.querySelectorAll(
    "button[data-apagon-navideno]"
  ).forEach((boton) => {
    // No exigimos turno propio ni permiso de defensa:
    // cualquier participante autorizado puede intervenir.
    boton.disabled = partidaFinalizada
      || socket?.readyState !== WebSocket.OPEN
      || !ataqueActual
      || ataqueActual.segundos <= 0
      || !apagonesDisponibles.has(boton.dataset.apagonNavideno);
  });  
  actualizarControlesIntercambio();
  actualizarControlesCarbon();
  actualizarControlesPlatos();
}

function actualizarControlesIntercambio() {
  document.querySelectorAll(
    "select[data-objetivo-intercambio]"
  ).forEach((selector) => {
    const carta = selector.dataset.objetivoIntercambio;
    const objetivos = intercambiosDisponibles.get(carta) ?? [];

    const actuales = [...selector.options]
      .map((opcion) => opcion.value);

    // Conservamos la selección durante las actualizaciones del reloj.
    if (JSON.stringify(actuales) !== JSON.stringify(objetivos)) {
      const seleccionAnterior = selector.value;

      const opciones = objetivos.map((nombre) => {
        const opcion = document.createElement("option");
        opcion.value = nombre;
        opcion.textContent = nombre;
        return opcion;
      });

      selector.replaceChildren(...opciones);

      if (objetivos.includes(seleccionAnterior)) {
        selector.value = seleccionAnterior;
      }
    }

    selector.disabled = partidaFinalizada || objetivos.length === 0;

    const boton = selector.closest("li").querySelector(
      "button[data-intercambio]"
    );

    if (boton) {
      boton.disabled = selector.disabled
        || !objetivos.includes(selector.value);
    }
  });
}

function actualizarControlesCarbon() {
  document.querySelectorAll(
    "select[data-objetivo-carbon]"
  ).forEach((selector) => {
    const carta = selector.dataset.objetivoCarbon;
    const objetivos = carbonesDisponibles.get(carta) ?? [];

    const actuales = [...selector.options]
      .map((opcion) => opcion.value);

    // Conservamos la selección mientras siga siendo válida.
    if (JSON.stringify(actuales) !== JSON.stringify(objetivos)) {
      const seleccionAnterior = selector.value;

      const opciones = objetivos.map((nombre) => {
        const opcion = document.createElement("option");
        opcion.value = nombre;
        opcion.textContent = nombre;
        return opcion;
      });

      selector.replaceChildren(...opciones);

      if (objetivos.includes(seleccionAnterior)) {
        selector.value = seleccionAnterior;
      }
    }

    selector.disabled = partidaFinalizada || objetivos.length === 0;

    const boton = selector.closest("li").querySelector(
      "button[data-carbon]"
    );

    if (boton) {
      boton.disabled = selector.disabled
        || !objetivos.includes(selector.value);
    }
  });
}

function actualizarControlesPlatos() {
  document.querySelectorAll(
    "button[data-compartir-plato]"
  ).forEach((boton) => {
    const accion = boton.dataset.compartirPlato;
    const elemento = boton.closest("li");

    const selectorComida = elemento.querySelector(
      "select[data-comida-plato]"
    );
    const selectorObjetivo = elemento.querySelector(
      "select[data-objetivo-plato]"
    );

    const comidas = platosDisponibles.get(accion) ?? new Map();

    // Los identificadores corresponden a cartas de nuestra propia mano.
    const opcionesComida = [...comidas.keys()].map((identificador, indice) => {
      const carta = manoActual.find(
        (candidata) => candidata.identificador === identificador
      );

      return [
        identificador,
        `${carta?.nombre ?? "Comida"} ${indice + 1}`
      ];
    });

    actualizarOpciones(selectorComida, opcionesComida);

    // Los objetivos dependen de la comida seleccionada.
    const objetivos = comidas.get(selectorComida.value) ?? [];

    actualizarOpciones(
      selectorObjetivo,
      objetivos.map((nombre) => [nombre, nombre])
    );

    selectorComida.disabled =
      partidaFinalizada || opcionesComida.length === 0;

    selectorObjetivo.disabled =
      selectorComida.disabled || objetivos.length === 0;

    boton.disabled = selectorObjetivo.disabled
      || !objetivos.includes(selectorObjetivo.value);
  });
}

function limpiarEleccionEnPantalla() {
  eleccionActual = null;
  firmaEleccionMostrada = "";

  const dialogo = porId("dialogo-eleccion");

  if (dialogo.open) {
    dialogo.close();
  }

  // Quitamos las opciones anteriores del documento.
  porId("cartas-eleccion").replaceChildren();
  porId("destinatario-eleccion").replaceChildren();
  porId("carta-conservada").textContent = "";
  porId("carta-regalo").textContent = "";
}

function actualizarVistaEleccion() {
  if (!eleccionActual || partidaFinalizada) {
    limpiarEleccionEnPantalla();
    return;
  }

  const eleccion = eleccionActual;
  const dialogo = porId("dialogo-eleccion");
  const eligiendoCarta = eleccion.etapa === "ELEGIR_CARTA";

  porId("titulo-eleccion").textContent =
    eleccion.tipo === "AMIGO_INVISIBLE"
      ? "Amigo invisible"
      : "Elección pendiente";

  porId("etapa-carta-eleccion").hidden = !eligiendoCarta;
  porId("etapa-destinatario-eleccion").hidden = eligiendoCarta;

  porId("estado-eleccion").textContent = eligiendoCarta
    ? "Elegí cuál conservar. Después decidirás a quién regalar la otra."
    : "Tu carta ya está elegida. Ahora seleccioná al destinatario.";

  porId("tiempo-eleccion").textContent =
    porId("tiempo-turno").textContent;

  // Evitamos reconstruir los botones en cada actualización del reloj.
  const firma = JSON.stringify(eleccion);

  if (firma !== firmaEleccionMostrada) {
    firmaEleccionMostrada = firma;
    porId("cartas-eleccion").replaceChildren();

    if (eligiendoCarta) {
      for (const carta of eleccion.cartas) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = `Quedarme con ${carta.nombre}`;

        boton.addEventListener("click", () => {
          // Ignoramos controles pertenecientes a un paso anterior.
          if (partidaFinalizada
              || eleccionActual?.identificador !== eleccion.identificador
              || boton.disabled) {
            return;
          }

          if (enviar(
            `elegir-cartas-eleccion:${eleccion.identificador}\n${carta.identificador}`
          )) {
            porId("cartas-eleccion").querySelectorAll("button")
              .forEach((opcion) => {
                opcion.disabled = true;
              });

            porId("estado-eleccion").textContent =
              "Confirmando la carta elegida…";
          }
        });

        porId("cartas-eleccion").append(boton);
      }
    }
  }

  // Una actualización del servidor permite recuperar controles rechazados.
  porId("cartas-eleccion").querySelectorAll("button")
    .forEach((boton) => {
      boton.disabled = !eligiendoCarta;
    });

  if (!eligiendoCarta) {
    const conservadas = eleccion.cartas.filter((carta) =>
      eleccion.seleccionados.includes(carta.identificador)
    );

    const regalos = eleccion.cartas.filter((carta) =>
      !eleccion.seleccionados.includes(carta.identificador)
    );

    porId("carta-conservada").textContent =
      `Te quedás con: ${conservadas.map((carta) => carta.nombre).join(", ")}.`;

    porId("carta-regalo").textContent =
      `Regalás: ${regalos.map((carta) => carta.nombre).join(", ")}.`;
  }

  actualizarOpciones(
    porId("destinatario-eleccion"),
    eleccion.destinatarios.map((nombre) => [nombre, nombre])
  );

  const puedeEntregar =
    !eligiendoCarta && eleccion.destinatarios.length > 0;

  porId("destinatario-eleccion").disabled = !puedeEntregar;
  porId("confirmar-destinatario-eleccion").disabled = !puedeEntregar;

  if (!dialogo.open) {
    dialogo.showModal();
  }
}

// Escape no cancela una decisión que sigue pendiente en el servidor.
porId("dialogo-eleccion").addEventListener("cancel", (evento) => {
  evento.preventDefault();
});

porId("confirmar-destinatario-eleccion").addEventListener("click", () => {
  const eleccion = eleccionActual;
  const boton = porId("confirmar-destinatario-eleccion");
  const selector = porId("destinatario-eleccion");

  if (!eleccion
      || partidaFinalizada
      || boton.disabled
      || eleccion.etapa !== "ELEGIR_DESTINATARIO"
      || !eleccion.destinatarios.includes(selector.value)) {
    return;
  }

  if (enviar(
    `elegir-destinatario-eleccion:${eleccion.identificador}\n${selector.value}`
  )) {
    boton.disabled = true;
    selector.disabled = true;
    porId("estado-eleccion").textContent = "Entregando el regalo…";
  }
});

function recibirEleccion(texto) {
  if (texto === "ninguna") {
    limpiarEleccionEnPantalla();
    return;
  }

  const campos = texto.split("\n");
  const cantidad = Number(campos[4]);

  // Cinco líneas de cabecera y cuatro por cada carta reservada.
  if (campos.length < 5
      || !Number.isInteger(cantidad)
      || cantidad < 0
      || campos.length < 5 + cantidad * 4) {
    return;
  }

  const cartas = [];
  let posicion = 5;

  for (let indice = 0; indice < cantidad; indice++) {
    cartas.push({
      identificador: campos[posicion],
      tipo: campos[posicion + 1],
      nombre: campos[posicion + 2],
      categoria: campos[posicion + 3]
    });

    posicion += 4;
  }

  eleccionActual = {
    identificador: campos[0],
    tipo: campos[1],
    etapa: campos[2],
    seleccionados: campos[3] === "" ? [] : campos[3].split(","),
    cartas,
    destinatarios: campos.slice(posicion)
      .filter((nombre) => nombre !== "")
  };

  actualizarVistaEleccion();
}

function crearLinea(texto) {
  // textContent muestra los mensajes como texto, incluso si escriben etiquetas HTML.
  const linea = document.createElement("li");
  linea.textContent = texto;
  return linea;
}

function agregarMensajesDeSala(texto) {
  if (texto === "") {
    return;
  }

  // Cada mensaje ocupa dos líneas: tipo y contenido.
  // Java enviará CHAT para conversaciones y SISTEMA para eventos del juego.
  const campos = texto.split("\n");

  for (let indice = 0; indice + 1 < campos.length; indice += 2) {
    const tipo = campos[indice];
    const contenido = campos[indice + 1];

    // Ignoramos tipos que nuestra interfaz todavía no reconoce.
    if (tipo !== "CHAT" && tipo !== "SISTEMA") {
      continue;
    }

    // Reutilizamos crearLinea, que usa textContent para mostrar texto seguro.
    // El estilo distingue los eventos sin agregar un prefijo al texto.
    const linea = crearLinea(contenido);

    linea.classList.add(
      tipo === "SISTEMA" ? "mensaje-sistema" : "mensaje-jugador"
    );

    // Diferenciación provisoria hasta desarrollar el diseño de la interfaz.
    if (tipo === "SISTEMA") {
      linea.style.fontStyle = "italic";
    }

    chat.append(linea);
  }
}

function mostrarJugadores(texto) {
  ultimoTextoJugadores = texto;

  const filas = texto === "" ? [] : texto.split("\n");
  const conectados = filas.filter((fila) => fila.startsWith("1:")).length;

  porId("cantidad-jugadores").textContent =
    `Conectados: ${conectados} · Lugares ocupados: ${filas.length}/8`;

  if (iniciada && ordenDeTurnos.length > 0) {
    // Relacionamos cada nombre con su posición en el orden definitivo.
    const posiciones = new Map(
      ordenDeTurnos.map((nombre, posicion) => [nombre, posicion])
    );

    // Ordenamos las filas conservando su indicador de conexión.
    // Si alguien abandonó, simplemente deja de aparecer en la lista.
    filas.sort((primera, segunda) => {
      const posicionPrimera =
        posiciones.get(primera.slice(2)) ?? Number.MAX_SAFE_INTEGER;
      const posicionSegunda =
        posiciones.get(segunda.slice(2)) ?? Number.MAX_SAFE_INTEGER;

      return posicionPrimera - posicionSegunda;
    });
  }

  const elementos = filas.map((fila, posicion) => {
    const nombre = fila.slice(2);
    const elemento = crearLinea(nombre);
    // Las vidas actuales son públicas; los roles siguen siendo privados.
    if (iniciada && vidasPorNombre.has(nombre)) {
      elemento.append(` — ${vidasPorNombre.get(nombre)} vidas`);
    }
    // Mostramos solamente la cantidad de cartas de cada participante.
    if (iniciada && cantidadesDeCartas.has(nombre)) {
      elemento.append(` — ${cantidadesDeCartas.get(nombre)} cartas`);
    }
    if (iniciada) {
      const equipo = equiposPorNombre.get(nombre);
      elemento.append(` — Equipo: ${equipo ?? "ninguno"}`);
    }
    // La eliminación es independiente de estar conectado o desconectado.
    if (jugadoresEliminados.includes(nombre)) {
      elemento.append(" — Eliminado");

      // Papá Noel ya tiene su etiqueta pública más abajo.
      if (rolesRevelados.has(nombre) && nombre !== nombrePapaNoel) {
        elemento.append(` — ${rolesRevelados.get(nombre)}`);
      }
    }

    // Papá Noel sigue siendo el único rol identificado públicamente.
    if (iniciada && nombre === nombrePapaNoel) {
      elemento.append(" — Papá Noel");
    }

    if (fila.startsWith("0:")) {
      elemento.append(" — Reconectando...");
    }

    // En el lobby conservamos el orden de ingreso y sus permisos.
    if (!iniciada && posicion === 0) {
      elemento.append(" — Anfitrión");
    }

    if (!iniciada && soyAnfitrion && posicion > 0) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = "Expulsar";
      boton.setAttribute("aria-label", `Expulsar a ${nombre}`);

      boton.addEventListener("click", () => enviar(`expulsar:${nombre}`));
      elemento.append(" ", boton);
    }

    return elemento;
  });

  porId("lista-jugadores").replaceChildren(...elementos);
  // Actualizamos los objetivos disponibles si alguien sale o es eliminado.
  actualizarControlesCombate();
}

function formatearTiempo(segundos) {
  const minutos = String(Math.floor(segundos / 60)).padStart(2, "0");
  const resto = String(segundos % 60).padStart(2, "0");

  return `${minutos}:${resto}`;
}

function actualizarOpciones(selector, opciones) {
  // No reconstruimos el selector cuando solo cambia el reloj.
  // Así conservamos la selección y el foco del usuario.
  const actuales = [...selector.options]
    .map((opcion) => [opcion.value, opcion.textContent]);

  if (JSON.stringify(actuales) === JSON.stringify(opciones)) {
    return;
  }

  const seleccionAnterior = selector.value;

  const elementos = opciones.map(([valor, nombre]) => {
    const opcion = document.createElement("option");
    opcion.value = valor;
    opcion.textContent = nombre;
    return opcion;
  });

  selector.replaceChildren(...elementos);

  if (opciones.some(([valor]) => valor === seleccionAnterior)) {
    selector.value = seleccionAnterior;
  }
}

function actualizarControlesHabilidad() {
  const conectado = socket?.readyState === WebSocket.OPEN;

  const visible =
    habilidadActivable !== null
    && faseActual === "EN_JUEGO"
    && !partidaFinalizada;

  const botonAbrir = porId("abrir-habilidad");
  const panel = porId("controles-habilidad");
  const selector = porId("objetivo-habilidad");
  const botonUsar = porId("usar-habilidad");

  // Mostramos la acción solo cuando el servidor permite utilizarla.
  const mostrarAccion =
    visible
    && conectado
    && habilidadActivable?.puedeUsarse === true
    && !solicitudHabilidadEnviada;

  botonAbrir.hidden = !mostrarAccion;
  botonAbrir.disabled = !visible || !conectado;
  botonAbrir.textContent = habilidadActivable?.nombre ?? "Habilidad";

  botonAbrir.setAttribute(
    "aria-expanded",
    String(visible && panelHabilidadAbierto)
  );

  panel.hidden = !mostrarAccion || !panelHabilidadAbierto;

  const requiereObjetivo =
    habilidadActivable?.requiereObjetivo ?? false;

  porId("etiqueta-objetivo-habilidad").hidden = !requiereObjetivo;
  selector.hidden = !requiereObjetivo;

  // Conservamos la selección si el servidor mantiene las mismas opciones.
  actualizarOpciones(
    selector,
    (habilidadActivable?.objetivos ?? [])
      .map((nombre) => [nombre, nombre])
  );

  const puedeUsar =
    visible
    && conectado
    && habilidadActivable.puedeUsarse
    && !solicitudHabilidadEnviada
    && ataqueActual === null
    && eleccionActual === null
    && !jugadoresEliminados.includes(jugador?.nombre);

  selector.disabled = !puedeUsar;

  botonUsar.disabled =
    !puedeUsar
    || (requiereObjetivo && !selector.value);
}

function limpiarHabilidadEnPantalla() {
  habilidadActivable = null;
  panelHabilidadAbierto = false;
  solicitudHabilidadEnviada = false;

  actualizarControlesHabilidad();
}

function actualizarControlesCombate() {
  actualizarControlesHabilidad();
  const conectado = socket?.readyState === WebSocket.OPEN;
  const enJuego = conectado && faseActual === "EN_JUEGO";

  const bolas = manoActual
    .filter((carta) => carta.tipo === "BOLA_DE_NIEVE")
    .map((carta, posicion) => [
      carta.identificador,
      `${carta.nombre} ${posicion + 1}`
    ]);

  // Los desconectados siguen siendo objetivos válidos.
  // Excluimos al propio jugador y a quienes ya fueron eliminados.
  const nombres = ultimoTextoJugadores === ""
    ? []
    : ultimoTextoJugadores.split("\n").map((fila) => fila.slice(2));

  const objetivos = nombres
    .filter((nombre) =>
      nombre !== jugador?.nombre
      && !jugadoresEliminados.includes(nombre)
      && vidasPorNombre.get(nombre) !== 0)
    .map((nombre) => [nombre, nombre]);

  actualizarOpciones(porId("bola-elegida"), bolas);
  actualizarOpciones(porId("objetivo-ataque"), objetivos);

  const puedeAtacar =
    enJuego
    && permisoParaAtacar
    && ataqueActual === null
    && !jugadoresEliminados.includes(jugador?.nombre);

  porId("controles-ataque").hidden = !enJuego;
  porId("tirar").hidden = !enJuego;
  porId("bola-elegida").disabled = !puedeAtacar;
  porId("objetivo-ataque").disabled = !puedeAtacar;
  porId("tirar").disabled =
    !puedeAtacar || bolas.length === 0 || objetivos.length === 0;

  const hayAtaque = enJuego && ataqueActual !== null;
  porId("ataque-pendiente").hidden = !hayAtaque;

  const defensas = manoActual
    .filter((carta) =>
      carta.tipo === "ESQUIVAR" || carta.tipo === "DEVOLVER")
    .map((carta) => [carta.identificador, carta.nombre]);

  actualizarOpciones(porId("defensa-elegida"), defensas);

  const puedeResponder =
    hayAtaque
    && ataqueActual.puedeResponder
    && ataqueActual.segundos > 0
    && !jugadoresEliminados.includes(jugador?.nombre);

  porId("opciones-respuesta").hidden = !puedeResponder;
  porId("defensa-elegida").disabled = !puedeResponder;
  porId("usar-defensa").disabled =
    !puedeResponder || defensas.length === 0;
  porId("recibir-danio").disabled = !puedeResponder;

  if (hayAtaque) {
    if (ataqueActual.sinDefensaPropia) {
      // Todos ven el pedido de ayuda durante la espera breve.
      porId("detalle-ataque").textContent =
        `${ataqueActual.objetivo} no tiene cómo defenderse. `
        + "¿Alguien va a ayudarlo?";

      porId("tiempo-respuesta").textContent =
        `${ataqueActual.segundos} segundos para ayudar`;
    } else {
      // Si tiene defensa propia, conserva el minuto habitual.
      porId("detalle-ataque").textContent =
        `${ataqueActual.atacante} le tira una bola a ${ataqueActual.objetivo}.`;

      porId("tiempo-respuesta").textContent =
        formatearTiempo(ataqueActual.segundos);
    }
  }
}

function enviarRespuestaAtaque(identificadorCarta) {
  if (!ataqueActual
      || !ataqueActual.puedeResponder
      || ataqueActual.segundos <= 0) {
    return;
  }

  // Incluimos el ataque al que estamos respondiendo.
  // Una respuesta vieja no podrá resolver una bola nueva.
  const mensaje =
    `responder-ataque:${ataqueActual.identificador}\n${identificadorCarta}`;

  if (enviar(mensaje)) {
    porId("usar-defensa").disabled = true;
    porId("recibir-danio").disabled = true;
  }
}

function enviar(mensaje) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(mensaje);
    return true;
  }
  return false;
}

// El botón solicita la confirmación. Java comprueba quién la envía.
porId("confirmar-rol").addEventListener("click", () => {
  enviar("confirmar-rol");
});
porId("abrir-habilidad").addEventListener("click", () => {
    if (porId("abrir-habilidad").disabled) {
      return;
    }

    panelHabilidadAbierto = !panelHabilidadAbierto;
    actualizarControlesHabilidad();
  });

  porId("objetivo-habilidad").addEventListener(
    "change",
    actualizarControlesHabilidad
  );

  porId("usar-habilidad").addEventListener("click", () => {
    if (porId("usar-habilidad").disabled || !habilidadActivable) {
      return;
    }

    const habilidad = habilidadActivable;

    const objetivo = habilidad.requiereObjetivo
      ? porId("objetivo-habilidad").value
      : "";

    if (habilidad.requiereObjetivo && !objetivo) {
      return;
    }

    solicitudHabilidadEnviada = true;
    actualizarControlesHabilidad();

    const solicitud =
      `usar-habilidad:${habilidad.identificador}\n`
      + `${habilidad.numeroDeTurno}\n`
      + objetivo;

    if (!enviar(solicitud)) {
      solicitudHabilidadEnviada = false;
      actualizarControlesHabilidad();
    }

    // No descontamos usos ni retiramos el equipo desde JavaScript.
    // Esperamos la resolución del servidor.
  });
porId("terminar-turno").addEventListener("click", () => {
  if (porId("terminar-turno").disabled) {
    return;
  }

  const casillas = [
    ...porId("mano-propia").querySelectorAll("input[data-descarte]")
  ];

  const seleccionadas = casillas
    .filter((casilla) => casilla.checked)
    .map((casilla) => casilla.dataset.descarte);

  const exceso = Math.max(0, casillas.length - 4);

  // Avisamos antes de enviar. El servidor igualmente vuelve a validar.
  if (seleccionadas.length !== exceso) {
    porId("aviso-descarte").textContent =
      `Tenés que marcar exactamente ${exceso} carta(s) para terminar.`;
    return;
  }

  if (enviar(`terminar-turno:${seleccionadas.join(",")}`)) {
    porId("terminar-turno").disabled = true;
    casillas.forEach((casilla) => {
      casilla.disabled = true;
    });
  }
});
// Salida desde el cartel de resultado.
porId("salir-partida").addEventListener(
  "click", salirDePartidaFinalizada);

// Escape realiza la misma salida y limpieza que el botón.
porId("resultado-partida").addEventListener("cancel", (evento) => {
  evento.preventDefault();
  salirDePartidaFinalizada();
});

botonIniciar.addEventListener("click", () => enviar("iniciar-partida"));
porId("tirar").addEventListener("click", () => {
  if (porId("tirar").disabled) {
    return;
  }

  const carta = porId("bola-elegida").value;
  const objetivo = porId("objetivo-ataque").value;

  if (!carta || !objetivo) {
    return;
  }

  if (enviar(`lanzar-bola:${carta}\n${objetivo}`)) {
    // Esperamos la confirmación antes de permitir otra solicitud.
    porId("tirar").disabled = true;
  }
});

porId("usar-defensa").addEventListener("click", () => {
  if (porId("usar-defensa").disabled) {
    return;
  }

  const carta = porId("defensa-elegida").value;

  if (carta) {
    enviarRespuestaAtaque(carta);
  }
});

porId("recibir-danio").addEventListener("click", () => {
  if (!porId("recibir-danio").disabled) {
    // La cadena vacía representa aceptar el daño.
    enviarRespuestaAtaque("");
  }
});

formularioChat.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const texto = campoChat.value.trim();

  // Permitimos conversar tanto en el lobby como durante la partida.
  // Java valida la conexión, la sala y el contenido del mensaje.
  if (!partidaFinalizada && texto && enviar(`chat:${texto}`)) {
    campoChat.value = "";
  }
});

function salirDeLaVista() {
  // Solo limpiamos la pantalla: la elección sigue guardada en Java.
  limpiarEleccionEnPantalla();
  amigosInvisiblesDisponibles.clear();
  actualizarControlesAcciones();
  const conexion = socket;
  if (!conexion) {
    return;
  }

  // Ignoramos los eventos tardíos del socket que está saliendo de la vista.
  // Java recibe su cierre y marca al jugador como desconectado.
  socket = null;
  if (conexion.readyState < WebSocket.CLOSING) {
    conexion.close(1000, "El jugador salio de la vista");
  }

  mesa.hidden = true;
  acceso.hidden = false;
  if (jugador?.identificador) {
    mostrarRecuperacion(jugador);
    estado.textContent = "Tu lugar sigue reservado en la sala.";
  }
}

// También ocurre al ir atrás o cuando el navegador guarda la página en caché.
window.addEventListener("pagehide", salirDeLaVista);

window.addEventListener("popstate", () => {
  const codigoActual = new URLSearchParams(location.search).get("sala");
  if (jugador && codigoActual !== jugador.codigo) {
    salirDeLaVista();
  }
});

campoNombre.value = nombreEnPestana;
campoCodigo.value = codigoEnUrl ?? "";
const sesionPestana = leerSesion(sessionStorage, claveActual);

if (sesionPestana && (!codigoEnUrl || codigoEnUrl === sesionPestana.codigo)) {
  mostrarRecuperacion(sesionPestana);
} else if (codigoEnUrl && nombreEnPestana) {
  pedirIngreso(codigoEnUrl, nombreEnPestana);
} else if (!codigoEnUrl) {
  const ultima = leerSesion(localStorage, claveActual);
  if (ultima) {
    mostrarRecuperacion(ultima);
  }
} else {
  estado.textContent = "Escribí tu nombre y tocá Unirse con código.";
}

async function actualizarSalasPublicas() {
  const botonActualizar = porId("actualizar-salas");
  const lista = porId("lista-salas-publicas");
  const estadoSalas = porId("estado-salas");

  botonActualizar.disabled = true;
  estadoSalas.textContent = "Buscando salas…";

  try {
    const respuesta = await fetch("/api/salas/publicas", {
      cache: "no-store",
    });

    if (!respuesta.ok) {
      throw new Error(`El servidor respondió con ${respuesta.status}`);
    }

    const salas = await respuesta.json();

    const elementos = salas.map((sala) => {
      const elemento = document.createElement("li");
      const enEspera = sala.estado === "EN_ESPERA";

      // Mostramos los lugares ocupados, incluidos los reservados.
      elemento.textContent =
        `Sala de ${sala.anfitrion || "un jugador"} · ${sala.ocupados}/8 · `
        + (enEspera ? "En espera" : "En partida");

      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = "Unirse";
      boton.disabled = !enEspera || sala.ocupados >= 8;

      boton.addEventListener("click", () => {
        const nombre = campoNombre.value.trim();

        if (!campoNombre.reportValidity() || !nombre) {
          estadoSalas.textContent = "Escribí tu nombre antes de unirte.";
          campoNombre.focus();
          return;
        }

        // Recuperamos el asiento si este navegador ya conoce al jugador.
        // Para una sala pública, el botón envía el código automáticamente.
        pedirIngreso(sala.codigo, nombre);
      });

      elemento.append(" ", boton);
      return elemento;
    });

    lista.replaceChildren(...elementos);
    estadoSalas.textContent = salas.length === 0
      ? "No hay salas públicas activas."
      : "";
  } catch (error) {
    console.error(error);
    estadoSalas.textContent = "No se pudieron cargar las salas. Tocá Actualizar.";
  } finally {
    botonActualizar.disabled = false;
  }
}

porId("actualizar-salas").addEventListener("click", actualizarSalasPublicas);

// Cargamos el listado cuando la página termina de ejecutar este archivo.
actualizarSalasPublicas();