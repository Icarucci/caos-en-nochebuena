// El protocolo solo entrega la mano propia. Nunca reconstruimos cartas ajenas.
const simbolos = { ATAQUE: "❄", DEFENSA: "↗", COMIDA: "♨", EQUIPO: "✦", DESEQUIPAR: "★", ACCION: "✧" };
const descripciones = {
  BOLA_DE_NIEVE: "Lanzá una Bola de nieve a otro jugador.",
  ESQUIVAR: "Bloqueá la Bola de nieve que te está atacando.",
  DEVOLVER: "Devolvé la Bola de nieve a quien te la lanzó.",
  GRINCH: "Robá el equipo de otro jugador y guardalo en tu mano. Tu equipo actual se mantiene.",
  EN_TARLIPES: "Quitale el equipo a otro jugador y envialo al descarte.",
  INTERCAMBIO_DE_REGALOS: "Intercambiá toda tu mano con otro jugador. Esta carta va al descarte antes del intercambio; los equipos no cambian.",
  CARBON: "Elegí a otro jugador con cartas. Descarta una carta al azar de su mano; su equipo se mantiene. No consume tu lanzamiento de Bola de nieve.",
  REGALO_EQUIVOCADO: "Descartá esta carta y el resto de tu mano. Robá tantas cartas como tenías además de esta. Tu equipo se mantiene. Necesitás al menos otra carta en la mano.",
};
export function leerCarta(campos) {
  const [id, tipo, nombre, categoria] = campos;
  return id && tipo && nombre && categoria ? { id, tipo, nombre, categoria, esDefensa: categoria === "DEFENSA", simbolo: tipo === "DEVOLVER" ? "↶" : simbolos[categoria] ?? "✦", descripcion: descripciones[tipo] ?? "" } : null;
}
function pares(dato, transformar = valor => valor) {
  const campos = dato ? dato.split("\n") : [];
  const resultado = Object.create(null);
  for (let i = 0; i + 1 < campos.length; i += 2) resultado[campos[i]] = transformar(campos[i + 1]);
  return resultado;
}
export function estadoInicialMesa() {
  return { carbones: Object.create(null), carbonesTexto: null, revisionCarbones: 0, regalosEquivocados: [], revisionIntercambios: 0, intercambiosTexto: null, intercambios: Object.create(null), revisionAccionesEquipo: 0, accionesEquipoTexto: null, accionesEquipo: Object.create(null), rechazosEquipo: 0, ultimoLoteEquipo: 0, cartasEquipandose: [], ultimoLoteTransferencia: 0, ultimoLoteRobo: 0, cartasRobandose: [], contadorVisual: 0, ultimoLoteCombate: 0, combateVisual: [], vidasPresentadas: Object.create(null), eliminadosPresentados: [], ultimoLoteDescarte: 0, cartasDescartandose: [], version: 0, mano: [], manoRecibida: false, manoTexto: null, vidas: Object.create(null), cantidades: Object.create(null), equipos: Object.create(null), habilidades: Object.create(null), revelados: Object.create(null), orden: [], eliminados: [], papaNoel: "", cantidadMazo: 0, cantidadDescarte: 0, superior: null, equipables: [], comidas: [], turno: null, ataque: null, activable: null, eleccion: false, resultado: null };
}
export function aplicarMensajeMesa(estado, mensaje, ahora = Date.now()) {
  const separador = mensaje.indexOf(":");
  if (separador < 0) return estado;
  const tipo = mensaje.slice(0, separador), dato = mensaje.slice(separador + 1);
  const campos = dato ? dato.split("\n") : [];
  switch (tipo) {
    case "cartas-descartadas": {
      const lote = Number(campos[0]);
      const datos = campos.slice(1);
      if (!Number.isSafeInteger(lote) || lote <= estado.ultimoLoteDescarte
          || datos.length === 0 || datos.length % 5 !== 0) return estado;
      const existentes = new Set(estado.cartasDescartandose.map(e => e.carta.id));
      const nuevas = [];
      for (let i = 0; i < datos.length; i += 5) {
        const jugador = datos[i], recibida = leerCarta(datos.slice(i + 1, i + 5));
        if (!jugador || !recibida || existentes.has(recibida.id)) continue;
        existentes.add(recibida.id);
        // Reutilizar la referencia evita regenerar la textura de la carta propia.
        const equipoAnterior = estado.equipos[jugador];
        const zonaOrigen = equipoAnterior?.id === recibida.id ? "EQUIPO" : "MANO";
        const carta = estado.mano.find(c => c.id === recibida.id)
          ?? (zonaOrigen === "EQUIPO" ? equipoAnterior : recibida);
        nuevas.push({ zonaOrigen, cantidadAntesDescarte: estado.cantidades[jugador] ?? null, id: `${lote}:${carta.id}`, lote, ordenVisual: estado.contadorVisual + 1, jugador, carta,
          demora: Math.min(nuevas.length, 4) * 0.08 });
      }
      // El recambio sigue pendiente hasta que sale la última carta del lote,
      // aunque Regalo equivocado sea la primera en aterrizar en el descarte.
      const renovadores = new Set(nuevas.filter(e => e.carta.tipo === "REGALO_EQUIVOCADO").map(e => e.jugador));
      for (const evento of nuevas) {
        if (renovadores.has(evento.jugador)) evento.renovacionMano = true;
      }
      return { ...estado, contadorVisual: estado.contadorVisual + 1, ultimoLoteDescarte: lote,
        cartasDescartandose: [...estado.cartasDescartandose, ...nuevas],
        cartasRobandose: estado.cartasRobandose.filter(e => !e.propio || !nuevas.some(d => d.carta.id === e.carta.id)) };
    }
    case "robos-mazo": {
      const lote = Number(campos[0]);
      if (!Number.isSafeInteger(lote) || lote <= estado.ultimoLoteRobo) return estado;
      const nuevas = [];
      for (let i = 1; i < campos.length;) {
        const [visibilidad, idVisual, jugador] = campos.slice(i, i + 3);
        if (!["PROPIO", "OCULTO"].includes(visibilidad) || !idVisual || !jugador) return estado;
        const propio = visibilidad === "PROPIO";
        const carta = propio ? leerCarta(campos.slice(i + 3, i + 7)) : null;
        if (propio && !carta) return estado;
        const descartadas = estado.cartasDescartandose.filter(e =>
          e.jugador === jugador && e.zonaOrigen !== "EQUIPO"
          && (e.cantidadAntesDescarte == null || estado.cantidades[jugador] >= e.cantidadAntesDescarte)).length;
        const cantidadAnterior = Object.hasOwn(estado.cantidades, jugador)
          ? Math.max(0, cantidadCartasPresentadas(estado, jugador) - descartadas) : null;
        const evento = { id: `robo-${idVisual}`, lote, ordenVisual: estado.contadorVisual + 1,
          jugador, propio, cantidadAnterior, demora: Math.min(nuevas.length, 4) * 0.08 };
        if (propio) evento.carta = carta;
        nuevas.push(evento);
        i += propio ? 7 : 3;
      }
      if (!nuevas.length) return estado;
      return { ...estado, ultimoLoteRobo: lote, contadorVisual: estado.contadorVisual + 1,
        cartasRobandose: [...estado.cartasRobandose, ...nuevas] };
    }
    case "transferencias-cartas": {
      const lote = Number(campos[0]);
      if (!Number.isSafeInteger(lote) || lote <= estado.ultimoLoteTransferencia) return estado;
      const nuevas = [];
      const nonces = new Set();
      for (let i = 1; i < campos.length;) {
        const [modo, nonce, zona, origen, jugador] = campos.slice(i, i + 5);
        if (!["ENTRANTE", "SALIENTE", "OCULTO"].includes(modo) || !nonce
            || nonces.has(nonce) || !["MANO", "EQUIPO"].includes(zona)
            || !origen || !jugador || origen === jugador) return estado;
        nonces.add(nonce);
        const visible = modo !== "OCULTO";
        const recibida = visible ? leerCarta(campos.slice(i + 5, i + 9)) : null;
        if (visible && !recibida) return estado;
        const evento = { id: `transferencia-${nonce}`, lote: `transferencia-${lote}`,
          ordenVisual: estado.contadorVisual + 1, transferencia: true,
          propio: modo === "ENTRANTE", saliente: modo === "SALIENTE",
          zonaOrigen: zona, origen, jugador,
          cantidadAnterior: Object.hasOwn(estado.cantidades, jugador)
            ? cantidadCartasPresentadas(estado, jugador) : null,
          demora: Math.min(nuevas.length, 4) * 0.08 };
        if (visible) evento.carta = estado.mano.find(c => c.id === recibida.id)
          ?? Object.values(estado.equipos).find(c => c?.id === recibida.id) ?? recibida;
        nuevas.push(evento);
        i += visible ? 9 : 5;
      }
      if (!nuevas.length) return estado;
      for (const evento of nuevas) {
        const salientes = nuevas.filter(e => e.origen === evento.jugador && e.zonaOrigen === "MANO").length;
        const descartadas = estado.cartasDescartandose.filter(e =>
          e.jugador === evento.jugador && e.zonaOrigen !== "EQUIPO"
          && (e.cantidadAntesDescarte == null || estado.cantidades[evento.jugador] >= e.cantidadAntesDescarte)).length;
        if (evento.cantidadAnterior != null) evento.cantidadAnterior = Math.max(0,
          evento.cantidadAnterior - salientes - descartadas);
      }
      return { ...estado, ultimoLoteTransferencia: lote, contadorVisual: estado.contadorVisual + 1,
        cartasRobandose: [...estado.cartasRobandose, ...nuevas] };
    }
    case "equipar-rechazado": return { ...estado, rechazosEquipo: estado.rechazosEquipo + 1 };
    case "equipos-colocados": {
      const lote = Number(campos[0]), datos = campos.slice(1);
      if (!Number.isSafeInteger(lote) || lote <= estado.ultimoLoteEquipo
          || !datos.length || datos.length % 5 !== 0) return estado;
      const nuevas = [];
      for (let i = 0; i < datos.length; i += 5) {
        const jugador = datos[i], recibida = leerCarta(datos.slice(i + 1, i + 5));
        if (!jugador || !recibida || recibida.categoria !== "EQUIPO") return estado;
        const carta = estado.mano.find(c => c.id === recibida.id) ?? recibida;
        nuevas.push({ id: `equipar-${lote}-${carta.id}`, lote, jugador, carta,
          ordenVisual: estado.contadorVisual + 1 });
      }
      return { ...estado, ultimoLoteEquipo: lote, contadorVisual: estado.contadorVisual + 1,
        cartasEquipandose: [...estado.cartasEquipandose, ...nuevas] };
    }
    case "combate-visual": {
      const lote = Number(campos[0]), datos = campos.slice(1);
      if (!Number.isSafeInteger(lote) || lote <= estado.ultimoLoteCombate
          || !datos.length || datos.length % 4 !== 0) return estado;
      const eventos = [];
      for (let i = 0; i < datos.length; i += 4) {
        const [tipo, ataqueId, origen, destino] = datos.slice(i, i + 4);
        if (!["BOLA", "ESQUIVAR", "DEVOLVER"].includes(tipo) || !ataqueId || !origen || !destino) return estado;
        eventos.push({ id: `combate-${lote}-${i / 4}-${ataqueId}`, tipo, ataqueId, origen, destino,
          ordenVisual: estado.contadorVisual + 1 });
      }
      return { ...estado, ultimoLoteCombate: lote, contadorVisual: estado.contadorVisual + 1,
        combateVisual: [...estado.combateVisual, ...eventos] };
    }
    case "version-mesa": return { ...estado, version: Number(dato) };
    case "mano": {
      if (estado.manoTexto === dato) return estado;
      const mano = [];
      for (let i = 0; i + 3 < campos.length; i += 4) { const carta = leerCarta(campos.slice(i, i + 4)); if (carta) mano.push(carta); }
      // Si una carta recibida sale de la mano antes de terminar su vuelo,
      // cancelamos solo ese actor. No dejamos una animación sin objeto que la cierre.
      const ids = new Set(mano.map(c => c.id));
      return { ...estado, mano, manoRecibida: true, manoTexto: dato,
        cartasRobandose: estado.cartasRobandose.filter(e => !e.propio || ids.has(e.carta.id)) };
    }
    case "vidas": {
      const vidas = pares(dato, Number);
      return { ...estado, vidas, vidasPresentadas: estado.combateVisual.length ? estado.vidasPresentadas : vidas };
    }
    case "cantidades-cartas": return { ...estado, cantidades: pares(dato, Number) };
    case "roles-revelados": return { ...estado, revelados: pares(dato) };
    case "papa-noel": return { ...estado, papaNoel: dato };
    case "orden-turnos": {
      // La ronda conserva sus posiciones aunque una lista posterior omita
      // a alguien que quedó fuera. Una sala nueva empieza con estado vacío.
      const orden = estado.orden.length
        ? [...estado.orden, ...campos.filter(nombre => !estado.orden.includes(nombre))]
        : campos;
      return { ...estado, orden };
    }
    case "jugadores-eliminados": return { ...estado, eliminados: campos,
      eliminadosPresentados: estado.combateVisual.length ? estado.eliminadosPresentados : campos };
    case "mazo": return { ...estado, cantidadMazo: Number(campos[0] ?? 0), cantidadDescarte: Number(campos[1] ?? 0) };
    case "descarte-superior": return estado.superiorTexto === dato ? estado : { ...estado, superior: leerCarta(campos), superiorTexto: dato };
    case "equipos-detalle": {
      if (estado.equiposTexto === dato) return estado;
      const equipos = Object.create(null);
      for (let i = 0; i + 4 < campos.length; i += 5) equipos[campos[i]] = leerCarta(campos.slice(i + 1, i + 5));
      return { ...estado, equipos, equiposTexto: dato };
    }
    case "habilidades-publicas": {
      if (estado.habilidadesTexto === dato) return estado;
      const habilidades = Object.create(null);
      for (let i = 0; i + 3 < campos.length; i += 4) habilidades[campos[i]] = { id: campos[i + 1], nombre: campos[i + 2], descripcion: campos[i + 3] };
      return { ...estado, habilidades, habilidadesTexto: dato };
    }
    case "regalos-equivocados-disponibles":
      return { ...estado, regalosEquivocados: [...new Set(campos.filter(Boolean))] };
    case "carbones-disponibles": {
      if (estado.carbonesTexto === dato) return estado;
      const carbones = Object.create(null);
      // Java envía pares de ejemplar propio y destinatario. Vacío o incompleto
      // retira los permisos y cancela una selección que haya quedado vieja.
      if (campos.length % 2 === 0) {
        for (let i = 0; i < campos.length; i += 2) {
          const [cartaId, nombre] = campos.slice(i, i + 2);
          if (!cartaId || !nombre) continue;
          carbones[cartaId] ??= [];
          if (!carbones[cartaId].includes(nombre)) carbones[cartaId].push(nombre);
        }
      }
      return { ...estado, carbones, carbonesTexto: dato,
        revisionCarbones: estado.revisionCarbones + 1 };
    }
    case "intercambios-disponibles": {
      if (estado.intercambiosTexto === dato) return estado;
      const intercambios = Object.create(null);
      if (campos.length % 2 === 0) {
        for (let i = 0; i < campos.length; i += 2) {
          const [cartaId, nombre] = campos.slice(i, i + 2);
          if (!cartaId || !nombre) continue;
          intercambios[cartaId] ??= [];
          if (!intercambios[cartaId].includes(nombre)) intercambios[cartaId].push(nombre);
        }
      }
      // Cada familia tiene su revisión: actualizar permisos de otra carta
      // no cancela una selección de intercambio que sigue siendo válida.
      return { ...estado, intercambios, intercambiosTexto: dato,
        revisionIntercambios: estado.revisionIntercambios + 1 };
    }
    case "acciones-equipo-disponibles": {
      if (estado.accionesEquipoTexto === dato) return estado;
      const accionesEquipo = Object.create(null);
      // Una lista vacía retira permisos. Un paquete incompleto tampoco deja
      // activos objetivos de una actualización anterior.
      if (campos.length % 2 === 0) {
        for (let i = 0; i < campos.length; i += 2) {
          const [cartaId, nombre] = campos.slice(i, i + 2);
          if (!cartaId || !nombre) continue;
          accionesEquipo[cartaId] ??= [];
          if (!accionesEquipo[cartaId].includes(nombre)) accionesEquipo[cartaId].push(nombre);
        }
      }
      return { ...estado, accionesEquipo, accionesEquipoTexto: dato,
        revisionAccionesEquipo: estado.revisionAccionesEquipo + 1 };
    }
    case "equipos-disponibles": return { ...estado, equipables: campos };
    case "comidas-disponibles": return { ...estado, comidas: campos };
    case "turno": {
      const [numero, nombre, finalizar, tiempo, atacar, pausa] = campos;
      const segundos = Math.max(0, Number(tiempo) || 0), pausado = pausa === "true";
      return { ...estado, turno: { numero: Number(numero), nombre, puedeFinalizar: finalizar === "true", segundos, puedeAtacar: atacar === "true", pausado, venceEn: pausado ? null : ahora + segundos * 1000 } };
    }
    case "ataque": {
      if (dato === "ninguno") return estado.ataque ? { ...estado, ataque: null } : estado;
      const [id, atacante, objetivo, tiempo, responder, sinDefensa] = campos;
      return { ...estado, ataque: { id, atacante, objetivo, segundos: Number(tiempo), puedeResponder: responder === "true", sinDefensa: sinDefensa === "true" } };
    }
    case "habilidad-activable": {
      if (dato === "ninguna") return { ...estado, activable: null };
      const [id, nombre, numero, puede, objetivo, ...objetivos] = campos;
      return { ...estado, activable: { id, nombre, turno: Number(numero), puede: puede === "true", requiereObjetivo: objetivo === "true", objetivos } };
    }
    case "eleccion": return { ...estado, eleccion: dato !== "ninguna" && dato !== "" };
    case "partida-terminada": return { ...estado, resultado: { motivo: campos[0], gano: campos[1] === "true" } };
    default: return estado;
  }
}

// La llegada visual no modifica ni la mano ni el descarte autoritativos.
export function finalizarDescarteVisual(estado, idMovimiento) {
  if (!estado.cartasDescartandose.some(e => e.id === idMovimiento)) return estado;
  return actualizarPresentacion({ ...estado, cartasDescartandose: estado.cartasDescartandose.filter(e => e.id !== idMovimiento) });
}

export function hayPresentacionPendiente(estado) {
  return estado.cartasDescartandose.length > 0 || estado.combateVisual.length > 0 || estado.cartasRobandose.length > 0 || estado.cartasEquipandose.length > 0;
}
function actualizarPresentacion(estado) {
  if (hayPresentacionPendiente(estado)) return estado;
  return { ...estado, vidasPresentadas: estado.vidas, eliminadosPresentados: estado.eliminados };
}
export function finalizarCombateVisual(estado, idEvento) {
  if (estado.combateVisual[0]?.id !== idEvento) return estado;
  const siguiente = { ...estado, combateVisual: estado.combateVisual.filter(e => e.id !== idEvento) };
  // El daño se presenta al terminar el combate, sin esperar a que las cartas
  // de limpieza de un eliminado terminen de viajar al descarte.
  return siguiente.combateVisual.length ? siguiente : {
    ...siguiente, vidasPresentadas: siguiente.vidas, eliminadosPresentados: siguiente.eliminados,
  };
}

export function finalizarRoboVisual(estado, idEvento) {
  if (!estado.cartasRobandose.some(e => e.id === idEvento)) return estado;
  return actualizarPresentacion({ ...estado, cartasRobandose: estado.cartasRobandose.filter(e => e.id !== idEvento) });
}

// El estado real del servidor queda intacto. El contador visible incorpora
// cada carta al llegar, sin descontar dos veces al esperar una instantánea nueva.
export function cantidadCartasPresentadas(estado, jugador) {
  const actual = Math.max(0, estado.cantidades[jugador] ?? 0);
  const pendientes = estado.cartasRobandose.filter(e => e.jugador === jugador);
  if (!pendientes.length) return actual;
  const base = Math.max(0, ...pendientes.map(e => e.cantidadAnterior ?? 0));
  return Math.min(actual, Math.max(base, actual - pendientes.length));
}

// El estado de equipo ya está confirmado por Java; solo retiramos su vuelo.
export function finalizarEquipoVisual(estado, idEvento) {
  if (!estado.cartasEquipandose.some(e => e.id === idEvento)) return estado;
  return actualizarPresentacion({ ...estado, cartasEquipandose: estado.cartasEquipandose.filter(e => e.id !== idEvento) });
}
