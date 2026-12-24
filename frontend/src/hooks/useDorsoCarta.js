import { useCallback } from "react";
import { useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { SRGBColorSpace } from "three";

const RUTA_DORSO = "/images/cartas/dorso-regalo.webp";

// useTexture conserva una sola textura compartida para esta ruta.
// Ninguna carta individual debe liberarla al terminar su animación.
export default function useDorsoCarta() {
  const gl = useThree((estado) => estado.gl);
  const configurar = useCallback((textura) => {
    const anisotropia = Math.min(8, gl.capabilities.getMaxAnisotropy());
    if (textura.colorSpace !== SRGBColorSpace || textura.anisotropy !== anisotropia) {
      textura.colorSpace = SRGBColorSpace;
      textura.anisotropy = anisotropia;
      textura.needsUpdate = true;
    }
  }, [gl]);

  return useTexture(RUTA_DORSO, configurar);
}
