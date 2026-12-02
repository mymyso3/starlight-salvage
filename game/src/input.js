// Starlight Salvage — keyboard + mouse input. One job: turn raw events into a
// small state object the game loop reads (left/right, fire, pause, mute, restart,
// pointer position, clicks). No game logic lives here.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false, right: false,
    pointerX: null, pointerActive: false,
    clicked: null, // {x, y} in canvas CSS pixels, consumed by the loop
    pressed: new Set(), // keys pressed since last consume (edge-triggered)
  };

  function keyName(e) { return e.key.toLowerCase(); }
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    if (!e.repeat) state.pressed.add(k);
    keys.add(k);
    state.left = keys.has('arrowleft') || keys.has('a');
    state.right = keys.has('arrowright') || keys.has('d');
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
    state.left = keys.has('arrowleft') || keys.has('a');
    state.right = keys.has('arrowright') || keys.has('d');
  });
  window.addEventListener('blur', () => { keys.clear(); state.left = false; state.right = false; });

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = pointerPos(e);
    state.pointerX = p.x; state.pointerActive = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pointerPos(e);
    state.pointerX = p.x; state.pointerActive = true;
    state.clicked = p;
  });
  // Touch: drag steers, tap fires.
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const p = pointerPos(e.touches[0]);
    state.pointerX = p.x; state.pointerActive = true;
  }, { passive: false });
  canvas.addEventListener('touchstart', (e) => {
    const p = pointerPos(e.touches[0]);
    state.pointerX = p.x; state.pointerActive = true; state.clicked = p;
  }, { passive: true });

  return {
    state,
    consumeClick() { const c = state.clicked; state.clicked = null; return c; },
    consumePressed(key) {
      if (state.pressed.has(key)) { state.pressed.delete(key); return true; }
      return false;
    },
    clearPressed() { state.pressed.clear(); },
  };
}
