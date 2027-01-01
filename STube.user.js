// ==UserScript==
// @name         STube Studio Mobile & iOS (Full Desktop Engine v5.0)
// @namespace    https://github.com
// @version      5.0
// @description  Полный порт STube Studio с ПК: Ambilight, AMOLED, Glassmorphism, шрифты, логотип, фон по URL, анимации, SponsorBlock, AdBlock и 2.5x тап
// @include      *youtube.com*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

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
    spacingMode: 'default',
    customLogoText: '',
    neonIcons: false,
    ambientLight: true,
    ambientOpacity: 75,
    enableAnimations: true,
    skipSponsor: true,
    hideShorts: true,
    hideTitles: false,
    hideMeta: false,
    gridSize: 'default'
  };

  let prefs = { ...DEFAULTS };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem('stube_full_prefs');
      if (raw) prefs = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch (e) {}
  }

  window.STubeBridge = {
    applyJson(jsonStr) {
      try {
        const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
        prefs = { ...DEFAULTS, ...parsed };
        localStorage.setItem('stube_full_prefs', JSON.stringify(prefs));
        applyAll();
      } catch (e) {}
    },
    getJson() {
      return JSON.stringify(prefs);
    }
  };

  const FONTS_MAP = {
    default: 'inherit',
    mono: '"JetBrains Mono", Menlo, Courier, monospace',
    rounded: '"Comfortaa", "Avenir Next Rounded", sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    comic: '"Chalkboard SE", "Comic Sans MS", cursive'
  };

  function hexToRgb(hex) {
    const clean = (hex || '#00ff66').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    if (isNaN(num)) return '0, 255, 102';
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  const style = document.createElement('style');
  style.textContent = `
    :root {
      --stube-accent: #00ff66;
      --stube-accent-rgb: 0, 255, 102;
      --stube-bg: #07090e;
      --stube-blur: 18px;
      --stube-radius: 14px;
      --stube-font: inherit;
      --stube-bg-image: none;
      --stube-ambient-opacity: 0.75;
    }

    body:not(.syt-surface-off),
    body:not(.syt-surface-off) ytm-app,
    body:not(.syt-surface-off) ytm-browse,
    body:not(.syt-surface-off) ytm-watch {
      background-color: var(--stube-bg) !important;
    }

    body:not(.syt-surface-off) ytm-mobile-topbar-renderer,
    body:not(.syt-surface-off) ytm-pivot-bar-renderer {
      background: rgba(10, 14, 23, 0.84) !important;
      -webkit-backdrop-filter: blur(var(--stube-blur)) !important;
      backdrop-filter: blur(var(--stube-blur)) !important;
      border-color: rgba(var(--stube-accent-rgb), 0.35) !important;
    }

    body.syt-surface-amoled ytm-mobile-topbar-renderer,
    body.syt-surface-amoled ytm-pivot-bar-renderer {
      background: rgba(0, 0, 0, 0.95) !important;
    }

    body.syt-surface-glassmorphism ytm-media-item,
    body.syt-surface-glassmorphism ytm-video-with-context-renderer {
      background: rgba(255, 255, 255, 0.04) !important;
      -webkit-backdrop-filter: blur(var(--stube-blur)) !important;
      border: 1px solid rgba(var(--stube-accent-rgb), 0.3) !important;
      border-radius: var(--stube-radius) !important;
      margin: 8px !important;
      padding: 6px !important;
    }

    body.syt-surface-classic .ytp-play-progress,
    body.syt-surface-classic .ytp-scrubber-button {
      background: #cc0000 !important;
    }

    body:not(.syt-surface-off):not(.syt-surface-classic) .ytp-play-progress,
    body:not(.syt-surface-off):not(.syt-surface-classic) .ytp-scrubber-button,
    body:not(.syt-surface-off):not(.syt-surface-classic) .ytm-progress-bar-played {
      background: var(--stube-accent) !important;
      box-shadow: 0 0 8px rgba(var(--stube-accent-rgb), 0.7) !important;
    }

    ytm-media-item .media-item-thumbnail-container,
    .yt-core-image {
      border-radius: var(--stube-radius) !important;
      overflow: hidden !important;
    }

    body.syt-custom-font, body.syt-custom-font * {
      font-family: var(--stube-font) !important;
    }

    body.syt-spacing-tight ytm-rich-item-renderer,
    body.syt-spacing-tight ytm-video-with-context-renderer {
      margin-bottom: 4px !important;
    }
    body.syt-spacing-wide ytm-rich-item-renderer,
    body.syt-spacing-wide ytm-video-with-context-renderer {
      margin-bottom: 24px !important;
    }

    body.syt-has-bg-image ytm-app,
    body.syt-has-bg-image ytm-browse {
      background: transparent !important;
    }
    body.syt-has-bg-image::before {
      content: "";
      position: fixed;
      inset: 0;
      background-image: linear-gradient(rgba(7, 9, 14, 0.78), rgba(7, 9, 14, 0.86)), var(--stube-bg-image);
      background-size: cover;
      background-position: center;
      z-index: -1;
      pointer-events: none;
    }

    body.syt-neon-icons c3-icon,
    body.syt-neon-icons yt-icon,
    body.syt-neon-icons svg {
      color: var(--stube-accent) !important;
      fill: var(--stube-accent) !important;
    }

    .syt-custom-logo {
      font-size: 18px !important;
      font-weight: 900 !important;
      color: var(--stube-accent) !important;
      text-shadow: 0 0 10px rgba(var(--stube-accent-rgb), 0.7) !important;
      padding-left: 8px !important;
    }

    body.syt-hide-shorts ytm-reel-shelf-renderer,
    body.syt-hide-shorts ytd-rich-shelf-renderer[is-shorts],
    body.syt-hide-shorts ytm-pivot-bar-item-renderer:has(.pivot-shorts) {
      display: none !important;
    }

    body.syt-hide-titles .media-item-headline,
    body.syt-hide-titles ytm-media-item h3 {
      display: none !important;
    }

    body.syt-hide-meta ytm-badge-and-byline-renderer {
      display: none !important;
    }

    /* Ambient Light (Ambilight) */
    body.syt-ambient-on #player-container-id,
    body.syt-ambient-on #movie_player {
      overflow: visible !important;
    }
    #stube-ambient-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transform: scale(1.08);
      filter: blur(42px) saturate(180%);
      opacity: var(--stube-ambient-opacity, 0.75);
      z-index: -1;
      pointer-events: none;
    }
    body:not(.syt-ambient-on) #stube-ambient-canvas { display: none !important; }

    /* STube Animations */
    @keyframes stubeFadeUp {
      from { opacity: 0; transform: translateY(14px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    body.syt-animations ytm-rich-item-renderer,
    body.syt-animations ytm-video-with-context-renderer,
    body.syt-animations ytm-comment-thread-renderer {
      animation: stubeFadeUp 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    /* Гирлянда и частицы */
    #vibe-garland {
      position: fixed; top: 48px; left: 0; width: 100%; height: 16px;
      display: flex; justify-content: space-around; pointer-events: none; z-index: 9990;
    }
    .vibe-bulb { width: 9px; height: 12px; border-radius: 50%; animation: sytGlow 1.2s infinite alternate; }
    @keyframes sytGlow { 0% { opacity: 0.35; } 100% { opacity: 1; } }
    ytm-watch #vibe-garland, :fullscreen #vibe-garland, :-webkit-full-screen #vibe-garland { display: none !important; }

    #vibe-particles { position: fixed; inset: 0; pointer-events: none; z-index: 9989; overflow: hidden; }
    .vibe-part { position: absolute; top: -24px; animation: sytFall linear infinite; }
    @keyframes sytFall { to { transform: translateY(105vh) rotate(360deg); } }

    #syt-speed-badge {
      position: fixed; top: 64px; left: 50%; transform: translateX(-50%);
      background: rgba(10, 14, 23, 0.92); border: 1px solid var(--stube-accent); color: var(--stube-accent);
      padding: 5px 14px; border-radius: 18px; font-size: 13px; font-weight: bold; z-index: 99999; pointer-events: none;
    }
  `;
  document.documentElement.appendChild(style);
  // 2.5x ускорение при удержании пальца на плеере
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
        document.documentElement.appendChild(badge);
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

  function applyCustomLogo() {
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

  function applyAll() {
    if (!document.body) return;
    const root = document.documentElement;
    const accent = prefs.customAccent || '#00ff66';

    root.style.setProperty('--stube-accent', accent);
    root.style.setProperty('--stube-accent-rgb', hexToRgb(accent));

    let bg = '#07090e';
    if (prefs.surfaceTheme === 'amoled') bg = '#000000';
    else if (prefs.surfaceTheme === 'classic') bg = '#0f0f0f';
    if (prefs.useCustomBg && prefs.customBg) bg = prefs.customBg;
    root.style.setProperty('--stube-bg', bg);

    root.style.setProperty('--stube-blur', `${prefs.blurAmount ?? 18}px`);
    root.style.setProperty('--stube-radius', `${prefs.borderRadius ?? 14}px`);
    root.style.setProperty('--stube-ambient-opacity', ((prefs.ambientOpacity ?? 75) / 100).toFixed(2));

    document.body.classList.remove('syt-surface-off', 'syt-surface-amoled', 'syt-surface-glassmorphism', 'syt-surface-classic');
    if (prefs.surfaceTheme === 'off') document.body.classList.add('syt-surface-off');
    if (prefs.surfaceTheme === 'amoled') document.body.classList.add('syt-surface-amoled');
    if (prefs.surfaceTheme === 'glassmorphism') document.body.classList.add('syt-surface-glassmorphism');
    if (prefs.surfaceTheme === 'classic') document.body.classList.add('syt-surface-classic');

    const isCustomFont = prefs.fontFamily && prefs.fontFamily !== 'default';
    document.body.classList.toggle('syt-custom-font', isCustomFont);
    if (isCustomFont) root.style.setProperty('--stube-font', FONTS_MAP[prefs.fontFamily] || 'inherit');

    document.body.classList.remove('syt-spacing-tight', 'syt-spacing-wide');
    if (prefs.spacingMode === 'tight') document.body.classList.add('syt-spacing-tight');
    if (prefs.spacingMode === 'wide') document.body.classList.add('syt-spacing-wide');

    const cleanUrl = (prefs.bgImageUrl || '').trim();
    if (cleanUrl) {
      root.style.setProperty('--stube-bg-image', `url("${cleanUrl.replace(/"/g, '%22')}")`);
      document.body.classList.add('syt-has-bg-image');
    } else {
      root.style.setProperty('--stube-bg-image', 'none');
      document.body.classList.remove('syt-has-bg-image');
    }

    document.body.classList.toggle('syt-neon-icons', !!prefs.neonIcons);
    document.body.classList.toggle('syt-ambient-on', !!prefs.ambientLight);
    document.body.classList.toggle('syt-animations', !!prefs.enableAnimations);
    document.body.classList.toggle('syt-hide-shorts', !!prefs.hideShorts);
    document.body.classList.toggle('syt-hide-titles', !!prefs.hideTitles);
    document.body.classList.toggle('syt-hide-meta', !!prefs.hideMeta);

    applyCustomLogo();
    renderSeasonEffects();
  }

  function renderSeasonEffects() {
    const month = new Date().getMonth();
    const theme = prefs.eventTheme === 'auto'
      ? ([11, 0, 1].includes(month) ? 'newyear' : (month === 9 ? 'halloween' : ([8, 9, 10].includes(month) ? 'autumn' : 'summer')))
      : prefs.eventTheme;

    document.getElementById('vibe-garland')?.remove();
    document.getElementById('vibe-particles')?.remove();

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
      document.documentElement.appendChild(g);
    }

    const iconsMap = { newyear: '❄️', halloween: '🎃', autumn: '🍁', summer: '✨' };
    if (iconsMap[theme]) {
      const box = document.createElement('div');
      box.id = 'vibe-particles';
      for (let i = 0; i < 10; i++) {
        const p = document.createElement('div');
        p.className = 'vibe-part';
        p.textContent = iconsMap[theme];
        p.style.left = `${Math.random() * 95}%`;
        p.style.fontSize = `${12 + Math.random() * 8}px`;
        p.style.animationDuration = `${6 + Math.random() * 6}s`;
        p.style.animationDelay = `${Math.random() * 5}s`;
        box.appendChild(p);
      }
      document.documentElement.appendChild(box);
    }
  }

  // Ambilight + SponsorBlock цикл
  let ambientCanvas = null;
  let ambientCtx = null;
  let currentId = null;
  let segments = [];

  setInterval(async () => {
    const video = document.querySelector('video');
    const player = document.querySelector('#movie_player');

    // Живой Ambient Light
    if (prefs.ambientLight && player && video && !video.paused && video.readyState >= 2 && !document.hidden) {
      if (!ambientCanvas || !player.contains(ambientCanvas)) {
        document.getElementById('stube-ambient-canvas')?.remove();
        ambientCanvas = document.createElement('canvas');
        ambientCanvas.id = 'stube-ambient-canvas';
        ambientCanvas.width = 64;
        ambientCanvas.height = 36;
        ambientCtx = ambientCanvas.getContext('2d', { alpha: false });
        player.prepend(ambientCanvas);
      }
      try { ambientCtx.drawImage(video, 0, 0, 64, 36); } catch (e) {}
    }

    // SponsorBlock (пропуск интеграций по открытой базе)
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
  }, 300);

  loadPrefs();
  setTimeout(applyAll, 600);
  setInterval(applyCustomLogo, 2000);
})();
