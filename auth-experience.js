import * as THREE from
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

(() => {
  const canvas = document.getElementById('am3d-canvas');
  const stage = document.querySelector('[data-auth-stage]');
  const panel = document.querySelector('[data-auth-panel]');
  const pullHint = document.querySelector('[data-pull-instruction]');
  const closeButton = document.querySelector('[data-close-panel]');

  if (!canvas || !stage || !panel) return;

  // ------------------------------------
  // 1. THREE.JS CORE
  // ------------------------------------

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x061323);
  scene.fog = new THREE.FogExp2(0x061323, 0.0018);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // ------------------------------------
  // 2. MATERIALS
  // ------------------------------------

  const mat = (color, roughness = 0.5, metalness = 0.1) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness
    });

  const materials = {
    building: mat(0x101f32, 0.28, 0.65),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x173a56,
      metalness: 0.35,
      roughness: 0.16,
      transparent: true,
      opacity: 0.72,
      transmission: 0.12,
      thickness: 0.4
    }),
    darkGlass: mat(0x07192c, 0.15, 0.55),
    metal: mat(0x303d4a, 0.25, 0.8),
    gold: mat(0xd49a45, 0.25, 0.7),
    wood: mat(0x39271c, 0.38, 0.2),
    black: mat(0x101820, 0.3, 0.5),
    white: mat(0xe5e9ee, 0.45, 0.1),
    blue: new THREE.MeshStandardMaterial({
      color: 0x1677ff,
      emissive: 0x0868ff,
      emissiveIntensity: 1.5
    }),
    warm: new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffa83b,
      emissiveIntensity: 2.2
    })
  };

  // ------------------------------------
  // 3. LIGHTING
  // ------------------------------------

  scene.add(
    new THREE.HemisphereLight(
      0x9ccaff,
      0x101725,
      1.6
    )
  );

  const moon = new THREE.DirectionalLight(
    0x8bbcff,
    2.2
  );

  moon.position.set(-40, 70, 50);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);

  scene.add(moon);

  const cityGlow = new THREE.PointLight(
    0x1677ff,
    120,
    150
  );

  cityGlow.position.set(0, 30, 25);
  scene.add(cityGlow);

  // Actual desk lamp light
  const deskLight = new THREE.PointLight(
    0xffb84d,
    0,
    24,
    2
  );

  deskLight.position.set(-2.2, 39.2, 12);
  deskLight.castShadow = true;
  deskLight.shadow.mapSize.set(512, 512);

  scene.add(deskLight);

  // ------------------------------------
  // 4. HELPER FUNCTIONS
  // ------------------------------------

  function box(parent, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, x, y, z, rt, rb, h, material) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rt, rb, h, 16),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;

    parent.add(mesh);
    return mesh;
  }

  function sphere(parent, x, y, z, radius, material) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 20, 16),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;

    parent.add(mesh);
    return mesh;
  }

  function makeLine(parent, a, b, radius, material) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);

    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        direction.length(),
        12
      ),
      material
    );

    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );

    mesh.castShadow = true;
    parent.add(mesh);

    return mesh;
  }

  // ------------------------------------
  // 5. PROCEDURAL NIGHT SKY
  // ------------------------------------

  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];

  for (let i = 0; i < 900; i++) {
    starPositions.push(
      (Math.random() - 0.5) * 400,
      30 + Math.random() * 130,
      -80 - Math.random() * 180
    );
  }

  starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
  );

  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: 0xc6e3ff,
      size: 0.28,
      sizeAttenuation: true
    })
  );

  scene.add(stars);

  // ------------------------------------
  // 6. PROCEDURAL CITY
  // ------------------------------------

  function makeCityBuilding(x, z, width, depth, height) {
    const group = new THREE.Group();

    group.position.set(x, 0, z);

    box(
      group,
      0,
      height / 2,
      0,
      width,
      height,
      depth,
      materials.building
    );

    // Front glass windows
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x82b9ed,
      emissive: 0x174d83,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.35
    });

    const columns = Math.max(2, Math.floor(width / 2));
    const floors = Math.max(2, Math.floor(height / 3));

    for (let row = 0; row < floors; row++) {
      for (let col = 0; col < columns; col++) {
        if (Math.random() > 0.76) continue;

        const window = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 1.15, 0.06),
          windowMat
        );

        window.position.set(
          -width / 2 + 0.9 + col * 1.8,
          1.8 + row * 2.8,
          depth / 2 + 0.04
        );

        group.add(window);
      }
    }

    scene.add(group);
  }

  for (let i = 0; i < 95; i++) {
    const x = (Math.random() - 0.5) * 170;
    const z = -20 - Math.random() * 115;

    if (Math.abs(x) < 14 && z > -35) continue;

    makeCityBuilding(
      x,
      z,
      5 + Math.random() * 10,
      5 + Math.random() * 9,
      15 + Math.random() * 50
    );
  }

  // ------------------------------------
  // 7. AM DIGITAL STUDIO SKYSCRAPER
  // ------------------------------------

  const tower = new THREE.Group();

  tower.position.set(0, 0, 0);
  scene.add(tower);

  box(
    tower,
    0,
    34,
    0,
    19,
    68,
    15,
    materials.darkGlass
  );

  // Vertical glass divisions
  for (let x = -9; x <= 9; x += 3) {
    box(
      tower,
      x,
      34,
      7.58,
      0.12,
      67,
      0.15,
      materials.metal
    );
  }

  // Horizontal floor divisions
  for (let y = 3; y < 68; y += 3) {
    box(
      tower,
      0,
      y,
      7.6,
      19,
      0.09,
      0.16,
      materials.metal
    );
  }

  // Tower crown
  box(
    tower,
    0,
    69,
    0,
    21,
    1.5,
    17,
    materials.metal
  );

  // AM signage generated using CanvasTexture
  const logoCanvas = document.createElement('canvas');
  logoCanvas.width = 1024;
  logoCanvas.height = 256;

  const ctx = logoCanvas.getContext('2d');

  ctx.fillStyle = '#06182d';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.shadowColor = '#159aff';
  ctx.shadowBlur = 32;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 110px Arial';
  ctx.fillText('AM DIGITAL STUDIO', 35, 165);

  const logoTexture = new THREE.CanvasTexture(logoCanvas);

  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 3.25),
    new THREE.MeshBasicMaterial({
      map: logoTexture,
      transparent: true
    })
  );

  logo.position.set(0, 57, 7.72);
  tower.add(logo);

  // ------------------------------------
  // 8. GLASS OFFICE ROOM
  // ------------------------------------

  const office = new THREE.Group();

  office.position.set(0, 34, 0);
  scene.add(office);

  const glassWall = new THREE.MeshPhysicalMaterial({
    color: 0x8dc9ef,
    transparent: true,
    opacity: 0.13,
    metalness: 0.35,
    roughness: 0.12,
    side: THREE.DoubleSide
  });

  // Office floor
  box(
    office,
    0,
    0.1,
    14,
    16,
    0.2,
    17,
    materials.wood
  );

  // Back wall
  box(
    office,
    0,
    4.8,
    5.5,
    16,
    9.5,
    0.3,
    materials.darkGlass
  );

  // Side walls
  box(
    office,
    -8,
    4.8,
    14,
    0.25,
    9.5,
    17,
    glassWall
  );

  box(
    office,
    8,
    4.8,
    14,
    0.25,
    9.5,
    17,
    glassWall
  );

  // Ceiling
  box(
    office,
    0,
    9.5,
    14,
    16,
    0.2,
    17,
    materials.metal
  );

  // Glass frame
  for (let x = -8; x <= 8; x += 4) {
    cylinder(
      office,
      x,
      4.8,
      22.5,
      0.08,
      0.08,
      9.5,
      materials.metal
    );
  }

  // ------------------------------------
  // 9. PROFESSIONAL DESK
  // ------------------------------------

  const desk = new THREE.Group();

  desk.position.set(0, 0, 0);
  office.add(desk);

  // Desk top
  box(
    desk,
    0,
    2.8,
    14,
    13,
    0.35,
    5.2,
    materials.wood
  );

  // Metal desk legs
  for (const x of [-5.5, 5.5]) {
    for (const z of [12, 16]) {
      box(
        desk,
        x,
        1.35,
        z,
        0.22,
        2.7,
        0.22,
        materials.metal
      );
    }
  }

  // Desk front
  box(
    desk,
    0,
    1.8,
    16.35,
    8,
    1.5,
    0.35,
    materials.black
  );

  // ------------------------------------
  // 10. LAPTOP
  // ------------------------------------

  const laptop = new THREE.Group();

  laptop.position.set(-0.5, 3, 13.2);
  office.add(laptop);

  box(
    laptop,
    0,
    0.12,
    0,
    3.3,
    0.18,
    2.1,
    materials.metal
  );

  const screen = box(
    laptop,
    0,
    1.15,
    -0.85,
    3.3,
    2.1,
    0.12,
    materials.black
  );

  screen.rotation.x = -0.08;

  const screenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.7),
    new THREE.MeshBasicMaterial({
      color: 0x126cff
    })
  );

  screenGlow.position.set(0, 1.16, -0.775);
  screenGlow.rotation.x = -0.08;
  laptop.add(screenGlow);

  // ------------------------------------
  // 11. PHONE
  // ------------------------------------

  const phone = new THREE.Group();

  phone.position.set(4.1, 3.05, 13.5);
  office.add(phone);

  box(
    phone,
    0,
    0.55,
    0,
    0.85,
    1.5,
    0.12,
    materials.black
  );

  box(
    phone,
    0,
    0.55,
    0.07,
    0.72,
    1.3,
    0.02,
    materials.blue
  );

  // ------------------------------------
  // 12. FLOWER VASE
  // ------------------------------------

  const vase = new THREE.Group();

  vase.position.set(-5, 3, 13);
  office.add(vase);

  cylinder(
    vase,
    0,
    0.55,
    0,
    0.36,
    0.48,
    1.1,
    mat(0x9dc5d6, 0.15, 0.2)
  );

  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;

    const fx = Math.cos(angle) * 0.4;
    const fz = Math.sin(angle) * 0.4;

    makeLine(
      vase,
      [0, 1, 0],
      [fx, 2.7, fz],
      0.025,
      mat(0x357d48)
    );

    sphere(
      vase,
      fx,
      2.75,
      fz,
      0.22,
      mat(0xf4eee0)
    );
  }

  // ------------------------------------
  // 13. PROFESSIONAL OFFICE CHAIR
  // ------------------------------------

  const chair = new THREE.Group();

  chair.position.set(0, 0, 19);
  office.add(chair);

  box(
    chair,
    0,
    2,
    0,
    2.5,
    0.4,
    2.2,
    materials.black
  );

  box(
    chair,
    0,
    4,
    -0.8,
    2.5,
    3.7,
    0.45,
    materials.black
  );

  cylinder(
    chair,
    0,
    0.9,
    0,
    0.13,
    0.13,
    1.8,
    materials.metal
  );

  // ------------------------------------
  // 14. MODERN DESK LAMP
  // ------------------------------------

  const lamp = new THREE.Group();

  lamp.position.set(-4.4, 2.98, 14);
  office.add(lamp);

  // Base
  cylinder(
    lamp,
    0,
    0.16,
    0,
    0.95,
    0.95,
    0.25,
    materials.black
  );

  // Articulated arm
  makeLine(
    lamp,
    [0, 0.3, 0],
    [0.5, 3.7, 0],
    0.12,
    materials.metal
  );

  sphere(
    lamp,
    0.5,
    3.7,
    0,
    0.2,
    materials.gold
  );

  makeLine(
    lamp,
    [0.5, 3.7, 0],
    [2.3, 4.4, 0],
    0.11,
    materials.metal
  );

  // Lamp head
  const shade = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.1, 0),
      new THREE.Vector2(0.45, 0.1),
      new THREE.Vector2(0.85, 0.5),
      new THREE.Vector2(0.9, 0.75),
      new THREE.Vector2(0.75, 0.9)
    ], 32),
    materials.black
  );

  shade.position.set(2.3, 4.4, 0);
  shade.rotation.z = Math.PI;
  shade.castShadow = true;

  lamp.add(shade);

  // Warm bulb
  const bulb = sphere(
    lamp,
    2.3,
    3.65,
    0,
    0.25,
    materials.warm
  );

  // Lamp chain
  const chain = new THREE.Group();

  chain.position.set(2.3, 3.65, 0);
  lamp.add(chain);

  const chainBeads = [];

  for (let i = 0; i < 17; i++) {
    const bead = sphere(
      chain,
      0,
      -0.13 * i,
      0,
      0.065,
      materials.gold
    );

    chainBeads.push(bead);
  }

  const pullHandle = sphere(
    chain,
    0,
    -2.25,
    0,
    0.17,
    materials.gold
  );

  // Invisible 3D hit area
  const hitArea = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 12, 12),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );

  hitArea.position.copy(pullHandle.position);
  chain.add(hitArea);

  // ------------------------------------
  // 15. CHAIN INTERACTION
  // ------------------------------------

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let dragging = false;
  let pointerStartY = 0;
  let chainPull = 0;
  let lightOn = false;
  let panelOpen = false;

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();

    pointer.x =
      ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y =
      -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function activateLamp() {
    if (lightOn) return;

    lightOn = true;
    panelOpen = true;

    deskLight.intensity = 110;
    deskLight.distance = 25;

    materials.warm.emissiveIntensity = 4;

    stage.classList.add('lamp-on');

    panel.setAttribute('aria-hidden', 'false');

    if (pullHint) {
      pullHint.style.opacity = '0';
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (lightOn) return;

    updatePointer(event);
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObject(hitArea, false);

    if (!hits.length) return;

    dragging = true;
    pointerStartY = event.clientY;

    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObject(hitArea, false);

      canvas.style.cursor = hits.length ? 'grab' : 'default';
      return;
    }

    const delta = Math.max(
      0,
      Math.min(100, event.clientY - pointerStartY)
    );

    chainPull = delta / 75;

    // Stretch actual 3D chain
    chainBeads.forEach((bead, index) => {
      bead.position.y =
        -index * 0.13 - chainPull * (index / 16);
    });

    pullHandle.position.y =
      -2.25 - chainPull;

    hitArea.position.copy(pullHandle.position);

    if (delta > 65) {
      activateLamp();
      dragging = false;
    }
  });

  function releaseChain() {
    dragging = false;

    if (!lightOn) {
      chainPull = 0;

      chainBeads.forEach((bead, index) => {
        bead.position.y = -index * 0.13;
      });

      pullHandle.position.y = -2.25;
      hitArea.position.copy(pullHandle.position);
    }
  }

  canvas.addEventListener('pointerup', releaseChain);
  canvas.addEventListener('pointercancel', releaseChain);
  canvas.addEventListener('lostpointercapture', releaseChain);

  // ------------------------------------
  // 16. CLOSE AUTH WINDOW
  // ------------------------------------

  function closeAuthWindow() {
    if (!panelOpen) return;

    panelOpen = false;
    lightOn = false;

    deskLight.intensity = 0;
    materials.warm.emissiveIntensity = 2.2;

    stage.classList.remove('lamp-on');

    panel.setAttribute('aria-hidden', 'true');

    if (pullHint) {
      pullHint.style.opacity = '';
    }

    chainPull = 0;

    chainBeads.forEach((bead, index) => {
      bead.position.y = -index * 0.13;
    });

    pullHandle.position.y = -2.25;
    hitArea.position.copy(pullHandle.position);
  }

  closeButton?.addEventListener('click', closeAuthWindow);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAuthWindow();
    }
  });

  // ------------------------------------
  // 17. CINEMATIC CAMERA
  // ------------------------------------

  const cameraPoints = [
    {
      time: 0,
      position: new THREE.Vector3(0, 21, 125),
      target: new THREE.Vector3(0, 30, 0)
    },
    {
      time: 4,
      position: new THREE.Vector3(0, 42, 49),
      target: new THREE.Vector3(0, 39, 0)
    },
    {
      time: 8,
      position: new THREE.Vector3(0, 39, 28),
      target: new THREE.Vector3(0, 37, 12)
    }
  ];

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function updateCamera(time) {
    const first = cameraPoints[0];
    const middle = cameraPoints[1];
    const last = cameraPoints[2];

    if (time < 4) {
      const t = smooth(time / 4);

      camera.position.lerpVectors(
        first.position,
        middle.position,
        t
      );

      camera.lookAt(
        new THREE.Vector3().lerpVectors(
          first.target,
          middle.target,
          t
        )
      );

    } else if (time < 8) {
      const t = smooth((time - 4) / 4);

      camera.position.lerpVectors(
        middle.position,
        last.position,
        t
      );

      camera.lookAt(
        new THREE.Vector3().lerpVectors(
          middle.target,
          last.target,
          t
        )
      );

    } else {
      camera.position.copy(last.position);
      camera.lookAt(last.target);
    }
  }

  // ------------------------------------
  // 18. RESPONSIVE RESIZE
  // ------------------------------------

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    camera.aspect = width / height;

    camera.fov = width < 650 ? 58 : 48;

    camera.updateProjectionMatrix();

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.setSize(width, height);
  }

  window.addEventListener('resize', resize);

  // ------------------------------------
  // 19. ANIMATION LOOP
  // ------------------------------------

  const clock = new THREE.Clock();

  let elapsed = 0;

  function animate() {
    const delta = Math.min(clock.getDelta(), 0.05);

    elapsed += delta;

    updateCamera(Math.min(elapsed, 8));

    // Subtle animated city lighting
    cityGlow.intensity =
      110 + Math.sin(elapsed * 0.7) * 8;

    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);

  // Initial state
  updateCamera(0);

  console.info(
    'AM Digital Studio 3D environment initialized.'
  );

})();
