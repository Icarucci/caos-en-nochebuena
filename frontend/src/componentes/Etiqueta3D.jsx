import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export default function Etiqueta3D({ texto, posicion }) {
  const textura = useMemo(() => {
    const lienzo = document.createElement("canvas");
    lienzo.width = 512;
    lienzo.height = 160;

    const contexto = lienzo.getContext("2d");

    contexto.beginPath();
    contexto.roundRect(6, 6, 500, 148, 40);
    contexto.fillStyle = "#10251f";
    contexto.fill();

    contexto.strokeStyle = "#d5b373";
    contexto.lineWidth = 5;
    contexto.stroke();

    // Letras más grandes y con mayor contraste.
    contexto.fillStyle = "#fff3d3";
    contexto.font = "bold 64px Arial";
    contexto.textAlign = "center";
    contexto.textBaseline = "middle";
    contexto.fillText(texto, 256, 83, 450);

    const resultado = new CanvasTexture(lienzo);
    resultado.colorSpace = SRGBColorSpace;

    return resultado;
  }, [texto]);

  useEffect(() => {
    return () => textura.dispose();
  }, [textura]);

  return (
    <mesh
      position={posicion}
      // Inclinamos el cartel hacia el jugador.
      rotation={[-0.8, 0, 0]}
    >
      <planeGeometry args={[1.9, 0.6]} />

      <meshBasicMaterial
        map={textura}
        transparent
        alphaTest={0.1}
        depthTest
        depthWrite
        toneMapped={false}
      />
    </mesh>
  );
}