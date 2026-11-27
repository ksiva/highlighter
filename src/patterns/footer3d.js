// 17 · Scene footer: one real-time 3D object in front of a giant wordmark. Exactly one object, and only because
// it reacts to you (it turns toward the pointer and floats); everything else on the page stays video, frames and type.
// Markup: <footer data-footer3d> <div class="ft__word">WORD</div> <canvas/> … </footer>
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function footer3d(root, { reduce }) {
  const canvas = root.querySelector("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure = 0.78;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;   // a studio, not a lightbox: keeps the fluorescent body saturated
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 13.5);

  // A highlighter pen: chunky body, black cap, a fluorescent chisel tip, a label band.
  const pen = new THREE.Group();
  const fluo = new THREE.MeshPhysicalMaterial({ color: "#c6e000", emissive: "#9fbf00", emissiveIntensity: 0.22, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#111110", roughness: 0.35, clearcoat: 0.6 });
  const label = new THREE.MeshPhysicalMaterial({ color: "#0e0e0c", roughness: 0.5, clearcoat: 0.4 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.15, 3.6, 0.78, 6, 0.32), fluo);
  const band = new THREE.Mesh(new RoundedBoxGeometry(1.17, 1.1, 0.8, 6, 0.3), label); band.position.y = -0.4;
  const cap = new THREE.Mesh(new RoundedBoxGeometry(1.22, 1.5, 0.86, 6, 0.36), black); cap.position.y = 2.25;
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.25, 0.16, 4, 0.08), black); clip.position.set(0, 2.05, 0.5);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.4, 32), black); collar.position.y = -2.0;
  const tipGeo = new THREE.BoxGeometry(0.5, 0.62, 0.3);
  const tp = tipGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) if (tp.getY(i) < 0 && tp.getX(i) > 0) tp.setY(i, tp.getY(i) + 0.42); // the chisel cut
  tipGeo.computeVertexNormals();
  const tip = new THREE.Mesh(tipGeo, new THREE.MeshPhysicalMaterial({ color: "#f2ff6a", emissive: "#e8ff3a", emissiveIntensity: 0.6, roughness: 0.8 }));
  tip.position.y = -2.45; tip.rotation.y = 0.0;
  pen.add(body, band, cap, clip, collar, tip);
  pen.rotation.z = -0.55;
  pen.position.x = 2.2;
  scene.add(pen);
  const key = new THREE.DirectionalLight("#ffffff", 2.2); key.position.set(3, 4, 5); scene.add(key);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; });
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); addEventListener("resize", resize);
  let on = false; const clock = new THREE.Clock();
  const tick = () => {
    if (!on) return;
    if (!reduce) requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    pen.rotation.y = t * 0.35 + ptr.x * 1.6;
    pen.rotation.x = ptr.y * 0.8;
    pen.position.y = Math.sin(t * 1.1) * 0.15;
    renderer.render(scene, camera);
  };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) tick(); }).observe(root);
}
