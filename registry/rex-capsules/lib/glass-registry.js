/**
 * Per-scene glass registry. Must not be global — multiple Capsules instances
 * would otherwise share one transmission buffer and appear to move in sync.
 */
export function createGlassRegistry() {
  /** @type {Set<{ buffer: unknown }>} */
  const materials = new Set();

  return {
    register(material) {
      materials.add(material);
      return material;
    },
    unregister(material) {
      materials.delete(material);
    },
    setTransmissionBuffer(texture) {
      for (const mat of materials) {
        if (!mat) continue;
        mat.buffer = texture;
      }
    },
    clear() {
      materials.clear();
    },
  };
}
