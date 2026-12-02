// Re-export of the engine's projection (src/engine/project.ts), so the map,
// the store and the engine all use one local frame.
export { centroid, toLocal, toLngLat, type Pt, type LngLat } from '../engine/project'
