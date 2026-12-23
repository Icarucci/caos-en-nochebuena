// Catálogo del simulador visual.
// La autorización real de las habilidades llegará del servidor.
export const HABILIDADES_DE_PRUEBA = {
  ZAFARONI: {
    id: "ZAFARONI",
    nombre: "Zafaroni",
    tipo: "ACTIVA",
    activacion: "MANUAL",
    simbolo: "↗",
    imagen: "/images/habilidades/zafaroni.png",
    descripcion:
      "Cuando una Bola de nieve esté por quitarte una vida, "
      + "podés descartar tu equipo para bloquearla. "
      + "No bloquea daño directo.",
  },

  HOLLY_MOLLY: {
    id: "HOLLY_MOLLY",
    nombre: "Holly Molly",
    tipo: "ACTIVA",
    activacion: "MANUAL",
    simbolo: "✦",
    descripcion:
      "Una vez en tu turno, podés tirar el dado. "
      + "Si sale par, recuperás una vida hasta tu máximo. "
      + "Si sale impar, no sucede nada.",
  },

  YIYA_MUNDANO: {
    id: "YIYA_MUNDANO",
    nombre: "Yiya Mundano",
    tipo: "PASIVA",
    activacion: "DESPUES_DEL_ROBO",
    simbolo: "✦",
    descripcion:
      "Después de robar al comenzar tu turno, elegí un jugador, "
      + "incluyéndote, y tirá el dado. Si sale par, recibe un "
      + "escudo que permanece hasta romperse. Si sale impar, "
      + "recibe un punto de daño directo que puede absorber "
      + "ese escudo. Cada jugador puede tener un solo escudo.",
  },

  LA_CHIQUI: {
    id: "LA_CHIQUI",
    nombre: "La chiqui",
    tipo: "PASIVA",
    activacion: "DANIO_LETAL",
    simbolo: "♥",
    descripcion:
      "Cada vez que estés por morir por daño, después de resolver "
      + "las demás protecciones, tirá el dado. Si sale par, "
      + "quedás con una vida. Si sale impar, quedás eliminado. "
      + "No evita la eliminación por abandono o inactividad.",
  },
};

// Traducimos el resultado del dado a un efecto del simulador.
// Esta función no modifica vidas, escudos ni componentes.
export function resolverHabilidadDado(habilidadId, resultado) {
  if (
    !Number.isInteger(resultado)
    || resultado < 1
    || resultado > 6
  ) {
    throw new Error(
      "El dado debe tener un resultado entre 1 y 6."
    );
  }

  const par = resultado % 2 === 0;

  switch (habilidadId) {
    case "HOLLY_MOLLY":
      return par ? "CURAR" : "SIN_EFECTO";

    case "YIYA_MUNDANO":
      return par ? "ESCUDO" : "DANIO";

    case "LA_CHIQUI":
      return par ? "SOBREVIVIR" : "ELIMINAR";

    default:
      throw new Error(
        "Esta habilidad no utiliza dados."
      );
  }
}