const DEFAULTS = {
  eventTheme: 'auto',
  surfaceTheme: 'glass',
  customAccent: '#00ff66',
  customBg: '#07090e',
  useCustomBg: false,
  bgImageUrl: '',
  fontFamily: 'default',
  blurAmount: 18,
  borderRadius: 14,
  borderWidth: 1,
  spacingMode: 'default',
  customScrollbar: true,
  customCursor: 'default',
  customLogoText: '',
  neonIcons: false,
  ambientLight: true,
  ambientFullPage: true,
  ambientOpacity: 75,
  enableAnimations: true,
  skipSponsor: true,
  hideShorts: true,
  showHub: true,
  maxQuality: 2160,
  gridSize: 'default',
  avatarSize: 'default',
  hideTitles: false,
  hideMeta: false,
  swapComments: false,
  hubBottom: false,
  removedSelectors: []
};

const QUICK_PRESETS = {
  minimal: {
    surfaceTheme: 'amoled',
    customAccent: '#00ff66',
    useCustomBg: false,
    bgImageUrl: '',
    blurAmount: 8,
    borderRadius: 10,
    borderWidth: 0,
    spacingMode: 'tight',
    hideShorts: true,
    showHub: false,
    hideTitles: false,
    hideMeta: true,
    neonIcons: false,
    ambientLight: true,
    ambientFullPage: false,
    ambientOpacity: 50,
    enableAnimations: true
  },
  neon: {
    surfaceTheme: 'glass',
    customAccent: '#00ff66',
    useCustomBg: false,
    blurAmount: 20,
    borderRadius: 16,
    borderWidth: 2,
    spacingMode: 'default',
    neonIcons: true,
    customCursor: 'neon',
    ambientLight: true,
    ambientFullPage: true,
    ambientOpacity: 80,
    enableAnimations: true
  },
  classic: {
    surfaceTheme: 'classic',
    customAccent: '#cc0000',
    useCustomBg: false,
    bgImageUrl: '',
    blurAmount: 0,
    borderRadius: 2,
    borderWidth: 1,
    spacingMode: 'default',
    neonIcons: false,
    customCursor: 'default',
    ambientLight: false,
    ambientFullPage: false,
    enableAnimations: false
  },
  glass: {
    surfaceTheme: 'glassmorphism',
    customAccent: '#00e5ff',
    useCustomBg: false,
    blurAmount: 26,
    borderRadius: 18,
    borderWidth: 1,
    spacingMode: 'wide',
    neonIcons: true,
    ambientLight: true,
    ambientFullPage: true,
    ambientOpacity: 85,
    enableAnimations: true
  },
  compact: {
    surfaceTheme: 'amoled',
    gridSize: 'compact',
    spacingMode: 'tight',
    avatarSize: 'hidden',
    hideShorts: true,
    showHub: false,
    borderRadius: 8,
    ambientLight: true,
    ambientFullPage: false,
    enableAnimations: true
  }
};

const simpleFields = [
  'eventTheme', 'surfaceTheme', 'customAccent', 'customBg', 'useCustomBg',
  'bgImageUrl', 'fontFamily', 'blurAmount', 'borderRadius', 'borderWidth',
  'spacingMode', 'customScrollbar', 'customCursor', 'customLogoText', 'neonIcons',
  'ambientLight', 'ambientFullPage', 'ambientOpacity', 'enableAnimations',
  'skipSponsor', 'hideShorts', 'showHub', 'maxQuality', 'gridSize',
  'avatarSize', 'hideTitles', 'hideMeta', 'swapComments', 'hubBottom'
];

function applyPopupAccent(color) {
  document.documentElement.style.setProperty('--accent', color || '#00ff66');
  document.querySelectorAll('.preset-dot').forEach(dot => {
    dot.classList.toggle('selected', dot.dataset.color.toLowerCase() === (color || '').toLowerCase());
  });
}

function showStatus(text) {
  const st = document.getElementById('status');
  if (!st) return;
  st.textContent = text;
  st.style.opacity = '1';
  setTimeout(() => { st.style.opacity = '0'; }, 1400);
}

function updateRangeLabels(prefs) {
  const b = document.getElementById('val-blur');
  const r = document.getElementById('val-radius');
  const w = document.getElementById('val-border');
  const a = document.getElementById('val-ambient');
  const c = document.getElementById('removedCount');
  if (b) b.textContent = prefs.blurAmount ?? 18;
  if (r) r.textContent = prefs.borderRadius ?? 14;
  if (w) w.textContent = prefs.borderWidth ?? 1;
  if (a) a.textContent = prefs.ambientOpacity ?? 75;
  if (c) c.textContent = Array.isArray(prefs.removedSelectors) ? prefs.removedSelectors.length : 0;
}

function syncUI(prefs) {
  simpleFields.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!prefs[id];
    else el.value = prefs[id] ?? DEFAULTS[id];
  });
  applyPopupAccent(prefs.customAccent);
  updateRangeLabels(prefs);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
    });
  });

  chrome.storage.local.get(DEFAULTS, (prefs) => {
    syncUI(prefs);
  });

  simpleFields.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const eventType = (el.type === 'color' || el.type === 'text' || el.type === 'range') ? 'input' : 'change';
    el.addEventListener(eventType, () => {
      let value = el.type === 'checkbox' ? el.checked : el.value;
      if (['maxQuality', 'blurAmount', 'borderRadius', 'borderWidth', 'ambientOpacity'].includes(id)) {
        value = Number(value);
      }
      if (id === 'customAccent') applyPopupAccent(value);
      if (id === 'blurAmount') document.getElementById('val-blur').textContent = value;
      if (id === 'borderRadius') document.getElementById('val-radius').textContent = value;
      if (id === 'borderWidth') document.getElementById('val-border').textContent = value;
      if (id === 'ambientOpacity') document.getElementById('val-ambient').textContent = value;

      chrome.storage.local.set({ [id]: value }, () => showStatus('Сохранено!'));
    });
  });

  document.querySelectorAll('.preset-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const color = dot.dataset.color;
      document.getElementById('customAccent').value = color;
      applyPopupAccent(color);
      chrome.storage.local.set({ customAccent: color }, () => showStatus('Цвет применён!'));
    });
  });

  document.querySelectorAll('.q-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const presetData = QUICK_PRESETS[btn.dataset.preset];
      if (!presetData) return;
      document.querySelectorAll('.q-preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      chrome.storage.local.get(DEFAULTS, (current) => {
        const merged = { ...current, ...presetData };
        chrome.storage.local.set(merged, () => {
          syncUI(merged);
          showStatus(`Пресет "${btn.textContent}" применён!`);
        });
      });
    });
  });

  document.getElementById('pickElementBtn')?.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'START_ELEMENT_PICKER' }, () => {
          window.close();
        });
      }
    });
  });

  document.getElementById('resetRemovedBtn')?.addEventListener('click', () => {
    chrome.storage.local.set({ removedSelectors: [] }, () => {
      document.getElementById('removedCount').textContent = '0';
      showStatus('Все элементы возвращены!');
    });
  });

  document.getElementById('exportBtn')?.addEventListener('click', () => {
    chrome.storage.local.get(DEFAULTS, (prefs) => {
      const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stube-studio-preset.json';
      a.click();
      URL.revokeObjectURL(url);
      showStatus('Пресет экспортирован!');
    });
  });

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn')?.addEventListener('click', () => importFile.click());
  importFile?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || typeof parsed !== 'object') return;
        const cleanData = {};
        Object.keys(DEFAULTS).forEach(k => {
          if (k in parsed) cleanData[k] = parsed[k];
        });
        chrome.storage.local.set(cleanData, () => {
          syncUI({ ...DEFAULTS, ...cleanData });
          showStatus('Пресет импортирован!');
        });
      } catch (err) {
        showStatus('Ошибка файла JSON!');
      } finally {
        importFile.value = '';
      }
    };
    reader.readAsText(file);
  });
});
