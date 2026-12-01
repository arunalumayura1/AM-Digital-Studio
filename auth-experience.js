
import * as THREE from
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

(() => {
  const canvas = document.getElementById('am3d-canvas');
  const stage = document.querySelector('[data-auth-stage]');
  const panel = document.querySelector('[data-auth-panel]');
  const trigger = document.querySelector('.nova-trigger');
  const pullHint = document.querySelector('[data-pull-instruction]');
  const closeButton = document.querySelector('[data-close-panel]');
  const status = document.querySelector('[data-camera-status]');

  if (!canvas || !stage || !panel || !trigger) return;

  // ------------------------------------
  // 1. THREE.JS CORE
  // ------------------------------------

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050d19);
  scene.fog = new THREE.FogExp2(0x050d19, 0.035);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  camera.position.set(0, 0, 9);
  camera.lookAt(0, 0, 0);

  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    console.error('AM 3D renderer could not initialize:', error);
    if (status) status.textContent = '3D EXPERIENCE UNAVAILABLE';
    return;
  }

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  // ------------------------------------
  // 2. LIGHTING
  // ------------------------------------

  scene.add(
    new THREE.AmbientLight(0x8bbdff, 1.2)
  );

  const keyLight = new THREE.PointLight(
    0x168bff,
    45,
    18
  );

  keyLight.position.set(-3, 3, 5);
  scene.add(keyLight);

  const cyanLight = new THREE.PointLight(
    0x00cfff,
    35,
    15
  );

  cyanLight.position.set(3, -2, 3);
  scene.add(cyanLight);

  const backLight = new THREE.PointLight(
    0x315bff,
    55,
    20
  );

  backLight.position.set(0, 2, -4);
  scene.add(backLight);

  // ------------------------------------
  // 3. NOVA ORB GROUP
  // ------------------------------------

  const nova = new THREE.Group();
  scene.add(nova);

  const orbGeometry = new THREE.IcosahedronGeometry(1.35, 5);

  const orbMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x087bdb,
    metalness: 0.55,
    roughness: 0.19,
    transmission: 0.08,
    thickness: 1.2,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    emissive: 0x063e8b,
    emissiveIntensity: 0.65
  });

  const orb = new THREE.Mesh(
    orbGeometry,
    orbMaterial
  );

  nova.add(orb);

  // Inner luminous core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 48, 48),
    new THREE.MeshBasicMaterial({
      color: 0x087bff,
      transparent: true,
      opacity: 0.12
    })
  );

  nova.add(core);

  // ------------------------------------
  // 4. ORB ENERGY WIREFRAME
  // ------------------------------------

  const wireframe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.43, 2),
    new THREE.MeshBasicMaterial({
      color: 0x58caff,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    })
  );

  nova.add(wireframe);

  // ------------------------------------
  // 5. ORBITAL ENERGY RINGS
  // ------------------------------------

  const rings = [];

  const ringSettings = [
    {
      radius: 1.95,
      tube: 0.018,
      color: 0x21aaff,
      rotation: [0.65, 0.15, 0.2],
      speed: 0.22
    },
    {
      radius: 2.18,
      tube: 0.012,
      color: 0x00d9ff,
      rotation: [1.1, 0.4, -0.45],
      speed: -0.16
    },
    {
      radius: 2.42,
      tube: 0.009,
      color: 0x3985ff,
      rotation: [0.2, 1.0, 0.7],
      speed: 0.11
    }
  ];

  ringSettings.forEach((settings) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(
        settings.radius,
        settings.tube,
        12,
        220
      ),
      new THREE.MeshBasicMaterial({
        color: settings.color,
        transparent: true,
        opacity: 0.85
      })
    );

    ring.rotation.set(...settings.rotation);
    ring.userData.speed = settings.speed;

    nova.add(ring);
    rings.push(ring);
  });

  // ------------------------------------
  // 6. ORBITING ENERGY POINTS
  // ------------------------------------

  const orbitPoints = new THREE.Group();
  nova.add(orbitPoints);

  const pointMaterial = new THREE.MeshBasicMaterial({
    color: 0x9ceaff
  });

  for (let i = 0; i < 12; i++) {
    const point = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 12, 12),
      pointMaterial
    );

    point.userData.angle =
      (i / 12) * Math.PI * 2;

    point.userData.radius =
      1.95 + (i % 3) * 0.16;

    point.userData.speed =
      0.25 + (i % 4) * 0.06;

    orbitPoints.add(point);
  }

  // ------------------------------------
  // 7. BACKGROUND PARTICLES
  // ------------------------------------

  const particleCount = 900;
  const particlePositions = new Float32Array(
    particleCount * 3
  );

  const particleSizes = new Float32Array(
    particleCount
  );

  for (let i = 0; i < particleCount; i++) {
    const index = i * 3;

    particlePositions[index] =
      (Math.random() - 0.5) * 24;

    particlePositions[index + 1] =
      (Math.random() - 0.5) * 15;

    particlePositions[index + 2] =
      -2 - Math.random() * 18;

    particleSizes[i] =
      0.025 + Math.random() * 0.035;
  }

  const particleGeometry = new THREE.BufferGeometry();

  particleGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(particlePositions, 3)
  );

  particleGeometry.setAttribute(
    'size',
    new THREE.BufferAttribute(particleSizes, 1)
  );

  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: 0x8bcfff,
      size: 0.045,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true
    })
  );

  scene.add(particles);

  // ------------------------------------
  // 8. SOFT ORB GLOW
  // ------------------------------------

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 48, 48),
    new THREE.MeshBasicMaterial({
      color: 0x087bff,
      transparent: true,
      opacity: 0.055,
      side: THREE.BackSide,
      depthWrite: false
    })
  );

  nova.add(glow);

  // ------------------------------------
  // 9. POINTER PARALLAX
  // ------------------------------------

  const pointer = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0
  };

  window.addEventListener('pointermove', (event) => {
    pointer.targetX =
      (event.clientX / window.innerWidth - 0.5) * 2;

    pointer.targetY =
      (event.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // ------------------------------------
  // 10. OPEN AUTH WINDOW
  // ------------------------------------

  let panelOpen = false;

  function openAuthWindow() {
    if (panelOpen) return;

    panelOpen = true;

    stage.classList.add('lamp-on');

    panel.setAttribute('aria-hidden', 'false');

    if (pullHint) {
      pullHint.style.opacity = '0';
    }

    if (status) {
      status.textContent = 'WORKSPACE ACCESS READY';
    }

    window.setTimeout(() => {
      const firstInput = panel.querySelector(
        'input:not([type="hidden"])'
      );

      firstInput?.focus({ preventScroll: true });
    }, 450);
  }

  trigger.addEventListener(
    'click',
    openAuthWindow
  );

  // ------------------------------------
  // 11. CLOSE AUTH WINDOW
  // ------------------------------------

  function closeAuthWindow() {
    if (!panelOpen) return;

    panelOpen = false;

    stage.classList.remove('lamp-on');

    panel.setAttribute('aria-hidden', 'true');

    if (pullHint) {
      pullHint.style.opacity = '';
    }

    if (status) {
      status.textContent = 'NOVA EXPERIENCE';
    }

    trigger.focus({ preventScroll: true });
  }

  closeButton?.addEventListener(
    'click',
    closeAuthWindow
  );

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAuthWindow();
    }
  });

  // ------------------------------------
  // 12. RESPONSIVE RESIZE
  // ------------------------------------

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    camera.aspect = width / height;

    if (width < 650) {
      camera.position.z = 10.5;
      nova.scale.setScalar(0.78);
    } else {
      camera.position.z = 9;
      nova.scale.setScalar(1);
    }

    camera.updateProjectionMatrix();

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.setSize(width, height);
  }

  window.addEventListener('resize', resize);
  resize();

  // ------------------------------------
  // 13. ANIMATION LOOP
  // ------------------------------------

  const clock = new THREE.Clock();

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  function animate() {
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (!reducedMotion) {
      // Orb floating movement
      nova.position.y =
        Math.sin(elapsed * 0.7) * 0.09;

      // Orb rotation
      orb.rotation.y += delta * 0.12;
      orb.rotation.x += delta * 0.045;

      core.rotation.y -= delta * 0.08;

      wireframe.rotation.y -= delta * 0.07;
      wireframe.rotation.x += delta * 0.035;

      // Orbital rings
      rings.forEach((ring) => {
        ring.rotation.z +=
          delta * ring.userData.speed;
      });

      // Orbiting points
      orbitPoints.children.forEach((point) => {
        const angle =
          point.userData.angle +
          elapsed * point.userData.speed;

        const radius = point.userData.radius;

        point.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle * 1.3) * 0.25,
          Math.sin(angle) * radius
        );
      });

      // Particle movement
      particles.rotation.y = elapsed * 0.008;
      particles.rotation.x =
        Math.sin(elapsed * 0.1) * 0.025;

      // Pointer smoothing
      pointer.x +=
        (pointer.targetX - pointer.x) * 0.025;

      pointer.y +=
        (pointer.targetY - pointer.y) * 0.025;

      nova.rotation.y = pointer.x * 0.12;
      nova.rotation.x = -pointer.y * 0.08;

      // Gentle light pulse
      keyLight.intensity =
        42 + Math.sin(elapsed * 1.2) * 5;

      cyanLight.intensity =
        32 + Math.sin(elapsed * 0.9 + 1) * 5;

      glow.material.opacity =
        0.045 + (Math.sin(elapsed * 1.1) + 1) * 0.012;
    }

    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);

  console.info(
    'AM Digital Studio Nova 3D experience initialized.'
  );
})();
