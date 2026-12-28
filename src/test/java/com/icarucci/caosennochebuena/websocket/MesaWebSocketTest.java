package com.icarucci.caosennochebuena.websocket;
import java.net.*;
import java.util.*;
import com.icarucci.caosennochebuena.modelo.*;
import com.icarucci.caosennochebuena.servicio.*;
import org.springframework.web.socket.*;
class MesaWebSocketTest {
    static class Conexion implements java.lang.reflect.InvocationHandler {
        final WebSocketSession sesion = (WebSocketSession) java.lang.reflect.Proxy.newProxyInstance(
        WebSocketSession.class.getClassLoader(), new Class<?>[] { WebSocketSession.class }, this);
        // Sustituimos únicamente el transporte. RegistroSalas, Partida y el handler son reales.
        public Object invoke(Object proxy, java.lang.reflect.Method metodo, Object[] argumentos) {
            return switch (metodo.getName()) {
                case "getUri" -> getUri();
                case "isOpen" -> isOpen();
                case "sendMessage" -> {
                    sendMessage((TextMessage) argumentos[0]);
                    yield null;
                }
                case "close" -> {
                    close((CloseStatus) argumentos[0]);
                    yield null;
                }
                case "toString" -> "ConexionDePrueba";
                case "hashCode" -> System.identityHashCode(proxy);
                case "equals" -> proxy == argumentos[0];
                default -> throw new UnsupportedOperationException(metodo.getName());
            };
        }
        URI uri;
        boolean abierta=true;
        List<String> mensajes=new ArrayList<>();
        Conexion(String url){
            uri=URI.create(url);
        }
        public URI getUri(){
            return uri;
        }
        public boolean isOpen(){
            return abierta;
        }
        public void sendMessage(TextMessage m){
            mensajes.add(m.getPayload());
        }
        public void close(CloseStatus c){
            abierta=false;
        }
        String ultimo(String prefijo){
            for(int i=mensajes.size()-1;i>=0;i--)if(mensajes.get(i).startsWith(prefijo))return mensajes.get(i).substring(prefijo.length());
            return null;
        }
    }
    static void exigir(boolean b,String t){
        if(!b)throw new AssertionError(t);
    }
    @org.junit.jupiter.api.Test
    void publicaSoloDatosVisiblesYRecuperaLaMesaAlReconectar()throws Exception{
        var registro=new RegistroSalas();
        var ws=new JuegoWebSocket(registro);
        String sala=registro.crear(TipoSala.PRIVADA);
        List<Conexion> conexiones=new ArrayList<>();
        List<String> ids=new ArrayList<>();
        String[] nombres = { "Ignacio", "Julieta", "Omar", "Male" };
        for(String nombre:nombres){
            var c=new Conexion("ws://localhost/ws?sala="+sala+"&nombre="+nombre);
            ws.afterConnectionEstablished(c.sesion);
            conexiones.add(c);
            ids.add(c.ultimo("identificador:"));
        }
        ws.handleTextMessage(conexiones.getFirst().sesion,new TextMessage("iniciar-partida"));
        for(var c:conexiones)ws.handleTextMessage(c.sesion,new TextMessage("confirmar-rol"));
        for(var c:conexiones){
            // Evitamos que el robo aleatorio de Turboman altere esta fixture al avanzar turno.
            String[] opciones = c.ultimo("opciones-habilidad:").split("\n");
            String opcion = opciones[0].equals("TURBOMAN") ? opciones[3] : opciones[0];
            ws.handleTextMessage(c.sesion,new TextMessage("elegir-habilidad:"+opcion));
        }
        var partida=registro.partidaDe(sala);
        exigir(partida.getFase()==Partida.Fase.EN_JUEGO,"La partida comenzó");
        for(var c:conexiones){
            exigir(Integer.parseInt(c.ultimo("version-mesa:")) >= 1,"Versión mesa");
            exigir(c.ultimo("habilidades-publicas:").split("\n").length==16,"Cuatro habilidades públicas");
            exigir("".equals(c.ultimo("descarte-superior:")),"Descarte inicial vacío");
        }
        String actor=partida.getJugadorDeTurno();
        int ia=ids.indexOf(actor),ib=(ia+1)%4;
        var a=conexiones.get(ia);
        var b=conexiones.get(ib);
        var campo=Partida.class.getDeclaredField("manosPorJugador");
        campo.setAccessible(true);
        @SuppressWarnings("unchecked") Map<String,List<Carta>> manos=(Map<String,List<Carta>>)campo.get(partida);
        manos.put(actor,new ArrayList<>(List.of(new Carta("equipo-prueba",TipoCarta.ARBOL_NAVIDENO),new Carta("bola-prueba",TipoCarta.BOLA_DE_NIEVE),new Carta("comida-prueba",TipoCarta.PAN_DULCE),new Carta("sobrante-1",TipoCarta.ESQUIVAR),new Carta("sobrante-2",TipoCarta.ESQUIVAR),new Carta("sobrante-3",TipoCarta.ESQUIVAR),new Carta("sobrante-4",TipoCarta.ESQUIVAR))));
        manos.put(ids.get(ib),new ArrayList<>(List.of(new Carta("defensa-prueba",TipoCarta.ESQUIVAR))));
        ws.handleTextMessage(a.sesion,new TextMessage("equipar-carta:equipo-prueba"));
        exigir(partida.getEquipoDe(actor).identificador().equals("equipo-prueba"),"Equipar confirmado por modelo");
        exigir(!a.ultimo("mano:").contains("defensa-prueba"),"La mano ajena permanece privada");
        exigir(b.ultimo("equipos-detalle:").contains("equipo-prueba"),"Identificador de equipo público");
        ws.handleTextMessage(a.sesion,new TextMessage("lanzar-bola:bola-prueba\n"+nombres[ib]));
        exigir(partida.getAtaquePendiente()!=null,"Ataque creado");
        exigir(b.ultimo("cartas-descartadas:").contains(nombres[ia] + "\nbola-prueba\n"), "El descarte confirma carta y origen a los rivales");
        exigir(!b.ultimo("cartas-descartadas:").contains("sobrante-2"), "No se publican cartas que siguen en la mano");
        exigir(partida.estaTurnoPausado(),"Turno pausado");
        String ataque=partida.getAtaquePendiente().identificador();
        exigir(b.ultimo("combate-visual:").contains("BOLA\n" + ataque + "\n" + nombres[ia] + "\n" + nombres[ib]), "La bola tiene origen y objetivo confirmados");
        long vuelosAntes = a.mensajes.stream().filter(m -> m.startsWith("combate-visual:")).count();
        ws.actualizarTurnos();
        exigir(a.mensajes.stream().filter(m -> m.startsWith("combate-visual:")).count() == vuelosAntes, "Actualizar el reloj no repite el vuelo");
        int vidas=partida.getVidasDe(ids.get(ib));
        ws.handleTextMessage(b.sesion,new TextMessage("responder-ataque:"+ataque+"\ndefensa-prueba"));
        exigir(partida.getAtaquePendiente()==null,"Defensa resolvió ataque");
        exigir(a.ultimo("combate-visual:").contains("ESQUIVAR\n" + ataque + "\n" + nombres[ib]), "Escudo solo tras una defensa aceptada");
        exigir(a.ultimo("cartas-descartadas:").contains(nombres[ib] + "\ndefensa-prueba\n"), "La defensa también emite el descarte confirmado");
        exigir(partida.getVidasDe(ids.get(ib))==vidas,"Defensa conservó vidas");
        exigir(partida.getUltimaDescartada().orElseThrow().identificador().equals("defensa-prueba"),"Descarte superior real");
        int antes=partida.getCantidadCartasDe(actor);
        long eventosAntes = a.mensajes.stream().filter(m -> m.startsWith("cartas-descartadas:")).count();
        ws.handleTextMessage(a.sesion,new TextMessage("usar-comida:comida-prueba"));
        exigir(partida.getCantidadCartasDe(actor)==antes,"Comida rechazada con vidas completas");
        exigir(a.mensajes.stream().filter(m -> m.startsWith("cartas-descartadas:")).count() == eventosAntes, "Un rechazo no genera una animación");
        ws.handleTextMessage(a.sesion,new TextMessage("terminar-turno:sobrante-1"));
        exigir(partida.getCantidadCartasDe(actor)==4,"Descarte exacto al finalizar");
        exigir(partida.getNumeroDeTurno()==2,"Avanzó turno");
        var reconectar=new Conexion("ws://localhost/ws?sala="+sala+"&nombre="+nombres[ia]+"&accion=reconectar&identificador="+actor);
        ws.afterConnectionEstablished(reconectar.sesion);
        exigir(reconectar.ultimo("mano:").split("\n").length==16,"Recuperó cuatro cartas propias");
        exigir(reconectar.ultimo("equipos-detalle:").contains("equipo-prueba"),"Recuperó equipo exacto");
        exigir(reconectar.ultimo("combate-visual:") == null, "Reconectar no repite el combate visual");
        exigir(reconectar.ultimo("cartas-descartadas:") == null, "Reconectar no reproduce descartes históricos");
        exigir(!reconectar.ultimo("mano:").contains("defensa-prueba"),"No recibió mano ajena");
    }
}
