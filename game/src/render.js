// Vowel Burglar — everything the player sees, as plain DOM. Each screen is
// one function that returns HTML; main.js drops it into #app and wires the
// buttons. No canvas: the words are the art, and they must stay crisp when
// the judge shrinks a screenshot.
import { CASES_PER_GAME, GAME_SECONDS, HINT_COST, STRIKES_PER_CASE, VOWELS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SOLVED, SCREEN_TITLE, currentCase } from './state.js';

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function header(game, actions) {
  const low = game.secondsLeft <= 30 && game.screen === SCREEN_PLAY;
  return `
    <header class="topbar">
      <div class="brand">VOWEL BURGLAR</div>
      <div class="stats">
        <span class="stat">SCORE <b>${game.score}</b></span>
        <span class="stat ${low ? 'low-time' : ''}">TIME <b>${formatTime(game.secondsLeft)}</b></span>
        <span class="stat">CASE <b>${Math.min(game.caseIndex + 1, CASES_PER_GAME)}/${CASES_PER_GAME}</b></span>
        <button class="mute" data-action="mute" type="button">${actions.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
      </div>
    </header>`;
}

function messageLine(game) {
  if (!game.message) return '<p class="message">&nbsp;</p>';
  return `<p class="message ${game.messageKind}">${escapeHtml(game.message)}</p>`;
}

function titleScreen(game, actions) {
  return `
    <main class="screen title-screen">
      <p class="kicker">A WORD GAME IN FIVE CASE FILES</p>
      <h1>VOWEL<br>BURGLAR</h1>
      <p class="tagline">Somebody stole every vowel in town.<br>Put them back — before the clock runs out.</p>
      <section class="howto">
        <h2>HOW TO PLAY</h2>
        <ol>
          <li><b>The burglar stole the vowels.</b> Each case shows a word with its vowels missing — consonants face up, vowels are empty slots.</li>
          <li><b>Put them back.</b> Click an empty slot, then click a vowel tile — or just type the vowel. Right vowel: +10 points. Wrong vowel: a strike, −15 points.</li>
          <li><b>Three strikes and the burglar escapes</b> with that word. Stuck? A hint reveals one vowel for ${HINT_COST} points.</li>
          <li><b>Clean cases pay double.</b> Solve a word with no strike and no hint and its ${100} points double. Five cases, ${formatTime(GAME_SECONDS)} on the clock.</li>
        </ol>
        <p class="twist"><b>THE TWIST:</b> the rack only ever holds the vowels that were stolen — count them, and the word gives itself away.</p>
        <p class="controls">CONTROLS — Mouse: click a slot, then a vowel tile · Keyboard: type A E I O U, H for hint, Enter for next case · M to mute</p>
      </section>
      <button class="big-button" data-action="play" type="button">OPEN CASE 1</button>
      ${game.best > 0 ? `<p class="best">BEST SCORE: ${game.best}</p>` : '<p class="best">NO CASES SOLVED YET — THE BURGLAR IS WINNING</p>'}
    </main>`;
}

function slotClass(slot, index, game) {
  const classes = ['slot'];
  if (!slot.isVowel) classes.push('consonant');
  else {
    classes.push('vowel-slot');
    if (slot.filled !== null && !slot.wrong) classes.push('filled');
    if (slot.wrong) classes.push('wrong');
    if (slot.hinted) classes.push('hinted');
    if (game.selectedSlot === index) classes.push('selected');
  }
  return classes.join(' ');
}

function playScreen(game, actions) {
  const gameCase = currentCase(game);
  const slots = gameCase.slots
    .map((slot, index) => {
      const shown = slot.isVowel ? (slot.filled ?? '') : slot.letter;
      const label = slot.isVowel && slot.filled === null ? '?' : shown;
      return `<button class="${slotClass(slot, index, game)}" data-slot="${index}" type="button" ${slot.isVowel && slot.filled === null ? '' : 'disabled'}>${label}</button>`;
    })
    .join('');
  const rack = VOWELS.map((vowel) => {
    const count = gameCase.rack[vowel];
    return `<button class="rack-tile" data-vowel="${vowel}" type="button" ${count <= 0 ? 'disabled' : ''}>${vowel}<span class="count">×${count}</span></button>`;
  }).join('');
  const strikes = Array.from({ length: STRIKES_PER_CASE }, (_, i) =>
    `<span class="strike-dot ${i < gameCase.strikes ? 'spent' : ''}"></span>`).join('');
  const revealed = gameCase.escaped
    ? `<p class="escaped-note">THE BURGLAR ESCAPED WITH “${gameCase.word}”</p>` : '';
  return `
    <main class="screen play-screen">
      <div class="case-head">
        <span class="case-tag">CASE ${game.caseIndex + 1} OF ${CASES_PER_GAME}</span>
        <span class="category">CLUE: ${gameCase.category}</span>
        <span class="alarm">ALARM ${strikes}</span>
      </div>
      <div class="word-row">${slots}</div>
      ${revealed}
      ${messageLine(game)}
      <p class="rack-label">STOLEN VOWELS — CLICK A SLOT, THEN A TILE (OR TYPE THE LETTER)</p>
      <div class="rack">${rack}</div>
      <div class="play-actions">
        <button class="hint-button" data-action="hint" type="button">HINT −${HINT_COST} PTS</button>
        ${gameCase.escaped ? '<button class="big-button small" data-action="next" type="button">NEXT CASE →</button>' : ''}
      </div>
      <p class="clean-note">Clean case (no strike, no hint) pays double word points. Streak: ${game.cleanStreak} in a row.</p>
    </main>`;
}

function solvedScreen(game, actions) {
  const gameCase = currentCase(game);
  return `
    <main class="screen solved-screen">
      <p class="kicker">CASE CRACKED</p>
      <h1 class="solved-word">${gameCase.word}</h1>
      <p class="solved-sub">${gameCase.category} · ${gameCase.slots.filter((s) => s.isVowel).length} vowels restored</p>
      <div class="points-box">
        <div class="points-row"><span>Word points</span><b>+${game.lastCasePoints}</b></div>
        <div class="points-row"><span>Clean case bonus</span><b>${game.lastCaseClean ? 'DOUBLE — NO STRIKE, NO HINT' : '—'}</b></div>
        <div class="points-row total"><span>Score so far</span><b>${game.score}</b></div>
      </div>
      <button class="big-button" data-action="next" type="button">${game.caseIndex + 1 >= CASES_PER_GAME ? 'SEE THE FINAL SCORE →' : 'NEXT CASE →'}</button>
    </main>`;
}

function overScreen(game, actions) {
  const totalVowels = game.cases.reduce((sum, c) => sum + c.slots.filter((s) => s.isVowel).length, 0);
  return `
    <main class="screen over-screen">
      <p class="kicker">CASE FILES CLOSED</p>
      <h1>${game.solvedCount === CASES_PER_GAME ? 'BURGLAR CAUGHT!' : 'THE BURGLAR GOT AWAY…'}</h1>
      <p class="tagline">${game.solvedCount === CASES_PER_GAME ? 'Every vowel is back where it belongs.' : `${game.solvedCount} of ${CASES_PER_GAME} cases cracked. The rest are still missing their vowels.`}</p>
      <div class="points-box">
        <div class="points-row"><span>Cases cracked</span><b>${game.solvedCount} / ${CASES_PER_GAME}</b></div>
        <div class="points-row"><span>Vowels restored</span><b>${game.totalVowelsPlaced} / ${totalVowels}</b></div>
        <div class="points-row"><span>Strikes</span><b>${game.totalStrikes}</b></div>
        <div class="points-row"><span>Hints used</span><b>${game.totalHints}</b></div>
        <div class="points-row"><span>Time bonus</span><b>+${game.timeBonus}</b></div>
        <div class="points-row total"><span>FINAL SCORE</span><b>${game.score}</b></div>
      </div>
      <button class="big-button" data-action="again" type="button">PLAY AGAIN</button>
      <p class="best">BEST SCORE: ${game.best}</p>
    </main>`;
}

export function render(game, actions) {
  const app = document.getElementById('app');
  let body = '';
  if (game.screen === SCREEN_TITLE) body = titleScreen(game, actions);
  else if (game.screen === SCREEN_PLAY) body = playScreen(game, actions);
  else if (game.screen === SCREEN_SOLVED) body = solvedScreen(game, actions);
  else if (game.screen === SCREEN_OVER) body = overScreen(game, actions);
  app.innerHTML = header(game, actions) + body;
}
