package com.icarucci.caosennochebuena.modelo.habilidad;

import java.util.List;
import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.ResultadoBolaDeNieve;

// Contrato para habilidades que el jugador activa voluntariamente.
// Partida valida la solicitud antes de ejecutar su comportamiento.
public interface HabilidadActivable {

    // Comprueba las condiciones particulares de la habilidad.
    // Consultar este permiso no consume usos ni modifica el estado.
    boolean puedeUsarse(
            ContextoHabilidad contexto,
            String jugador);

    // Algunas habilidades necesitan elegir otro jugador;
    // otras actúan directamente sobre su propio dueño.
    boolean requiereObjetivo();

    // Devuelve identificadores de objetivos válidos.
    // Una habilidad sin objetivo puede devolver una lista vacía.
    List<String> getObjetivosDisponibles(
            ContextoHabilidad contexto,
            String jugador);

    // Ejecuta una activación previamente validada por Partida.
    // objetivo será null cuando la habilidad no lo necesite.
    void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            String objetivo);

    // Se ejecuta una sola vez al resolver o cancelar la cadena.
    // Las habilidades que no generan ataques no necesitan implementarlo.
    default void finalizarAtaque(
            ContextoHabilidad contexto,
            String jugador,
            Carta recursoComprometido,
            ResultadoBolaDeNieve resultado) {
}
}