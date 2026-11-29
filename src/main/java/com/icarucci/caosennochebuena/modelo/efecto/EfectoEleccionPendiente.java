package com.icarucci.caosennochebuena.modelo.efecto;

import java.util.List;

import com.icarucci.caosennochebuena.modelo.EleccionPendiente;

// Comportamiento que resuelve una elección.
// No obliga a que el origen sea una carta: también podrá usarlo una habilidad.
public interface EfectoEleccionPendiente {

    // Cada efecto valida cuántas cartas admite y cómo continúa.
    boolean seleccionarCartas(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion,
            List<String> identificadoresCartas);

    // Valida al destinatario y resuelve la entrega correspondiente.
    boolean seleccionarDestinatario(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion,
            String destinatario);

    // Completa automáticamente las decisiones que falten.
    void resolverPorTiempo(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion);

    // Cada efecto determina quiénes pueden recibir según sus reglas.
    List<String> getDestinatariosDisponibles(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion);
}