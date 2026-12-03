// Vowel Burglar — mouse and keyboard, in one place. Clicks land on
// [data-action], [data-slot] and [data-vowel] elements; keys type vowels
// straight into the selected slot. Nothing here knows the rules — it only
// turns gestures into calls on the `actions` the main module provides.
import { VOWELS } from './config.js';

export function bindInput(actions) {
  const app = document.getElementById('app');
  app.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action], [data-slot], [data-vowel]');
    if (!target) return;
    if (target.dataset.action === 'play') actions.onPlay();
    else if (target.dataset.action === 'hint') actions.onHint();
    else if (target.dataset.action === 'next') actions.onNext();
    else if (target.dataset.action === 'again') actions.onAgain();
    else if (target.dataset.action === 'mute') actions.onMute();
    else if (target.dataset.slot !== undefined) actions.onSlot(Number(target.dataset.slot));
    else if (target.dataset.vowel !== undefined) actions.onVowel(target.dataset.vowel);
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toUpperCase();
    if (key === 'M') {
      actions.onMute();
      return;
    }
    if (key === 'ENTER') {
      actions.onConfirm();
      return;
    }
    if (key === 'H') {
      actions.onHint();
      return;
    }
    if (VOWELS.includes(key)) actions.onVowel(key);
  });
}
