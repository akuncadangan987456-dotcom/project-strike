import * as THREE from 'three';

/** Original AR-01 sci-fi training carbine; no real or licensed weapon silhouette. */
export function createWeapon(camera: THREE.Camera) {
  const group = new THREE.Group();
  const receiver = new THREE.MeshStandardMaterial({ color: '#263236', metalness: 0.72, roughness: 0.34 });
  const polymer = new THREE.MeshStandardMaterial({ color: '#424a43', metalness: 0.12, roughness: 0.86 });
  const steel = new THREE.MeshStandardMaterial({ color: '#9aa49d', metalness: 0.78, roughness: 0.28 });
  const accent = new THREE.MeshStandardMaterial({ color: '#d66641', metalness: 0.38, roughness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#91c6c2',
    emissive: '#245c61',
    emissiveIntensity: 0.55,
    metalness: 0.5,
    roughness: 0.18,
  });

  const box = (
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    material = receiver,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const cylinder = (
    x: number, y: number, z: number,
    radiusTop: number, radiusBottom: number, length: number,
    material: THREE.Material,
    segments = 12,
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments),
      material,
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Receiver, forward shroud, stock and angled grip.
  box(0, 0, 0, 0.145, 0.16, 0.48);
  box(0, 0.012, -0.37, 0.105, 0.105, 0.28, polymer);
  box(0, -0.012, 0.31, 0.13, 0.12, 0.32, polymer);
  box(0, -0.145, 0.075, 0.105, 0.23, 0.12, polymer);
  box(0.006, -0.18, -0.12, 0.09, 0.17, 0.14, polymer);

  // Short precision barrel and concentric muzzle collar.
  cylinder(0, 0.015, -0.61, 0.034, 0.043, 0.24, steel);
  cylinder(0, 0.015, -0.75, 0.047, 0.047, 0.055, receiver);
  cylinder(0, 0.015, -0.785, 0.025, 0.025, 0.018, accent);

  // Top optic with illuminated glass and protective hood.
  box(0, 0.135, -0.12, 0.105, 0.07, 0.17, receiver);
  box(0, 0.19, -0.12, 0.12, 0.012, 0.19, steel);
  const optic = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.012), glass);
  optic.position.set(0, 0.17, -0.205);
  group.add(optic);
  box(0, 0.225, -0.12, 0.035, 0.018, 0.12, accent);

  // Cooling slots, side rail, fasteners, and a compact magazine.
  for (let i = 0; i < 5; i += 1) {
    box(0.075, 0.018, -0.31 + i * 0.052, 0.012, 0.052, 0.018, steel);
  }
  box(0.079, -0.015, -0.12, 0.012, 0.035, 0.34, steel);
  for (let i = 0; i < 4; i += 1) {
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), accent);
    pin.position.set(0.086, 0.045, -0.18 + i * 0.085);
    group.add(pin);
  }
  box(0.012, -0.12, 0.02, 0.11, 0.19, 0.095, receiver);

  // Abstract gloved hands keep the first-person silhouette readable.
  const glove = new THREE.MeshStandardMaterial({ color: '#42483e', roughness: 0.96 });
  box(0.075, -0.22, -0.3, 0.12, 0.14, 0.17, glove);
  box(-0.065, -0.105, 0.11, 0.11, 0.105, 0.16, glove);

  group.position.set(0.28, -0.28, -0.65);
  camera.add(group);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.095),
    new THREE.MeshBasicMaterial({ color: '#ffca74', transparent: true, opacity: 0.9 }),
  );
  flash.position.set(0, 0.02, -0.82);
  group.add(flash);
  flash.visible = true;

  return { group, flash };
}
