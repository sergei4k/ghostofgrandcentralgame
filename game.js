const missions = [
  {
    location: 'MAIN CONCOURSE', title: 'Meet me at the clock',
    instruction: 'Find the information booth in the center of the Main Concourse. From a clear spot nearby, look up at its famous clock.',
    guide: 'I remember a place where people met beneath a clock that faced every direction. Will you help me find it?',
    question: 'How many clock faces can you see around the top of the booth?',
    options: ['Two faces', 'Four faces', 'Six faces'], correct: 1,
    hint: 'Walk around the booth, or picture one face pointing in each direction.',
    fact: 'The four-faced clock has become one of New York’s best-known meeting places. The terminal opened to the public in 1913.',
    evidence: 'A place to meet', source: 'https://www.grandcentralterminal.com/history/'
  },
  {
    location: 'MAIN CONCOURSE', title: 'A sky worth saving',
    instruction: 'Stay near the information booth, out of the flow of foot traffic, and look up at the vaulted ceiling.',
    guide: 'There was a sky inside the station. I used to look up and dream about the places those trains might go.',
    question: 'What is painted across the ceiling?',
    options: ['A city street map', 'Constellations and stars', 'A railway timetable'], correct: 1,
    hint: 'Look for figures and points of light against the blue-green ceiling.',
    fact: 'The Main Concourse ceiling features a celestial mural. Its grand interior is part of the architectural heritage that makes the terminal distinctive.',
    evidence: 'A remarkable interior', source: 'https://www.grandcentralterminal.com/history/'
  },
  {
    location: 'THE PRESERVATION CASE', title: 'Make the case',
    instruction: 'Find a comfortable spot out of the flow of foot traffic in the Main Concourse. Now look at the history behind its preservation.',
    guide: 'Long after my time, people fought over the future of this place. Tell me what became of it.',
    question: 'In 1978, what did the U.S. Supreme Court uphold in the Grand Central case?',
    options: ['A plan to demolish the terminal', 'New York City’s landmark preservation law', 'A ban on passenger trains'], correct: 1,
    hint: 'The case concerned the city’s power to protect landmarks.',
    fact: 'In Penn Central Transportation Co. v. New York City, the Supreme Court upheld the application of New York City’s landmarks law to Grand Central Terminal.',
    evidence: 'A landmark protected', source: 'https://supreme.justia.com/cases/federal/us/438/104/'
  }
];

function initialState() {
  return { current: 0, evidence: 0, feedback: null, lives: 3 };
}

function answer(state, choice) {
  const mission = missions[state.current];
  if (!mission || state.feedback === 'correct' || state.lives <= 0) return state;
  return choice === mission.correct
    ? { ...state, evidence: state.evidence + 1, feedback: 'correct' }
    : { ...state, lives: state.lives - 1, feedback: 'incorrect' };
}

function checkTimeline(order) {
  return order.length === 3 && order.join(',') === 'opening,proposal,decision';
}

function answerTimeline(state, order) {
  if (state.lives <= 0 || state.current !== missions.length || state.feedback === 'correct' || order.length !== 3) return state;
  return checkTimeline(order)
    ? { ...state, feedback: 'correct' }
    : { ...state, lives: state.lives - 1, feedback: 'incorrect' };
}

if (typeof module !== 'undefined') module.exports = { missions, initialState, answer, checkTimeline, answerTimeline };
