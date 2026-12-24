// Información del rol propio.
// Nunca deducimos ni revelamos los roles de otros jugadores.
const roles = {
  PAPA_NOEL: {
    nombre: "Papá Noel",
    bando: "Bando de Papá Noel",
    imagen: "/images/roles/papa-noel.png",
    simbolo: "🎅",
    objetivo:
      "Sobreviví y defendé la Navidad junto a tus aliados.",
    victoria:
      "Tu bando gana si seguís con vida al finalizar el turno 24.",
    aviso:
      "Tu rol es público desde el comienzo de la partida.",
  },

  RODOLFO: {
    nombre: "Rodolfo",
    bando: "Bando de Papá Noel",
    imagen: "/images/roles/rodolfo.png",
    simbolo: "🦌",
    objetivo:
      "Protegé a Papá Noel y ayudá a tu bando a ganar la partida.",
    victoria:
      "Tu bando gana si Papá Noel sigue con vida al finalizar el turno 24.",
  },

  ELFO: {
    nombre: "Elfo",
    bando: "Bando de Papá Noel",
    imagen: "/images/roles/elfo.png",
    simbolo: "🎄",
    objetivo:
      "Ayudá a Papá Noel a sobrevivir y defendé a tu bando.",
    victoria:
      "Tu bando gana si Papá Noel sigue con vida al finalizar el turno 24.",
  },

  LADRON: {
    nombre: "Ladrón de la Navidad",
    bando: "Ladrones de la Navidad",
    imagen: "/images/roles/ladron.png",
    simbolo: "🎁",
    objetivo:
      "Eliminá a Papá Noel antes de que termine la partida.",
    victoria:
      "Tu bando gana si Papá Noel es eliminado.",
  },

  KRAMPUS: {
    nombre: "Krampus",
    bando: "Jugás por tu cuenta",
    imagen: "/images/roles/krampus.png",
    simbolo: "❄",
    objetivo:
      "Eliminá a los demás y quedá como el último jugador en pie.",
    victoria:
      "Ganás únicamente si sos el último jugador en pie. Si Papá Noel cae antes y quedan otros jugadores, no ganás.",
  },

  ARREPENTIDO: {
    nombre: "Arrepentido",
    bando: "Tu bando cambia en el turno 13",
    imagen: "/images/roles/arrepentido.png",
    simbolo: "✦",
    objetivo:
      "Del turno 1 al 12, ayudá a eliminar a Papá Noel. Del turno 13 al 24, ayudalo a sobrevivir.",
    victoria:
      "Del turno 1 al 12 ganás si cae Papá Noel. Del turno 13 al 24 ganás si gana Papá Noel.",
  },
};

// Aceptamos tanto el identificador como el nombre visible del rol.
export function obtenerRolPropio(valor) {
  const clave = String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");

  const identificador =
    clave === "LADRON_DE_LA_NAVIDAD" ? "LADRON" : clave;

  const rol = roles[identificador];

  if (rol) {
    return {
      aviso: "Tu rol es secreto hasta que seas eliminado.",
      ...rol,
    };
  }

  return {
    nombre: String(valor ?? "Sin asignar"),
    bando: "Rol pendiente",
    simbolo: "✦",
    objetivo:
      "La información de tu rol todavía no está disponible.",
    victoria:
      "Las condiciones se mostrarán cuando se asigne tu rol.",
    aviso:
      "Solo consultás la información de tu propio rol.",
  };
}