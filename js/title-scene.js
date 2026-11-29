// The title scene. Kurrajong Downs opened on a painting brought to life by a shader; Bullwaddy Station opens on
// the station itself: the 3D world at last light, turning slowly behind the menu. Nothing is downloaded for it.
// The mood (green after a good wet, bleached and hazy late in a dry year) follows the saved station, because
// main.js applies that station's season to the world before calling this.

// Camera, look target and hour for the title. Wide screens look across the homestead to the downs; tall ones
// (phones held upright) stand closer so the buildings still read.
const WIDE = { pos: [300, 58, 330], target: [0, 0, 0], tod: 17.5 };
const TALL = { pos: [210, 70, 250], target: [10, 0, 20], tod: 17.5 };

export function titleShot(world, { tall = false } = {}) {
  const s = tall ? TALL : WIDE;
  world.focusAnim = null;
  world.camera.position.set(...s.pos); world.controls.target.set(...s.target);
  world.orbit = !world.reduced; world.hold = false;
  world.setTime(s.tod);
}
