// Big titles as real clay letters. The letters are models made in Blender (blender/letters.py ->
// m/letters.glb); this file only spells with them and lets them float. The HTML headings stay in the page,
// invisible, so they still set the layout and screen readers still read them.
import * as THREE from 'three';
import {asset} from '../assets.js';

const FIELD_OF_VIEW = 24;
const overshoot = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);

/** Letter shapes centred on themselves, with where that centre sits on the line. */
async function loadLetters(loader) {
  const [gltf, metrics] = await Promise.all([
    loader.loadAsync(asset('m/letters.glb')),
    fetch(asset('m/letters.json')).then(response => response.json()),
  ]);
  const shapes = {};
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const letter = String.fromCharCode(+o.name.slice(2));
    const geometry = o.geometry;
    geometry.computeBoundingBox();
    const center = geometry.boundingBox.getCenter(new THREE.Vector3());
    geometry.translate(-center.x, -center.y, -center.z);
    shapes[letter] = {geometry, cx: center.x, cy: center.y};
  });
  return {shapes, metrics};
}

/** A second, transparent canvas over the page, where one unit is one pixel. */
function createStage(low) {
  const canvas = document.createElement('canvas');
  canvas.id = 'clay';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 10, 9000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a5a44, 1.5);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
  const rim = new THREE.DirectionalLight(0x9db4ff, 0.8);
  scene.add(hemi, sun, sun.target, rim, rim.target);
  if (!low) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 1.2;
  }

  const resize = () => {
    const W = innerWidth;
    const H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.5 : 2));
    renderer.setSize(W, H, false);
    const distance = H / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    camera.aspect = W / H;
    camera.position.set(0, 0, distance);
    camera.near = distance * 0.4;
    camera.far = distance * 1.8;
    camera.updateProjectionMatrix();
    sun.position.set(-W * 0.22, H * 0.55, distance * 0.62);
    rim.position.set(W * 0.6, -H * 0.3, distance * 0.3);
    const shadow = sun.shadow.camera;
    shadow.left = -W * 0.62;
    shadow.right = W * 0.62;
    shadow.top = H * 0.62;
    shadow.bottom = -H * 0.62;
    shadow.near = 10;
    shadow.far = distance * 2;
    shadow.updateProjectionMatrix();
  };

  const light = day => {
    sun.color.set(day ? 0xfff0d8 : 0xffd9a8);
    sun.intensity = day ? 2.5 : 2.1;
    hemi.color.set(day ? 0xffffff : 0xc9c4ff);
    hemi.groundColor.set(day ? 0xa06a50 : 0x4a3560);
    hemi.intensity = day ? 1.35 : 1.05;
    rim.color.set(day ? 0xffc9a0 : 0x8ea2ff);
    rim.intensity = day ? 0.7 : 1.5;
  };
  return {scene, resize, light, draw: () => renderer.render(scene, camera), wipe: () => renderer.clear()};
}

export async function clayText({loader, low = false, still = false}) {
  const {shapes, metrics} = await loadLetters(loader);
  const stage = createStage(low);
  const pointer = {x: -9999, y: -9999};
  const sway = {x: 0, y: 0, goalX: 0, goalY: 0};
  const blocks = [];
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      sway.goalX = (e.clientX / innerWidth) * 2 - 1;
      sway.goalY = (e.clientY / innerHeight) * 2 - 1;
    },
    true,
  );

  /** One heading. cap: how many px tall a capital should be; colors: one per word, cycled. */
  function block({cap, colors, stagger = 34}) {
    const group = new THREE.Group();
    stage.scene.add(group);
    const self = {on: false, colors, spell, measure, show, step};
    blocks.push(self);
    let heading = null;
    let letters = [];
    let changedAt = 0;
    let scale = 1;

    function spell(element, lines) {
      for (const letter of letters) group.remove(letter.mesh);
      letters = [];
      heading = element;
      element.innerHTML = lines
        .map(line =>
          line
            .split(' ')
            .map(word => `<span class="cw">${word}</span>`)
            .join(' '),
        )
        .join('<br>');
      element.querySelectorAll('.cw').forEach((span, wordIndex) => {
        const material = new THREE.MeshStandardMaterial({
          color: self.colors[wordIndex % self.colors.length],
          roughness: 0.66,
          metalness: 0,
        });
        const word = {span, width: 0, x: 0, y: 0};
        for (const char of span.textContent) {
          const shape = shapes[char];
          if (shape) {
            const mesh = new THREE.Mesh(shape.geometry, material);
            mesh.castShadow = mesh.receiveShadow = !low;
            group.add(mesh);
            letters.push({
              mesh,
              word,
              offsetX: word.width + shape.cx,
              offsetY: shape.cy,
              index: letters.length,
              seed: Math.random() * 6.28,
              shown: 0, // 0 to 1
              // pushed by the cursor: how far it stands out and leans, and how fast that changes
              z: 0,
              leanX: 0,
              leanY: 0,
              speedZ: 0,
              speedX: 0,
              speedY: 0,
            });
          }
          word.width += metrics.adv[char] || metrics.space;
        }
      });
      measure();
    }

    /** Size the invisible heading for the letters, then read where each word landed. */
    function measure() {
      if (!heading?.isConnected) return;
      const room = heading.parentElement.clientWidth || innerWidth;
      const widest = Math.max(...letters.map(letter => letter.word.width), 0.01);
      const px = Math.min(cap(), (room / widest) * metrics.cap);
      scale = px / metrics.cap;
      const hasTails = /[gjpqy]/.test(heading.textContent);
      const lineHeight = hasTails ? 1.62 : 1.34;
      const baseline = hasTails ? 0.42 : 0.2;
      const words = new Set(letters.map(letter => letter.word));
      for (const {span, width} of words)
        span.style.cssText = `width:${(width * scale).toFixed(1)}px;height:${(px * lineHeight).toFixed(1)}px`;
      heading.style.wordSpacing = (metrics.space * scale * 1.15).toFixed(1) + 'px';
      heading.style.fontSize = (px * 0.9).toFixed(1) + 'px';
      heading.style.lineHeight = (px * lineHeight).toFixed(1) + 'px';
      heading.dataset.clay = '1';
      for (const word of words) {
        const rect = word.span.getBoundingClientRect();
        word.x = rect.left - innerWidth / 2;
        word.y = innerHeight / 2 - (rect.bottom - px * baseline);
      }
    }

    function show(on) {
      if (on === self.on) return;
      self.on = on;
      changedAt = performance.now();
    }

    /** Returns whether anything is on screen. */
    function step(dt, time) {
      const now = performance.now();
      let anyVisible = false;
      for (const letter of letters) {
        const goal = self.on ? 1 : 0;
        const wait = letter.index * (self.on ? stagger : 9);
        if (now - changedAt > wait) {
          const left = goal - letter.shown;
          letter.shown += Math.sign(left) * Math.min(Math.abs(left), dt / (self.on ? 0.62 : 0.26));
        }
        letter.mesh.visible = letter.shown > 0.001;
        if (!letter.mesh.visible) continue;
        anyVisible = true;
        poseLetter(letter, dt, time);
      }
      return anyVisible;
    }

    function poseLetter(letter, dt, time) {
      const {mesh, word, index, seed, shown} = letter;
      const x = word.x + letter.offsetX * scale;
      const y = word.y + letter.offsetY * scale;
      const grown = still ? shown : Math.max(0.001, self.on ? overshoot(shown) : shown);
      mesh.scale.setScalar(scale * Math.max(0.001, grown));
      if (still) {
        mesh.position.set(x, y - (1 - grown) * scale * 0.5, letter.z);
        mesh.rotation.set(0.1 + (1 - grown) * -1.2, 0, 0);
        return;
      }
      pressWithCursor(letter, x, y, dt);
      const bob = Math.sin(time * 0.0013 + index * 0.55 + seed * 0.25) * scale * 0.022;
      mesh.position.set(x, y + bob - (1 - grown) * scale * 0.5, letter.z);
      mesh.rotation.set(
        0.1 + letter.leanX + sway.y * 0.22 + Math.sin(time * 0.0011 + seed) * 0.045 + (1 - grown) * -1.2,
        letter.leanY + sway.x * 0.34 + Math.sin(time * 0.0009 + seed * 1.7) * 0.075,
        Math.sin(time * 0.001 + index * 0.7) * 0.022,
      );
    }

    /** The cursor presses in like a thumb: near letters hop up and lean away, then wobble back. */
    function pressWithCursor(letter, x, y, dt) {
      const STIFFNESS = 70;
      const DAMPING = 7;
      const dx = x - (pointer.x - innerWidth / 2);
      const dy = y - (innerHeight / 2 - pointer.y);
      const reach = scale * 0.62;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      const press = near * near * (3 - 2 * near);
      const side = THREE.MathUtils.clamp(dx / reach, -1, 1);
      const above = THREE.MathUtils.clamp(dy / reach, -1, 1);
      const spring = (value, speed, goal) => speed + ((goal - value) * STIFFNESS - speed * DAMPING) * dt;
      letter.speedZ = spring(letter.z, letter.speedZ, press * scale * 0.16);
      letter.z += letter.speedZ * dt;
      letter.speedY = spring(letter.leanY, letter.speedY, press * side * 1.1);
      letter.leanY += letter.speedY * dt;
      letter.speedX = spring(letter.leanX, letter.speedX, -press * above * 0.9);
      letter.leanX += letter.speedX * dt;
    }

    return self;
  }

  let isWiped = false;
  function step(dt, time) {
    sway.x += (sway.goalX - sway.x) * Math.min(1, dt * 3.5);
    sway.y += (sway.goalY - sway.y) * Math.min(1, dt * 3.5);
    let anyVisible = false;
    for (const one of blocks) anyVisible = one.step(Math.min(dt, 0.033), time) || anyVisible;
    if (anyVisible) stage.draw();
    else if (!isWiped) stage.wipe(); // once, then leave the canvas alone
    isWiped = !anyVisible;
  }

  stage.resize();
  // a frame later, so the page has its new layout when the words are measured
  addEventListener('resize', () =>
    requestAnimationFrame(() => {
      stage.resize();
      for (const one of blocks) one.measure();
    }),
  );
  return {block, step, light: stage.light};
}
