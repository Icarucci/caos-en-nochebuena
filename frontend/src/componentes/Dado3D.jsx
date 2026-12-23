import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, Sparkles } from "@react-three/drei";

import {
  Euler,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

// Las caras opuestas suman siete.
// El eje Y representa la vertical del paño.
const CARAS = [
  {
    valor: 1,
    normal: [0, 1, 0],
    rotacion: [-Math.PI / 2, 0, 0],
  },
  {
    valor: 6,
    normal: [0, -1, 0],
    rotacion: [Math.PI / 2, 0, 0],
  },
  {
    valor: 2,
    normal: [0, 0, 1],
    rotacion: [0, 0, 0],
  },
  {
    valor: 5,
    normal: [0, 0, -1],
    rotacion: [0, Math.PI, 0],
  },
  {
    valor: 3,
    normal: [1, 0, 0],
    rotacion: [0, Math.PI / 2, 0],
  },
  {
    valor: 4,
    normal: [-1, 0, 0],
    rotacion: [0, -Math.PI / 2, 0],
  },
];

const ESQUINAS = [
  [-0.24, 0.24],
  [0.24, 0.24],
  [-0.24, -0.24],
  [0.24, -0.24],
];

const PUNTOS = {
  1: [[0, 0]],
  2: [
    [-0.24, 0.24],
    [0.24, -0.24],
  ],
  3: [
    [-0.24, 0.24],
    [0, 0],
    [0.24, -0.24],
  ],
  4: ESQUINAS,
  5: [...ESQUINAS, [0, 0]],
  6: [-0.24, 0.24].flatMap((x) =>
    [-0.24, 0, 0.24].map((y) => [x, y])
  ),
};

// Calculamos la orientación que deja el resultado hacia arriba.
function orientarResultado(resultado) {
  const cara = CARAS.find((actual) =>
    actual.valor === resultado
  );

  if (!cara) {
    throw new Error(
      "El resultado del dado debe estar entre 1 y 6."
    );
  }

  return new Quaternion()
    .setFromAxisAngle(new Vector3(0, 1, 0), 0.35)
    .multiply(
      new Quaternion().setFromUnitVectors(
        new Vector3(...cara.normal),
        new Vector3(0, 1, 0)
      )
    );
}

// El mismo dado permanece montado durante toda la partida.
// Su animación representa el resultado recibido.
export default function Dado3D({
  tirada = null,
  posicionReposo = [-3.1, 0.046, -2.1],
  posicionCentro = [0, 0.046, 1],
  tamanoReposo = 0.42,
  tamanoTirada = 0.6,
  alFinalizar,
  alVolver,
}) {
  const conjunto = useRef(null);
  const dado = useRef(null);
  const efectos = useRef(null);

  // Fijamos las propiedades iniciales para que React no
  // reposicione el objeto mientras useFrame lo está moviendo.
  const [inicio] = useState(() => [...posicionReposo]);
  const [giroInicial] = useState(() => orientarResultado(5));

  const [reducirMovimiento] = useState(() =>
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  );

  const estado = useRef({
    id: null,
    terminada: null,
    fase: "REPOSO",
    tiempo: 0,
    inicio: new Vector3(),
    destino: new Vector3(),
    escalaInicio: tamanoReposo,
    giroInicio: new Quaternion(),
    giroFinal: orientarResultado(5),
    giroReposo: orientarResultado(5),
    base: new Quaternion(),
    giro: new Quaternion(),
    euler: new Euler(),
    matriz: new Matrix4(),
  });

  useFrame((_, delta) => {
    const objeto = conjunto.current;
    const cuerpo = dado.current;

    if (!objeto || !cuerpo) return;

    const actual = estado.current;

    // Capturamos la pose visible para iniciar un traslado continuo.
    function comenzarViaje(fase) {
      actual.fase = fase;
      actual.tiempo = 0;
      actual.inicio.copy(objeto.position);
      actual.escalaInicio = cuerpo.scale.x;
      actual.giroInicio.copy(cuerpo.quaternion);
    }

    // Una tirada nueva pone en marcha el recorrido al centro.
    if (tirada && actual.id !== tirada.id) {
      actual.id = tirada.id;
      actual.terminada = null;

      actual.giroFinal.copy(
        orientarResultado(tirada.resultado)
      );

      comenzarViaje("IDA");
    }

    const volver =
      tirada?.fase === "RETIRANDO"
      || (!tirada && actual.fase !== "REPOSO");

    if (
      volver
      && actual.fase !== "REGRESO"
      && actual.terminada !== actual.id
    ) {
      // También regresamos suavemente si se reinicia
      // una tirada cuando el dado todavía está en movimiento.
      comenzarViaje("REGRESO");
    }

    actual.tiempo += Math.min(delta, 0.05);

    let rebote = 0;

    if (actual.fase === "REPOSO") {
      objeto.position.fromArray(posicionReposo);
      cuerpo.scale.setScalar(tamanoReposo);
      cuerpo.quaternion.copy(actual.giroReposo);
    } else if (
      actual.fase === "IDA"
      || actual.fase === "REGRESO"
    ) {
      const regresando = actual.fase === "REGRESO";

      const progreso = reducirMovimiento
        ? 1
        : Math.min(1, actual.tiempo / 0.65);

      const avance = MathUtils.smootherstep(
        progreso,
        0,
        1
      );

      actual.destino.fromArray(
        regresando ? posicionReposo : posicionCentro
      );

      objeto.position.lerpVectors(
        actual.inicio,
        actual.destino,
        avance
      );

      // Un pequeño arco acompaña el traslado.
      objeto.position.setY(
        objeto.position.y
        + (
          reducirMovimiento
            ? 0
            : Math.sin(Math.PI * avance) * 0.4
        )
      );

      cuerpo.scale.setScalar(
        MathUtils.lerp(
          actual.escalaInicio,
          regresando ? tamanoReposo : tamanoTirada,
          avance
        )
      );

      cuerpo.quaternion.slerpQuaternions(
        actual.giroInicio,
        regresando
          ? actual.giroReposo
          : actual.giroInicio,
        avance
      );

      if (progreso === 1) {
        actual.tiempo = 0;

        if (regresando) {
          actual.fase = "REPOSO";
          actual.terminada = actual.id;
          alVolver?.(actual.id);
        } else {
          actual.fase = "GIRO";
          actual.giroInicio.copy(cuerpo.quaternion);
        }
      }
    } else if (actual.fase === "GIRO") {
      const progreso = reducirMovimiento
        ? 1
        : Math.min(1, actual.tiempo / 1.65);

      const avance = MathUtils.smootherstep(
        progreso,
        0,
        1
      );

      objeto.position.fromArray(posicionCentro);
      cuerpo.scale.setScalar(tamanoTirada);

      actual.base.slerpQuaternions(
        actual.giroInicio,
        actual.giroFinal,
        avance
      );

      actual.euler.set(
        Math.PI * 6 * avance,
        Math.PI * 4 * avance,
        Math.PI * 8 * avance
      );

      actual.giro
        .setFromEuler(actual.euler)
        .multiply(actual.base);

      cuerpo.quaternion.copy(actual.giro);

      rebote = reducirMovimiento
        ? 0
        : Math.sin(Math.PI * progreso) ** 2 * 0.55
          + Math.abs(Math.sin(progreso * Math.PI * 3))
            * 0.22 * (1 - progreso);

      if (progreso === 1) {
        actual.fase = "RESULTADO";

        // Conservamos esta cara al volver al lugar de reposo.
        actual.giroReposo.copy(actual.giroFinal);
        cuerpo.quaternion.copy(actual.giroFinal);

        alFinalizar?.(actual.id);
      }
    } else {
      // Esperamos en el centro mientras se muestra el resultado.
      objeto.position.fromArray(posicionCentro);
      cuerpo.scale.setScalar(tamanoTirada);
      cuerpo.quaternion.copy(actual.giroFinal);
    }

    // Ajustamos el apoyo según la orientación y el tamaño actual,
    // evitando que el cuerpo atraviese el paño.
    const elementos = actual.matriz
      .makeRotationFromQuaternion(cuerpo.quaternion)
      .elements;

    const apoyo = cuerpo.scale.x / 2 * (
      Math.abs(elementos[1])
      + Math.abs(elementos[5])
      + Math.abs(elementos[9])
    );

    cuerpo.position.set(
      0,
      apoyo + 0.004 + rebote,
      0
    );

    // El halo aparece únicamente durante la tirada y su resultado.
    efectos.current.visible =
      actual.fase === "GIRO"
      || actual.fase === "RESULTADO";
  });

  return (
    <group
      ref={conjunto}
      position={inicio}
      name="tirada-dado-3d"
    >
      <group
        ref={dado}
        scale={tamanoReposo}
        quaternion={giroInicial}
        position={[0, tamanoReposo / 2 + 0.004, 0]}
        name="cuerpo-dado-3d"
      >
        {/* Cuerpo rojo rubí con acabado satinado. */}
        <RoundedBox
          args={[1, 1, 1]}
          radius={0.09}
          smoothness={4}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#9f102c"
            roughness={0.3}
            metalness={0.12}
            clearcoat={0.85}
            clearcoatRoughness={0.2}
          />
        </RoundedBox>

        {CARAS.map((cara) => (
          <group
            key={cara.valor}
            name={`cara-dado-${cara.valor}`}
            position={cara.normal.map(
              (valor) => valor * 0.503
            )}
            rotation={cara.rotacion}
          >
            {PUNTOS[cara.valor].map(([x, y], indice) => (
              <mesh
                key={indice}
                position={[x, y, 0]}
              >
                <circleGeometry args={[0.065, 24]} />

                <meshPhysicalMaterial
                  color="#edcb83"
                  roughness={0.3}
                  metalness={0.35}
                  emissive="#b98532"
                  emissiveIntensity={0.14}
                  clearcoat={0.4}
                  clearcoatRoughness={0.25}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Apagamos estos efectos durante el reposo y los traslados. */}
      <group ref={efectos} visible={false}>
        <mesh
          position={[0, 0.003, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.7, 0.72, 64]} />

          <meshBasicMaterial
            color="#efc96c"
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>

        {tirada && !reducirMovimiento && (
          <Sparkles
            count={12}
            scale={[2, 0.7, 2]}
            position={[0, 0.35, 0]}
            size={2}
            speed={0.5}
            color="#ffe4a0"
          />
        )}
      </group>
    </group>
  );
}