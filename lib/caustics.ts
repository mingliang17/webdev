/** A seamless web of light, drawn once and reused by every bubble. */
export function causticTile(size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  const k = (Math.PI * 2) / size; // whole cycles per tile, so it repeats cleanly
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x * k + Math.sin(y * k * 2) * 0.9;
      const v = y * k + Math.sin(x * k * 3) * 0.7;
      const ridge = 1 - Math.abs(Math.sin(u * 2) + Math.sin(v * 2) + Math.sin(u + v)) / 3;
      image.data.set([215, 255, 245, 255 * ridge ** 6], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
