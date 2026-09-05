import { Box3, Quaternion, Vector3 } from 'three';

export function createWheelMotion(car) {
  const wheels = [];
  car.traverse((object) => {
    if (/^Tire(?:[._]?\d+)?$/.test(object.name)) wheels.push(object);
  });
  const axle = new Vector3(1, 0, 0);
  const rotation = new Quaternion();
  const radius = wheels.length
    ? new Box3().setFromObject(wheels[0]).getSize(new Vector3()).y / 2
    : 0;
  let running = false;

  return {
    count: wheels.length,
    setRunning(value) { running = value; },
    update(delta) {
      if (!running || delta <= 0) return 0;
      rotation.setFromAxisAngle(axle, -2.5 * delta);
      // Tire groups already have hub-centered pivots. Rotate in the parent
      // frame so mirrored wheels on the opposite side roll the same way.
      wheels.forEach((wheel) => wheel.quaternion.premultiply(rotation).normalize());
      return 2.5 * delta * radius;
    },
  };
}
