// ==UserScript==
// @name         STube Mobile Studio (iOS & Android)
// @namespace    https://github.com
// @version      4.0
// @description  STube Studio v2.0 для мобильных: AMOLED Black, свои цвета, шрифты, логотип, экспорт JSON, 2.5x тап и пропуск рекламы
// @include      *youtube.com*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const Storage = {
    get(key, def) {
      try {
        const val = localStorage.getItem('syt_' + key);
        return val !== null ? JSON.parse(val) : def;
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem('syt_' + key, JSON.stringify(val)); } catch (e) {}
    }
  };

  let prefs = {
    eventTheme: Storage.get('eventTheme', 'auto'),
    surfaceTheme: Storage.get('surfaceTheme', 'glass'),
    customAccent: Storage.get('customAccent', '#00ff66'),
    fontFamily: Storage.get('fontFamily', 'default'),
    borderRadius: Storage.get('borderRadius', 14),
    customLogoText: Storage.get('customLogoText', ''),
    neonIcons: Storage.get('neonIcons', false),
    skipSponsor: Storage.get('skipSponsor', true),
    skipYtAds: Storage.get('skipYtAds', true),
    hideShorts: Storage.get('hideShorts', true),
    hideTitles: Storage.get('hideTitles', false),
    hideMeta: Storage.get('hideMeta', false)
  };

  const FONTS_MAP = {
    default: 'inherit',
    mono: '"JetBrains Mono", Consolas, monospace',
    rounded: '"Comfortaa", "Trebuchet MS", sans-serif',
    serif: 'Georgia, serif',
    comic: '"Comic Sans MS", cursive'
  };

  const style = document.createElement('style');
  style.textContent = `
    :root {
      --syt-accent: #00ff66;
      --syt-bg: #07090e;
      --syt-radius: 14px;
      --syt-font: inherit;
    }
    html, body, ytm-app, ytd-app, ytm-browse, ytm-watch {
      background-color: var(--syt-bg) !important;
    }
    ytm-mobile-topbar-renderer, #masthead-container {
      background: rgba(10, 14, 23, 0.85) !important;
      -webkit-backdrop-filter: blur(16px) !important;
      backdrop-filter: blur(16px) !important;
      border-bottom: 1px solid var(--syt-accent) !important;
    }
    body.syt-amoled ytm-mobile-topbar-renderer,
    body.syt-amoled #masthead-container {
      background: rgba(0, 0, 0, 0.94) !important;
    }
    body.syt-custom-font, body.syt-custom-font * {
      font-family: var(--syt-font) !important;
    }
    ytm-media-item .media-item-thumbnail-container,
    ytd-thumbnail, .yt-core-image {
      border-radius: var(--syt-radius) !important;
      overflow: hidden !important;
    }
    body.syt-neon-icons c3-icon,
    body.syt-neon-icons yt-icon,
    body.syt-neon-icons svg {
      color: var(--syt-accent) !important;
      fill: var(--syt-accent) !important;
    }
    .syt-custom-logo {
      font-size: 18px !important;
      font-weight: 900 !important;
      color: var(--syt-accent) !important;
      text-shadow: 0 0 10px var(--syt-accent) !important;
      padding-left: 8px !important;
    }
    body.syt-hide-shorts ytm-reel-shelf-renderer,
    body.syt-hide-shorts ytd-rich-shelf-renderer[is-shorts] {
      display: none !important;
    }
    body.syt-hide-shorts ytm-pivot-bar-item-renderer:has(.pivot-shorts) {
      display: none !important;
    }
    body.syt-hide-titles .media-item-headline,
    body.syt-hide-titles ytm-media-item h3,
    body.syt-hide-titles #video-title {
      display: none !important;
    }
    body.syt-hide-meta ytm-badge-and-byline-renderer,
    body.syt-hide-meta #metadata-line {
      display: none !important;
    }
    #syt-fab-btn {
      position: fixed; bottom: 72px; right: 14px; width: 44px; height: 44px;
      border-radius: 50%; background: rgba(10, 14, 23, 0.92); border: 1px solid var(--syt-accent);
      color: var(--syt-accent); font-size: 20px; z-index: 99999; box-shadow: 0 0 14px var(--syt-accent);
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    #syt-mobile-menu {
      position: fixed; bottom: 125px; right: 14px; width: 265px; max-height: 65vh; overflow-y: auto;
      padding: 14px; background: rgba(10, 14, 23, 0.96); -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--syt-accent); border-radius: 14px; color: #fff;
      font-family: -apple-system, sans-serif; font-size: 12.5px; z-index: 99999;
      display: none; flex-direction: column; gap: 9px;
    }
    .syt-row { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .syt-row select, .syt-row input[type="text"] {
      background: #121826; color: var(--syt-accent); border: 1px solid rgba(255,255,255,0.25);
      border-radius: 6px; padding: 3px 6px; font-size: 11.5px; max-width: 125px;
    }
    .syt-row input[type="checkbox"] { accent-color: var(--syt-accent); width: 16px; height: 16px; }
    .syt-backup { display: flex; gap: 6px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.15); }
    .syt-btn {
      flex: 1; background: #121826; color: var(--syt-accent); border: 1px solid rgba(255,255,255,0.25);
      border-radius: 6px; padding: 6px; font-size: 11px; font-weight: 700; cursor: pointer;
    }
    #syt-speed-badge {
      position: fixed; top: 64px; left: 50%; transform: translateX(-50%);
      background: rgba(10, 14, 23, 0.9); border: 1px solid var(--syt-accent); color: var(--syt-accent);
      padding: 5px 14px; border-radius: 18px; font-size: 13px; font-weight: bold;
      z-index: 99999; pointer-events: none; display: none;
    }
    #vibe-garland {
      position: fixed; top: 48px; left: 0; width: 100%; height: 16px;
      display: flex; justify-content: space-around; pointer-events: none; z-index: 9990;
    }
    .vibe-bulb { width: 9px; height: 12px; border-radius: 50%; animation: sytGlow 1.3s infinite alternate; }
    @keyframes sytGlow { 0% { opacity: 0.4; } 100% { opacity: 1; } }
    ytm-watch #vibe-garland, :fullscreen #vibe-garland, :-webkit-full-screen #vibe-garland {
      display: none !important;
    }
  `;
  document.documentElement.appendChild(style);

  // Ускорение 2.5x при удержании пальца на плеере
  let touchTimer = null;
  let isTouchTurbo = false;

  document.addEventListener('touchstart', (e) => {
    const video = document.querySelector('video');
    if (!video || !e.target.closest('video, #player, .html5-video-player')) return;
    touchTimer = setTimeout(() => {
      isTouchTurbo = true;
      video.playbackRate = 2.5;
      let badge = document.getElementById('syt-speed-badge');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'syt-speed-badge';
        badge.textContent = '⚡ 2.5x ТУРБО';
        document.body.appendChild(badge);
      }
      badge.style.display = 'block';
    }, 350);
  }, { passive: true });

  const stopTouchTurbo = () => {
    clearTimeout(touchTimer);
    if (isTouchTurbo) {
      isTouchTurbo = false;
      const video = document.querySelector('video');
      if (video) video.playbackRate = 1.0;
      const badge = document.getElementById('syt-speed-badge');
      if (badge) badge.style.display = 'none';
    }
  };
  document.addEventListener('touchend', stopTouchTurbo, { passive: true });
  document.addEventListener('touchcancel', stopTouchTurbo, { passive: true });
  // Плавающая кнопка и меню STube Mobile Studio v4.0
  function injectMobileMenu() {
    if (document.getElementById('syt-fab-btn') || !document.body) return;

    const btn = document.createElement('div');
    btn.id = 'syt-fab-btn';
    btn.textContent = '⚡';

    const menu = document.createElement('div');
    menu.id = 'syt-mobile-menu';
    menu.innerHTML = `
      <div style="color:var(--syt-accent);font-weight:bold;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:6px;">⚡ STube Mobile Studio v4.0</div>
      <div class="syt-row">
        <span>🎨 Поверхность</span>
        <select id="syt-m-surface">
          <option value="glass">Neon Glass</option>
          <option value="amoled">AMOLED Black</option>
        </select>
      </div>
      <div class="syt-row">
        <span>🌈 Цвет неона</span>
        <input type="color" id="syt-m-accent" style="width:36px;height:24px;border:none;background:none;">
      </div>
      <div class="syt-row">
        <span>🔤 Шрифт</span>
        <select id="syt-m-font">
          <option value="default">Стандарт</option>
          <option value="mono">JetBrains / Код</option>
          <option value="rounded">Округлый</option>
          <option value="serif">Газетный</option>
          <option value="comic">Мемный</option>
        </select>
      </div>
      <div class="syt-row">
        <span>🏷️ Логотип</span>
        <input type="text" id="syt-m-logo" placeholder="STube">
      </div>
      <div class="syt-row">
        <span>🎉 Сезон</span>
        <select id="syt-m-theme">
          <option value="auto">Авто</option>
          <option value="newyear">🎄 Новый год</option>
          <option value="halloween">🎃 Хэллоуин</option>
          <option value="neon">⚡ Без эффектов</option>
        </select>
      </div>
      <div class="syt-row"><span>✨ Неон иконки</span><input type="checkbox" id="syt-m-icons"></div>
      <div class="syt-row"><span>🟢 Спонсоры</span><input type="checkbox" id="syt-m-sp"></div>
      <div class="syt-row"><span>🚫 Реклама YT</span><input type="checkbox" id="syt-m-yt"></div>
      <div class="syt-row"><span>✂️ Без Shorts</span><input type="checkbox" id="syt-m-sh"></div>
      <div class="syt-row"><span>🙈 Без названий</span><input type="checkbox" id="syt-m-titles"></div>
      <div class="syt-row"><span>🫥 Без каналов/дат</span><input type="checkbox" id="syt-m-meta"></div>
      <div class="syt-backup">
        <button type="button" class="syt-btn" id="syt-m-export">📥 Экспорт JSON</button>
        <button type="button" class="syt-btn" id="syt-m-import">📤 Импорт JSON</button>
        <input type="file" id="syt-m-file" accept=".json" style="display:none;">
      </div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(menu);

    btn.onclick = () => {
      menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    };

    const syncInputs = () => {
      const setVal = (id, key, isCheck) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (isCheck) el.checked = !!prefs[key]; else el.value = prefs[key];
      };
      setVal('syt-m-surface', 'surfaceTheme', false);
      setVal('syt-m-accent', 'customAccent', false);
      setVal('syt-m-font', 'fontFamily', false);
      setVal('syt-m-logo', 'customLogoText', false);
      setVal('syt-m-theme', 'eventTheme', false);
      setVal('syt-m-icons', 'neonIcons', true);
      setVal('syt-m-sp', 'skipSponsor', true);
      setVal('syt-m-yt', 'skipYtAds', true);
      setVal('syt-m-sh', 'hideShorts', true);
      setVal('syt-m-titles', 'hideTitles', true);
      setVal('syt-m-meta', 'hideMeta', true);
    };

    const bind = (id, key, isCheck) => {
      const el = document.getElementById(id);
      if (!el) return;
      const ev = (el.type === 'color' || el.type === 'text') ? 'input' : 'change';
      el.addEventListener(ev, () => {
        prefs[key] = isCheck ? el.checked : el.value;
        Storage.set(key, prefs[key]);
        applyState();
      });
    };

    syncInputs();
    bind('syt-m-surface', 'surfaceTheme', false);
    bind('syt-m-accent', 'customAccent', false);
    bind('syt-m-font', 'fontFamily', false);
    bind('syt-m-logo', 'customLogoText', false);
    bind('syt-m-theme', 'eventTheme', false);
    bind('syt-m-icons', 'neonIcons', true);
    bind('syt-m-sp', 'skipSponsor', true);
    bind('syt-m-yt', 'skipYtAds', true);
    bind('syt-m-sh', 'hideShorts', true);
    bind('syt-m-titles', 'hideTitles', true);
    bind('syt-m-meta', 'hideMeta', true);

    document.getElementById('syt-m-export').onclick = () => {
      const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stube-studio-mobile.json';
      a.click();
      URL.revokeObjectURL(url);
    };

    const fileInput = document.getElementById('syt-m-file');
    document.getElementById('syt-m-import').onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed || typeof parsed !== 'object') return;
          Object.keys(prefs).forEach((k) => {
            if (k in parsed) {
              prefs[k] = parsed[k];
              Storage.set(k, prefs[k]);
            }
          });
          syncInputs();
          applyState();
          alert('Пресет STube Studio загружен!');
        } catch (err) {
          alert('Ошибка файла JSON');
        } finally {
          fileInput.value = '';
        }
      };
      reader.readAsText(file);
    };
  }
  function applyMobileLogo() {
    const logoHost = document.querySelector('ytm-mobile-topbar-renderer .mobile-topbar-header-endpoint, ytd-topbar-logo-renderer #logo');
    if (!logoHost) return;
    const text = (prefs.customLogoText || '').trim();
    const nativeLogo = logoHost.querySelector('c3-icon, ytd-logo, svg');
    let badge = logoHost.querySelector('.syt-custom-logo');

    if (text) {
      if (nativeLogo) nativeLogo.style.display = 'none';
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'syt-custom-logo';
        logoHost.appendChild(badge);
      }
      if (badge.textContent !== text) badge.textContent = text;
    } else {
      if (nativeLogo) nativeLogo.style.display = '';
      if (badge) badge.remove();
    }
  }

  function syncClasses() {
    if (!document.body) return;
    const root = document.documentElement;
    root.style.setProperty('--syt-accent', prefs.customAccent || '#00ff66');
    root.style.setProperty('--syt-bg', prefs.surfaceTheme === 'amoled' ? '#000000' : '#07090e');
    root.style.setProperty('--syt-radius', `${prefs.borderRadius || 14}px`);

    const isCustomFont = prefs.fontFamily && prefs.fontFamily !== 'default';
    document.body.classList.toggle('syt-custom-font', isCustomFont);
    if (isCustomFont) root.style.setProperty('--syt-font', FONTS_MAP[prefs.fontFamily] || 'inherit');

    document.body.classList.toggle('syt-amoled', prefs.surfaceTheme === 'amoled');
    document.body.classList.toggle('syt-neon-icons', !!prefs.neonIcons);
    document.body.classList.toggle('syt-hide-shorts', !!prefs.hideShorts);
    document.body.classList.toggle('syt-hide-titles', !!prefs.hideTitles);
    document.body.classList.toggle('syt-hide-meta', !!prefs.hideMeta);
    applyMobileLogo();
  }

  function applyState() {
    if (!document.body) return;
    syncClasses();

    const month = new Date().getMonth();
    const theme = prefs.eventTheme === 'auto'
      ? ([11, 0, 1].includes(month) ? 'newyear' : (month === 9 ? 'halloween' : 'neon'))
      : prefs.eventTheme;

    document.getElementById('vibe-garland')?.remove();
    if (theme === 'newyear' || theme === 'halloween') {
      const colors = theme === 'newyear' ? ['#ff3b3b', '#00ff66', '#ffd700', '#00d4ff'] : ['#ff6600', '#9d00ff'];
      const g = document.createElement('div');
      g.id = 'vibe-garland';
      for (let i = 0; i < 18; i++) {
        const b = document.createElement('div');
        b.className = 'vibe-bulb';
        b.style.background = colors[i % colors.length];
        g.appendChild(b);
      }
      document.body.appendChild(g);
    }
  }

  // Пропуск рекламы YouTube и спонсорских интеграций
  let currentId = null;
  let segments = [];
  let mutedByScript = false;

  setInterval(async () => {
    injectMobileMenu();
    syncClasses();

    const video = document.querySelector('video');
    const player = document.querySelector('#movie_player');
    const isAd = player && player.classList.contains('ad-showing');

    if (prefs.skipYtAds && isAd && video) {
      if (!video.muted) {
        video.muted = true;
        mutedByScript = true;
      }
      if (isFinite(video.duration) && video.duration > 0) video.currentTime = video.duration;
      document.querySelectorAll('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button').forEach(b => b.click());
    } else if (!isAd && mutedByScript && video) {
      video.muted = false;
      mutedByScript = false;
    }

    const vid = new URLSearchParams(window.location.search).get('v');
    if (vid && vid !== currentId) {
      currentId = vid;
      segments = [];
      if (prefs.skipSponsor) {
        try {
          const url = ['https:', '', 'sponsor.ajay.app', 'api', 'skipSegments'].join('/') + `?videoID=${vid}&category=sponsor`;
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            segments = data.map(i => ({ start: i.segment[0], end: i.segment[1] }));
          }
        } catch (e) {}
      }
    }

    if (video && prefs.skipSponsor && segments.length > 0) {
      for (const s of segments) {
        if (video.currentTime >= s.start && video.currentTime < s.end - 0.4) {
          video.currentTime = s.end;
        }
      }
    }
  }, 500);

  setTimeout(applyState, 800);
})();
