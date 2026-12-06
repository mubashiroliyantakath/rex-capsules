/** Rapier tabletop physics — ported from Rex `CiRjtJTD.js` (impulse grab, compound round cuboids). */

const TIMESTEP = 1 / 120;
const MAX_SUBSTEPS = 6;
const PUCK = { x: 0.65, y: 0.5, z: 0.19 };
const LIFT_GAP = 0.3;
const GRAB_SPRING = 26;
const GRAB_DAMPER = 2400;

/**
 * Pure motion-preference tuning used by createPhysics / setReducedMotion.
 * Exported for unit tests without loading Rapier.
 * @param {boolean} reducedMotion
 */
export function reducedMotionTuning(reducedMotion) {
  const on = Boolean(reducedMotion);
  return {
    grabSpring: on ? GRAB_SPRING * 0.35 : GRAB_SPRING,
    grabDamper: on ? GRAB_DAMPER * 0.45 : GRAB_DAMPER,
    linearDamp: on ? 2.4 : 0.6,
    angularDamp: on ? 4 : 1.2,
    grabAngularDamp: on ? 10 : 5,
    restitution: on ? 0.05 : 0.2,
  };
}

/**
 * @param {import('three').Object3D[]} meshes
 * @param {{ minX: number, maxX: number, minY: number, maxY: number }} bounds
 * @param {{ reducedMotion?: boolean }} [options]
 */
export async function createPhysics(meshes, bounds, options = {}) {
  let grabSpring = GRAB_SPRING;
  let grabDamper = GRAB_DAMPER;
  let linearDamp = 0.6;
  let angularDamp = 1.2;
  let grabAngularDamp = 5;
  let restitution = 0.2;

  function assignTuning(reduced) {
    const t = reducedMotionTuning(reduced);
    grabSpring = t.grabSpring;
    grabDamper = t.grabDamper;
    linearDamp = t.linearDamp;
    angularDamp = t.angularDamp;
    grabAngularDamp = t.grabAngularDamp;
    restitution = t.restitution;
  }
  assignTuning(options.reducedMotion);

  const RAPIER = await import('@dimforge/rapier3d-compat');
  await RAPIER.init();

  const world = new RAPIER.World({ x: 0, y: 0, z: -150 });
  world.timestep = TIMESTEP;
  world.numSolverIterations = 8;
  world.integrationParameters.contact_natural_frequency = 120;

  const eventQueue = new RAPIER.EventQueue(true);

  world.createCollider(
    RAPIER.ColliderDesc.cuboid(200, 200, 1)
      .setTranslation(0, 0, -1)
      .setFriction(0.2)
      .setRestitution(0.1),
  );

  const colliderToBody = new Map();
  /** @type {import('@dimforge/rapier3d-compat').Collider[]} */
  const puckColliders = [];
  const bodies = meshes.map((mesh) => {
    const p = mesh.position;
    const q = mesh.quaternion;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinearDamping(linearDamp)
        .setAngularDamping(angularDamp)
        .setCcdEnabled(true),
    );

    const gap = LIFT_GAP - PUCK.z;
    for (const [hx, hy] of [
      [PUCK.x - PUCK.z, PUCK.y - PUCK.z - gap],
      [PUCK.x - PUCK.z - gap, PUCK.y - PUCK.z],
      [PUCK.x - PUCK.z - 0.03, PUCK.y - PUCK.z - 0.03],
    ]) {
      const col = world.createCollider(
        RAPIER.ColliderDesc.roundCuboid(hx, hy, 0.001, PUCK.z)
          .setTranslation(0, 0, PUCK.z + 0.001)
          .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS)
          .setDensity(0.9)
          .setFriction(0.25)
          .setRestitution(restitution),
        body,
      );
      puckColliders.push(col);
      colliderToBody.set(col.handle, body);
    }
    return body;
  });

  const wake = (body) => {
    if (body.bodyType() === RAPIER.RigidBodyType.Fixed) {
      body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    }
  };

  /** @type {number[]} */
  let wallHandles = [];
  let alive = true;
  let busy = false;
  let pendingBounds = null;
  let pendingDispose = false;

  function setBounds(b) {
    if (!alive || pendingDispose) return;
    if (busy) {
      pendingBounds = b;
      return;
    }
    for (const handle of wallHandles) {
      world.removeCollider(handle, true);
    }
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    const hx = (b.maxX - b.minX) / 2;
    const hy = (b.maxY - b.minY) / 2;
    wallHandles = [
      RAPIER.ColliderDesc.cuboid(2, hy + 4, 4).setTranslation(b.minX - 2, cy, 4),
      RAPIER.ColliderDesc.cuboid(2, hy + 4, 4).setTranslation(b.maxX + 2, cy, 4),
      RAPIER.ColliderDesc.cuboid(hx + 4, 2, 4).setTranslation(cx, b.minY - 2, 4),
      RAPIER.ColliderDesc.cuboid(hx + 4, 2, 4).setTranslation(cx, b.maxY + 2, 4),
    ].map((desc) => world.createCollider(desc.setFriction(0.1).setRestitution(0.3)).handle);
  }
  setBounds(bounds);

  for (let i = 0; i < 600 && !bodies.every((b) => b.isSleeping()); i++) {
    world.step(eventQueue);
  }
  eventQueue.drainCollisionEvents(() => {});
  bodies.forEach((body, i) => {
    body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    const t = body.translation();
    const r = body.rotation();
    meshes[i].position.set(t.x, t.y, t.z);
    meshes[i].quaternion.set(r.x, r.y, r.z, r.w);
  });

  let grabbed = null;
  let grabLocal = { x: 0, y: 0, z: 0 };
  let target = { x: 0, y: 0, z: 0 };
  let accum = 0;

  const rotateVec = (q, v) => {
    const nx = 2 * (q.y * v.z - q.z * v.y);
    const ny = 2 * (q.z * v.x - q.x * v.z);
    const nz = 2 * (q.x * v.y - q.y * v.x);
    return {
      x: v.x + q.w * nx + (q.y * nz - q.z * ny),
      y: v.y + q.w * ny + (q.z * nx - q.x * nz),
      z: v.z + q.w * nz + (q.x * ny - q.y * nx),
    };
  };

  function applyGrabSpring() {
    if (!grabbed) return;
    const t = grabbed.translation();
    const r = grabbed.rotation();
    const com = grabbed.worldCom();
    const worldOffset = rotateVec(r, grabLocal);
    const point = { x: t.x + worldOffset.x, y: t.y + worldOffset.y, z: com.z };
    const vel = grabbed.velocityAtPoint(point);
    const mass = grabbed.mass();
    const k = grabSpring;
    const c = 2 * Math.sqrt(k * mass);
    const d = 1 / (TIMESTEP * (2 * mass * c + TIMESTEP * k * mass));
    const damp = TIMESTEP * k * mass * d;

    const mX = point.x - com.x;
    const mY = point.y - com.y;
    const invI = grabbed.effectiveWorldInvInertia();
    const m11 = 1 / mass + mY * mY * invI.m33 + damp;
    const m22 = 1 / mass + mX * mX * invI.m33 + damp;
    const m12 = -mX * mY * invI.m33;
    const det = m11 * m22 - m12 * m12;
    const impulseX = -(vel.x + damp * (point.x - target.x));
    const impulseY = -(vel.y + damp * (point.y - target.y));
    let ix = (m22 * impulseX - m12 * impulseY) / det;
    let iy = (m11 * impulseY - m12 * impulseX) / det;
    const maxImp = mass * grabDamper * TIMESTEP;
    const mag = Math.hypot(ix, iy);
    if (mag > maxImp) {
      ix *= maxImp / mag;
      iy *= maxImp / mag;
    }
    grabbed.applyImpulseAtPoint({ x: ix, y: iy, z: 0 }, point, true);
  }

  function releaseWorld() {
    if (!alive) return;
    alive = false;
    pendingBounds = null;
    pendingDispose = false;
    grabbed = null;
    wallHandles = [];
    colliderToBody.clear();
    try {
      eventQueue.drainCollisionEvents(() => {});
    } catch {
      /* already torn down */
    }
    try {
      eventQueue.free();
    } catch {
      /* already freed */
    }
    try {
      world.free();
    } catch {
      /* already freed / still borrowed — avoid crashing the page */
    }
  }

  return {
    step(delta) {
      if (!alive || pendingDispose) return false;
      busy = true;
      try {
        accum = Math.min(accum + delta, TIMESTEP * MAX_SUBSTEPS);
        while (accum >= TIMESTEP) {
          applyGrabSpring();
          world.step(eventQueue);
          /** @type {typeof bodies} */
          const toWake = [];
          eventQueue.drainCollisionEvents((h1, h2, started) => {
            if (!started) return;
            const a = colliderToBody.get(h1);
            const b = colliderToBody.get(h2);
            if (a) toWake.push(a);
            if (b) toWake.push(b);
          });
          for (const body of toWake) wake(body);
          accum -= TIMESTEP;
        }

        const holding = grabbed !== null;
        let active = holding;
        bodies.forEach((body, i) => {
          if (body.bodyType() === RAPIER.RigidBodyType.Fixed || body.isSleeping()) return;
          active = true;
          const tr = body.translation();
          const rot = body.rotation();
          meshes[i].position.set(tr.x, tr.y, tr.z);
          meshes[i].quaternion.set(rot.x, rot.y, rot.z, rot.w);
        });
        return active;
      } finally {
        busy = false;
        if (pendingDispose) {
          releaseWorld();
          return false;
        }
        if (pendingBounds && alive) {
          const next = pendingBounds;
          pendingBounds = null;
          setBounds(next);
        }
      }
    },
    grab(mesh, worldPoint) {
      if (!alive || pendingDispose) return;
      const i = meshes.indexOf(mesh);
      if (i < 0) return;
      grabbed = bodies[i];
      wake(grabbed);
      const t = grabbed.translation();
      const r = grabbed.rotation();
      const conj = { x: -r.x, y: -r.y, z: -r.z, w: r.w };
      Object.assign(grabLocal, rotateVec(conj, { x: worldPoint.x - t.x, y: worldPoint.y - t.y, z: 0 }));
      Object.assign(target, { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z });
      grabbed.setAngularDamping(grabAngularDamp);
      grabbed.wakeUp();
    },
    drag(worldPoint) {
      if (!alive || pendingDispose) return;
      Object.assign(target, { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z });
      grabbed?.wakeUp();
    },
    release() {
      if (!alive) return;
      grabbed?.setAngularDamping(angularDamp);
      grabbed = null;
    },
    holding: () => alive && !pendingDispose && grabbed !== null,
    setBounds,
    /**
     * Update damping / restitution / grab spring for a live media-query change
     * without remounting the scene.
     * @param {boolean} reduced
     */
    setReducedMotion(reduced) {
      if (!alive || pendingDispose) return;
      assignTuning(reduced);
      for (const body of bodies) {
        body.setLinearDamping(linearDamp);
        body.setAngularDamping(body === grabbed ? grabAngularDamp : angularDamp);
      }
      for (const col of puckColliders) {
        col.setRestitution(restitution);
      }
    },
    dispose() {
      if (!alive) return;
      if (busy) {
        pendingDispose = true;
        return;
      }
      releaseWorld();
    },
  };
}
