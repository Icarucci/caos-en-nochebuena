import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Group, Mesh, BoxGeometry, MeshBasicMaterial, Vector3, Quaternion, Euler, Box3 } from "three";
import { medirZonaMovimiento } from "../utilidades/zonasMovimientoCarta.js";

function escenario() {
  const scene = new Scene();
  const desplazado = new Group(); desplazado.position.z = 2.3; scene.add(desplazado);
  const pila = new Group(); pila.position.set(-1.15, 0.052, -2.6); desplazado.add(pila);
  const zona = new Mesh(new BoxGeometry(1.35, 0.4, 1.94), new MeshBasicMaterial());
  zona.name = "zona-mazo"; zona.position.y = 0.2; pila.add(zona);
  const objeto = new Group(); scene.add(objeto);
  const opciones = { scene, objeto, zona: { zona: "MAZO" }, posicion: new Vector3(),
    giro: new Quaternion(), margen: 0.03, caja: new Box3(), euler: new Euler(), giroPadre: new Quaternion() };
  return { opciones, desplazado, zona };
}
function cerca(actual, esperado) { assert(Math.abs(actual - esperado) < 1e-6, `${actual} != ${esperado}`); }

test("el primer fotograma usa el mazo desplazado aunque nadie haya actualizado sus matrices", () => {
  const { opciones } = escenario();
  cerca(medirZonaMovimiento(opciones), 1.35 / 1.36);
  cerca(opciones.posicion.x, -1.15); cerca(opciones.posicion.y, 0.482); cerca(opciones.posicion.z, -0.3);
});

test("la carta propia despega acostada y con el dorso hacia arriba", () => {
  const { opciones } = escenario(); opciones.bocaAbajo = true;
  medirZonaMovimiento(opciones);
  const cara = new Vector3(0, 0, 1).applyQuaternion(opciones.giro);
  const dorso = new Vector3(0, 0, -1).applyQuaternion(opciones.giro);
  cerca(cara.y, -1); cerca(dorso.y, 1);
  // El regalo tiene la misma orientación que la cara superior de PilaCartas.
  const orientacionRegalo = opciones.giro.clone().multiply(new Quaternion().setFromEuler(new Euler(0, Math.PI, 0)));
  const superiorPila = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));
  cerca(Math.abs(orientacionRegalo.dot(superiorPila)), 1);
});

test("la llegada al descarte sigue boca arriba y el origen se convierte a coordenadas del actor", () => {
  const { opciones, zona } = escenario(); zona.name = "zona-descarte";
  opciones.zona = { zona: "DESCARTE", alinearSuperior: true };
  const padre = new Group(); padre.position.set(2, 0, 1); opciones.scene.add(padre); padre.add(opciones.objeto);
  medirZonaMovimiento(opciones);
  const cara = new Vector3(0, 0, 1).applyQuaternion(opciones.giro);
  cerca(cara.y, 1); cerca(opciones.posicion.x, -3.15); cerca(opciones.posicion.z, -1.3);
});

test("sin referencia no inventa un origen en el centro", () => {
  const { opciones } = escenario(); opciones.zona.zona = "INEXISTENTE";
  assert.equal(medirZonaMovimiento(opciones), null);
});

test("un anclaje de jugador no acepta [0,0,0] mientras espera la medición del panel", () => {
  const { opciones, zona } = escenario();
  zona.name = "zona-mano-rival-Julieta";
  opciones.zona = { zona: "MANO", jugadorId: "rival-Julieta" };
  assert.equal(medirZonaMovimiento(opciones), null);
  zona.userData.zonaMovimientoLista = true;
  assert(medirZonaMovimiento(opciones) > 0);
  cerca(opciones.posicion.x, -1.15);
  cerca(opciones.posicion.z, -0.3);
});
