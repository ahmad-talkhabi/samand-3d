import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import modelUrl from '../Samand.glb?url';
import './style.css';
import { createWheelMotion } from './wheels.js';
import { applyModelTextures } from './model-textures.js';

const viewport = document.querySelector('#viewport');
const button = document.querySelector('#lights');
const reset = document.querySelector('#reset');
const loading = document.querySelector('#loading');
const options = document.querySelector('#options-controls');
const viewSelect = document.querySelector('#camera-view');
const rotateButton = document.querySelector('#rotate');
const wheelsButton = document.querySelector('#wheels');
// Keep the model visible on small screens; the panel remains one tap away.
document.querySelector('.options').open = !window.matchMedia('(max-width: 900px)').matches;

function showError(error) {
  console.error(error);
  loading.hidden = false;
  loading.querySelector('.spinner')?.remove();
  document.querySelector('#load-text').textContent = 'Unable to display the model. Reload the page and check that WebGL is enabled.';
}

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101518');
  scene.fog = new THREE.Fog('#101518', 16, 38);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.65;
  room.dispose();
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(36, viewport.clientWidth / viewport.clientHeight, 0.05, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI / 2 - 0.025;
  controls.autoRotateSpeed = 0.7;
  const views = {
    default: [-6.5, 3.4, -7.5], front: [0, 2, -10],
    rear: [0, 2, 10], side: [-10, 2, 0], top: [0, 11, -0.01],
  };
  function stopRotation() {
    controls.autoRotate = false;
    rotateButton.setAttribute('aria-pressed', 'false');
  }
  function setView(name) {
    stopRotation();
    // Flush damping so a preset is not offset by an unfinished drag.
    controls.enableDamping = false;
    controls.update();
    camera.position.fromArray(views[name]).multiplyScalar(camera.aspect < 0.8 ? 1.35 : 1);
    controls.target.set(0, 0.7, 0);
    controls.update();
    controls.enableDamping = true;
    viewSelect.value = name;
  }
  function resetView() { setView('default'); }
  resetView();
  reset.addEventListener('click', resetView);
  const ambient = new THREE.HemisphereLight(0xdae8ff, 0x424a3b, 1.3);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xf1f6ff, 3);
  key.position.set(-3, 7, -4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc1e3d6, 2);
  rim.position.set(4, 4, 5);
  scene.add(rim);
  // Draw directly into the floor texture, avoiding overlapping ground planes.
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = groundCanvas.height = 256;
  const groundContext = groundCanvas.getContext('2d');
  groundContext.fillStyle = '#202a2c';
  groundContext.fillRect(0, 0, 256, 256);
  groundContext.fillStyle = '#64756e';
  groundContext.fillRect(24, 62, 80, 3);
  groundContext.fillRect(152, 190, 80, 3);
  const groundTexture = new THREE.CanvasTexture(groundCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = groundTexture.wrapT = THREE.RepeatWrapping;
  const groundTileSize = 2;
  groundTexture.repeat.set(200 / groundTileSize, 200 / groundTileSize);
  groundTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 0.7, metalness: 0.15 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const lampMaterials = [];
  const lights = [];
  const paintMaterials = new Map();
  const modelMaterials = new Set();
  let lightsOn = false;
  let wheelMotion;
  wheelsButton.addEventListener('click', () => {
    const running = wheelsButton.getAttribute('aria-pressed') !== 'true';
    wheelMotion?.setRunning(running);
    wheelsButton.setAttribute('aria-pressed', String(running));
    wheelsButton.textContent = running ? 'Stop wheels' : 'Spin wheels';
  });

  viewSelect.addEventListener('change', () => setView(viewSelect.value));
  controls.addEventListener('start', stopRotation);
  rotateButton.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    rotateButton.setAttribute('aria-pressed', String(controls.autoRotate));
  });
  document.querySelector('#night').addEventListener('click', (event) => {
    const night = event.currentTarget.getAttribute('aria-pressed') !== 'true';
    event.currentTarget.setAttribute('aria-pressed', String(night));
    ambient.intensity = night ? 0.18 : 1.3;
    key.intensity = night ? 0.3 : 3;
    rim.intensity = night ? 0.45 : 2;
    scene.environmentIntensity = night ? 0.12 : 0.65;
    scene.background.set(night ? '#05090f' : '#101518');
    scene.fog.color.copy(scene.background);
  });
  document.querySelectorAll('[data-paint]').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      paintMaterials.forEach((original, material) => {
        if (swatch.dataset.paint === 'original') material.color.copy(original);
        else material.color.set(swatch.dataset.paint);
      });
      document.querySelectorAll('[data-paint]').forEach((item) => item.setAttribute('aria-pressed', String(item === swatch)));
      document.querySelector('#paint-name').textContent = swatch.dataset.label;
    });
  });
  document.querySelector('#wireframe').addEventListener('click', (event) => {
    const active = event.currentTarget.getAttribute('aria-pressed') !== 'true';
    event.currentTarget.setAttribute('aria-pressed', String(active));
    modelMaterials.forEach((material) => { material.wireframe = active; });
  });
  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  document.querySelector('#zoom-in').addEventListener('click', () => zoom(0.85));
  document.querySelector('#zoom-out').addEventListener('click', () => zoom(1.15));
  document.querySelector('#capture').addEventListener('click', () => {
    const status = document.querySelector('#option-status');
    renderer.render(scene, camera);
    renderer.domElement.toBlob((blob) => {
      if (!blob) { status.textContent = 'Unable to save the image. Please try again.'; return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `samand-${Date.now()}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = 'Car image saved.';
    }, 'image/png');
  });

  new GLTFLoader().load(modelUrl, async ({ scene: car }) => {
    document.querySelector('#load-text').textContent = 'Applying textures…';
    const missingTextures = await applyModelTextures(car, renderer.capabilities.getMaxAnisotropy());
    if (missingTextures.length) {
      document.querySelector('#option-status').textContent = 'Some textures could not load. Original materials are being used.';
    }
    // This GLB uses Y-up with the front facing -Z. Normalize to a 4.5 m car.
    const bounds = new THREE.Box3().setFromObject(car);
    const size = bounds.getSize(new THREE.Vector3());
    car.scale.multiplyScalar(4.5 / Math.max(size.x, size.y, size.z));
    bounds.setFromObject(car);
    const center = bounds.getCenter(new THREE.Vector3());
    car.position.add(new THREE.Vector3(-center.x, -bounds.min.y + 0.015, -center.z));
    scene.add(car);
    car.updateMatrixWorld(true);
    wheelMotion = createWheelMotion(car);
    wheelsButton.disabled = wheelMotion.count !== 4;

    // Use the actual lens meshes; clone shared glass so the windows stay unchanged.
    const frontLenses = new Set(['Object22', 'Object36', 'Object13', 'Object479']);
    const rearLenses = new Set(['Object10', 'Object38', 'Object38001']);
    car.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const name = mesh.name.replaceAll('.', '');
      const rear = rearLenses.has(name) || rearLenses.has(mesh.parent?.name.replaceAll('.', ''));
      const front = frontLenses.has(name);
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const updated = materials.map((material) => {
        // Transparent lenses/windows must not occlude subsequently rendered glass.
        if (material.transparent) material.depthWrite = false;
        const bulb = material.emissive?.getHex() > 0;
        if (!front && !rear && !bulb) return material;
        const clone = material.clone();
        clone.emissive.set(rear ? 0xff1605 : 0xffefc9);
        clone.emissiveIntensity = 0;
        lampMaterials.push({ material: clone, intensity: rear ? 2 : bulb ? 10 : 2.5 });
        return clone;
      });
      mesh.material = Array.isArray(mesh.material) ? updated : updated[0];
      updated.forEach((material) => {
        modelMaterials.add(material);
        if (material.name === 'wire_006134113' && !paintMaterials.has(material)) {
          paintMaterials.set(material, material.color.clone());
        }
      });
      if (name === 'Object22' || name === 'Object36') {
        const position = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
        position.z -= 0.13;
        const light = new THREE.SpotLight(0xffefcf, 0, 16, Math.PI / 7, 0.65, 2);
        light.position.copy(position);
        light.target.position.copy(position).add(new THREE.Vector3(0, -0.5, -7));
        scene.add(light, light.target);
        lights.push(light);
      }
    });
    loading.hidden = true;
    button.disabled = false;
    reset.disabled = false;
    options.disabled = false;
    button.addEventListener('click', () => {
      lightsOn = !lightsOn;
      lampMaterials.forEach(({ material, intensity }) => { material.emissiveIntensity = lightsOn ? intensity : 0; });
      lights.forEach((light) => { light.intensity = lightsOn ? 65 : 0; });
      button.setAttribute('aria-pressed', String(lightsOn));
      button.querySelector('span').textContent = lightsOn ? 'Turn lights off' : 'Turn lights on';
      document.querySelector('#light-state').textContent = lightsOn ? 'On' : 'Off';
      document.body.classList.toggle('lights-on', lightsOn);
    });
  }, (event) => {
    if (event.total) document.querySelector('#load-text').textContent = `Loading model… ${Math.round(event.loaded / event.total * 100).toLocaleString('en-US')}%`;
  }, showError);

  window.addEventListener('resize', () => {
    camera.aspect = viewport.clientWidth / viewport.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(viewport.clientWidth, viewport.clientHeight);
  });
  let lastFrame;
  renderer.setAnimationLoop((time) => {
    const delta = lastFrame === undefined ? 0 : Math.min((time - lastFrame) / 1000, 0.1);
    lastFrame = time;
    controls.update(delta);
    const travel = wheelMotion?.update(delta) ?? 0;
    // +UV offset moves the ground toward +Z, opposite the car's forward -Z.
    groundTexture.offset.y = (groundTexture.offset.y + travel / groundTileSize) % 1;
    renderer.render(scene, camera);
  });
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    button.disabled = true;
    reset.disabled = true;
    options.disabled = true;
    showError(new Error('WebGL context lost'));
  });
} catch (error) {
  showError(error);
}
