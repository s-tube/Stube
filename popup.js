const DEFAULTS = {
  eventTheme: 'auto',
  maxQuality: 1440,
  skipSponsor: true,
  hideShorts: true,
  showHub: true,
  glassTheme: true
};

const fields = ['eventTheme', 'maxQuality', 'skipSponsor', 'hideShorts', 'showHub', 'glassTheme'];

chrome.storage.local.get(DEFAULTS, (prefs) => {
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') {
      el.checked = prefs[id];
    } else {
      el.value = prefs[id];
    }
  });
});

fields.forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('change', () => {
    const value = el.type === 'checkbox' ? el.checked : (id === 'maxQuality' ? Number(el.value) : el.value);
    chrome.storage.local.set({ [id]: value }, () => {
      const status = document.getElementById('status');
      status.style.opacity = '1';
      setTimeout(() => { status.style.opacity = '0'; }, 1200);
    });
  });
});
