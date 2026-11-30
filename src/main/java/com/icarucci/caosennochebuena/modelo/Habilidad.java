package com.icarucci.caosennochebuena.modelo;

// Define las habilidades disponibles y sus explicaciones.
// La ejecución de cada comportamiento se implementará por separado.
//
// Las habilidades no intervienen en los ataques de Guerra de nieve.
// Los atributos iniciales, como la vida adicional, se mantienen.
public enum Habilidad {

    A_FONDO(
            "El angurriento",
            "Una vez en tu turno, después de usar una carta de comida "
                    + "que recupere al menos una vida a algún jugador, "
                    + "robá una carta del mazo."),

    BOLA_PESADA(
            "El bruto",
            "Una vez en tu turno, si una Bola de nieve que lanzaste "
                    + "desde tu mano le quita una vida a otro jugador, "
                    + "ese jugador descarta una carta al azar de su mano."),

    GOLPE_AL_EQUIPO(
            "El Mean Machine",
            "Si una Bola de nieve que lanzaste desde tu mano "
                    + "le quita una vida a otro jugador, podés enviar "
                    + "su equipo al descarte."),

    ULTIMA_BARRERA(
            "Zafaroni",
            "Cuando una Bola de nieve esté por quitarte una vida, "
                    + "podés descartar tu equipo para bloquearla. "
                    + "No bloquea daño directo."),

    REFLEJOS(
            "El magordito",
            "Cuando una Bola de nieve esté por quitarte una vida, "
                    + "revelá una carta del mazo. Si es Esquivar o Devolver, "
                    + "se juega automáticamente. Si es otra carta, "
                    + "descartala y recibí el daño. "
                    + "Solo se revela una carta por cada recepción de la bola."),

    ME_METO_YO(
            "La defensora",
            "Cuando una Bola de nieve esté por quitarle una vida "
                    + "a otro jugador, podés recibir ese daño en su lugar. "
                    + "No podés defenderte nuevamente, pero tus equipos "
                    + "pueden activar sus efectos."),

    AGARRATE_FUERTE(
            "Argento",
            "Si te juegan Grinch o En tarlipes, podés guardar "
                    + "tu equipo en tu mano antes de que se lo lleven "
                    + "o lo descarten. La carta del rival se consume igualmente."),

    OJO_AL_MAZO(
            "Viuda negra",
            "Al comenzar tu turno, en lugar de robar dos cartas, "
                    + "mirá cuatro del mazo y elegí dos para tu mano. "
                    + "Las restantes vuelven al fondo del mazo. "
                    + "Árbol navideño conserva su robo adicional."),

    SEGUNDA_MANO(
            "El chino cirujano",
            "Al comenzar tu turno, podés tomar la carta superior "
                    + "del descarte en lugar de la primera carta del mazo. "
                    + "La segunda carta se roba normalmente. "
                    + "Árbol navideño conserva su robo adicional."),

    MANO_NUEVA(
            "Sarah Kohinoor",
            "Comenzás la partida con una vida adicional. "
                    + "Tu máximo de vidas también aumenta en uno."),

    PASE_DE_EMERGENCIA(
            "Yiya Mundano",
            "Después de robar al comenzar tu turno, elegí un jugador, "
                    + "incluyéndote, y tirá el dado. Si sale par, "
                    + "recibe un escudo que permanece hasta romperse. "
                    + "Si sale impar, recibe un punto de daño directo "
                    + "que puede absorber ese escudo. "
                    + "Cada jugador puede tener un solo escudo."),

    SOBREMESA(
            "Holly Molly",
            "Una vez en tu turno, podés tirar el dado. "
                    + "Si sale par, recuperás una vida hasta tu máximo. "
                    + "Si sale impar, no sucede nada."),

    TRATO_SECRETO(
            "La transa",
            "Una vez en tu turno, elegí a otro jugador. "
                    + "Ambos deben tener cartas en la mano. "
                    + "Cada uno elige una carta propia y se la entrega "
                    + "al otro. Una vez iniciado, el intercambio es obligatorio."),

    ULTIMO_REGALO(
            "La chiqui",
            "Cada vez que estés por morir por daño, después de resolver "
                    + "las demás protecciones, tirá el dado. "
                    + "Si sale par, quedás con una vida. "
                    + "Si sale impar, quedás eliminado. "
                    + "No evita la eliminación por abandono o inactividad."),

    MILAGRO_DE_LA_NAVIDAD(
            "El Kevin",
            "Cuando tu mano quede vacía al terminar de resolver "
                    + "una acción o efecto, robá una carta del mazo. "
                    + "Puede activarse fuera de tu turno. "
                    + "No se activa si quedaste eliminado."),

    TURBOMAN(
            "Turboman",
            "Al comenzar tu turno, en lugar de robar dos cartas del mazo, "
                    + "robá una del mazo y otra al azar de la mano "
                    + "de otro jugador elegido al azar entre quienes "
                    + "tengan cartas. Si ninguno tiene cartas, "
                    + "robá las dos del mazo. "
                    + "Árbol navideño conserva su robo adicional.");

    private final String nombre;
    private final String descripcion;

    Habilidad(String nombre, String descripcion) {
        this.nombre = nombre;
        this.descripcion = descripcion;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }
}