// Only in ?world, where the roof isn't on a plinth: a word for whoever walks to the end of the map.
import {STAGE} from '../config.js';
import {EDGE_TOASTS} from '../content.js';
import {state} from '../state.js';
import {camera, controls} from '../scene/renderer.js';
import {toast} from '../ui/toast.js';

export function watchWorldEdge() {
  if (STAGE) return;
  const sayOnce = index => {
    const name = 'edge' + index;
    if (state.told.has(name)) return;
    state.told.add(name);
    toast(EDGE_TOASTS[index]);
  };
  controls.addEventListener('change', () => {
    if (state.place !== 'roofs' || state.busy) return;
    if (Math.hypot(camera.position.x - 2, camera.position.z - 1) > 45.5) sayOnce(0);
    if (camera.position.z < -24) sayOnce(1);
  });
}
