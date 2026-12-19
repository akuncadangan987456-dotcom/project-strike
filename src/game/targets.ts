import * as THREE from 'three';
import type { TargetState } from './sim/session';

export interface TargetVisual {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  bar: THREE.Mesh;
  state: TargetState;
  homeX: number;
  homeZ: number;
  phase: number;
  nextShot: number;
}

/** Original armored combat bots. Their simple patrol and firing logic is kept cheap for mobile GPUs. */
export function createTargets(scene: THREE.Scene, targets: TargetState[]) {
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
    return { group, material: armor, bar, state: t, homeX: t.x, homeZ: t.z, phase: t.id * 1.7, nextShot: 1.5 + t.id * 0.35 };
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
) {
  const visionRay = new THREE.Raycaster();
  const eye = new THREE.Vector3();
  const toPlayer = new THREE.Vector3();
  for (const visual of visuals) {
    const { state, group } = visual;
    if (allowRespawn && state.health <= 0 && time >= state.respawnAt) {
      state.health = 100;
      visual.nextShot = time + 1.2;
    }
    group.visible = state.health > 0;
    if (!group.visible) continue;

    if (active) {
      const phase = time * 0.72 + visual.phase;
      group.position.x = visual.homeX + Math.sin(phase) * 1.45;
      group.position.z = visual.homeZ + Math.cos(phase * 0.7) * 0.55;
      state.x = group.position.x;
      state.z = group.position.z;
      group.lookAt(player.x, 1.35, player.z);
      eye.set(group.position.x, 1.55, group.position.z);
      toPlayer.copy(player).sub(eye);
      const distance = toPlayer.length();
      let hasLineOfSight = distance < 22;
      if (hasLineOfSight && occluders.length > 0) {
        visionRay.set(eye, toPlayer.normalize());
        const obstruction = visionRay.intersectObjects(occluders, false)[0];
        hasLineOfSight = !obstruction || obstruction.distance >= distance - 0.45;
      }
      if (hasLineOfSight && time >= visual.nextShot) {
        // Bots need a clear lane before firing; damage falls off with range.
        visual.nextShot = time + 1.35 + (state.id % 3) * 0.2 + Math.min(distance / 55, 0.35);
        onBotFire(distance < 10 ? 7 : distance < 16 ? 5 : 3);
      }
    }

    const hitAge = time - state.hitAt;
    visual.material.emissive.set(hitAge < 0.12 ? '#ad3f1b' : '#000000');
    visual.group.rotation.x += hitAge < 0.2 ? -Math.sin(hitAge * 15) * 0.0008 : 0;
    visual.bar.scale.x = Math.max(0.001, state.health / 100);
  }
}
