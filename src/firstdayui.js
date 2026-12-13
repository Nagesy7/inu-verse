// Small top card for the First Day path. Hidden while the tour, menu, or photo mode is open.
import { STEP_COPY, beginFirstDay, currentStep, markFirstDay } from './firstday.js';

export function mountFirstDay(doc, hooks) {
  if (!doc?.body) return { sync() {} };
  let card = doc.getElementById('firstday');
  if (!card) {
    card = doc.createElement('div');
    card.id = 'firstday';
    card.hidden = true;
    card.innerHTML = '<b id="fd-title"></b><p id="fd-next"></p><div class="fd-row"><button type="button" id="fd-go"></button><button type="button" id="fd-skip">Skip</button></div>';
    doc.body.appendChild(card);
    card.querySelector('#fd-go').onclick = () => act(false);
    card.querySelector('#fd-skip').onclick = () => act(true);
  }
  function act(skip) {
    const s = hooks.state();
    if (!s) return;
    const step = currentStep(s);
    if (skip) markFirstDay(s, 'skip');
    else if (step === 'tour') hooks.startTour?.();
    else if (step === 'streak') markFirstDay(s, 'streak');
    else if (step === 'quests') { markFirstDay(s, 'quests'); hooks.openQuests?.(); }
    hooks.persist?.();
    sync();
  }
  function sync() {
    const s = hooks.state();
    const step = s && !hooks.touring?.() ? currentStep(s) : null;
    const copy = step && STEP_COPY[step];
    card.hidden = !copy;
    if (!copy) return;
    card.querySelector('#fd-title').textContent = copy.title;
    card.querySelector('#fd-next').textContent = copy.next;
    card.querySelector('#fd-go').textContent = copy.go;
  }
  return { sync, begin(ls) { const s = hooks.state(); if (s) beginFirstDay(s, ls); sync(); } };
}
