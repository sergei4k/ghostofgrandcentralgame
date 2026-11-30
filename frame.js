// Measure real content so extra material becomes another page, not clipped text.
const frameLayouts = new WeakMap();

function paginateFrame(container, target) {
  const previous = frameLayouts.get(container);
  const content = previous ? previous.blocks : [...container.children].flatMap(node => {
    if (node.classList.contains('question-block')) return [...node.children];
    return [node];
  });
  const primary = previous ? previous.primary : content.find(node => node.matches('.button[data-action]'));
  const blocks = content.filter(node => node !== primary);
  const activeElement = document.activeElement;
  container.classList.add('paged-content');
  container.replaceChildren();
  const nav = document.createElement('nav');
  nav.className = 'frame-nav';
  nav.setAttribute('aria-label', 'Game navigation');
  nav.innerHTML = '<button type="button">BACK</button><span aria-live="polite"></span><button type="button">CONTINUE</button>';
  container.append(nav);
  const pages = [];
  function newPage() {
    const page = document.createElement('div');
    page.className = 'frame-page';
    container.insertBefore(page, nav);
    pages.push(page);
    return page;
  }
  let page = newPage();
  for (const block of blocks) {
    page.append(block);
    if (page.scrollHeight > page.clientHeight + 1 && page.children.length > 1) {
      block.remove();
      page.hidden = true;
      page = newPage();
      page.append(block);
    }
  }
  const layout = { blocks, primary, index: Math.min(previous?.index || 0, pages.length - 1) };
  if (target) {
    const index = pages.findIndex(item => item.querySelector(target));
    if (index >= 0) layout.index = index;
  }
  const [back, next] = nav.querySelectorAll('button');
  const actionLabels = {
    'dialogue-next': 'CONTINUE',
    'next': 'NEXT MEMORY',
    'restart': 'RESTART GAME',
    'check-timeline': 'CHECK ORDER',
    'close-history': 'BACK TO GAME',
  };
  function show(index, focus = false) {
    layout.index = index;
    pages.forEach((item, i) => { item.hidden = i !== index; });
    back.disabled = index === 0;
    const last = index === pages.length - 1;
    delete next.dataset.action;
    next.hidden = last && !primary;
    next.disabled = last && primary ? primary.disabled : false;
    next.textContent = 'CONTINUE';
    if (last && primary) {
      next.dataset.action = primary.dataset.action;
      next.textContent = actionLabels[primary.dataset.action] || primary.textContent;
      if (primary.dataset.action === 'next' && primary.textContent.includes('MOVE ON')) next.textContent = 'FINAL MEMORY';
      if (primary.dataset.action === 'dialogue-next' && primary.textContent.includes('HELP TOMMY')) next.textContent = 'HELP TOMMY';
    }
    back.hidden = pages.length === 1;
    nav.querySelector('span').textContent = `${index + 1} / ${pages.length}`;
    nav.querySelector('span').hidden = pages.length === 1;
    nav.hidden = pages.length === 1 && !primary;
    if (focus) {
      pages[index].tabIndex = -1;
      pages[index].focus({ preventScroll: true });
    }
  }
  back.addEventListener('click', () => show(layout.index - 1, true));
  next.addEventListener('click', event => {
    if (layout.index === pages.length - 1) return;
    // The newly revealed primary action belongs to the next click, not this one.
    event.stopPropagation();
    if (typeof gameAudio !== 'undefined') gameAudio.play('tap');
    show(layout.index + 1, true);
  });
  frameLayouts.set(container, layout);
  show(layout.index);
  if (activeElement && container.contains(activeElement) && !activeElement.closest('[hidden]')) {
    activeElement.focus({ preventScroll: true });
  }
}

function refreshFrames() {
  document.querySelectorAll('dialog[open] .paged-content').forEach(container => paginateFrame(container));
}
window.addEventListener('resize', refreshFrames);
document.fonts.ready.then(refreshFrames);
