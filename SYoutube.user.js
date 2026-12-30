// ==UserScript==
// @name         SYoutube Mobile (iOS & Android)
// @namespace    https://github.com
// @version      3.1
// @description  Пропуск рекламы блогеров и YouTube, неон-дизайн и сезоны для iOS WebKit и Android Chromium
// @include      *youtube.com*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // Хранилище настроек (работает и в Safari iOS, и в браузерах Android)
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
    skipSponsor: Storage.get('skipSponsor', true),
    skipYtAds: Storage.get('skipYtAds', true),
    hideShorts: Storage.get('hideShorts', true)
  };

  // Добавляем стили для WebKit (iOS) и Chromium (Android)
  const style = document.createElement('style');
  style.textContent = `
    html, body, ytm-app, ytd-app, ytm-browse, ytm-watch {
      background-color: #07090e !important;
    }
    ytm-mobile-topbar-renderer, #masthead-container {
      background: rgba(10, 14, 23, 0.85) !important;
      -webkit-backdrop-filter: blur(16px) !important;
      backdrop-filter: blur(16px) !important;
      border-bottom: 1px solid rgba(0, 255, 102, 0.25) !important;
    }
    body.syt-hide-shorts ytm-reel-shelf-renderer,
    body.syt-hide-shorts ytd-rich-shelf-renderer[is-shorts],
    body.syt-hide-shorts ytm-pivot-bar-item-renderer:has(.pivot-shorts) {
      display: none !important;
    }
    #syt-fab-btn {
      position: fixed; bottom: 72px; right: 14px; width: 44px; height: 44px;
      border-radius: 50%; background: rgba(10, 14, 23, 0.92); border: 1px solid #00ff66;
      color: #00ff66; font-size: 20px; z-index: 99999; box-shadow: 0 0 15px rgba(0,255,102,0.35);
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    #syt-mobile-menu {
      position: fixed; bottom: 125px; right: 14px; width: 250px; padding: 14px;
      background: rgba(10, 14, 23, 0.96); -webkit-backdrop-filter: blur(18px);
      border: 1px solid #00ff66; border-radius: 14px; color: #fff;
      font-family: -apple-system, sans-serif; font-size: 13px; z-index: 99999;
      display: none; flex-direction: column; gap: 10px;
    }
    .syt-row { display: flex; justify-content: space-between; align-items: center; }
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
  // Плавающая кнопка и меню настроек для iOS Safari и Android
  function injectMobileMenu() {
    if (document.getElementById('syt-fab-btn') || !document.body) return;

    const btn = document.createElement('div');
    btn.id = 'syt-fab-btn';
    btn.textContent = '⚡';

    const menu = document.createElement('div');
    menu.id = 'syt-mobile-menu';
    menu.innerHTML = `
      <div style="color:#00ff66;font-weight:bold;border-bottom:1px solid rgba(0,255,102,0.2);padding-bottom:6px;">⚡ SYoutube Mobile</div>
      <div class="syt-row">
        <span>🎉 Сезон</span>
        <select id="syt-m-theme" style="background:#121826;color:#00ff66;border:1px solid #00ff66;border-radius:6px;padding:3px;">
          <option value="auto">Авто</option>
          <option value="newyear">🎄 Новый год</option>
          <option value="halloween">🎃 Хэллоуин</option>
          <option value="neon">⚡ Неон</option>
        </select>
      </div>
      <div class="syt-row"><span>🟢 Спонсоры</span><input type="checkbox" id="syt-m-sp"></div>
      <div class="syt-row"><span>🚫 Реклама YT</span><input type="checkbox" id="syt-m-yt"></div>
      <div class="syt-row"><span>✂️ Без Shorts</span><input type="checkbox" id="syt-m-sh"></div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(menu);

    btn.onclick = () => {
      menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    };

    const bind = (id, key, isCheck) => {
      const el = document.getElementById(id);
      if (isCheck) el.checked = prefs[key]; else el.value = prefs[key];
      el.onchange = () => {
        prefs[key] = isCheck ? el.checked : el.value;
        Storage.set(key, prefs[key]);
        applyState();
      };
    };
    bind('syt-m-theme', 'eventTheme', false);
    bind('syt-m-sp', 'skipSponsor', true);
    bind('syt-m-yt', 'skipYtAds', true);
    bind('syt-m-sh', 'hideShorts', true);
  }

  // Применяем гирлянду и скрытие Shorts
  function applyState() {
    if (!document.body) return;
    document.body.classList.toggle('syt-hide-shorts', prefs.hideShorts);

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

  setInterval(async () => {
    injectMobileMenu();
    const video = document.querySelector('video');
    const player = document.querySelector('#movie_player');

    if (prefs.skipYtAds && player && player.classList.contains('ad-showing') && video) {
      video.muted = true;
      if (isFinite(video.duration) && video.duration > 0) video.currentTime = video.duration;
      document.querySelectorAll('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button').forEach(b => b.click());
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
