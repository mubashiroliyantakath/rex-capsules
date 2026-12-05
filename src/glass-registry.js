/** Glass materials that receive the Rex transmission buffer each frame. */
export const glassMaterials = new Set();

export function registerGlassMaterial(material) {
  glassMaterials.add(material);
  return material;
}

export function setTransmissionBuffer(texture) {
  for (const mat of glassMaterials) {
    mat.buffer = texture;
  }
}