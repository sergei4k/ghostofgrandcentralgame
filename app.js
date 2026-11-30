const dialog = document.querySelector('#game-dialog');
const historyDialog = document.querySelector('#history-dialog');
const content = document.querySelector('#game-content');
let state = initialState();
let showHint = false;
let timelineOrder = [];
let timelineFeedback = '';
let freed = false;
let tommyDeparted = false;
let dialogueStep = 0;
let introComplete = false;

const openingDialogue = [
  { speaker: 'TOMMY', text: 'Oh! You can see me? It has been a very long time since anyone could.' },
  { speaker: 'YOU', text: 'Who are you? And why are you here?' },
  { speaker: 'TOMMY', text: 'Tommy Quinn. I helped build this terminal, long before it opened. I died during construction, and somehow I never left.' },
  { speaker: 'YOU', text: 'Is there a way I can help you?' },
  { speaker: 'TOMMY', text: 'My memories are fading. If you help me find the places I remember and piece their story together, perhaps I can finally move on.' }
];

const timelineEvents = [
  { id: 'decision', text: 'The Supreme Court rules in the preservation case', date: '1978' },
  { id: 'opening', text: 'Grand Central Terminal opens to the public', date: '1913' },
  { id: 'proposal', text: 'A tower is proposed above the terminal', date: '1960s' }
];

function renderGame(target) {
  const lives = document.querySelector('#lives');
  lives.setAttribute('aria-label', `${state.lives} of 3 lives remaining`);
  lives.innerHTML = Array.from({ length: 3 }, (_, index) => `<svg class="heart ${index < state.lives ? '' : 'heart-empty'}" viewBox="0 0 11 10" aria-hidden="true"><path d="M1 0h3v1h1v1h1V1h1V0h3v1h1v4h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V1h1Z"/><path class="heart-shine" d="M2 2h2v1H2z"/></svg>`).join('');
  renderGameContent();
  const timelineCheck = content.querySelector('[data-action="check-timeline"]');
  if (timelineCheck && timelineFeedback) timelineCheck.disabled = true;
  const screen = content.querySelector('.game-body, .dialogue-content');
  if (dialog.open && screen) paginateFrame(screen, target);
}

function renderGameContent() {
  if (state.lives <= 0) {
    content.innerHTML = `<div class="game-body game-over"><p class="kicker">NO HEARTS REMAINING</p><h2 id="game-title">Your story <em>ends here.</em></h2><img class="ending-art" src="assets/tommy-pixel.svg" alt="Tommy Quinn, waiting to be remembered"><p>“The memories have slipped away. But perhaps we can try again?”</p><div class="fact"><span>GAME OVER</span><p>You ran out of lives. Restart with three hearts and help Tommy recover his memories from the beginning.</p></div><button class="button button-dark wide" data-action="restart">RESTART GAME <span>↗</span></button></div>`;
    return;
  }
  if (!introComplete) {
    const line = openingDialogue[dialogueStep];
    content.innerHTML = `<div class="dialogue-screen">
      <div class="dialogue-meta"><span>A STORY BEGINS</span><span>${dialogueStep + 1} / ${openingDialogue.length}</span></div>
      <div class="dialogue-portrait"><img src="assets/tommy-pixel.svg" alt="Pixel art of Tommy Quinn, a fictional ghost"><span>GRAND CENTRAL TERMINAL · NEW YORK</span></div>
      <div class="dialogue-content"><p class="kicker">AN ENCOUNTER IN THE TERMINAL</p><h2 id="game-title">A voice from <em>the past.</em></h2>
      <div class="speech ${line.speaker === 'YOU' ? 'speech-player' : ''}" role="status"><span>${line.speaker === 'YOU' ? 'YOU' : 'TOMMY QUINN · FICTIONAL GHOST'}</span><p>“${line.text}”</p></div>
      <p class="dialogue-note">You have 3 hearts. Each wrong answer costs one. Lose all 3 and restart. Tommy’s story is fictional; the history is real.</p>
      <button class="button button-dark wide" data-action="dialogue-next">${dialogueStep === openingDialogue.length - 1 ? 'HELP TOMMY' : 'CONTINUE'} <span>↗</span></button></div>
    </div>`;
    return;
  }
  if (state.current >= missions.length) {
    if (freed) {
      content.innerHTML = `<div class="game-body"><p class="kicker">ALL MEMORIES RESTORED</p><div class="ending-art farewell ${tommyDeparted ? 'departed' : ''}" role="img" aria-label="Tommy fades away, finally at peace, leaving the terminal empty"><img class="departing-tommy" src="assets/tommy-pixel.svg" alt=""></div><h2 id="game-title">A story that <em>lives on.</em></h2><p>“You found them. The clock, the stars, the people who stood up for this place. I think I can finally go. Thank you for remembering.”</p><div class="fact"><span>THE REAL HISTORY</span><p>Grand Central opened in 1913. In 1978, the Supreme Court upheld the application of New York City’s landmarks law to the terminal.</p><a href="https://supreme.justia.com/cases/federal/us/438/104/" target="_blank" rel="noopener noreferrer">READ THE COURT DECISION ↗</a></div><button class="button button-dark wide" data-action="restart">PLAY AGAIN <span>↗</span></button></div>`;
      return;
    }
    content.innerHTML = `<div class="game-body"><p class="kicker">FINAL MEMORY / PUT THE STORY TOGETHER</p><h2 id="game-title">Help Tommy <em>move on.</em></h2><div class="guide"><img src="assets/tommy-pixel.svg" alt=""><div><span>TOMMY QUINN · A FICTIONAL GHOST</span><strong>One last thing...</strong><p>“I can almost see it all now. Can you put these moments in the order they happened?”</p></div></div><p>Tap the events from earliest to latest. Use reset to try a different order.</p><div class="timeline-choices">${timelineEvents.map(item => `<button class="option" data-timeline="${item.id}" ${timelineOrder.includes(item.id) ? 'disabled' : ''}><span>${timelineOrder.includes(item.id) ? timelineOrder.indexOf(item.id) + 1 : '+'}</span>${item.text}<b>${item.date}</b></button>`).join('')}</div>${timelineOrder.length ? `<p class="timeline-order">YOUR ORDER: ${timelineOrder.map((id, i) => `${i + 1}. ${timelineEvents.find(event => event.id === id).date}`).join(' · ')}</p>` : ''}${timelineFeedback ? `<p class="feedback" role="status">${timelineFeedback}</p>` : ''}<button class="button button-dark wide" data-action="check-timeline" ${timelineOrder.length !== 3 ? 'disabled' : ''}>RESTORE THE FINAL MEMORY <span>↗</span></button><button class="hint-button" data-action="reset-timeline">RESET ORDER</button><p class="game-note">Tommy and his story are fictional; these events are real.</p></div>`;
    return;
  }
  const mission = missions[state.current];
  const solved = state.feedback === 'correct';
  content.innerHTML = `<div class="game-body">
    <div class="game-meta"><span>MEMORY / ${String(state.current + 1).padStart(2, '0')}</span><span>${state.evidence} OF ${missions.length} MEMORIES FOUND</span></div>
    <div class="progress"><span style="width:${state.evidence / missions.length * 100}%"></span></div>
    <p class="kicker">STOP ${String(state.current + 1).padStart(2, '0')} / ${mission.location}</p>
    <h2 id="game-title">${mission.title}<span class="period">.</span></h2>
    <div class="guide"><img src="assets/tommy-pixel.svg" alt=""><div><span>YOUR GUIDE · A FICTIONAL GHOST</span><strong>Tommy Quinn</strong><p>“${mission.guide}”</p></div></div>
    <p>${mission.instruction}</p>
    <div class="map-card">
      <div class="map-heading"><span>FIELD MAP / MAIN CONCOURSE</span><span>NOT TO SCALE</span></div>
      <svg class="mini-map" viewBox="0 0 320 150" role="img" aria-label="Schematic map of the Main Concourse showing the central information booth and a suggested standing area nearby">
        <rect x="20" y="24" width="280" height="105" fill="#f7f4e9" stroke="#9eac99" stroke-width="2"/>
        <path d="M20 51H8 M20 102H8 M300 51H312 M300 102H312" stroke="#9eac99" stroke-width="3"/>
        <text x="160" y="44" text-anchor="middle" class="map-label">MAIN CONCOURSE</text>
        <rect x="145" y="64" width="30" height="30" fill="#d9c59b" stroke="#5f7868" stroke-width="2"/>
        <text x="160" y="83" text-anchor="middle" class="map-clock">◷</text>
        <rect x="197" y="83" width="22" height="22" fill="#24483d" stroke="#f7f4e9" stroke-width="3"/>
        <rect x="205" y="91" width="6" height="6" fill="#f7f4e9"/>
        <path d="M160 96V110M208 106V118" stroke="#728777" stroke-width="1"/>
        <text x="160" y="121" text-anchor="middle" class="map-small">CLOCK</text>
        <text x="208" y="130" text-anchor="middle" class="map-small">STAND NEARBY</text>
      </svg>
      <p>Suggested area, not your live location. Stand near the clock where you are not blocking anyone; the map is schematic.</p>
    </div>
    <figure class="archive-photo"><img src="assets/concourse-1913.jpg" alt="Historic view of Grand Central Terminal in its first year"><figcaption>GRAND CENTRAL, 1913 · FORBES &amp; COMPANY · PUBLIC DOMAIN · <a href="https://commons.wikimedia.org/wiki/File:Grand_Central,_1913_03.jpg" target="_blank" rel="noopener noreferrer">SOURCE</a></figcaption></figure>
    <div class="question-block"><span class="question-label">YOUR CLUE</span><h3>${mission.question}</h3>
    <div class="options">${mission.options.map((option, index) => `<button class="option" data-answer="${index}" ${solved ? 'disabled' : ''}><span>${String.fromCharCode(65 + index)}</span>${option}<b>↗</b></button>`).join('')}</div>
    ${state.feedback === 'incorrect' ? `<p class="feedback" role="status">Not quite. You lost a heart. ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} remaining. Take another look and try again.</p>` : ''}
    ${!solved ? `<button class="hint-button" data-action="hint">${showHint ? 'HIDE HINT −' : 'NEED A HINT? +'}</button>${showHint ? `<p class="hint">${mission.hint}</p>` : ''}` : ''}
    </div>
    ${solved ? `<div class="fact" role="status"><span>MEMORY RESTORED ✓</span><h3>${mission.evidence}</h3><p>${mission.fact}</p><a href="${mission.source}" target="_blank" rel="noopener noreferrer">READ THE SOURCE ↗</a></div><button class="button button-dark wide" data-action="next">${state.current === missions.length - 1 ? 'HELP TOMMY MOVE ON' : 'NEXT MEMORY'} <span>↗</span></button>` : ''}
    <p class="game-note">Playing from elsewhere? Use the hints to explore the prototype remotely.</p>
  </div>`;
}

content.addEventListener('animationend', event => {
  if (event.animationName !== 'tommy-farewell') return;
  tommyDeparted = true;
  event.target.closest('.farewell').classList.add('departed');
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.answer !== undefined) {
    state = answer(state, Number(button.dataset.answer));
    gameAudio.play(state.lives <= 0 ? 'gameOver' : state.feedback === 'correct' ? 'correct' : 'wrong');
    renderGame(state.feedback === 'correct' ? '.fact' : '.feedback');
    return;
  }
  if (button.dataset.timeline) {
    timelineOrder.push(button.dataset.timeline);
    timelineFeedback = '';
    renderGame('.timeline-choices');
    return;
  }
  switch (button.dataset.action) {
    case 'start': dialog.showModal(); renderGame(); break;
    case 'close': dialog.close(); break;
    case 'dialogue-next': if (dialogueStep < openingDialogue.length - 1) { dialogueStep++; } else { introComplete = true; } renderGame(); dialog.scrollTop = 0; break;
    case 'about': historyDialog.showModal(); paginateFrame(historyDialog.querySelector('.game-body')); break;
    case 'close-history': historyDialog.close(); break;
    case 'hint': showHint = !showHint; renderGame(showHint ? '.hint' : '.options'); break;
    case 'next': state = { ...state, current: state.current + 1, feedback: null }; showHint = false; renderGame(); dialog.scrollTop = 0; break;
    case 'check-timeline':
      if (timelineFeedback || timelineOrder.length !== 3 || state.lives <= 0) break;
      state = answerTimeline(state, timelineOrder);
      gameAudio.play(state.lives <= 0 ? 'gameOver' : state.feedback === 'correct' ? 'win' : 'wrong');
      if (state.feedback === 'correct') { freed = true; }
      else { timelineFeedback = `Not quite. You lost a heart. ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} remaining. Reset the order and try again.`; }
      renderGame(freed ? null : '.feedback');
      break;
    case 'reset-timeline': timelineOrder = []; timelineFeedback = ''; renderGame('.timeline-choices'); break;
    case 'restart': state = initialState(); showHint = false; timelineOrder = []; timelineFeedback = ''; freed = false; tommyDeparted = false; dialogueStep = 0; introComplete = false; renderGame(); dialog.scrollTop = 0; break;
  }
});
