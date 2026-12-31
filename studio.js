(function () {
  'use strict';

  const STUDIO_DEFAULTS = {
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
    removedSelectors: []
  };

  let studioPrefs = { ...STUDIO_DEFAULTS };
  let pickerActive = false;
  let hoveredEl = null;

  const FONTS_MAP = {
    default: 'inherit',
    mono: '"JetBrains Mono", "Fira Code", Consolas, monospace',
    rounded: '"Comfortaa", "Trebuchet MS", sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    comic: '"Comic Sans MS", "Comic Sans", cursive'
  };

  function validCtx() {
    return typeof chrome !== 'undefined' && chrome.runtime && !!chrome.runtime.id;
  }

  function applyStudioSettings() {
    if (!document.body || !window.location.hostname.includes('youtube.com')) return;
    const root = document.documentElement;

    // 1. Blur & Border Editors
    root.style.setProperty('--stube-blur', `${studioPrefs.blurAmount}px`);
    root.style.setProperty('--stube-radius', `${studioPrefs.borderRadius}px`);
    root.style.setProperty('--stube-border', `${studioPrefs.borderWidth}px`);

    // 2. Font Changer
    const isCustomFont = studioPrefs.fontFamily && studioPrefs.fontFamily !== 'default';
    document.body.classList.toggle('vibe-custom-font', isCustomFont);
    if (isCustomFont) {
      root.style.setProperty('--stube-font', FONTS_MAP[studioPrefs.fontFamily] || 'inherit');
    }

    // 3. Spacing Editor
    document.body.classList.remove('vibe-spacing-tight', 'vibe-spacing-wide');
    if (studioPrefs.spacingMode === 'tight') document.body.classList.add('vibe-spacing-tight');
    if (studioPrefs.spacingMode === 'wide') document.body.classList.add('vibe-spacing-wide');

    // 4. Custom Scrollbar
    document.body.classList.toggle('vibe-custom-scrollbar', !!studioPrefs.customScrollbar);

    // 5. Background Editor (URL)
    const cleanUrl = (studioPrefs.bgImageUrl || '').trim();
    if (cleanUrl) {
      root.style.setProperty('--stube-bg-image', `url("${cleanUrl.replace(/"/g, '%22')}")`);
      document.body.classList.add('vibe-has-bg-image');
    } else {
      root.style.setProperty('--stube-bg-image', 'none');
      document.body.classList.remove('vibe-has-bg-image');
    }

    // 6. Custom Cursor
    document.body.classList.remove('vibe-cursor-neon', 'vibe-cursor-crosshair');
    if (studioPrefs.customCursor === 'neon') document.body.classList.add('vibe-cursor-neon');
    if (studioPrefs.customCursor === 'crosshair') document.body.classList.add('vibe-cursor-crosshair');

    // 7. Icon Editor
    document.body.classList.toggle('vibe-neon-icons', !!studioPrefs.neonIcons);

    // 8. Logo Changer
    applyCustomLogo();

    // 9. Element Remover (скрываем сохранённые селекторы)
    applyRemovedElements();
  }

  function applyCustomLogo() {
    const logoContainer = document.querySelector('ytd-topbar-logo-renderer #logo');
    if (!logoContainer) return;

    const text = (studioPrefs.customLogoText || '').trim();
    const ytIcon = logoContainer.querySelector('ytd-logo');
    let customBadge = logoContainer.querySelector('.stube-custom-logo');

    if (text) {
      if (ytIcon) ytIcon.style.display = 'none';
      if (!customBadge) {
        customBadge = document.createElement('span');
        customBadge.className = 'stube-custom-logo';
        logoContainer.appendChild(customBadge);
      }
      if (customBadge.textContent !== text) customBadge.textContent = text;
    } else {
      if (ytIcon) ytIcon.style.display = '';
      if (customBadge) customBadge.remove();
    }
  }

  function getUniqueSelector(el) {
    if (!el || el === document.body || el === document.documentElement) return null;
    if (el.id && !/^\d/.test(el.id)) return `#${CSS.escape(el.id)}`;

    const parts = [];
    let curr = el;
    while (curr && curr !== document.body && parts.length < 4) {
      let tag = curr.tagName.toLowerCase();
      if (curr.id && !/^\d/.test(curr.id)) {
        parts.unshift(`#${CSS.escape(curr.id)}`);
        break;
      }
      const parent = curr.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(c => c.tagName === curr.tagName);
        if (siblings.length > 1) {
          tag += `:nth-of-type(${siblings.indexOf(curr) + 1})`;
        }
      }
      parts.unshift(tag);
      curr = parent;
    }
    return parts.join(' > ');
  }

  function applyRemovedElements() {
    const list = Array.isArray(studioPrefs.removedSelectors) ? studioPrefs.removedSelectors : [];
    document.querySelectorAll('[data-stube-hidden="true"]').forEach(el => {
      el.style.display = '';
      delete el.dataset.stubeHidden;
    });
    list.forEach(sel => {
      try {
        document.querySelectorAll(sel).forEach(el => {
          el.style.setProperty('display', 'none', 'important');
          el.dataset.stubeHidden = 'true';
        });
      } catch (e) {}
    });
  }

  // Интерактивный режим выбора элемента для удаления
  function startElementPicker() {
    if (pickerActive) return;
    pickerActive = true;

    const onMove = (e) => {
      if (!pickerActive) return;
      if (hoveredEl) hoveredEl.classList.remove('stube-inspector-hover');
      hoveredEl = e.target;
      if (hoveredEl && hoveredEl !== document.body) {
        hoveredEl.classList.add('stube-inspector-hover');
      }
    };

    const stopPicker = () => {
      pickerActive = false;
      if (hoveredEl) hoveredEl.classList.remove('stube-inspector-hover');
      hoveredEl = null;
      document.removeEventListener('mouseover', onMove, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    };

    const onClick = (e) => {
      if (!pickerActive) return;
      e.preventDefault();
      e.stopPropagation();

      const selector = getUniqueSelector(e.target);
      stopPicker();

      if (selector && validCtx()) {
        const updated = [...(studioPrefs.removedSelectors || [])];
        if (!updated.includes(selector)) {
          updated.push(selector);
          studioPrefs.removedSelectors = updated;
          chrome.storage.local.set({ removedSelectors: updated }, () => {
            applyRemovedElements();
          });
        }
      }
    };

    const onKey = (e) => {
      if (e.key === 'Escape') stopPicker();
    };

    document.addEventListener('mouseover', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
  }

  if (validCtx()) {
    chrome.storage.local.get(STUDIO_DEFAULTS, (loaded) => {
      studioPrefs = { ...studioPrefs, ...loaded };
      applyStudioSettings();
    });

    chrome.storage.onChanged.addListener((changes) => {
      for (const k in changes) {
        if (k in studioPrefs) studioPrefs[k] = changes[k].newValue;
      }
      applyStudioSettings();
    });

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.action === 'START_ELEMENT_PICKER') {
        startElementPicker();
      }
    });
  }

  setInterval(() => {
    if (!validCtx()) return;
    applyCustomLogo();
    if (studioPrefs.removedSelectors && studioPrefs.removedSelectors.length > 0) {
      applyRemovedElements();
    }
  }, 2000);
})();
