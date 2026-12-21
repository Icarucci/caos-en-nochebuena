import { CanvasTexture, SRGBColorSpace } from "three";

// Divide el texto según el espacio disponible en la carta.
function dividirEnLineas(contexto, texto, ancho) {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const lineas = [];
  let linea = "";

  for (const palabra of palabras) {
    const candidata = linea ? `${linea} ${palabra}` : palabra;

    if (linea && contexto.measureText(candidata).width > ancho) {
      lineas.push(linea);
      linea = palabra;
    } else {
      linea = candidata;
    }
  }

  if (linea) {
    lineas.push(linea);
  }

  return lineas;
}

// Genera la cara de la carta como una imagen integrada en el objeto 3D.
export function crearTexturaCarta(carta) {
  const lienzo = document.createElement("canvas");
  lienzo.width = 512;
  lienzo.height = 768;

  const contexto = lienzo.getContext("2d");

  contexto.fillStyle = "#f2e4c9";
  contexto.fillRect(0, 0, 512, 768);

  contexto.strokeStyle = "#b89760";
  contexto.lineWidth = 4;
  contexto.strokeRect(18, 18, 476, 732);

  contexto.textAlign = "center";
  contexto.textBaseline = "top";
  contexto.fillStyle = "#3d3027";
  contexto.font = "bold 44px Georgia";

  const titulo = dividirEnLineas(contexto, carta.nombre, 430);

  titulo.forEach((linea, indice) => {
    contexto.fillText(linea, 256, 52 + indice * 52);
  });

  contexto.fillStyle = "#23676a";
  contexto.font = "170px sans-serif";
  contexto.fillText(carta.simbolo, 256, 205);

  // Ajustamos la explicación para que entre en su zona.
  const descripcion = carta.descripcion ?? "";
  let tamano = 30;
  let lineas;

  do {
    contexto.font = `${tamano}px sans-serif`;
    lineas = dividirEnLineas(contexto, descripcion, 420);

    if (lineas.length * tamano * 1.35 <= 230) {
      break;
    }

    tamano -= 2;
  } while (tamano > 16);

  contexto.fillStyle = "#3d3027";

  lineas.forEach((linea, indice) => {
    contexto.fillText(linea, 256, 420 + indice * tamano * 1.35);
  });

  contexto.fillStyle = "#6c6254";
  contexto.font = "22px sans-serif";
  contexto.fillText(carta.categoria, 256, 711);

  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;

  return textura;
}