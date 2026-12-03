// Vowel Burglar — tuning: one small complete game, five cases, one clock.
// Every number the rules show on screen lives here, so a balance change
// never needs a hunt through the game logic.
export const CASES_PER_GAME = 5;
export const GAME_SECONDS = 150;
export const STRIKES_PER_CASE = 3;
export const POINTS_PER_WORD = 100;
export const POINTS_PER_VOWEL = 10;
export const POINTS_PER_STRIKE = -15;
export const HINT_COST = 25;
export const TIME_BONUS_PER_SECOND = 2;
// A clean case (no strike, no hint) doubles the word points.
export const CLEAN_CASE_MULTIPLIER = 2;
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
export const SHOT_SEED = 7;
