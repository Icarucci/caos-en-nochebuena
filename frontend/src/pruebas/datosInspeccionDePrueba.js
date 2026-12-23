import { HABILIDADES_DE_PRUEBA } from "./habilidadesDePrueba";

// Información pública ficticia para probar la inspección.
// No incluimos roles secretos ni las cartas de sus manos.
export const HABILIDADES_PUBLICAS_DE_PRUEBA = {
  julieta: {
    id: "TURBOMAN",
    nombre: "Turboman",
    tipo: "PASIVA",
    simbolo: "✦",
    descripcion:
      "Al comenzar tu turno, en lugar de robar dos cartas del mazo, "
      + "robá una del mazo y otra al azar de la mano de otro jugador "
      + "elegido al azar entre quienes tengan cartas. Si ninguno tiene "
      + "cartas, robá las dos del mazo. Árbol navideño conserva su "
      + "robo adicional.",
  },

  omar: HABILIDADES_DE_PRUEBA.HOLLY_MOLLY,

  male: HABILIDADES_DE_PRUEBA.YIYA_MUNDANO,

  nico: HABILIDADES_DE_PRUEBA.LA_CHIQUI,

  flor: {
    id: "EL_ANGURRIENTO",
    nombre: "El angurriento",
    tipo: "PASIVA",
    simbolo: "✦",
    descripcion:
      "Cada vez que uses una carta de comida en tu turno "
      + "y al menos un jugador recupere una vida, "
      + "robá una carta del mazo.",
  },

  leo: {
    id: "EL_BRUTO",
    nombre: "El bruto",
    tipo: "PASIVA",
    simbolo: "✦",
    descripcion:
      "Una vez en tu turno, si una Bola de nieve que lanzaste "
      + "desde tu mano le quita una vida a otro jugador, "
      + "ese jugador descarta una carta al azar de su mano.",
  },

  sofi: {
    id: "ARGENTO",
    nombre: "Argento",
    tipo: "ACTIVA",
    simbolo: "✦",
    descripcion:
      "Si te juegan Grinch o En tarlipes, podés guardar "
      + "tu equipo en tu mano antes de que se lo lleven "
      + "o lo descarten. La carta del rival se consume igualmente.",
  },
};

// Descripciones de los equipos que aparecen en esta demostración.
const EQUIPOS_PUBLICOS_DE_PRUEBA = {
  "Árbol navideño": {
    simbolo: "🎄",
    descripcion:
      "Al comenzar tu turno, robá una carta adicional.",
  },

  "Bully navideño": {
    simbolo: "🎁",
    descripcion:
      "Cuando una Bola de nieve te quita una vida, su atacante "
      + "recibe un punto de daño directo. "
      + "El equipo permanece equipado.",
  },

  "Doble entrega": {
    simbolo: "🎁",
    descripcion:
      "Si tu primera Bola de nieve del turno es bloqueada, "
      + "podés lanzar una segunda. "
      + "La segunda no habilita una tercera.",
  },
};

// Los rivales actualmente informan el nombre de su equipo.
// Nuestro jugador conserva el objeto de la carta equipada.
// Esta función prepara ambos formatos para la ventana de inspección.
export function obtenerEquipoPublico(equipo) {
  if (!equipo) return null;

  const nombre = typeof equipo === "string"
    ? equipo
    : equipo.nombre;

  const datos = EQUIPOS_PUBLICOS_DE_PRUEBA[nombre];

  return {
    ...(typeof equipo === "object" ? equipo : {}),
    ...datos,
    nombre,
    categoria: "EQUIPO",
    simbolo: datos?.simbolo ?? equipo.simbolo ?? "✦",
    descripcion:
      datos?.descripcion
      ?? (
        typeof equipo === "object"
          ? equipo.descripcion
          : null
      )
      ?? "La información de este equipo todavía no está disponible.",
  };
}