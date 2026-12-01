(() => {
  const stage = document.querySelector("[data-auth-stage]");
  const panel = document.querySelector("[data-auth-panel]");
  const pull = document.querySelector("[data-lamp-pull]");
  const close = document.querySelector("[data-close-panel]");
  const instruction = document.querySelector("[data-pull-instruction]");

  if (!stage || !panel || !pull) return;

  let startY = 0;
  let activePointer = null;
  let opened = false;

  const openPanel = () => {
    if (opened) return;

    opened = true;

    stage.classList.add("is-lit", "is-open");
    panel.setAttribute("aria-hidden", "false");
    pull.setAttribute("aria-expanded", "true");

    window.setTimeout(() => {
      const firstInput = panel.querySelector("input");

      if (
        firstInput &&
        window.matchMedia("(min-width: 651px)").matches
      ) {
        firstInput.focus({ preventScroll: true });
      }
    }, 650);
  };

  const closePanel = () => {
    stage.classList.remove("is-open");

    panel.setAttribute("aria-hidden", "true");
    pull.setAttribute("aria-expanded", "false");

    opened = false;

    window.setTimeout(() => {
      stage.classList.remove("is-lit");
    }, 450);

    pull.focus({ preventScroll: true });
  };

  pull.setAttribute("aria-expanded", "false");

  // START DRAG
  pull.addEventListener("pointerdown", (event) => {
    if (opened) return;

    activePointer = event.pointerId;
    startY = event.clientY;

    pull.setPointerCapture(event.pointerId);

    event.preventDefault();
  });

  // DRAG DOWN
  pull.addEventListener("pointermove", (event) => {
    if (activePointer !== event.pointerId || opened) return;

    const delta = Math.max(
      0,
      Math.min(105, event.clientY - startY)
    );

    pull.style.top = `calc(
      ${window.innerWidth <= 650 ? "55.5%" : "56.2%"}
      + ${delta}px
    )`;

    if (instruction) {
      instruction.style.transform =
        `translate(-50%, calc(-50% + ${Math.min(delta * .35, 25)}px))`;
    }

    // TURN ON THE LIGHT
    if (delta >= 58) {
      openPanel();
    }
  });

  // RESET CORD POSITION
  const resetPull = () => {
    activePointer = null;

    if (!opened) {
      pull.style.top = "";

      if (instruction) {
        instruction.style.transform = "";
      }
    }
  };

  pull.addEventListener("pointerup", resetPull);
  pull.addEventListener("pointercancel", resetPull);
  pull.addEventListener("lostpointercapture", resetPull);

  // CLICK ACCESSIBILITY
  pull.addEventListener("click", () => {
    if (!opened) openPanel();
  });

  // KEYBOARD ACCESSIBILITY
  pull.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPanel();
    }
  });

  // CLOSE BUTTON
  close?.addEventListener("click", closePanel);

  // ESCAPE KEY
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && opened) {
      closePanel();
    }
  });

})();
