// Keyboard and mouse input. A press queue keeps quick taps (Enter, number
// keys) from being lost between animation frames.

export function makeInput(canvas, toWorld) {
  const held = new Set();
  const pressedQueue = [];
  const state = { held, mouseX: 0, mouseY: 0, mouseDown: false, clicked: null };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) {
      held.add(KEYMAP[e.code]);
      e.preventDefault();
    }
    if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    if (!e.repeat) pressedQueue.push(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) held.delete(KEYMAP[e.code]);
  });
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (e) => {
    const p = toWorld(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    state.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('pointerup', () => { state.mouseDown = false; });

  state.consumeKey = (code) => {
    const at = pressedQueue.indexOf(code);
    if (at < 0) return false;
    pressedQueue.splice(at, 1);
    return true;
  };
  state.consumeAnyKey = () => pressedQueue.shift() || null;
  state.takeClick = () => {
    const c = state.clicked;
    state.clicked = null;
    return c;
  };
  return state;
}
