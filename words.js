// Vowel Burglar — the case files. Every word is a common English word the
// player already knows; the puzzle is putting its vowels back, not guessing
// an obscure word. Each entry carries its category, shown as the case's
// only clue. Words are 5-10 letters with at least two vowels.
import { shuffled } from './random.js';
export const WORDS = [
  { word: 'ELEPHANT', category: 'ANIMAL' },
  { word: 'GIRAFFE', category: 'ANIMAL' },
  { word: 'PENGUIN', category: 'ANIMAL' },
  { word: 'DOLPHIN', category: 'ANIMAL' },
  { word: 'CROCODILE', category: 'ANIMAL' },
  { word: 'OCTOPUS', category: 'ANIMAL' },
  { word: 'BUFFALO', category: 'ANIMAL' },
  { word: 'LEOPARD', category: 'ANIMAL' },
  { word: 'RABBIT', category: 'ANIMAL' },
  { word: 'TURTLE', category: 'ANIMAL' },
  { word: 'STRAWBERRY', category: 'FOOD' },
  { word: 'CHOCOLATE', category: 'FOOD' },
  { word: 'SPAGHETTI', category: 'FOOD' },
  { word: 'AVOCADO', category: 'FOOD' },
  { word: 'PINEAPPLE', category: 'FOOD' },
  { word: 'SANDWICH', category: 'FOOD' },
  { word: 'BROCCOLI', category: 'FOOD' },
  { word: 'CUCUMBER', category: 'FOOD' },
  { word: 'POPCORN', category: 'FOOD' },
  { word: 'PANCAKE', category: 'FOOD' },
  { word: 'PYRAMID', category: 'PLACE & THING' },
  { word: 'VOLCANO', category: 'PLACE & THING' },
  { word: 'AIRPORT', category: 'PLACE & THING' },
  { word: 'LIBRARY', category: 'PLACE & THING' },
  { word: 'GUITAR', category: 'PLACE & THING' },
  { word: 'BICYCLE', category: 'PLACE & THING' },
  { word: 'LANTERN', category: 'PLACE & THING' },
  { word: 'UMBRELLA', category: 'PLACE & THING' },
  { word: 'COMPUTER', category: 'PLACE & THING' },
  { word: 'TELESCOPE', category: 'PLACE & THING' },
  { word: 'MOUNTAIN', category: 'PLACE & THING' },
  { word: 'RAINBOW', category: 'PLACE & THING' },
  { word: 'THUNDER', category: 'PLACE & THING' },
  { word: 'MEADOW', category: 'PLACE & THING' },
  { word: 'JOURNEY', category: 'PLACE & THING' },
  { word: 'TREASURE', category: 'PLACE & THING' },
  { word: 'BALLOON', category: 'PLACE & THING' },
  { word: 'BRIDGE', category: 'PLACE & THING' },
  { word: 'CASTLE', category: 'PLACE & THING' },
  { word: 'DESERT', category: 'PLACE & THING' },
  { word: 'FOREST', category: 'PLACE & THING' },
  { word: 'GARDEN', category: 'PLACE & THING' },
  { word: 'HARBOUR', category: 'PLACE & THING' },
  { word: 'ISLAND', category: 'PLACE & THING' },
  { word: 'JUNGLE', category: 'PLACE & THING' },
  { word: 'KITTEN', category: 'ANIMAL' },
  { word: 'MONKEY', category: 'ANIMAL' },
  { word: 'ZEBRA', category: 'ANIMAL' },
];

// The vowel rack for a word: one tile per stolen vowel, grouped by letter,
// so the player always knows exactly which vowels are missing.
export function stolenVowels(word) {
  const counts = { A: 0, E: 0, I: 0, O: 0, U: 0 };
  for (const letter of word) {
    if (counts[letter] !== undefined) counts[letter] += 1;
  }
  return counts;
}

// A case: the word, its category, and the skeleton the player sees —
// consonants face up, every vowel replaced by a blank slot.
export function makeCase(entry) {
  const slots = [];
  for (let i = 0; i < entry.word.length; i += 1) {
    const letter = entry.word[i];
    const isVowel = 'AEIOU'.includes(letter);
    slots.push({ letter, isVowel, filled: isVowel ? null : letter, locked: !isVowel });
  }
  return {
    word: entry.word,
    category: entry.category,
    slots,
    rack: stolenVowels(entry.word),
    strikes: 0,
    hintsUsed: 0,
    solved: false,
    escaped: false,
  };
}

// Deal `count` cases from the word list with the seeded random source.
export function dealCases(count, rand) {
  return shuffled(WORDS, rand).slice(0, count).map(makeCase);
}
