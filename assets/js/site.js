(function () {
  'use strict';

  var root = document.documentElement;
  var isEn = (root.lang || '').toLowerCase().indexOf('en') === 0;
  var KEY_THEME = 'sfera-theme';
  var KEY_FONT = 'sfera-font';

  function applyTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem(KEY_THEME, theme); } catch (e) {}
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      var active = btn.dataset.themeBtn === theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function readFont() {
    var value = parseInt(getComputedStyle(root).getPropertyValue('--reader-size'), 10);
    return isNaN(value) ? 20 : value;
  }

  function applyFont(size) {
    var clamped = Math.max(16, Math.min(28, size));
    root.style.setProperty('--reader-size', clamped + 'px');
    try { localStorage.setItem(KEY_FONT, clamped); } catch (e) {}
    var label = document.querySelector('[data-font-label]');
    if (label) label.textContent = clamped + 'px';
  }

  var savedTheme = 'light';
  var savedFont = 20;
  try {
    savedTheme = localStorage.getItem(KEY_THEME) || 'light';
    savedFont = parseInt(localStorage.getItem(KEY_FONT) || '20', 10);
  } catch (e) {}

  applyTheme(savedTheme);
  applyFont(savedFont);

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) {
        reject(e);
      }
      document.body.removeChild(area);
    });
  }

  document.addEventListener('click', function (e) {
    var themeBtn = e.target.closest('[data-theme-btn]');
    if (themeBtn) {
      applyTheme(themeBtn.dataset.themeBtn);
      return;
    }

    var fontBtn = e.target.closest('[data-font]');
    if (fontBtn) {
      applyFont(readFont() + (fontBtn.dataset.font === 'inc' ? 1 : -1));
      return;
    }

    var printBtn = e.target.closest('[data-print]');
    if (printBtn) {
      e.preventDefault();
      window.print();
      return;
    }

    var copyBtn = e.target.closest('[data-copy-link]');
    if (copyBtn) {
      var original = copyBtn.textContent;
      copyText(window.location.href).then(function () {
        copyBtn.textContent = isEn ? 'Copied' : 'Ссылка скопирована';
        copyBtn.classList.add('is-copied');
        setTimeout(function () {
          copyBtn.textContent = original;
          copyBtn.classList.remove('is-copied');
        }, 2000);
      }).catch(function () {
        copyBtn.textContent = isEn ? 'Copy failed' : 'Не удалось';
        setTimeout(function () { copyBtn.textContent = original; }, 2000);
      });
    }
  });

  // Reading progress
  var bar = document.querySelector('[data-progress]');
  var progressValue = function () {
    var height = document.documentElement.scrollHeight - window.innerHeight;
    return height > 0 ? Math.min(100, Math.max(0, (window.scrollY / height) * 100)) : 0;
  };
  if (bar) {
    var updateBar = function () {
      bar.style.width = progressValue() + '%';
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar);
    updateBar();
  }

  // Reading time
  var body = document.querySelector('.chapter-body, .print-doc__body');
  var timeEl = document.querySelector('[data-reading-time]');
  if (body && timeEl) {
    var words = body.innerText.trim().split(/\s+/).filter(Boolean).length;
    var minutes = Math.max(1, Math.round(words / 180));
    timeEl.textContent = minutes + (isEn ? ' min read' : ' мин чтения');
  }

  // Share links
  var shareBlock = document.querySelector('[data-share-block]');
  if (shareBlock) {
    var url = window.location.href;
    var title = document.title;
    var links = {
      x: 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title),
      telegram: 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title),
      whatsapp: 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url),
      reddit: 'https://www.reddit.com/submit?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent(title)
    };
    Object.keys(links).forEach(function (key) {
      var link = shareBlock.querySelector('[data-share="' + key + '"]');
      if (link) link.href = links[key];
    });
  }

  // Resume reading position
  var resumeBtn = document.querySelector('[data-resume]');
  if (resumeBtn && document.querySelector('.chapter-body')) {
    var posKey = 'sfera-pos:' + window.location.pathname;
    var savedPos = 0;
    try { savedPos = parseFloat(localStorage.getItem(posKey) || '0'); } catch (e) {}

    var maxScroll = function () {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    if (savedPos > 4 && savedPos < 96 && window.scrollY < 40) {
      resumeBtn.hidden = false;
    }

    var hideResume = function () {
      resumeBtn.hidden = true;
    };

    resumeBtn.addEventListener('click', function () {
      window.scrollTo({ top: maxScroll() * (savedPos / 100), behavior: 'smooth' });
      hideResume();
    });

    window.addEventListener('scroll', hideResume, { passive: true, once: true });

    var savePos = function () {
      var max = maxScroll();
      if (max <= 0) return;
      var percent = (window.scrollY / max) * 100;
      try {
        if (percent < 3) {
          localStorage.removeItem(posKey);
        } else {
          localStorage.setItem(posKey, String(Math.round(percent)));
        }
      } catch (e) {}
    };

    var saveTimer = null;
    window.addEventListener('scroll', function () {
      if (saveTimer) return;
      saveTimer = setTimeout(function () {
        saveTimer = null;
        savePos();
      }, 400);
    }, { passive: true });

    window.addEventListener('beforeunload', savePos);
  }

  // Print page: pull the chapter text from the reading page,
  // so the text lives in one place only.
  var printBody = document.querySelector('[data-print-source]');
  if (printBody) {
    var source = printBody.getAttribute('data-print-source');
    var printButton = document.querySelector('[data-print]');

    if (printButton) printButton.disabled = true;

    fetch(source, { cache: 'no-store' })
      .then(function (response) { return response.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var chapter = doc.querySelector('.chapter-body');

        if (chapter) printBody.innerHTML = chapter.innerHTML;

        if (printButton) printButton.disabled = false;
      })
      .catch(function () {
        printBody.innerHTML = '<p>' + (isEn
          ? 'Could not load the text. Open the chapter page and press Ctrl+P.'
          : 'Не удалось загрузить текст. Откройте страницу главы и нажмите Ctrl+P.') + '</p>';
      });
  }

  // Keyboard shortcuts: + / - font size, T cycle theme
  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === '+' || e.key === '=') {
      applyFont(readFont() + 1);
    } else if (e.key === '-') {
      applyFont(readFont() - 1);
    } else if (e.key.toLowerCase() === 't') {
      var order = ['light', 'sepia', 'dark'];
      var current = root.dataset.theme || 'light';
      applyTheme(order[(order.indexOf(current) + 1) % order.length]);
    }
  });
})();
