package com.icarucci.caosennochebuena.modelo;

// Identifica cómo comenzó una cadena de ataque.
// Las devoluciones conservan el origen de la bola,
// aunque cambien el atacante y el objetivo.
public enum OrigenBolaDeNieve {

    // Lanzamiento que consume una carta de Bola de nieve.
    DESDE_LA_MANO,

    // Ataque generado por una habilidad.
    HABILIDAD,

    // Ataque generado durante un recorrido, como Guerra de nieve.
    RECORRIDO
}