package com.icarucci.caosennochebuena.modelo.efecto;

import java.util.List;
import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.EleccionPendiente;
import com.icarucci.caosennochebuena.modelo.RecorridoPendiente;

// Define las operaciones que un efecto puede solicitar a la partida.
// No expone mapas de jugadores, manos ni otros datos modificables.
public interface ContextoEfectoCarta {

    // Abre un ataque con un identificador y un plazo de respuesta nuevos.
    // También se utiliza cuando una bola cambia de dirección.
    void abrirAtaque(String atacante, String objetivo);

    // Finaliza el ataque pendiente y recupera el tiempo pausado del turno.
    void cerrarAtaque();

    // Registra un suceso público sin incluir información privada.
    // El objetivo puede ser null cuando el mensaje no involucra a otro jugador.
    void registrarEvento(
            String jugador,
            String descripcion,
            String objetivo);

    // Devuelve los identificadores de quienes siguen participando.
    // Un jugador desconectado conserva su participación.
    List<String> getParticipantesActivos();

    // Recupera vidas sin superar el máximo del jugador.
    // Devuelve cuántas vidas se recuperaron realmente.
    int recuperarVidas(String jugador, int cantidad);

    // Incorpora cartas del mazo a la mano del jugador.
    // Devuelve la cantidad realmente robada si el mazo no alcanza.
    int robarCartas(String jugador, int cantidad);

    // Aplica daño sin abrir una respuesta ni activar efectos de represalia.
    // Devuelve la cantidad de daño realmente aplicada.
    int causarDanioDirecto(String objetivo, int cantidad);

    // Retira el equipo del objetivo y lo envía al descarte.
    boolean desequipar(String objetivo);

    // Transfiere el equipo del objetivo a la mano del jugador.
    // No lo descarta ni lo equipa automáticamente.
    boolean robarEquipo(String jugador, String objetivo);

    // Deja al jugador con una vida antes de aplicar un daño letal.
    // No revive a jugadores que ya fueron eliminados.
    boolean evitarEliminacionConUnaVida(String jugador);

    // Descarta todas las cartas de la mano, sin retirar el equipo.
    void descartarMano(String jugador);

    // Transfiere a la mano del jugador una comida aleatoria del objetivo.
    // Devuelve false si no existe ninguna disponible.
    boolean robarRecuperacionAlAzar(String jugador, String objetivo);

    // Consulta la cantidad de cartas sin exponer el contenido de la mano.
    int getCantidadCartasDe(String jugador);

    // Intercambia las manos completas sin modificar equipos ni otros datos.
    boolean intercambiarManos(String jugador, String objetivo);

    // Descarta una carta aleatoria de la mano del objetivo.
    // Devuelve false si no tiene cartas disponibles.
    boolean descartarCartaAlAzar(String objetivo);

    // Retira una carta aleatoria de la mano sin descartarla.
    // Devuelve null si el jugador no puede aportar.
    Carta retirarCartaAleatoriaDeMano(String jugador);

    // Incorpora las cartas aportadas al mazo principal y mezcla todo.
    void incorporarCartasAlMazoYMezclar(List<Carta> aportadas);

    // Retira cartas del mazo sin incorporarlas todavía a una mano.
    List<Carta> reservarCartasDelMazo(int cantidad);

    // Guarda una elección nueva con sus cartas reservadas.
    void abrirEleccion(EleccionPendiente eleccion);

    // Incorpora a la mano una carta previamente reservada o retirada.
    void entregarCarta(String jugador, Carta carta);

    // Reemplaza el paso actual, comprobando su identificador.
    void actualizarEleccion(String identificadorActual,EleccionPendiente actualizada);

    // Libera el estado después de resolver sus cartas reservadas.
    void cerrarEleccion(String identificadorActual);

    // Devuelve a los otros participantes activos en orden de turnos,
    // comenzando por el siguiente al jugador indicado.
    List<String> getOtrosParticipantesEnOrden(String jugador);

    // Inicia un recorrido con el comportamiento que ejecutará sus pasos.
    void iniciarRecorrido(RecorridoPendiente recorrido,EfectoRecorrido efecto);

    // Detiene el recorrido completo, sin ejecutar los pasos restantes.
    void interrumpirRecorrido();

    // Cancela la bola actual sin avanzar un recorrido
    // ni activar beneficios por bloqueo.
    void cancelarAtaque();

    // Finaliza el turno actual descartando al azar el exceso de cartas.
    // Antes deben haberse resuelto o cancelado las acciones pendientes.
    void finalizarTurnoConDescarteAleatorio();

    // Notifica el resultado completo de una comida.
    // La cantidad incluye las vidas recuperadas por todos sus destinatarios.
    void notificarComidaResuelta(String jugador, int vidasRecuperadas);
    
}