// Vowel Burglar — the screenshot scenes behind ?shot=start|play|solved|end.
// Each scene plays the real rules forward from a fresh game with the seed
// from the URL, so every frame is what a short game really looks like and
// the same seed always gives the same frame. No fake states: the play scene
// fills real vowels (one of them wrong, to show the feedback), the solved
// scene cracks a real case, and the end scene plays all five cases through.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SOLVED, SCREEN_TITLE, caseSolved, currentCase, nextCase, placeVowel } from './state.js';
import { makeCase } from './words.js';

function firstOpenSlot(game) {
  const gameCase = currentCase(game);
  return gameCase.slots.findIndex((slot) => slot.isVowel && slot.filled === null);
}

function fillCorrectly(game, count) {
  let filled = 0;
  while (filled < count) {
    const index = firstOpenSlot(game);
    if (index === -1) return;
    const letter = currentCase(game).slots[index].letter;
    const outcome = placeVowel(game, index, letter);
    if (outcome === 'ignored') return;
    filled += 1;
  }
}

// One deliberate mistake on a slot where a different stolen vowel is
// available: the rack only holds stolen vowels, so a wrong placement needs
// a word with at least two distinct vowels. Returns true when placed.
function makeOneMistake(game) {
  const gameCase = currentCase(game);
  for (let index = 0; index < gameCase.slots.length; index += 1) {
    const slot = gameCase.slots[index];
    if (!slot.isVowel || slot.filled !== null) continue;
    const wrong = ['A', 'E', 'I', 'O', 'U'].find((vowel) => vowel !== slot.letter && gameCase.rack[vowel] > 0);
    if (!wrong) continue;
    return placeVowel(game, index, wrong) === 'wrong';
  }
  return false;
}

// A case rich enough for the play scene: at least three vowel slots and
// two distinct vowels, so a wrong placement and a right one can coexist.
function richCase(game) {
  const rich = game.cases.find((gameCase) => {
    const vowels = gameCase.slots.filter((slot) => slot.isVowel);
    const distinct = new Set(vowels.map((slot) => slot.letter));
    return vowels.length >= 3 && distinct.size >= 2;
  });
  return rich ?? makeCase({ word: 'ELEPHANT', category: 'ANIMAL' });
}

/**
 * Set `game` to the named scene and return the screen to show. Any name
 * other than play/solved/end is the title scene.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    // Play the richest dealt case first, so the frame can show a green
    // vowel, a red wrong one and open blanks all at once.
    game.cases[0] = richCase(game);
    game.caseIndex = 0;
    game.screen = SCREEN_PLAY;
    makeOneMistake(game);
    fillCorrectly(game, 1);
    game.message = 'Wrong vowel — a strike! The burglar laughs. One more look at the rack…';
    game.messageKind = 'bad';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'solved') {
    game.screen = SCREEN_PLAY;
    fillCorrectly(game, 99);
    game.message = 'CASE CRACKED — clean case, word points doubled!';
    game.messageKind = 'good';
    game.screen = SCREEN_SOLVED;
    return { screen: SCREEN_SOLVED };
  }
  if (name === 'end') {
    game.screen = SCREEN_PLAY;
    for (let c = 0; c < game.cases.length; c += 1) {
      fillCorrectly(game, 99);
      if (!caseSolved(currentCase(game))) break;
      game.screen = SCREEN_SOLVED;
      if (c === game.cases.length - 1) {
        game.secondsLeft = 47;
        nextCase(game);
      } else {
        nextCase(game);
      }
    }
    game.screen = SCREEN_OVER;
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
