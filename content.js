let currentVideoId = null;
let adSegments = [];
let toastTimeout = null;
let qualitySetForVideo = null;
let activeEventRendered = null;

let prefs = {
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
  gridSize: 'default',
  avatarSize: 'default',
  hideTitles: false,
  hideMeta: false,
  swapComments: false,
  hubBottom: false
};

function isContextValid() {
  return typeof chrome !== 'undefined' && chrome.runtime && !!chrome.runtime.id;
}

function hexToRgb(hex) {
  const clean = (hex || '#00ff66').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (isNaN(num)) return '0, 255, 102';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

if (isContextValid() && chrome.storage) {
  chrome.storage.local.get(prefs, (loaded) => {
    prefs = { ...prefs, ...loaded };
    applyVisualSettings();
  });

  chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) {
      prefs[key] = changes[key].newValue;
    }
    applyVisualSettings();
  });
}

function isYouTube() {
  return window.location.hostname.includes('youtube.com');
}

function getVideoId() {
  if (!isYouTube()) return null;
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('v');
}

async function fetchSegments(videoId) {
  try {
    const base = ['https:', '', 'sponsor.ajay.app', 'api', 'skipSegments'].join('/');
    const apiUrl = `${base}?videoID=${videoId}&category=sponsor`;
    const response = await fetch(apiUrl);
    if (!response.ok) return [];
    const data = await response.json();
    return data.map(item => ({
      start: item.segment[0],
      end: item.segment[1],
      skipped: false
    }));
  } catch (e) {
    return [];
  }
}

function showToast(text, segmentRef = null) {
  const player = document.querySelector('#movie_player');
  const video = document.querySelector('video');
  if (!player) return;

  let toast = document.querySelector('.vibe-skip-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'vibe-skip-toast';
    player.appendChild(toast);
  }

  toast.innerHTML = `<span>${text}</span>`;

  if (segmentRef !== null && video) {
    const btn = document.createElement('button');
    btn.className = 'vibe-undo-btn';
    btn.textContent = 'Вернуть';
    btn.onclick = () => {
      segmentRef.skipped = true;
      video.currentTime = segmentRef.start;
      toast.style.opacity = '0';
    };
    toast.appendChild(btn);
  }

  toast.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.style.opacity = '0';
  }, 3200);
}

function setOptimalQuality() {
  const settingsBtn = document.querySelector('.ytp-settings-button');
  if (!settingsBtn) return;

  const limit = Number(prefs.maxQuality) || 1440;
  settingsBtn.click();

  setTimeout(() => {
    const menuItems = Array.from(document.querySelectorAll('.ytp-menuitem'));
    const qualityItem = menuItems.find(el =>
      el.textContent.includes('Качество') || el.textContent.includes('Quality')
    );

    if (qualityItem) {
      qualityItem.click();
      setTimeout(() => {
        const qualityOptions = Array.from(document.querySelectorAll('.ytp-quality-menu .ytp-menuitem'));
        let targetOption = null;
        let selectedLabel = '';

        for (const opt of qualityOptions) {
          const match = opt.textContent.trim().match(/(\d{3,4})p/);
          if (match) {
            const res = parseInt(match[1], 10);
            if (res <= limit) {
              targetOption = opt;
              selectedLabel = `${res}p`;
              break;
            }
          }
        }

        if (targetOption) {
          targetOption.click();
          showToast(`Качество: ${selectedLabel}`);
        } else {
          settingsBtn.click();
        }
      }, 150);
    } else {
      settingsBtn.click();
    }
  }, 150);
}

function drawMarkers(video) {
  const progressBar = document.querySelector('.ytp-progress-bar');
  if (!progressBar || !video.duration) return;

  document.querySelectorAll('.vibe-green-dot, .vibe-green-range').forEach(el => el.remove());
  if (!prefs.skipSponsor) return;

  adSegments.forEach(segment => {
    if (segment.end <= video.duration) {
      const startPercent = (segment.start / video.duration) * 100;
      const endPercent = (segment.end / video.duration) * 100;

      const range = document.createElement('div');
      range.className = 'vibe-green-range';
      range.style.left = `${startPercent}%`;
      range.style.width = `${Math.max(endPercent - startPercent, 0.3)}%`;
      progressBar.appendChild(range);

      const dot = document.createElement('div');
      dot.className = 'vibe-green-dot';
      dot.style.left = `${endPercent}%`;
      progressBar.appendChild(dot);
    }
  });
}

function injectPlayerTools() {
  const rightControls = document.querySelector('.ytp-right-controls');
  const video = document.querySelector('video');
  if (!rightControls || !video || document.getElementById('vibe-snap-btn')) return;

  const snapBtn = document.createElement('button');
  snapBtn.id = 'vibe-snap-btn';
  snapBtn.className = 'ytp-button vibe-snap-btn';
  snapBtn.title = 'Скриншот кадра (STube)';
  snapBtn.textContent = '📷';
  snapBtn.onclick = () => {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const link = document.createElement('a');
    link.download = `STube_${Math.floor(video.currentTime)}s.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Скриншот сохранён');
  };

  const audioBtn = document.createElement('button');
  audioBtn.id = 'vibe-audio-btn';
  audioBtn.className = 'ytp-button vibe-snap-btn';
  audioBtn.title = 'Ночной режим звука';
  audioBtn.textContent = '🎧';
  audioBtn.onclick = () => {
    if (!video.dataset.vibeAudioHooked) {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const source = ctx.createMediaElementSource(video);
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -35;
        compressor.knee.value = 30;
        compressor.ratio.value = 10;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.25;
        source.connect(compressor);
        compressor.connect(ctx.destination);
        video.dataset.vibeAudioHooked = 'true';
        audioBtn.style.filter = 'drop-shadow(0 0 8px var(--stube-accent))';
        showToast('Ночной режим звука ВКЛ');
      } catch (e) {
        showToast('Аудио-фильтр уже активен');
      }
    } else {
      showToast('Ночной режим уже работает');
    }
  };

  rightControls.prepend(audioBtn);
  rightControls.prepend(snapBtn);
}
// Турбо-скорость 2.5x при удержании Пробела
let spaceHoldTimer = null;
let isTurboActive = false;

document.addEventListener('keydown', (e) => {
  if (!isYouTube()) return;
  if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    const video = document.querySelector('video');
    if (!video || e.repeat) return;

    spaceHoldTimer = setTimeout(() => {
      isTurboActive = true;
      video.playbackRate = 2.5;
      const player = document.querySelector('#movie_player');
      if (player) {
        let badge = document.getElementById('vibe-speed-badge');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'vibe-speed-badge';
          badge.textContent = '2.5x ТУРБО';
          player.appendChild(badge);
        }
        badge.style.display = 'block';
      }
    }, 280);
  }
}, true);

document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    clearTimeout(spaceHoldTimer);
    if (isTurboActive) {
      e.preventDefault();
      e.stopPropagation();
      isTurboActive = false;
      const video = document.querySelector('video');
      if (video) video.playbackRate = 1.0;
      const badge = document.getElementById('vibe-speed-badge');
      if (badge) badge.style.display = 'none';
    }
  }
}, true);

// Анти-пауза («Вы ещё смотрите?»)
setInterval(() => {
  if (!isContextValid() || document.hidden || !isYouTube()) return;
  const confirmBtn = document.querySelector('yt-confirm-dialog-renderer #confirm-button button');
  if (confirmBtn && confirmBtn.offsetParent !== null) {
    confirmBtn.click();
  }
}, 2000);

// Основной цикл: реклама блогеров + автокачество
async function initProFeatures() {
  if (!isContextValid() || document.hidden || !isYouTube()) return;
  const videoId = getVideoId();
  const video = document.querySelector('video');

  if (!videoId || !video) return;

  injectPlayerTools();

  if (videoId !== currentVideoId) {
    currentVideoId = videoId;
    adSegments = [];
    document.querySelectorAll('.vibe-green-dot, .vibe-green-range').forEach(el => el.remove());

    if (prefs.skipSponsor) {
      adSegments = await fetchSegments(videoId);
      if (adSegments.length > 0) {
        showToast(`Найдено интеграций: ${adSegments.length}`);
      }
    }

    if (qualitySetForVideo !== videoId) {
      qualitySetForVideo = videoId;
      setTimeout(setOptimalQuality, 1800);
    }
  }

  if (adSegments.length > 0 && video.duration) {
    drawMarkers(video);
  }

  if (!video.dataset.vibeHooked) {
    video.dataset.vibeHooked = 'true';

    video.addEventListener('timeupdate', () => {
      if (!prefs.skipSponsor) return;
      const now = video.currentTime;
      for (const seg of adSegments) {
        if (!seg.skipped && now >= seg.start && now < seg.end - 0.4) {
          seg.skipped = true;
          video.currentTime = seg.end;
          showToast('Интеграция пропущена', seg);
        }
      }
    });
  }
}

// Праздники и сезоны
const EVENTS_CONFIG = {
  newyear: {
    emoji: '🎄',
    title: 'С Новым Годом!',
    sub: 'Пусть интернет летает, а реклама никогда не мешает',
    particle: '❄️',
    bulbs: ['#ff3b3b', '#00ff66', '#ffd700', '#00d4ff', '#ff00ff']
  },
  halloween: {
    emoji: '🎃',
    title: 'Жуткого Хэллоуина!',
    sub: 'Интеграции изгнаны из этого плеера',
    particle: '🦇',
    bulbs: ['#ff6600', '#9d00ff', '#ff6600', '#00ff66']
  },
  autumn: {
    emoji: '🍂',
    title: 'Уютной Осени!',
    sub: 'Самое время заварить чай и включить длинный разбор',
    particle: '🍁',
    bulbs: null
  },
  summer: {
    emoji: '🌴',
    title: 'Жаркого Лета!',
    sub: 'Максимум вайба и никакого спама',
    particle: '✨',
    bulbs: null
  },
  neon: {
    emoji: null,
    particle: null,
    bulbs: null
  }
};

function getResolvedEvent() {
  if (prefs.eventTheme && prefs.eventTheme !== 'auto') {
    return prefs.eventTheme;
  }
  const month = new Date().getMonth();
  if (month === 11 || month === 0 || month === 1) return 'newyear';
  if (month === 9) return 'halloween';
  if (month === 8 || month === 10) return 'autumn';
  if (month >= 5 && month <= 7) return 'summer';
  return 'neon';
}
function applyLayoutSwap() {
  const comments = document.querySelector('ytd-watch-flexy #comments');
  const related = document.querySelector('ytd-watch-flexy #related');
  const primaryInner = document.querySelector('ytd-watch-flexy #primary-inner');
  const secondaryInner = document.querySelector('ytd-watch-flexy #secondary-inner');

  if (!comments || !related || !primaryInner || !secondaryInner) return;

  if (prefs.swapComments) {
    if (comments.parentElement !== secondaryInner) {
      secondaryInner.prepend(comments);
      primaryInner.appendChild(related);
    }
  } else {
    if (comments.parentElement !== primaryInner) {
      primaryInner.appendChild(comments);
      secondaryInner.appendChild(related);
    }
  }
}

function applyVisualSettings() {
  if (!document.body || !isYouTube()) return;

  const root = document.documentElement;
  const accent = prefs.customAccent || '#00ff66';
  root.style.setProperty('--stube-accent', accent);
  root.style.setProperty('--stube-accent-rgb', hexToRgb(accent));

  let bg = '#07090e';
  if (prefs.useCustomBg && prefs.customBg) {
    bg = prefs.customBg;
  } else if (prefs.surfaceTheme === 'amoled') {
    bg = '#000000';
  }
  root.style.setProperty('--stube-bg', bg);

  const eventKey = getResolvedEvent();
  document.body.classList.remove(
    'vibe-event-newyear', 'vibe-event-halloween',
    'vibe-event-autumn', 'vibe-event-summer', 'vibe-event-neon',
    'vibe-surface-glass', 'vibe-surface-amoled', 'vibe-surface-glassmorphism', 'vibe-surface-off',
    'vibe-grid-large', 'vibe-grid-huge',
    'vibe-avatar-large', 'vibe-avatar-hidden'
  );

  document.body.classList.add(`vibe-event-${eventKey}`);
  document.body.classList.add(`vibe-surface-${prefs.surfaceTheme || 'glass'}`);

  if (prefs.gridSize === 'large') document.body.classList.add('vibe-grid-large');
  if (prefs.gridSize === 'huge') document.body.classList.add('vibe-grid-huge');

  if (prefs.avatarSize === 'large') document.body.classList.add('vibe-avatar-large');
  if (prefs.avatarSize === 'hidden') document.body.classList.add('vibe-avatar-hidden');

  document.body.classList.toggle('vibe-hide-titles', !!prefs.hideTitles);
  document.body.classList.toggle('vibe-hide-meta', !!prefs.hideMeta);
  document.body.classList.toggle('vibe-show-shorts', !prefs.hideShorts);

  applyLayoutSwap();

  const hub = document.getElementById('vibe-content-hub');
  const primaryContainer = document.querySelector('ytd-browse[page-subtype="home"] #primary');
  if (hub && primaryContainer) {
    const isHome = window.location.pathname === '/' || window.location.pathname === '';
    hub.style.display = (isHome && prefs.showHub) ? 'flex' : 'none';
    if (prefs.hubBottom && primaryContainer.lastElementChild !== hub) {
      primaryContainer.appendChild(hub);
    } else if (!prefs.hubBottom && primaryContainer.firstElementChild !== hub) {
      primaryContainer.prepend(hub);
    }
  }

  if (activeEventRendered !== eventKey) {
    activeEventRendered = eventKey;
    renderEventEffects(eventKey);
  }
}

function renderEventEffects(eventKey) {
  document.getElementById('vibe-garland')?.remove();
  document.getElementById('vibe-particles-container')?.remove();

  const cfg = EVENTS_CONFIG[eventKey] || EVENTS_CONFIG.neon;

  if (cfg.bulbs) {
    const garland = document.createElement('div');
    garland.id = 'vibe-garland';
    for (let i = 0; i < 24; i++) {
      const bulb = document.createElement('div');
      bulb.className = 'vibe-bulb';
      const color = cfg.bulbs[i % cfg.bulbs.length];
      bulb.style.backgroundColor = color;
      bulb.style.boxShadow = `0 0 10px ${color}`;
      bulb.style.animationDelay = `${(i % 5) * 0.25}s`;
      garland.appendChild(bulb);
    }
    document.body.appendChild(garland);
  }

  if (cfg.particle) {
    const container = document.createElement('div');
    container.id = 'vibe-particles-container';
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('div');
      p.className = 'vibe-particle';
      p.textContent = cfg.particle;
      p.style.left = `${Math.random() * 100}%`;
      p.style.fontSize = `${12 + Math.random() * 12}px`;
      p.style.opacity = `${0.45 + Math.random() * 0.45}`;
      p.style.animationDuration = `${7 + Math.random() * 7}s`;
      p.style.animationDelay = `${Math.random() * 5}s`;
      container.appendChild(p);
    }
    document.body.appendChild(container);
  }
}

function injectEventCard() {
  const isHome = window.location.pathname === '/' || window.location.pathname === '';
  const eventKey = getResolvedEvent();
  const cfg = EVENTS_CONFIG[eventKey];

  const firstItem = document.querySelector('ytd-browse[page-subtype="home"] ytd-rich-item-renderer');
  if (!firstItem) return;

  const existingCard = firstItem.querySelector('#vibe-event-card');

  if (!isHome || !cfg || !cfg.emoji) {
    if (existingCard) existingCard.remove();
    return;
  }

  if (!existingCard) {
    const card = document.createElement('div');
    card.id = 'vibe-event-card';
    firstItem.appendChild(card);
  }

  const card = firstItem.querySelector('#vibe-event-card');
  if (card.dataset.event !== eventKey) {
    card.dataset.event = eventKey;
    card.innerHTML = `
      <div class="vibe-event-emoji">${cfg.emoji}</div>
      <div class="vibe-event-title">${cfg.title}</div>
      <div class="vibe-event-sub">${cfg.sub}</div>
    `;
  }
}

// STube Content Hub (на главной)
const POPULAR_GAMES = [
  'CS2', 'Dota 2', 'Minecraft', 'GTA V', 'Valorant',
  'Rust', 'Elden Ring', 'Cyberpunk 2077', 'Roblox', 'STALKER 2'
];

const DURATION_SP = {
  any: '',
  short: 'EgIYAQ%3D%3D',
  medium: 'EgIYAw%3D%3D',
  long: 'EgIYAg%3D%3D'
};

function launchSmartSearch(gameName, mode, duration) {
  const cleanGame = gameName.trim();
  if (!cleanGame) return;

  const antiSpam = '-shorts -#shorts -тиктоки -нарезка';
  let query = cleanGame;

  if (mode === 'unique') {
    query = `${cleanGame} (обзор OR история OR разбор OR эксперимент OR приколы) ${antiSpam}`;
  } else if (mode === 'memes') {
    query = `${cleanGame} (смешные моменты OR монтаж OR exe OR угар) ${antiSpam}`;
  } else if (mode === 'gameplay') {
    query = `${cleanGame} (прохождение OR геймплей OR фишки) ${antiSpam}`;
  } else {
    query = `${cleanGame} ${antiSpam}`;
  }

  const encoded = encodeURIComponent(query);
  const spCode = DURATION_SP[duration] || '';
  const spQuery = spCode ? `&sp=${spCode}` : '';

  window.location.href = `/results?search_query=${encoded}${spQuery}`;
}

function injectContentHub() {
  if (!isContextValid() || document.hidden || !isYouTube()) return;

  applyVisualSettings();
  injectEventCard();

  const isHome = window.location.pathname === '/' || window.location.pathname === '';
  const existingHub = document.getElementById('vibe-content-hub');

  if (!isHome || !prefs.showHub) {
    if (existingHub) existingHub.style.display = 'none';
    return;
  }

  const primaryContainer = document.querySelector('ytd-browse[page-subtype="home"] #primary');
  if (!primaryContainer) return;

  if (existingHub) {
    existingHub.style.display = 'flex';
    return;
  }

  const hub = document.createElement('div');
  hub.id = 'vibe-content-hub';

  hub.innerHTML = `
    <div class="vibe-hub-top">
      <div class="vibe-hub-title">STUBE GAMES & CONTENT HUB</div>
      <div class="vibe-hub-search-row">
        <input type="text" id="vibe-game-input" placeholder="Введи игру или тему..." />
        <select id="vibe-mode-select" class="vibe-mode-select">
          <option value="unique">Без копипасты</option>
          <option value="memes">Угар / .exe монтаж</option>
          <option value="gameplay">Геймплей / Фишки</option>
          <option value="raw">Обычный поиск</option>
        </select>
        <select id="vibe-duration-select" class="vibe-mode-select">
          <option value="any">Любая длина</option>
          <option value="short">До 4 мин</option>
          <option value="medium">4–20 мин (под еду)</option>
          <option value="long">20+ мин (длинные)</option>
        </select>
        <button id="vibe-search-btn">Найти</button>
      </div>
    </div>
    <div class="vibe-games-pills" id="vibe-games-pills"></div>
  `;

  if (prefs.hubBottom) {
    primaryContainer.appendChild(hub);
  } else {
    primaryContainer.prepend(hub);
  }

  const input = document.getElementById('vibe-game-input');
  const modeSelect = document.getElementById('vibe-mode-select');
  const durationSelect = document.getElementById('vibe-duration-select');
  const btn = document.getElementById('vibe-search-btn');
  const pillsContainer = document.getElementById('vibe-games-pills');

  POPULAR_GAMES.forEach(game => {
    const pill = document.createElement('button');
    pill.className = 'vibe-pill';
    pill.textContent = game;
    pill.onclick = () => launchSmartSearch(game, modeSelect.value, durationSelect.value);
    pillsContainer.appendChild(pill);
  });

  btn.onclick = () => launchSmartSearch(input.value, modeSelect.value, durationSelect.value);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') launchSmartSearch(input.value, modeSelect.value, durationSelect.value);
  });
}

// Плавные переходы между страницами + применение STube Animations и пресетов
window.addEventListener('yt-navigate-start', () => {
  if (!isContextValid() || !prefs.enableAnimations) return;
  const pageManager = document.querySelector('ytd-page-manager');
  if (pageManager) pageManager.classList.add('vibe-page-leaving');
});

window.addEventListener('yt-navigate-finish', () => {
  if (!isContextValid()) return;
  const pageManager = document.querySelector('ytd-page-manager');
  if (pageManager) {
    setTimeout(() => pageManager.classList.remove('vibe-page-leaving'), 60);
  }
  initProFeatures();
  injectContentHub();
});

// Синхронизация новых классов анимаций и пресетов поверх applyVisualSettings
const _origApplyVisuals = applyVisualSettings;
applyVisualSettings = function () {
  _origApplyVisuals();
  if (!document.body || !isYouTube()) return;
  document.body.classList.toggle('vibe-animations', prefs.enableAnimations !== false);
  document.body.classList.toggle('vibe-surface-classic', prefs.surfaceTheme === 'classic');
  document.body.classList.toggle('vibe-grid-compact', prefs.gridSize === 'compact');
};

const mainLoop = setInterval(() => {
  if (!isContextValid()) {
    clearInterval(mainLoop);
    return;
  }
  initProFeatures();
  injectContentHub();
}, 2000);
