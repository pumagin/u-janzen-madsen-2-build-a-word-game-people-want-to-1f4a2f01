// Vowel Burglar — the whole game state in one place: the five cases, the
// clock, the score, the strikes and the combo. No rendering here, no DOM:
// render.js reads this and draws it.
import {
  CASES_PER_GAME,
  CLEAN_CASE_MULTIPLIER,
  GAME_SECONDS,
  HINT_COST,
  POINTS_PER_STRIKE,
  POINTS_PER_VOWEL,
  POINTS_PER_WORD,
  STRIKES_PER_CASE,
  TIME_BONUS_PER_SECOND,
} from './config.js';
import { dealCases } from './words.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SOLVED = 'solved';
export const SCREEN_OVER = 'over';

export function newGame(seed) {
  const rand = mulberry32(seed);
  return {
    seed,
    screen: SCREEN_TITLE,
    cases: dealCases(CASES_PER_GAME, rand),
    caseIndex: 0,
    score: 0,
    secondsLeft: GAME_SECONDS,
    selectedSlot: null,
    message: '',
    messageKind: '',
    cleanStreak: 0,
    solvedCount: 0,
    escapedCount: 0,
    totalStrikes: 0,
    totalHints: 0,
    totalVowelsPlaced: 0,
    timeBonus: 0,
    lastCasePoints: 0,
    lastCaseClean: false,
    best: 0,
    startedAt: null,
    lastTickSecond: null,
  };
}

export function currentCase(game) {
  return game.cases[game.caseIndex];
}

export function caseSolved(gameCase) {
  return gameCase.slots.every((slot) => slot.filled !== null);
}

function applyStrike(game, gameCase) {
  gameCase.strikes += 1;
  game.totalStrikes += 1;
  game.score = Math.max(0, game.score + POINTS_PER_STRIKE);
  game.cleanStreak = 0;
  if (gameCase.strikes >= STRIKES_PER_CASE) {
    gameCase.escaped = true;
    game.escapedCount += 1;
    return 'escaped';
  }
  return 'strike';
}

// Fill the selected blank with `vowel`. Returns what happened, so the
// caller can play the matching sound and message.
export function placeVowel(game, slotIndex, vowel) {
  const gameCase = currentCase(game);
  if (game.screen !== SCREEN_PLAY || gameCase.solved || gameCase.escaped) return 'ignored';
  const slot = gameCase.slots[slotIndex];
  if (!slot || !slot.isVowel || slot.filled !== null) return 'ignored';
  if (gameCase.rack[vowel] <= 0) return 'ignored';
  gameCase.rack[vowel] -= 1;
  if (slot.letter === vowel) {
    slot.filled = vowel;
    slot.locked = true;
    game.totalVowelsPlaced += 1;
    game.score += POINTS_PER_VOWEL;
    if (caseSolved(gameCase)) return finishCase(game, gameCase, true);
    return 'correct';
  }
  slot.filled = vowel;
  slot.wrong = true;
  const outcome = applyStrike(game, gameCase);
  return outcome === 'escaped' ? 'escaped' : 'wrong';
}

// A wrong tile clears itself after the shake: the vowel goes back on the rack.
export function clearWrongTile(game) {
  const gameCase = currentCase(game);
  for (const slot of gameCase.slots) {
    if (slot.wrong) {
      gameCase.rack[slot.filled] += 1;
      slot.filled = null;
      slot.wrong = false;
    }
  }
}

// Reveal one blank vowel for a price. Returns the slot filled, or null.
export function useHint(game) {
  const gameCase = currentCase(game);
  if (game.screen !== SCREEN_PLAY || gameCase.solved || gameCase.escaped) return null;
  if (game.score < HINT_COST) return null;
  const open = gameCase.slots.findIndex((slot) => slot.isVowel && slot.filled === null);
  if (open === -1) return null;
  const slot = gameCase.slots[open];
  gameCase.rack[slot.letter] -= 1;
  slot.filled = slot.letter;
  slot.locked = true;
  slot.hinted = true;
  gameCase.hintsUsed += 1;
  game.totalHints += 1;
  game.score -= HINT_COST;
  game.cleanStreak = 0;
  game.totalVowelsPlaced += 1;
  if (caseSolved(gameCase)) finishCase(game, gameCase, true);
  return open;
}

function finishCase(game, gameCase, solved) {
  gameCase.solved = solved;
  game.solvedCount += 1;
  let wordPoints = POINTS_PER_WORD;
  if (gameCase.strikes === 0 && gameCase.hintsUsed === 0) {
    wordPoints *= CLEAN_CASE_MULTIPLIER;
    game.cleanStreak += 1;
  }
  game.score += wordPoints;
  game.lastCasePoints = wordPoints;
  game.lastCaseClean = gameCase.strikes === 0 && gameCase.hintsUsed === 0;
  game.screen = SCREEN_SOLVED;
  return 'solved';
}

// Move on after a solved or escaped case. Returns false when the game ends.
export function nextCase(game) {
  if (game.caseIndex + 1 >= game.cases.length) {
    game.screen = SCREEN_OVER;
    game.timeBonus = game.secondsLeft * TIME_BONUS_PER_SECOND;
    game.score += game.timeBonus;
    return false;
  }
  game.caseIndex += 1;
  game.selectedSlot = null;
  game.screen = SCREEN_PLAY;
  return true;
}

export function timeOut(game) {
  game.secondsLeft = 0;
  game.screen = SCREEN_OVER;
  game.timeBonus = 0;
}
