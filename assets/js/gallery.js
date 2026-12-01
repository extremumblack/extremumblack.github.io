/* Gallery lightbox. Self-hosted, no dependencies. */
(function () {
  'use strict';

  var grid = document.querySelector('[data-gallery]');
  var dialog = document.getElementById('gallery-lightbox');
  if (!grid || !dialog || typeof dialog.showModal !== 'function') {
    return;
  }

  var items = Array.prototype.slice.call(grid.querySelectorAll('.gallery-item'));
  if (!items.length) {
    return;
  }

  var image = dialog.querySelector('.lightbox__image');
  var thumbs = dialog.querySelector('.lightbox__thumbs');
  var prevButton = dialog.querySelector('[data-lightbox-prev]');
  var nextButton = dialog.querySelector('[data-lightbox-next]');
  var closeButton = dialog.querySelector('[data-lightbox-close]');
  var current = 0;

  function thumbFor(item) {
    var img = item.querySelector('img');
    return img ? img.getAttribute('src') : item.getAttribute('href');
  }

  function altFor(item) {
    var img = item.querySelector('img');
    return img ? (img.getAttribute('alt') || '') : '';
  }

  function fullFor(item) {
    return item.getAttribute('href');
  }

  items.forEach(function (item, index) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'lightbox__thumb';
    button.setAttribute('aria-label', altFor(item));

    var img = document.createElement('img');
    img.src = thumbFor(item);
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    button.appendChild(img);

    button.addEventListener('click', function () {
      show(index);
    });

    thumbs.appendChild(button);
  });

  var thumbButtons = Array.prototype.slice.call(thumbs.querySelectorAll('.lightbox__thumb'));

  function preload(index) {
    var item = items[(index + items.length) % items.length];
    if (!item) {
      return;
    }
    var preloadImage = new Image();
    preloadImage.src = fullFor(item);
  }

  function show(index) {
    current = (index + items.length) % items.length;
    var item = items[current];

    image.src = fullFor(item);
    image.alt = altFor(item);

    thumbButtons.forEach(function (button, i) {
      var isActive = i === current;
      button.classList.toggle('is-active', isActive);
      if (isActive) {
        button.setAttribute('aria-current', 'true');
        button.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      } else {
        button.removeAttribute('aria-current');
      }
    });

    preload(current + 1);
    preload(current - 1);
  }

  function open(index) {
    show(index);
    dialog.showModal();
    document.documentElement.classList.add('is-lightbox-open');
  }

  function cleanup() {
    document.documentElement.classList.remove('is-lightbox-open');
    image.removeAttribute('src');
  }

  function close() {
    if (dialog.open) {
      dialog.close();
    }
    cleanup();
  }

  items.forEach(function (item, index) {
    item.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      open(index);
    });
  });

  closeButton.addEventListener('click', close);
  prevButton.addEventListener('click', function () { show(current - 1); });
  nextButton.addEventListener('click', function () { show(current + 1); });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog || event.target.classList.contains('lightbox__stage')) {
      close();
    }
  });

  dialog.addEventListener('close', cleanup);

  /* The close event can be skipped by some embedders; the attribute
     observer keeps the page scrollable no matter how the dialog closes. */
  if (typeof MutationObserver === 'function') {
    new MutationObserver(function () {
      if (!dialog.open) {
        cleanup();
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }

  document.addEventListener('keydown', function (event) {
    if (!dialog.open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + 1);
    }
  });

  var touchStartX = 0;
  var touchStartY = 0;

  dialog.addEventListener('touchstart', function (event) {
    if (event.touches.length !== 1) {
      return;
    }
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  dialog.addEventListener('touchend', function (event) {
    if (event.changedTouches.length !== 1) {
      return;
    }
    var dx = event.changedTouches[0].clientX - touchStartX;
    var dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });
}());
