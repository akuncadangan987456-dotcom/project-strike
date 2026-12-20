import * as THREE from 'three';
import type { TargetState } from './sim/session';

export interface SquadTargetVisual { group: THREE.Group; health: number }

export interface TargetVisual {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  bar: THREE.Mesh;
  state: TargetState;
  homeX: number;
  homeZ: number;
  phase: number;
  nextShot: number;
  coverTarget: THREE.Vector3 | null;
  lastUpdateTime: number;
}

/** Find a nearby position where static level geometry blocks the player's view. */
export function findCoverPosition(
  homeX: number,
  homeZ: number,
  player: THREE.Vector3,
  occluders: THREE.Object3D[],
  occupiedPositions: THREE.Vector3[] = [],
): THREE.Vector3 | null {
  if (occluders.length === 0) return null;
  const candidates = [
    [-2.6, 0], [2.6, 0], [0, -2.6], [0, 2.6],
    [-2, -2], [2, -2], [-2, 2], [2, 2],
  ];
  const ray = new THREE.Raycaster();
  const origin = new THREE.Vector3(player.x, 1.7, player.z);
  for (const [dx, dz] of candidates) {
    const x = homeX + dx;
    const z = homeZ + dz;
    if (Math.abs(x) > 11.5 || z < -26.5 || z > 8.5) continue;
    // Never send two bots to the same cover pocket; if all pockets are occupied,
    // this bot keeps patrolling rather than stacking on top of its teammates.
    if (occupiedPositions.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8)) continue;
    const target = new THREE.Vector3(x, 1.55, z);
    const direction = target.clone().sub(origin);
    const distance = direction.length();
    ray.set(origin, direction.normalize());
    const obstruction = ray.intersectObjects(occluders, false)[0];
    if (obstruction && obstruction.distance < distance - 0.8) {
      return new THREE.Vector3(x, 0, z);
    }
  }
  return null;
}

/** Original armored combat bots with lightweight cover-seeking behavior for mobile GPUs. */
export function createTargets(scene: THREE.Scene, targets: TargetState[]): TargetVisual[] {
  return targets.map((t) => {
    const group = new THREE.Group();
    group.position.set(t.x, 0, t.z);

    const armor = new THREE.MeshStandardMaterial({ color: '#b85b3f', roughness: 0.62, metalness: 0.24 });
    const dark = new THREE.MeshStandardMaterial({ color: '#263438', metalness: 0.58, roughness: 0.48 });
    const visorMaterial = new THREE.MeshStandardMaterial({ color: '#e7c99b', emissive: '#8b4b2d', emissiveIntensity: 0.25, metalness: 0.55, roughness: 0.3 });
    const trim = new THREE.MeshStandardMaterial({ color: '#d2a16a', metalness: 0.45, roughness: 0.42 });

    const part = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number, z = 0, hitPart?: 'head' | 'body') => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(0, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData['targetId'] = t.id;
      if (hitPart) mesh.userData['head'] = hitPart === 'head';
      group.add(mesh);
      return mesh;
    };

    part(new THREE.CapsuleGeometry(0.34, 0.58, 4, 10), armor, 1.38, 0, 'body');
    part(new THREE.SphereGeometry(0.235, 14, 12), armor, 2.12, 0, 'head');
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), dark);
      shoulder.position.set(side * 0.37, 1.67, 0);
      shoulder.scale.set(1, 0.82, 1.15);
      shoulder.castShadow = true;
      shoulder.userData['targetId'] = t.id;
      shoulder.userData['head'] = false;
      group.add(shoulder);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 3, 7), dark);
      arm.position.set(side * 0.43, 1.28, 0.015);
      arm.rotation.z = side * -0.12;
      arm.castShadow = true;
      arm.userData['targetId'] = t.id;
      arm.userData['head'] = false;
      group.add(arm);
    }
    const chest = part(new THREE.BoxGeometry(0.39, 0.42, 0.075), dark, 1.43, 0.29);
    chest.scale.set(1, 1, 0.6);
    part(new THREE.BoxGeometry(0.24, 0.055, 0.025), trim, 1.55, 0.34);
    part(new THREE.TorusGeometry(0.095, 0.014, 6, 16), visorMaterial, 1.42, 0.345);
    part(new THREE.BoxGeometry(0.29, 0.055, 0.035), visorMaterial, 2.13, 0.205);
    part(new THREE.CylinderGeometry(0.075, 0.09, 0.58, 10), dark, 0.48);
    part(new THREE.CylinderGeometry(0.48, 0.56, 0.12, 16), dark, 0.08);
    const bar = part(new THREE.BoxGeometry(0.86, 0.045, 0.025), new THREE.MeshBasicMaterial({ color: '#bfe3cf' }), 2.52);
    bar.castShadow = false;
    scene.add(group);
    return { group, material: armor, bar, state: t, homeX: t.x, homeZ: t.z, phase: t.id * 1.7, nextShot: 1.5 + t.id * 0.35, coverTarget: null, lastUpdateTime: 0 };
  });
}

export function updateTargets(
  visuals: TargetVisual[],
  time: number,
  player: THREE.Vector3,
  active: boolean,
  onBotFire: (damage: number) => void,
  allowRespawn = true,
  occluders: THREE.Object3D[] = [],
  squadmates: SquadTargetVisual[] = [],
) {
  const visionRay = new THREE.Raycaster();
  const eye = new THREE.Vector3();
  const toPlayer = new THREE.Vector3();
  for (const visual of visuals) {
    const { state, group } = visual;
    if (allowRespawn && state.health <= 0 && time >= state.respawnAt) {
      state.health = 100;
      visual.nextShot = time + 1.2;
      visual.coverTarget = null;
    }
    group.visible = state.health > 0;
    if (!group.visible) continue;

    if (active) {
      const movementDt = Math.min(Math.max(time - visual.lastUpdateTime, 0), 0.05);
      visual.lastUpdateTime = time;
      if (!visual.coverTarget) {
        const phase = time * 0.72 + visual.phase;
        group.position.x = visual.homeX + Math.sin(phase) * 1.45;
        group.position.z = visual.homeZ + Math.cos(phase * 0.7) * 0.55;
      }

      group.lookAt(player.x, 1.35, player.z);
      eye.set(group.position.x, 1.55, group.position.z);
      toPlayer.copy(player).sub(eye);
      let distance = toPlayer.length();
      let hasLineOfSight = distance < 22;
      if (hasLineOfSight && occluders.length > 0) {
        visionRay.set(eye, toPlayer.normalize());
        const obstruction = visionRay.intersectObjects(occluders, false)[0];
        hasLineOfSight = !obstruction || obstruction.distance >= distance - 0.45;
      }

      // If exposed, move toward a nearby point screened by level geometry.
      if (hasLineOfSight && distance < 18 && !visual.coverTarget) {
        const occupied = visuals
          .filter((other) => other !== visual && other.state.health > 0)
          .map((other) => other.coverTarget ?? other.group.position);
        visual.coverTarget = findCoverPosition(visual.homeX, visual.homeZ, player, occluders, occupied);
      }
      if (visual.coverTarget) {
        const dx = visual.coverTarget.x - group.position.x;
        const dz = visual.coverTarget.z - group.position.z;
        const remaining = Math.hypot(dx, dz);
        if (remaining < 0.16) {
          group.position.x = visual.coverTarget.x;
          group.position.z = visual.coverTarget.z;
        } else {
          const step = Math.min(remaining, 2.1 * movementDt);
          group.position.x += dx / remaining * step;
          group.position.z += dz / remaining * step;
        }
        state.x = group.position.x;
        state.z = group.position.z;
        eye.set(group.position.x, 1.55, group.position.z);
        toPlayer.copy(player).sub(eye);
        distance = toPlayer.length();
        hasLineOfSight = distance < 22;
        if (hasLineOfSight && occluders.length > 0) {
          visionRay.set(eye, toPlayer.normalize());
          const obstruction = visionRay.intersectObjects(occluders, false)[0];
          hasLineOfSight = !obstruction || obstruction.distance >= distance - 0.45;
        }
      } else {
        state.x = group.position.x;
        state.z = group.position.z;
      }

      // Pick the nearest visible member of the attacking squad, not just the human player.
      // This makes enemy fire meaningful in a 5v5 round and lets squadmates be eliminated.
      let fireTarget: THREE.Vector3 | null = hasLineOfSight ? player : null;
      let fireAllyIndex: number | undefined;
      let fireDistance = hasLineOfSight ? distance : Number.POSITIVE_INFINITY;
      const fireRay = new THREE.Raycaster();
      for (let i = 0; i < squadmates.length; i++) {
        const ally = squadmates[i];
        if (ally.health <= 0 || !ally.group.visible) continue;
        const targetPoint = new THREE.Vector3(ally.group.position.x, 1.55, ally.group.position.z);
        const delta = targetPoint.clone().sub(eye);
        const candidateDistance = delta.length();
        if (candidateDistance >= fireDistance || candidateDistance >= 22) continue;
        fireRay.set(eye, delta.normalize());
        const obstruction = occluders.length ? fireRay.intersectObjects(occluders, false)[0] : undefined;
        if (!obstruction || obstruction.distance >= candidateDistance - 0.45) {
          fireTarget = targetPoint;
          fireAllyIndex = i;
          fireDistance = candidateDistance;
        }
      }
      // Cover blocks incoming fire; it does not disable a bot's weapon.
      if (fireTarget && fireDistance < 22 && time >= visual.nextShot) {
        visual.nextShot = time + 1.35 + (state.id % 3) * 0.2 + Math.min(fireDistance / 55, 0.35);
        onBotFire(fireDistance < 10 ? 7 : fireDistance < 16 ? 5 : 3, fireAllyIndex);
      }
    }

    const hitAge = time - state.hitAt;
    visual.material.emissive.set(hitAge < 0.12 ? '#ad3f1b' : '#000000');
    visual.group.rotation.x += hitAge < 0.2 ? -Math.sin(hitAge * 15) * 0.0008 : 0;
    visual.bar.scale.x = Math.max(0.001, state.health / 100);
  }
}
