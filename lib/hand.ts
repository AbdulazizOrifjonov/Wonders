// The hand of the robot teacher: a palm with a soft pad, a back with a white plate, three fingers and a thumb that open, point and close.
// It hangs down from the wrist with its back to the viewer and its thumb towards the body, as an arm does when it is let down.
// Turning it (`twist` in lib/mood.ts) is turning the forearm: half a turn, and a raised hand shows its palm with the thumb by the head.
import * as THREE from "three";
import { all, at, ball, blob, joint, M, mesh, PI, skin } from "./parts";

const { sin, cos, max, min, sqrt } = Math;
/** A finger along a gentle bow towards the palm, with a round tip. */
function finger(long: number, thick: number, colour: THREE.Material, bow = 0.6) {
  const round = 1 - (thick * 0.92) / long;
  return mesh(skin(28, 34, (u, v) => {
    const s = min(1, v * 1.0001), a = u * PI * 2, b = bow * s, tip = s > round ? sqrt(max(0, 1 - ((s - round) / (1 - round)) ** 2)) : 1, r = thick * tip * (1 + 0.07 * sin(s * PI * 1.9 + 0.6)), y = (-long * sin(b)) / bow, z = (-long * (1 - cos(b))) / bow;
    return [cos(a) * r, y + sin(a) * r * sin(b), z - sin(a) * r * cos(b)];
  }), colour);
}
export type Hand = { root: THREE.Object3D; /** `curl` 0 open to 1 a fist; `point` keeps the first finger straight; `thumb` -1 folded in, 0 at rest, 1 stretched out */ hold(curl: number, point: number, thumb: number): void };
/** `s` is the side: 1 for the arm on the right of the picture. */
export function hand(s: number, colour: THREE.Material = M.blue, pad: THREE.Material = M.sky, plate: THREE.Material = M.white): Hand {
  const at3 = (x: number, y: number, z: number, o: THREE.Object3D) => { const j = joint(all(o)); j.position.set(x, y, z); return j; };
  const first = at3(-s * 0.079, -0.178, -0.004, at(finger(0.155, 0.041, colour), undefined, [0, 0, -s * 0.13]));
  const rest = joint(all(at(finger(0.17, 0.042, colour), [0, 0, 0]), at(finger(0.146, 0.04, colour), [s * 0.079, 0.008, 0], [0, 0, s * 0.14]))); rest.position.set(0, -0.184, -0.004);
  const thumb = at3(-s * 0.082, -0.082, -0.018, finger(0.142, 0.045, colour, 0.45)); thumb.rotation.order = "ZYX";
  const root = joint(all(ball(0.074, M.metal, [0, -0.008, 0]), blob(0.123, 0.113, 0.07, 2.7, colour, [0, -0.112, 0]), ball(0.06, colour, [-s * 0.066, -0.088, -0.022], [1, 1.15, 0.9]),
    blob(0.083, 0.068, 0.03, 2.5, pad, [s * 0.008, -0.118, -0.051]), blob(0.066, 0.052, 0.022, 3, plate, [0, -0.106, 0.056]), first, rest, thumb)); root.rotation.order = "ZYX";
  return { root, hold(curl, point, out) {
    const shut = max(0, min(1.05, curl)), fold = max(0, -out), wide = max(0, out);
    rest.rotation.x = shut * 1.95; first.rotation.x = shut * 1.95 * (1 - max(0, min(1, point)));
    thumb.rotation.set(0.1 + fold * 0.95 + shut * 0.25 * (1 - wide), 0, -s * (0.78 + wide * 0.72 - fold * 0.42));
  } };
}
