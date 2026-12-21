# Registro de avances

## 16 de noviembre de 2026

### Desarrollo realizado

- Creación del proyecto con Java 21, Spring Boot y Maven.
- Comunicación entre navegadores mediante WebSocket.
- Creación de salas privadas con código y máximo de ocho jugadores.
- Incorporación de nombres, contador de conexiones y lugares reservados.
- Chat de texto en la sala de espera.
- Inicio de partida autorizado al anfitrión, con cuatro jugadores conectados como mínimo.
- Recuperación de sesión mediante Reconectar y salida mediante Abandonar.
- Recuperación del historial de actividad al reconectar.
- Expulsión de invitados desde la sala de espera.

### Control de versiones

- Creación de las ramas main, develop y feature/salas-privadas.
- Publicación del repositorio en GitHub.
- Integración de feature/salas-privadas en develop mediante el pull request #1.

## 17 de noviembre de 2026

### Desarrollo realizado

- Creación de la rama feature/reparto-de-roles.
- Definición de roles, vidas iniciales y objetivos en Rol.
- Sorteo de roles según la cantidad de jugadores mediante RepartidorDeRoles.
- Almacenamiento del reparto en el servidor.
- Entrega privada del rol y recuperación del mismo al reconectar.
- Identificación pública de Papá Noel.
- Incorporación de Partida para gestionar las fases de preparación.
- Confirmación individual del rol mediante Continuar.
- Avance a la elección de habilidades cuando todos los participantes confirmaron.
- Corrección de la espera cuando un participante abandona.
- Comprobación de salas guardadas después de reiniciar el servidor.

### Verificación manual

- Visualización de los roles y de Papá Noel.
- Confirmación de roles y avance de etapa.
- Abandono de un jugador pendiente de confirmar sin bloquear al resto.
- Limpieza del acceso guardado cuando la sala ya no existe.

### Próximos pasos

- Documentar las reglas y la arquitectura.
- Implementar el sorteo de dos habilidades distintas por jugador.
- Permitir elegir una habilidad y conservarla al reconectar.
- Completar las confirmaciones antes del primer turno.

### Preparación de la partida

- Confirmación del rol antes de avanzar.
- Catálogo de 16 habilidades.
- Reparto de dos opciones por jugador, sin repeticiones.
- Elección definitiva de una habilidad y recuperación al reconectar.
- Espera hasta que todos los participantes elijan.
- Evaluación de victoria al abandonar y al completar la preparación.
- Aviso privado de victoria o derrota.
- Verificación manual con varias pestañas.

Los efectos de las habilidades, el reparto de cartas y los turnos
están pendientes de implementar.

### Salas públicas y privadas

- Incorporamos la elección del tipo de sala al crearla.
- Las salas privadas permiten ingresar mediante un código.
- Las salas públicas aparecen en un listado con su ocupación y estado.
- El botón de ingreso se deshabilita cuando la sala está llena o la partida comenzó.
- Al ingresar a otra sala, se abandona la anterior.
- Las salas sin jugadores se eliminan inmediatamente.
- Si todos sus jugadores permanecen desconectados durante 5 minutos,
  la sala se elimina automáticamente.
- Una reconexión antes del vencimiento cancela la eliminación.

#### Verificación manual

- Creación e ingreso a salas públicas y privadas.
- Control del máximo de 8 jugadores.
- Cambio de sala sin mantener el asiento anterior.
- Eliminación de salas vacías.
- Eliminación por desconexión y cancelación al reconectarse.

#### Detalles técnicos

- Habilitamos tareas programadas con ConfiguracionDeTareas.
- La limpieza se ejecuta cada 10 segundos mediante @Scheduled.
- Las operaciones sobre los jugadores y la limpieza comparten
  el bloqueo synchronized para evitar modificaciones simultáneas.

### Sistema de turnos

- Papá Noel comienza la partida.
- El orden de los demás jugadores se sortea después de que todos
  elijan su habilidad y se conserva durante la partida.
- Cada turno individual dura un minuto.
- Solo el jugador de turno puede finalizarlo manualmente.
- Al vencer el tiempo, el servidor avanza al siguiente jugador.
- La reconexión recupera el orden y el tiempo restante.
- Al completar el turno 24, si la partida sigue en curso,
  gana el bando de Papá Noel.
- Ajustamos la victoria del Arrepentido según la mitad de la partida.

#### Pendiente

- Eliminación por perder dos turnos propios consecutivos. (IMPLEMENTADO)
- Pausa del reloj durante las respuestas a cartas.
- Implementación de cartas e intervenciones.

### Mazo y manos

- Creamos el catálogo de 100 cartas con sus categorías y cantidades.
- Cada copia tiene un identificador único.
- Cada jugador recibe 4 cartas iniciales y roba 2 al comenzar su turno.
- La mano propia es privada; los demás ven solamente su cantidad.
- Al finalizar el turno, se elige el descarte necesario para conservar
  un máximo de 4 cartas.
- Al vencer el tiempo, el exceso se descarta al azar.
- Por abandono o eliminación, toda la mano pasa al descarte.
- El mazo reutiliza el descarte mezclado cuando se agota.
- La reconexión recupera la mano sin repartir ni robar nuevamente.

#### Verificación manual

- Reparto inicial, robo por turno y contadores.
- Selección y descarte del exceso de cartas.
- Descarte automático por vencimiento.
- Recuperación de la mano al reconectarse.

#### Pendiente de verificar

- Reciclado del descarte al agotar el mazo.

### Organización del backend

- Separamos las clases en paquetes por responsabilidad.
- Actualizamos los package e imports mediante la refactorización de Java.
- Documentamos la estructura en docs/arquitectura.md.

### Ataques, defensas y cierre de partidas

- Incorporamos vidas actuales y eliminación por daño.
- Agregamos Bola de nieve, Esquivar y Devolver.
- El reloj del turno se pausa mientras se resuelve un ataque.
- Sin defensa propia, se abre una espera de ayuda de 5 segundos;
  al vencer, el daño se aplica automáticamente.
- Incorporamos eventos al registro de actividad y revelación
  del rol de los eliminados.
- Agregamos el cartel de resultado y el botón Salir.
- Implementamos la eliminación de la sala al finalizar.
- Reorganizamos el backend en paquetes y documentamos la arquitectura.


### Pendiente: chat y actividad unificados

- El chat estará disponible desde el ingreso a la sala y durante la partida.
- En la sala de espera mostrará mensajes de los jugadores y avisos
  de ingreso, desconexión, reconexión, abandono y expulsión.
- Durante la partida, el mismo chat incorporará las acciones del juego:
  turnos, ataques, defensas, daño, eliminaciones y resultado.
- Los mensajes y eventos aparecerán en orden cronológico,
  diferenciando visualmente los mensajes del sistema.
- Al comenzar la partida se conservarán los mensajes anteriores.
- La reconexión recuperará el historial disponible de la sala.
- Nunca se publicarán manos ni roles que continúen ocultos.

### Verificación del cierre de partida — 26/11/2026

- Los conectados reciben el cartel con el resultado.
- Salir vuelve al inicio sin ofrecer reconexión.
- La sala finalizada desaparece del listado.
- Los jugadores desconectados no pueden recuperar una sala finalizada.

### Decisión de arquitectura: canales de chat — 26/11/2026

- Se definió que el panel de chat podrá mostrar mensajes de distintos
  canales sin mezclar sus historiales ni sus destinatarios.
- A futuro se separarán los canales de sala, partida y conversación
  privada.
- Los mensajes privados podrán leerse y responderse desde el inicio
  o durante una partida, pero no formarán parte del historial de esta.
- Se documentaron los comandos previstos y las validaciones del servidor.
- La persistencia y los canales independientes quedan pendientes.

### Chat unificado de sala — 26/11/2026

- Se unificaron las conversaciones y los eventos públicos en un historial
  por sala mediante MensajeSala, con tipos CHAT y SISTEMA.
- El mismo panel está disponible en el lobby y durante la partida.
- Los eventos se muestran en cursiva, sin el prefijo “Sistema”.
- Se registran ingresos, reconexiones, pérdidas de conexión, abandonos,
  cambios de sala y expulsiones.
- Al iniciar la partida se conserva el historial del lobby.
- Se verificó manualmente el envío de mensajes, la actividad del juego
  y la recuperación del historial en orden y sin duplicados al reconectar.

  ### Separación inicial de efectos de cartas — 27/11/2026

- Se creó la interfaz EfectoCarta y el contrato ContextoEfectoCarta.
- Bola de nieve, Esquivar y Devolver tienen clases de efecto propias.
- Partida valida las solicitudes y delega la ejecución del efecto.
- El contexto permite operar sin exponer las colecciones internas.
- Se verificó que el combate mantiene su comportamiento anterior.
- Queda pendiente separar la gestión del combate de Partida.

### Extracción del estado de combate — 27/11/2026

- Se trasladaron a Combate el ataque pendiente y sus plazos de respuesta.
- Partida delega la apertura, el cierre y las consultas del ataque.
- Se conservaron el minuto de respuesta y los cinco segundos de ayuda
  cuando el objetivo no tiene defensa.
- Las pruebas Maven finalizaron correctamente.
- Se verificaron manualmente defensas, devoluciones, daño automático,
  abandonos durante ataques y eliminaciones.

  ### Cartas de comida — 27/11/2026

- Se implementó EfectoCuracion, configurable por cantidad y alcance.
- Las comidas individuales recuperan una vida a quien las juega.
- Asado y Lechón con ensalada rusa recuperan una vida a todos los
  participantes activos, incluidos los enemigos.
- La curación no supera las vidas iniciales del rol ni revive eliminados.
- Solo pueden usarse durante el turno propio, sin ataques pendientes.
- Si nadie puede recuperar vidas, la carta no se consume.
- Se permite usar varias comidas en el mismo turno.
- El servidor valida la propiedad de la carta y todas las condiciones.
- Las comidas utilizadas pasan al descarte y se registran en la actividad.
- Se verificó manualmente el funcionamiento individual y grupal,
  los límites de vidas y los permisos de uso.
- Los botones actuales son provisorios. En React se seleccionará la
  carta con clic o toque y se confirmará su uso antes de enviarlo.

  ### Zona de equipo — 27/11/2026

- Se creó Equipamiento para administrar un equipo activo por jugador.
- Equipar valida la carta y el turno antes de modificar el estado.
- Si existe un equipo anterior, se desequipa y se envía al descarte
  antes de colocar el nuevo.
- La operación interna de retirar devuelve la carta sin descartarla,
  permitiendo reutilizarla en un futuro robo de equipo.
- Equipar está permitido durante el turno propio, sin ataques pendientes.
- Los equipos son públicos y se conservan al reconectar.
- Al abandonar o quedar eliminado, el equipo pasa al descarte.
- Se verificaron manualmente estos comportamientos.
- Los beneficios particulares y las cartas que quitan o roban equipos
  siguen pendientes.

  ### Beneficio de Árbol navideño — 27/11/2026

- Se creó EfectoInicioTurno para comportamientos ejecutados al comenzar
  un turno y EfectoArbolNavideno como primera implementación.
- Árbol navideño permite robar una carta adicional mientras esté equipado.
- Equiparlo o reconectarse no provoca robos adicionales.
- Reemplazarlo elimina su beneficio para los siguientes turnos.
- El límite al finalizar el turno continúa siendo de cuatro cartas.
- Se incorporó al contexto una operación reutilizable de robo de cartas.
- Las pruebas Maven finalizaron correctamente y se verificó manualmente
  el funcionamiento del equipo.

  ### Beneficio de Bully navideño — 27/11/2026

- Se implementó su activación automática al recibir daño de una Bola
  de nieve, causando un daño directo e indefendible al atacante actual.
- Esquivar o Devolver evita el daño y no activa Bully.
- La represalia no consume el equipo ni activa otro Bully.
- Bully no cuenta como defensa propia.
- Primero se resuelve el daño al objetivo, su eliminación y el resultado.
- Si la partida continúa, se aplica la represalia, aunque el dueño del
  equipo haya quedado eliminado.
- Si el primer daño termina la partida, no se aplica la represalia.
- Si cae el jugador de turno y la partida continúa, se avanza al siguiente.
- Se verificó manualmente el funcionamiento.

### Grinch y En tarlipes — 28/11/2026

- Grinch retira el equipo del objetivo y lo incorpora a la mano
  de quien juega la carta, sin equiparlo automáticamente.
- En tarlipes retira el equipo del objetivo y lo envía al descarte.
- Ambas cartas se descartan después de utilizarlas.
- El servidor valida turno, plazo, propiedad de la carta y objetivo.
- Solo pueden utilizarse contra otro participante activo con equipo,
  durante el turno propio y sin un ataque pendiente.
- Se verificó manualmente el funcionamiento de ambas cartas.

### Reciclado del descarte — 28/11/2026

- Al agotarse el mazo, se mezclan las cartas del descarte excepto
  la última, que permanece visible en su lugar.
- Si el descarte contiene una sola carta, no puede reciclarse.
- Los ejemplares reciclados conservan sus identificadores.
- Se agregaron dos pruebas automáticas para estas condiciones.
- La suite completó tres pruebas sin fallos ni errores.

### Lo recalentado de anoche y reciclado inmediato — 28/11/2026

- Se implementó un efecto automático que evita el daño letal antes
  de procesar la eliminación y deja al jugador con una vida.
- Se descarta primero el equipo y después toda la mano.
- Finalmente se intenta robar una carta del mazo.
- No se activa por abandono ni eliminación por inactividad.
- Se verificó la salvación ante Bola de nieve y represalia de Bully,
  y la eliminación normal ante un daño letal posterior sin el equipo.
- Al robar la última carta del mazo, se intenta reciclar inmediatamente
  el descarte, conservando su carta superior.
- Se agregó una prueba automática del reciclado inmediato.

### Beneficio de Pinza del asador — 28/11/2026

- Se activa automáticamente cuando una Bola de nieve del portador
  causa daño a otro jugador.
- Transfiere a su mano una comida aleatoria del objetivo, incluidas
  las comidas grupales, sin utilizarla ni descartarla.
- Si el objetivo no tiene comidas, no se transfiere ninguna carta.
- La Pinza permanece equipada.
- Ante un golpe letal, el robo ocurre antes de descartar la mano
  del jugador eliminado.
- No se activa si se evita el daño ni por la represalia de Bully.
- La actividad no revela el nombre de la carta robada.
- Se verificó manualmente el funcionamiento.

### Beneficio de Doble entrega — 28/11/2026

- Si la primera Bola de nieve termina bloqueada, permite un segundo
  lanzamiento desde la mano contra cualquier objetivo válido,
  incluido el mismo del primer lanzamiento.
- Se espera la resolución completa de las devoluciones.
- El máximo es de dos lanzamientos por turno; cada uno consume su carta.
- Un impacto, incluida la activación de Lo recalentado de anoche,
  no habilita el lanzamiento adicional.
- Las cancelaciones por abandono tampoco lo habilitan.
- El equipo debe permanecer colocado y el contador se reinicia
  al comenzar cada turno.
- Se verificó manualmente el funcionamiento.
- El mensaje de activación se registra desde EfectoDobleEntrega,
  separado de la coordinación del turno en Partida.

  ### Regalo equivocado — 28/11/2026

- Renueva toda la mano restante después de jugar la carta,
  reemplazando la regla anterior de hasta tres cartas.
- Primero se descarta Regalo equivocado, después las demás cartas
  y finalmente se roba del mazo la misma cantidad que estas últimas.
- No puede jugarse si es la única carta de la mano.
- Solo se permite durante el turno propio, sin ataques pendientes.
- No modifica el equipo ni el permiso de lanzar bolas.
- Reutiliza las operaciones de descarte y robo mediante
  EfectoRegaloEquivocado.
- Se verificó manualmente el descarte de cinco cartas y el robo de cinco,
  conservando el equipo activo.

  ### Intercambio de regalos — 28/11/2026

- Intercambia las manos completas entre quien juega la carta y otro
  participante, reemplazando la regla anterior de una carta aleatoria.
- La carta utilizada se descarta antes del intercambio.
- Permite intercambiar manos vacías y jugarla como única carta.
- No modifica equipos, vidas, roles, habilidades ni permisos de ataque.
- Solo puede utilizarse durante el turno propio, sin ataques pendientes.
- Cada jugador recibe en privado su nueva mano; la actividad pública
  no revela las cartas intercambiadas.
- Se verificó manualmente el funcionamiento.

### Carbón — 28/11/2026

- Permite elegir a otro participante con cartas para que descarte
  una al azar, seleccionada por el servidor.
- Carbón también se descarta después de utilizarse.
- Solo puede jugarse durante el turno propio, sin ataques pendientes.
- Si el objetivo no tiene cartas, se rechaza sin consumir Carbón.
- No modifica equipos ni el permiso de lanzar bolas.
- Se verificaron manualmente el consumo, el descarte del objetivo
  y la conservación de los equipos.

  ### ¡Te guardé un plato! — 28/11/2026

- Permite gastar la acción junto con una comida individual para que
  otro participante recupere una vida, sin superar el máximo de su rol.
- Ambas cartas se validan antes de consumirlas y pasan al descarte.
- Asado y Lechón no pueden utilizarse como comida acompañante.
- Solo puede jugarse durante el turno propio, sin ataques pendientes.
- No modifica equipos ni el permiso de lanzar bolas.
- Se verificó manualmente el consumo de ambas cartas, la recuperación
  de una vida del objetivo y la conservación del equipo.

  ### Carta al Polo Norte — 29/11/2026

- Reemplaza el efecto anterior de mirar tres cartas y elegir una.
- Después de descartar la acción, cada participante activo con cartas
  aporta un ejemplar aleatorio de su mano.
- Primero se retiran todos los aportes, después se mezclan con el mazo
  completo y finalmente cada aportante recibe una carta.
- Quienes tienen la mano vacía no aportan ni reciben.
- Los equipos permanecen colocados y las cartas aportadas no se revelan
  en la actividad pública.
- Se reutilizó la retirada aleatoria de cartas, también utilizada por Carbón.
- Se verificaron manualmente los aportes, la devolución y la exclusión
  de un participante con la mano vacía.

  ### Amigo invisible y elecciones pendientes — 29/11/2026

- Se creó EleccionPendiente para conservar cartas reservadas,
  selecciones, etapas y el orden de quienes deben responder.
- Amigo invisible reserva dos cartas del mazo: primero se elige
  cuál conservar y después a quién regalar la restante.
- Las opciones se envían únicamente al jugador que debe elegir.
- La reconexión recupera el progreso sin repetir el robo.
- Mientras se elige, se bloquean otras jugadas y el cierre voluntario
  del turno; el reloj continúa corriendo.
- Al vencer, se sortea la carta propia si no fue elegida y se sortea
  al destinatario entre los otros participantes activos.
- Una elección previa se conserva durante la resolución automática.
- Después se procesa el vencimiento normal del turno.
- Al abandonar o finalizar la partida, se liberan las reservas
  enviándolas al descarte.
- Se verificaron manualmente la entrega, la reconexión y los dos
  casos de resolución automática por tiempo.

  ### Guerra de nieve y recorridos — 29/11/2026

- Se creó RecorridoPendiente para conservar el orden y el progreso,
  y EfectoRecorrido para definir el comportamiento de cada paso.
- Guerra de nieve genera una bola contra cada otro participante activo,
  siguiendo el orden de turnos desde el siguiente al iniciador.
- Cada ataque y sus devoluciones terminan antes de comenzar el siguiente.
- No consume cartas de Bola de nieve ni modifica los permisos de
  lanzamiento normal o Doble entrega.
- El reloj del turno permanece pausado durante toda la guerra.
- Cada ataque o devolución conserva su propio plazo de respuesta.
- Se detiene si el iniciador abandona, queda eliminado o termina la partida.
- Los participantes que abandonaron o fueron eliminados se omiten.
- Se verificaron manualmente el recorrido, las respuestas y las
  interrupciones.

  ### Apagón navideño — 29/11/2026

- Cualquier participante activo puede utilizarlo durante una bola pendiente,
  aunque no sea su turno, incluido quien lanzó el ataque.
- Cancela la bola sin aplicar daño y termina el turno actual.
- Durante Guerra de nieve también interrumpe los ataques restantes.
- Los daños y efectos ya resueltos se conservan.
- La carta se descarta sin reemplazo y el registro no identifica al autor.
  Las cantidades de cartas permanecen públicas y permiten deducciones.
- El exceso de cartas del dueño del turno se descarta al azar.
- No activa Doble entrega ni interrumpe elecciones de Amigo invisible.
- Se valida el identificador del ataque para rechazar solicitudes atrasadas
  sin consumir la carta.
- Se verificó manualmente el funcionamiento.

### Habilidades: catálogo y primer efecto — 30/11/2026

- Se actualizaron los nombres y las descripciones de las 16 habilidades.
- Se creó un dado reutilizable, ejecutado en el servidor.
- Se separaron los comportamientos de habilidades en modelo/habilidad.
- Se incorporó un contrato reutilizable para habilidades de preparación.
- Se implementó Sarah Kohinoor: una vida inicial y máxima adicional.
- Las curaciones respetan el máximo de vidas de cada jugador.
- Se verificaron las pruebas existentes y, manualmente, la vida adicional,
  la curación hasta el nuevo máximo y la reconexión sin duplicar el beneficio.
- Las demás habilidades quedan pendientes de implementación.

### Turboman — 12/12/2026

- Se creó un contrato reutilizable para habilidades que reemplazan
  el robo inicial del turno.
- Turboman roba una carta del mazo y otra carta aleatoria de otro
  jugador elegido al azar entre los participantes activos con cartas.
- Si ningún otro jugador tiene cartas, roba ambas del mazo.
- Árbol navideño conserva su robo adicional.
- El registro informa quién sufrió el robo sin revelar la carta.
- Se verificó manualmente el funcionamiento y la reconexión
  sin repetir el robo.

  ### El angurriento y nombres de habilidades — 12/12/2026

- Se implementó El angurriento: cada comida jugada en el turno propio
  que recupere al menos una vida permite robar una carta.
- Las comidas grupales otorgan un solo robo por carta utilizada,
  independientemente de cuántos jugadores se curen.
- Se verificaron varias activaciones durante el mismo turno.
- Se renombraron los identificadores del catálogo para que coincidan
  con los nombres actuales de las habilidades.

  ### El bruto y registro de represalias — 12/12/2026

- Se implementó El bruto: una vez por turno propio, cuando una Bola
  de nieve lanzada desde la mano causa daño, el objetivo descarta
  una carta aleatoria.
- No se activa con Guerra de nieve ni con daño directo.
- Se reutilizó el control de activaciones por turno.
- Los mensajes de eliminación aparecen después de las represalias
  de Bully navideño, conservando la prioridad interna de eliminación
  y la comprobación del resultado.
- Se verificó manualmente el funcionamiento.

### El Mean Machine y activación de habilidades — 21/12/2026

- Se incorporó un mecanismo reutilizable para activar habilidades
  voluntarias, con validación de turno, objetivo y uso disponible.
- El Mean Machine permite atacar una vez por turno usando el equipo
  activo, sin consumir una Bola de nieve ni el lanzamiento normal.
- El ataque admite Esquivar y Devolver.
- El equipo se descarta al finalizar o cancelar la secuencia,
  evitando descartar dos veces el mismo ejemplar.
- Se distingue el origen de las bolas: mano, habilidad o recorrido.
- Los controles aparecen cuando el servidor permite la activación.
- Se verificó manualmente el funcionamiento.