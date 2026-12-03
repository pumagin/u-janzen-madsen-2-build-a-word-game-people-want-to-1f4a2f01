// Vowel Burglar — bootstrap: reads the URL (?seed= and ?shot=), owns the
// clock, turns player actions into state changes, and re-renders after
// every one. The game logic lives in state.js; this file only drives it.
import { SHOT_SEED } from './config.js';
import { bindInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SOLVED, SCREEN_TITLE, clearWrongTile, currentCase, newGame, nextCase, placeVowel, timeOut, useHint } from './state.js';
import { isMuted, playClick, playCorrect, playEscaped, playHint, playSolved, playTick, playWin, playWrong, toggleMuted, unlockAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? SHOT_SEED) || SHOT_SEED;
const shotName = params.get('shot');
const isShot = shotName !== null;

let game = newGame(seed);
game.best = Number(window.localStorage.getItem('vowel-burglar-best') ?? 0) || 0;

let wrongTimer = null;
let clockTimer = null;

function saveBest() {
  if (game.score > game.best) {
    game.best = game.score;
    window.localStorage.setItem('vowel-burglar-best', String(game.best));
  }
}

function draw() {
  render(game, { muted: isMuted() });
}

function stopClock() {
  if (clockTimer !== null) {
    window.clearInterval(clockTimer);
    clockTimer = null;
  }
}

function startClock() {
  stopClock();
  game.lastTickSecond = game.secondsLeft;
  clockTimer = window.setInterval(() => {
    if (game.screen !== SCREEN_PLAY) return;
    game.secondsLeft -= 1;
    if (game.secondsLeft <= 10 && game.secondsLeft > 0) playTick();
    if (game.secondsLeft <= 0) {
      stopClock();
      timeOut(game);
      saveBest();
      playEscaped();
      game.message = '';
      draw();
      return;
    }
    draw();
  }, 1000);
}

function clearWrongSoon() {
  if (isShot) return;
  if (wrongTimer !== null) window.clearTimeout(wrongTimer);
  wrongTimer = window.setTimeout(() => {
    clearWrongTile(game);
    draw();
  }, 900);
}

const actions = {
  onPlay() {
    unlockAudio();
    playClick();
    game.screen = SCREEN_PLAY;
    game.message = 'Case 1: put the vowels back. Click a blank, then a vowel tile.';
    game.messageKind = '';
    startClock();
    draw();
  },
  onSlot(index) {
    if (game.screen !== SCREEN_PLAY) return;
    unlockAudio();
    const gameCase = currentCase(game);
    const slot = gameCase.slots[index];
    if (!slot || !slot.isVowel || slot.filled !== null) return;
    game.selectedSlot = index;
    playClick();
    draw();
  },
  onVowel(vowel) {
    if (game.screen !== SCREEN_PLAY) return;
    unlockAudio();
    const gameCase = currentCase(game);
    if (gameCase.solved || gameCase.escaped) return;
    if (game.selectedSlot === null) {
      const first = gameCase.slots.findIndex((slot) => slot.isVowel && slot.filled === null);
      if (first === -1) return;
      game.selectedSlot = first;
    }
    const outcome = placeVowel(game, game.selectedSlot, vowel);
    if (outcome === 'ignored') return;
    game.selectedSlot = null;
    if (outcome === 'correct') {
      playCorrect();
      game.message = 'Right vowel — +10.';
      game.messageKind = 'good';
    } else if (outcome === 'wrong') {
      playWrong();
      game.message = 'Wrong vowel — a strike! The burglar laughs.';
      game.messageKind = 'bad';
      clearWrongSoon();
    } else if (outcome === 'solved') {
      playSolved();
      game.message = game.lastCaseClean
        ? 'CASE CRACKED — clean case, word points doubled!'
        : 'CASE CRACKED — the vowels are home.';
      game.messageKind = 'good';
      stopClock();
    } else if (outcome === 'escaped') {
      playEscaped();
      game.message = `Three strikes — the burglar escaped with “${gameCase.word}”.`;
      game.messageKind = 'bad';
      stopClock();
      clearWrongSoon();
    }
    draw();
  },
  onHint() {
    if (game.screen !== SCREEN_PLAY) return;
    unlockAudio();
    const filled = useHint(game);
    if (filled === null) {
      game.message = 'No hint available — not enough points or no blank left.';
      game.messageKind = 'bad';
      draw();
      return;
    }
    playHint();
    game.message = 'Hint: one vowel revealed. It cost you — but the word is closer.';
    game.messageKind = '';
    if (game.screen === SCREEN_SOLVED) {
      playSolved();
      stopClock();
    }
    draw();
  },
  onNext() {
    unlockAudio();
    playClick();
    const more = nextCase(game);
    if (more) {
      game.message = `Case ${game.caseIndex + 1}: put the vowels back.`;
      game.messageKind = '';
      startClock();
    } else {
      saveBest();
      playWin();
      game.message = '';
    }
    draw();
  },
  onAgain() {
    unlockAudio();
    playClick();
    const best = game.best;
    game = newGame(seed + 1);
    game.best = best;
    game.screen = SCREEN_TITLE;
    stopClock();
    draw();
  },
  onConfirm() {
    if (game.screen === SCREEN_SOLVED) actions.onNext();
    else if (game.screen === SCREEN_OVER) actions.onAgain();
    else if (game.screen === SCREEN_TITLE) actions.onPlay();
  },
  onMute() {
    const muted = toggleMuted();
    game.message = muted ? 'Sound off.' : 'Sound on.';
    game.messageKind = '';
    draw();
  },
};

if (isShot) {
  stageShot(shotName, game);
  if (game.screen === SCREEN_OVER) saveBest();
  draw();
} else {
  draw();
}

bindInput(actions);
