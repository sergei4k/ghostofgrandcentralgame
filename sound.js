// Small chiptune phrases, synthesized locally after a player interaction.
const gameAudio = (() => {
  const phrases = {
    tap: [[740, .035], [988, .045]],
    dialogue: [[440, .035], [554, .035]],
    start: [[262, .07], [330, .07], [392, .07], [523, .15]],
    correct: [[523, .07], [659, .07], [784, .07], [1047, .18]],
    wrong: [[220, .1], [165, .12], [110, .18]],
    gameOver: [[392, .14], [330, .14], [262, .18], [196, .2], [131, .4]],
    win: [[523, .09], [659, .09], [784, .09], [1047, .2], [784, .09], [1047, .35]],
  };
  let context;
  let muted = false;
  let generation = 0;
  const voices = new Set();
  try { muted = localStorage.getItem('gct-sound-muted') === 'true'; } catch {}

  function stop() {
    generation++;
    for (const voice of voices) {
      voice.oscillator.stop();
      voice.oscillator.disconnect();
      voice.gain.disconnect();
    }
    voices.clear();
  }

  async function play(name) {
    if (muted || !phrases[name]) return;
    stop();
    const request = generation;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context ||= new AudioContextClass();
      if (context.state === 'suspended') await context.resume();
      if (muted || request !== generation || context.state !== 'running') return;
      let time = context.currentTime + .01;
      for (const [frequency, duration] of phrases[name]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const voice = { oscillator, gain };
        oscillator.type = 'square';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(.045, time + .004);
        gain.gain.setValueAtTime(.045, time + duration * .65);
        gain.gain.linearRampToValueAtTime(0, time + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        voices.add(voice);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
          voices.delete(voice);
        };
        oscillator.start(time);
        oscillator.stop(time + duration + .01);
        time += duration + .025;
      }
    } catch {
      // Audio is optional: an unavailable output must not interrupt the game.
    }
  }

  function updateButtons() {
    document.querySelectorAll('[data-action="sound"]').forEach(button => {
      button.setAttribute('aria-pressed', String(!muted));
      button.setAttribute('aria-label', muted ? 'Enable sound effects' : 'Mute sound effects');
      button.title = muted ? 'Sound effects off' : 'Sound effects on';
    });
  }

  function toggle() {
    muted = !muted;
    if (muted) stop();
    try { localStorage.setItem('gct-sound-muted', String(muted)); } catch {}
    updateButtons();
    if (!muted) play('tap');
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'sound') { toggle(); return; }
    // Answer sounds are chosen by the game only after checking the result.
    if (button.dataset.answer !== undefined || action === 'check-timeline') return;
    if (action === 'start' || action === 'restart') play('start');
    else if (action === 'dialogue-next') play('dialogue');
    else play('tap');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  updateButtons();
  return { play };
})();
