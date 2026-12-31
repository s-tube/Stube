const DEFAULTS = {
  eventTheme: 'auto',
  maxQuality: 1440,
  enableAnimations: true,
  skipSponsor: true,
  hideShorts: true,
  showHub: true,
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
  removedSelectors: [],
  gridSize: 'default',
  avatarSize: 'default',
  hideTitles: false,
  hideMeta: false,
  swapComments: false,
  hubBottom: false,
  activePreset: ''
};

const PRESETS = {
  minimal: {
    surfaceTheme: 'amoled',
    customAccent: '#ffffff',
    useCustomBg: false,
    bgImageUrl: '',
    hideShorts: true,
    showHub: false,
    gridSize: 'large',
    avatarSize: 'hidden',
    hideTitles: false,
    hideMeta: true,
    enableAnimations: true,
    blurAmount: 12,
    borderRadius: 12,
    borderWidth: 0
  },
  neon: {
    surfaceTheme: 'glass',
    customAccent: '#00ff66',
    useCustomBg: false,
    hideShorts: true,
    showHub: true,
    gridSize: 'default',
    avatarSize: 'default',
    hideTitles: false,
    hideMeta: false,
    enableAnimations: true,
    blurAmount: 18,
    borderRadius: 14,
    borderWidth: 1
  },
  classic: {
    surfaceTheme: 'classic',
    customAccent: '#ff0000',
    useCustomBg: false,
    bgImageUrl: '',
    hideShorts: true,
    showHub: false,
    gridSize: 'compact',
    avatarSize: 'default',
    hideTitles: false,
    hideMeta: false,
    enableAnimations: false,
    blurAmount: 0,
    borderRadius: 2,
    borderWidth: 1
  },
  glass: {
    surfaceTheme: 'glassmorphism',
    customAccent: '#00e5ff',
    useCustomBg: false,
    hideShorts: true,
    showHub: true,
    gridSize: 'default',
    avatarSize: 'large',
    hideTitles: false,
    hideMeta: false,
    enableAnimations: true,
    blurAmount: 28,
    borderRadius: 18,
    borderWidth: 1
  },
  compact: {
    surfaceTheme: 'amoled',
    customAccent: '#00ff66',
    useCustomBg: false,
    hideShorts: true,
    showHub: false,
    gridSize: 'compact',
    avatarSize: 'hidden',
    hideTitles: false,
    hideMeta: true,
    enableAnimations: true,
    spacingMode: 'tight',
    borderRadius: 8
  }
};

const simpleFields = Object.keys(DEFAULTS).filter(k => !['activePreset', 'removedSelectors'].includes(k));

function applyPopupAccent(hex, activePreset = '') {
  document.documentElement.style.setProperty('--accent', hex || '#00ff66');
  document.querySelectorAll('.preset-dot').forEach(dot => {
    dot.classList.toggle('selected', dot.dataset.color.toLowerCase() === (hex || '').toLowerCase());
  });
  document.querySelectorAll('.q-preset-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === activePreset);
  });
}

function updateRangeLabels(prefs) {
  const b = document.getElementById('val-blur');
  const r = document.getElementById('val-radius');
  const w = document.getElementById('val-border');
  if (b) b.textContent = prefs.blurAmount ?? 18;
  if (r) r.textContent = prefs.borderRadius ?? 14;
  if (w) w.textContent = prefs.borderWidth ?? 1;
}

function showStatus(text, isError = false) {
  const status = document.getElementById('status');
  if (!status) return;
  status.textContent = text;
  status.style.color = isError ? '#ff4d4d' : 'var(--accent)';
  status.style.opacity = '1';
  setTimeout(() => { status.style.opacity = '0'; }, 1500);
}

function renderFields(prefs) {
  simpleFields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') {
      el.checked = Boolean(prefs[id]);
    } else {
      el.value = prefs[id] ?? DEFAULTS[id];
    }
  });
  updateRangeLabels(prefs);
  applyPopupAccent(prefs.customAccent, prefs.activePreset);
  const rc = document.getElementById('removedCount');
  if (rc) rc.textContent = Array.isArray(prefs.removedSelectors) ? prefs.removedSelectors.length : 0;
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(`tab-${btn.dataset.tab}`);
      if (target) target.classList.add('active');
    });
  });

  chrome.storage.local.get(DEFAULTS, (prefs) => {
    renderFields(prefs);
  });

  // Быстрые пресеты
  document.querySelectorAll('.q-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.preset;
      const presetData = PRESETS[key];
      if (!presetData) return;
      chrome.storage.local.set({ ...presetData, activePreset: key }, () => {
        chrome.storage.local.get(DEFAULTS, (all) => {
          renderFields(all);
          showStatus(`Пресет: ${btn.textContent}`);
        });
      });
    });
  });

  // Все контролы (чекбоксы, селекты, цвет, ползунки, текст)
  simpleFields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const isLive = el.type === 'color' || el.type === 'range' || el.type === 'text';
    const eventName = isLive ? 'input' : 'change';

    el.addEventListener(eventName, () => {
      let value;
      if (el.type === 'checkbox') {
        value = el.checked;
      } else if (['maxQuality', 'blurAmount', 'borderRadius', 'borderWidth'].includes(id)) {
        value = Number(el.value);
      } else {
        value = el.value;
      }

      if (id === 'customAccent') applyPopupAccent(value, '');
      if (id === 'blurAmount') document.getElementById('val-blur').textContent = value;
      if (id === 'borderRadius') document.getElementById('val-radius').textContent = value;
      if (id === 'borderWidth') document.getElementById('val-border').textContent = value;

      chrome.storage.local.set({ [id]: value, activePreset: '' }, () => {
        if (!isLive) showStatus('Сохранено!');
      });
    });
  });

  // Точки пресетов цвета
  document.querySelectorAll('.preset-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const color = dot.dataset.color;
      const picker = document.getElementById('customAccent');
      if (picker) picker.value = color;
      applyPopupAccent(color, '');
      chrome.storage.local.set({ customAccent: color, activePreset: '' }, () => {
        showStatus('Цвет применён!');
      });
    });
  });

  // Element Remover: запуск пипетки на активной вкладке
  document.getElementById('pickElementBtn')?.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'START_ELEMENT_PICKER' }, () => {
          window.close();
        });
      }
    });
  });

  // Element Remover: вернуть все удалённые элементы
  document.getElementById('resetRemovedBtn')?.addEventListener('click', () => {
    chrome.storage.local.set({ removedSelectors: [] }, () => {
      const rc = document.getElementById('removedCount');
      if (rc) rc.textContent = '0';
      showStatus('Элементы возвращены!');
    });
  });

  // Экспорт JSON
  document.getElementById('exportBtn')?.addEventListener('click', () => {
    chrome.storage.local.get(DEFAULTS, (prefs) => {
      const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stube-studio-v2.json';
      a.click();
      URL.revokeObjectURL(url);
      showStatus('Файл скачан!');
    });
  });

  // Импорт JSON
  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn')?.addEventListener('click', () => importFile?.click());

  importFile?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed || typeof parsed !== 'object') throw new Error();
        const sanitized = {};
        Object.keys(DEFAULTS).forEach((key) => {
          if (key in parsed) sanitized[key] = parsed[key];
        });
        if (Object.keys(sanitized).length === 0) throw new Error();
        chrome.storage.local.set(sanitized, () => {
          chrome.storage.local.get(DEFAULTS, (updated) => {
            renderFields(updated);
            showStatus('Настройки загружены!');
          });
        });
      } catch (err) {
        showStatus('Ошибка файла JSON', true);
      } finally {
        importFile.value = '';
      }
    };
    reader.readAsText(file);
  });
});
