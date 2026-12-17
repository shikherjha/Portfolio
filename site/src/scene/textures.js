// Anything printed at run time: skies, signs, boards. Drawn on a canvas, used as a texture.
import * as THREE from 'three';

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export const skyTexture = ([top, middle, bottom]) =>
  canvasTexture(4, 256, g => {
    const gradient = g.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.62, middle);
    gradient.addColorStop(1, bottom);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 4, 256);
  });

/** Text wrapped to a width and centred on y. */
export function wrapText(g, text, x, y, maxWidth, lineHeight) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? line + ' ' + word : word;
    if (g.measureText(longer).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  lines.push(line);
  lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lineHeight));
}

/**
 * Replace a Blender panel's material with a canvas the page can redraw.
 * Returns null when the model has no panel of that name.
 */
export function paintablePanel(scene, name, width, height, tint) {
  const panel = scene.getObjectByName(name);
  if (!panel) return null;
  const texture = canvasTexture(width, height, () => {});
  texture.flipY = false; // glTF texture coordinates start at the top
  panel.traverse(o => {
    if (o.isMesh)
      o.material = new THREE.MeshBasicMaterial({map: texture, toneMapped: false, color: tint || 0xffffff});
  });
  return {g: texture.image.getContext('2d'), texture};
}
