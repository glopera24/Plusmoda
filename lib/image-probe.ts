/**
 * Lee tipo y medidas de una imagen a partir de sus primeros bytes.
 *
 * Se hace a mano, sin dependencias, por dos razones: el probador valida la
 * fotografía de la clienta en el servidor antes de enviarla a ningún sitio, y
 * no queremos cargar una librería de imágenes para leer una cabecera.
 */
export interface Sonda {
  tipo: "image/jpeg" | "image/png" | "image/webp";
  ancho: number;
  alto: number;
}

export function probe(buf: Uint8Array): Sonda | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  // PNG: firma + cabecera IHDR
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { tipo: "image/png", ancho: dv.getUint32(16), alto: dv.getUint32(20) };
  }

  // WebP: RIFF....WEBP, con tres variantes de cabecera
  if (
    buf.length > 30 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    const formato = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
    if (formato === "VP8 ") {
      return { tipo: "image/webp", ancho: dv.getUint16(26, true) & 0x3fff, alto: dv.getUint16(28, true) & 0x3fff };
    }
    if (formato === "VP8L") {
      const b = dv.getUint32(21, true);
      return { tipo: "image/webp", ancho: (b & 0x3fff) + 1, alto: ((b >> 14) & 0x3fff) + 1 };
    }
    if (formato === "VP8X") {
      const ancho = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const alto = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { tipo: "image/webp", ancho, alto };
    }
    return null;
  }

  // JPEG: recorrer los marcadores hasta el de inicio de trama
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marca = buf[i + 1];
      // SOF0..SOF15, saltando los que no llevan medidas
      if (marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc) {
        return { tipo: "image/jpeg", alto: dv.getUint16(i + 5), ancho: dv.getUint16(i + 7) };
      }
      if (marca === 0xd8 || (marca >= 0xd0 && marca <= 0xd9)) {
        i += 2;
        continue;
      }
      i += 2 + dv.getUint16(i + 2);
    }
  }
  return null;
}
