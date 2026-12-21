package com.icarucci.caosennochebuena.modelo;

import java.time.Duration;
import java.util.Objects;
import java.util.UUID;

// Partida coordina estas operaciones dentro de sus métodos synchronized.
public final class Combate {

    private static final long DURACION_RESPUESTA_NANOS =
            Duration.ofMinutes(1).toNanos();

    private static final long DURACION_AYUDA_NANOS =
            Duration.ofSeconds(5).toNanos();

    private AtaquePendiente ataquePendiente;

    // Se conserva durante toda la cadena de devoluciones.
    private OrigenBolaDeNieve origen;

    public boolean hayAtaquePendiente() {
        return ataquePendiente != null;
    }

    public AtaquePendiente getAtaquePendiente() {
        return ataquePendiente;
    }

    public OrigenBolaDeNieve getOrigen() {
        // Sin ataque pendiente no hay un origen activo.
        return origen;
    }

    public void abrirAtaque(
            String atacante,
            String objetivo,
            boolean tieneDefensaPropia) {

        // Las llamadas existentes siguen funcionando.
        // Una devolución conserva el origen del ataque anterior.
        OrigenBolaDeNieve origenConservado =
                ataquePendiente == null
                        ? OrigenBolaDeNieve.DESDE_LA_MANO
                        : origen;

        abrirAtaque(
                atacante,
                objetivo,
                tieneDefensaPropia,
                origenConservado);
    }

    public void abrirAtaque(
            String atacante,
            String objetivo,
            boolean tieneDefensaPropia,
            OrigenBolaDeNieve origenSolicitado) {

        Objects.requireNonNull(atacante);
        Objects.requireNonNull(objetivo);
        Objects.requireNonNull(origenSolicitado);

        // Una devolución puede cambiar los participantes,
        // pero no convertir una bola de habilidad en una bola normal.
        if (ataquePendiente != null && origen != origenSolicitado) {
            throw new IllegalStateException(
                    "No se puede cambiar el origen de un ataque pendiente");
        }

        long duracion = tieneDefensaPropia
                ? DURACION_RESPUESTA_NANOS
                : DURACION_AYUDA_NANOS;

        origen = origenSolicitado;

        // Cada recepción tiene su propio identificador y plazo.
        ataquePendiente = new AtaquePendiente(
                UUID.randomUUID().toString(),
                atacante,
                objetivo,
                System.nanoTime() + duracion,
                !tieneDefensaPropia);
    }

    public void cerrarAtaque() {
        ataquePendiente = null;
        origen = null;
    }

    public boolean vencioRespuesta() {
        return ataquePendiente != null
                && System.nanoTime()
                        - ataquePendiente.vencimientoRespuesta() >= 0;
    }

    public int getSegundosRestantesDeRespuesta() {
        if (ataquePendiente == null) {
            return 0;
        }

        long restantes =
                ataquePendiente.vencimientoRespuesta() - System.nanoTime();

        if (restantes <= 0) {
            return 0;
        }

        long segundoEnNanos = Duration.ofSeconds(1).toNanos();

        return (int) (
                (restantes + segundoEnNanos - 1) / segundoEnNanos);
    }
}