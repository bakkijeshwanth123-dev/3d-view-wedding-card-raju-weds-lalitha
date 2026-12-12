import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const canvas = document.getElementById("temple-canvas");
const isMobileViewport = window.matchMedia("(max-width: 768px)").matches;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobileViewport,
  powerPreference: "high-performance",
});
const getPixelRatio = () => Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.35 : 1.75);
const isLargeDisplay = () => window.innerWidth >= 1920;
const getCameraFov = () => isLargeDisplay() ? 44 : 50;
renderer.setPixelRatio(getPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1a30);
scene.fog = new THREE.FogExp2(0x0b1a30, 0.015);

const camera = new THREE.PerspectiveCamera(getCameraFov(), window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(0, 13, 25);

// Lighting
scene.add(new THREE.HemisphereLight(0xffeacc, 0x2b1810, 1.4));
scene.add(new THREE.AmbientLight(0xffe6c7, 1.0));
const warmSun = new THREE.DirectionalLight(0xffcf87, 1.8);
warmSun.position.set(8, 18, 22);
scene.add(warmSun);

// 1. 3D Hindu Temple Model with PBR Textures
const loadTemple = () => {
  const textureLoader = new THREE.TextureLoader();
  const baseColorTex = textureLoader.load("./assets/temple/hindu_temple_3d_model_basecolor-2k.webp");
  baseColorTex.colorSpace = THREE.SRGBColorSpace;
  const normalTex = textureLoader.load("./assets/temple/hindu_temple_3d_model_normal-2k.webp");
  const roughnessTex = textureLoader.load("./assets/temple/hindu_temple_3d_model_roughness-2k.webp");
  const metallicTex = textureLoader.load("./assets/temple/hindu_temple_3d_model_metallic-2k.webp");

  const templeMaterial = new THREE.MeshStandardMaterial({
    map: baseColorTex,
    normalMap: normalTex,
    roughnessMap: roughnessTex,
    metalnessMap: metallicTex,
    roughness: 0.85,
    metalness: 0.25,
  });

  const templeLoader = new GLTFLoader();
  templeLoader.setMeshoptDecoder(MeshoptDecoder);
  templeLoader.load(
    "./assets/temple/hindu_temple_3d_model-optimized.glb",
    (gltf) => {
      const obj = gltf.scene;
      obj.traverse((child) => {
        if (child.isMesh) {
          child.material = templeMaterial;
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 18 / maxDim;
      obj.scale.setScalar(scale);
      obj.position.set(-center.x * scale, -box.min.y * scale - 2, -center.z * scale - 2);
      scene.add(obj);
    },
    undefined,
    (err) => {
      console.error("Failed to load 3D temple model:", err);
    }
  );
};

window.requestAnimationFrame(loadTemple);

// 2. Drifting 3D Fluffy Clouds (GLB)
const clouds = [];
const gltfLoader = new GLTFLoader();
gltfLoader.load(
  "./assets/fluffy_3d_cloud.glb",
  (gltf) => {
    const baseCloud = gltf.scene;
    const box = new THREE.Box3().setFromObject(baseCloud);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const baseScale = 4.5 / maxDim;

    for (let i = 0; i < 10; i++) {
      const cloud = baseCloud.clone();
      const s = baseScale * (0.75 + Math.random() * 0.7);
      cloud.scale.setScalar(s);
      cloud.position.set(
        (Math.random() - 0.5) * 44,
        11 + Math.random() * 7,
        -6 + Math.random() * 14
      );
      cloud.userData.speed = 0.008 + Math.random() * 0.012;
      scene.add(cloud);
      clouds.push(cloud);
    }
  },
  undefined,
  (err) => console.error("Failed to load fluffy_3d_cloud.glb:", err)
);

// 3. Snowfall moving top to bottom
const snowCount = window.innerWidth < 768 ? 120 : 300;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 40;
  snowPos[i * 3 + 1] = Math.random() * 28 - 2;
  snowPos[i * 3 + 2] = Math.random() * 28 - 6;
}
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.16,
  transparent: true,
  opacity: 0.85,
});
const snow = new THREE.Points(snowGeo, snowMat);
scene.add(snow);

// Scroll-driven camera
let scrollProgress = 0;
let animationFrame = null;

const sceneShouldRender = () => scrollProgress < 0.32 && !document.hidden;

const stopAnimation = () => {
  if (animationFrame !== null) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
};

const startAnimation = () => {
  if (animationFrame === null && sceneShouldRender()) {
    animationFrame = window.requestAnimationFrame(animate);
  }
};

const updateScrollProgress = () => {
  if (document.body.style.position === "fixed") return;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  if (maxScroll > 0) {
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / (maxScroll / 1.45)));
  }
  if (sceneShouldRender()) startAnimation();
  else stopAnimation();
};

window.addEventListener("scroll", updateScrollProgress, { passive: true });

window.addEventListener("resize", () => {
  camera.fov = getCameraFov();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(getPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAnimation();
  else startAnimation();
});

function animate() {
  animationFrame = null;
  if (!sceneShouldRender()) return;

  // Smooth camera descent from sky/clouds down to overall temple
  const targetY = 13 - scrollProgress * 8.5;
  const targetZ = 25 - scrollProgress * 6.5;
  camera.position.y += (targetY - camera.position.y) * 0.06;
  camera.position.z += (targetZ - camera.position.z) * 0.06;
  camera.lookAt(0, 6.5 - scrollProgress * 2.0 - (isLargeDisplay() ? 1 : 0), -2);

  // Drift clouds
  clouds.forEach((c) => {
    c.position.x += c.userData.speed;
    if (c.position.x > 26) c.position.x = -26;
  });

  // Snowfall top to bottom
  const pos = snow.geometry.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3 + 1] -= 0.045;
    if (pos[i * 3 + 1] < -4) {
      pos[i * 3 + 1] = 24;
    }
  }
  snow.geometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
  animationFrame = window.requestAnimationFrame(animate);
}

startAnimation();
