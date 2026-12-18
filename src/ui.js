const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

export function initUI() {
  const welcome = $('#welcome');
  const hud = $('#hud');
  const guide = $('#guide');
  const nameInput = $('#player-name');
  const enterBtn = $('#enter-world');
  const closeBtn = $('#guide-close');
  const toasts = $('#toasts');

  let guideOpen = false;
  let onEnterCb = null;
  let onGuideCb = null;
  let guideReturnFocus = null;

  nameInput.value = localStorage.getItem('aetheria-name') || 'Wanderer';

  // ---------- Tabs ----------
  const tabs = $$('.tab');
  const panels = $$('.guide-section');
  function selectTab(name) {
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    panels.forEach((panel) => panel.classList.toggle('is-active', panel.dataset.panel === name));
    const body = $('.guide-body');
    if (body) body.scrollTop = 0;
  }
  tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab.dataset.tab)));

  // ---------- Guide open / close ----------
  function openGuide(tab) {
    if (tab) selectTab(tab);
    guideReturnFocus = document.activeElement;
    guideOpen = true;
    guide.classList.remove('hidden');
    onGuideCb?.(true);
    closeBtn.focus();
  }
  function closeGuide() {
    if (!guideOpen) return;
    guideOpen = false;
    guide.classList.add('hidden');
    onGuideCb?.(false);
    if (guideReturnFocus && typeof guideReturnFocus.focus === 'function') guideReturnFocus.focus();
  }
  $$('[data-open-guide]').forEach((btn) =>
    btn.addEventListener('click', () => openGuide(btn.dataset.guideTab || undefined))
  );
  closeBtn.addEventListener('click', closeGuide);
  guide.addEventListener('mousedown', (event) => {
    if (event.target === guide) closeGuide();
  });

  // ---------- Copy buttons for code blocks ----------
  $$('.code-block').forEach((block) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code');
    button.addEventListener('click', async () => {
      const text = block.querySelector('pre').innerText.trim();
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand('copy');
        area.remove();
      }
      button.textContent = ok ? 'Copied!' : 'Press Ctrl+C';
      button.classList.toggle('copied', ok);
      window.setTimeout(() => {
        button.textContent = 'Copy';
        button.classList.remove('copied');
      }, 1600);
    });
    block.appendChild(button);
  });

  // ---------- Welcome ----------
  function enterWorld() {
    const raw = nameInput.value.trim();
    const name = (raw || 'Wanderer').slice(0, 16);
    nameInput.value = name;
    localStorage.setItem('aetheria-name', name);
    welcome.classList.add('hidden');
    hud.classList.remove('hidden');
    onEnterCb?.(name);
  }
  enterBtn.addEventListener('click', enterWorld);
  nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') enterWorld();
  });

  // ---------- Toasts ----------
  function toast(message, kind = 'info') {
    const item = document.createElement('div');
    item.className = `toast toast-${kind}`;
    item.textContent = message;
    toasts.appendChild(item);
    window.setTimeout(() => {
      item.classList.add('leaving');
      window.setTimeout(() => item.remove(), 380);
    }, 3400);
  }

  // ---------- Quest tracker ----------
  function setQuest(state) {
    $$('[data-quest]').forEach((item) => {
      const key = item.dataset.quest;
      const done = key === 'runes' ? state.runes : Boolean(state[key]);
      item.classList.toggle('done', Boolean(done));
    });
    const progress = $('#rune-progress');
    if (progress) {
      progress.textContent = state.runes ? 'All runestones awake' : `${state.runeCount} of 3 awakened`;
    }
  }

  return {
    playerName: () => (nameInput.value.trim() || 'Wanderer').slice(0, 16),
    onEnter(cb) {
      onEnterCb = cb;
    },
    onGuideChange(cb) {
      onGuideCb = cb;
    },
    openGuide,
    closeGuide,
    isGuideOpen: () => guideOpen,
    toast,
    setQuest,
  };
}
