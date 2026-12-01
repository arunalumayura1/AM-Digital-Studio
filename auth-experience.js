(() => {
  const stage = document.querySelector('[data-auth-stage]');
  const pull = document.querySelector('[data-lamp-pull]');
  const panel = document.querySelector('[data-auth-panel]');
  const instruction = document.querySelector('[data-pull-instruction]');
  const close = document.querySelector('[data-close-panel]');
  const status = document.querySelector('[data-camera-status]');

  if (!stage || !pull || !panel) return;

  let opened = false;
  let pointerId = null;
  let startY = 0;
  let dragging = false;

  // CINEMATIC CAMERA SEQUENCE
  window.setTimeout(() => {
    stage.classList.add('camera-approach');

    if (status) {
      status.textContent = 'APPROACHING AM DIGITAL STUDIO';
    }
  }, 500);

  window.setTimeout(() => {
    stage.classList.add('camera-room');

    if (status) {
      status.textContent = 'ENTERING THE PRIVATE WORKSPACE';
    }
  }, 4000);

  // OPEN WINDOW + TURN ON LIGHT
  function openWindow() {
    if (opened) return;

    opened = true;

    stage.classList.add('lamp-on');

    panel.setAttribute('aria-hidden', 'false');
    pull.setAttribute('aria-expanded', 'true');

    if (instruction) {
      instruction.style.opacity = '0';
    }

    window.setTimeout(() => {
      const firstInput = panel.querySelector('input');

      if (
        firstInput &&
        window.matchMedia('(min-width:651px)').matches
      ) {
        firstInput.focus({ preventScroll: true });
      }
    }, 700);
  }

  // CLOSE WINDOW + TURN OFF LIGHT
  function closeWindow() {
    if (!opened) return;

    stage.classList.remove('lamp-on');

    panel.setAttribute('aria-hidden', 'true');
    pull.setAttribute('aria-expanded', 'false');

    opened = false;

    if (instruction) {
      instruction.style.opacity = '';
    }

    pull.focus({ preventScroll: true });
  }

  pull.setAttribute('aria-expanded', 'false');

  // START DRAGGING THE INVISIBLE LAMP SWITCH
  pull.addEventListener('pointerdown', (event) => {
    if (opened) return;

    pointerId = event.pointerId;
    startY = event.clientY;
    dragging = true;

    pull.setPointerCapture(event.pointerId);

    event.preventDefault();
  });

  // PULL DOWN
  pull.addEventListener('pointermove', (event) => {
    if (!dragging || pointerId !== event.pointerId || opened) {
      return;
    }

    const distance = Math.max(
      0,
      Math.min(100, event.clientY - startY)
    );

    // Visual feedback without displaying a chain
    pull.style.setProperty('--pull-distance', `${distance}px`);

    if (instruction) {
      instruction.style.transform =
        `translate(-50%, calc(-50% + ${Math.min(distance * 0.2, 15)}px))`;

      instruction.style.opacity =
        String(Math.max(0.2, 1 - distance / 80));
    }

    // SWITCH ON
    if (distance >= 55) {
      openWindow();
    }
  });

  // RELEASE
  function release() {
    dragging = false;
    pointerId = null;

    pull.style.removeProperty('--pull-distance');

    if (!opened && instruction) {
      instruction.style.opacity = '';
      instruction.style.transform = '';
    }
  }

  pull.addEventListener('pointerup', release);
  pull.addEventListener('pointercancel', release);
  pull.addEventListener('lostpointercapture', release);

  // CLICK ALSO ACTIVATES THE LAMP
  pull.addEventListener('click', () => {
    if (!opened) {
      openWindow();
    }
  });

  // KEYBOARD SUPPORT
  pull.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openWindow();
    }
  });

  // CLOSE BUTTON
  if (close) {
    close.addEventListener('click', closeWindow);
  }

  // ESCAPE
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && opened) {
      closeWindow();
    }
  });

})();
