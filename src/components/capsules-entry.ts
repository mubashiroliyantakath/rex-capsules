/** Dynamic-import entry for the WebGL Capsules engine (Three + Rapier).
 * Import the component module directly — not the registry barrel — so a
 * static `layoutCapsules` import elsewhere cannot pull this into the main chunk.
 */
export { Capsules } from '../../registry/rex-capsules/capsules'
import '../../registry/rex-capsules/capsules.css'
