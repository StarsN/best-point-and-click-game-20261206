// TIDEBOUND — input: mouse and keyboard, translated into game coordinates. One job: tell
// the loop what the player did (clicks, keys), and keep the cursor honest about what a click
// will answer with.
import { VIEW_H, VIEW_W } from './config.js';

export const KEY_JOURNAL = 'j';
export const KEY_MUTE = 'm';

export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  let mouse = { x: -1, y: -1, inside: false };

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('click', (event) => {
    const p = toGame(event);
    clicks.push({ x: p.x, y: p.y, button: 0 });
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    const p = toGame(event);
    clicks.push({ x: p.x, y: p.y, button: 2 });
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.push(event.key.toLowerCase());
  });

  return {
    mouse() {
      return mouse;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeKeys() {
      return keys.splice(0, keys.length);
    },
    /** The cursor says what a click will answer with: pointer over something usable. */
    setCursor(hover) {
      canvas.style.cursor = hover ? 'pointer' : 'default';
    },
  };
}
