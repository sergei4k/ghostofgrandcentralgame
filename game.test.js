const test = require('node:test');
const assert = require('node:assert/strict');
const { answer, initialState, missions, checkTimeline, answerTimeline } = require('./game.js');

test('a wrong answer does not advance the investigation', () => {
  const state = initialState();
  assert.deepEqual(answer(state, 0), { ...state, lives: 2, feedback: 'incorrect' });
});

test('correct answers collect evidence and complete the investigation', () => {
  let state = initialState();
  for (const mission of missions) {
    state = answer(state, mission.correct);
    assert.equal(state.feedback, 'correct');
    state = { ...state, current: state.current + 1, feedback: null };
  }
  assert.equal(state.evidence, missions.length);
  assert.equal(state.current, missions.length);
});

test('answering the same mission twice cannot duplicate evidence', () => {
  const state = answer(initialState(), missions[0].correct);
  assert.deepEqual(answer(state, missions[0].correct), state);
});

test('timeline accepts only the historical order', () => {
  assert.equal(checkTimeline(['opening', 'proposal', 'decision']), true);
  assert.equal(checkTimeline(['decision', 'opening', 'proposal']), false);
  assert.equal(checkTimeline(['opening', 'proposal']), false);
});

test('three mistakes end the game and no more answers can change it', () => {
  let state = initialState();
  assert.equal(state.lives, 3);
  for (let lives = 2; lives >= 0; lives--) {
    state = answer(state, 0);
    assert.equal(state.lives, lives);
    assert.equal(state.current, 0);
    assert.equal(state.evidence, 0);
  }
  assert.deepEqual(answer(state, missions[0].correct), state);
  assert.deepEqual(answer(state, 0), state);
});

test('correct answers preserve remaining lives across missions', () => {
  let state = answer(initialState(), 0);
  state = answer(state, missions[0].correct);
  assert.equal(state.lives, 2);
  state = { ...state, current: 1, feedback: null };
  assert.equal(answer(state, missions[1].correct).lives, 2);
});

test('only a complete incorrect timeline costs a life', () => {
  const state = { ...initialState(), current: missions.length, evidence: missions.length };
  assert.deepEqual(answerTimeline(state, ['opening']), state);
  assert.equal(answerTimeline(state, ['decision', 'opening', 'proposal']).lives, 2);
  assert.equal(answerTimeline(state, ['opening', 'proposal', 'decision']).lives, 3);
  assert.deepEqual(answerTimeline(initialState(), ['decision', 'opening', 'proposal']), initialState());
});

test('the final timeline can end the game, and restart restores all lives', () => {
  const state = { ...initialState(), current: missions.length, lives: 1 };
  const dead = answerTimeline(state, ['decision', 'opening', 'proposal']);
  assert.equal(dead.lives, 0);
  assert.deepEqual(answerTimeline(dead, ['opening', 'proposal', 'decision']), dead);
  assert.deepEqual(initialState(), { current: 0, evidence: 0, feedback: null, lives: 3 });
});
