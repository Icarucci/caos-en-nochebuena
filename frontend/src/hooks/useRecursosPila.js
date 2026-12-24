import { useEffect, useMemo } from "react";
import { ExtrudeGeometry, Shape, ShapeGeometry } from "three";
import useDorsoCarta from "./useDorsoCarta";

export default function useRecursosPila({ soloCara = false } = {}) {
  const dorso = useDorsoCarta();
  const recursos = useMemo(() => {
    const x = 1.36 / 2;
    const y = 1.96 / 2;
    const r = 0.1;
    const forma = new Shape();
    forma.moveTo(-x + r, -y);
    forma.lineTo(x - r, -y);
    forma.quadraticCurveTo(x, -y, x, -y + r);
    forma.lineTo(x, y - r);
    forma.quadraticCurveTo(x, y, x - r, y);
    forma.lineTo(-x + r, y);
    forma.quadraticCurveTo(-x, y, -x, y - r);
    forma.lineTo(-x, -y + r);
    forma.quadraticCurveTo(-x, -y, -x + r, -y);
    const cuerpo = soloCara ? null : new ExtrudeGeometry(forma, {
      depth: 0.014, bevelEnabled: false, curveSegments: 10, steps: 1,
    });
    cuerpo?.translate(0, 0, -0.007);
    const cara = new ShapeGeometry(forma, 10);
    // ShapeGeometry usa coordenadas locales como UV: las normalizamos.
    const puntos = cara.getAttribute("position");
    const uv = cara.getAttribute("uv");
    for (let indice = 0; indice < puntos.count; indice += 1) {
      uv.setXY(indice, (puntos.getX(indice) + x) / (2 * x), (puntos.getY(indice) + y) / (2 * y));
    }
    return { cuerpo, cara };
  }, [soloCara]);

  useEffect(() => () => {
    recursos.cuerpo?.dispose();
    recursos.cara.dispose();
  }, [recursos]);
  // Solo liberamos la geometría local; el dorso pertenece a la caché compartida.
  return { ...recursos, dorso };
}
