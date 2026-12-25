(function () {
  'use strict';

  var WIDGET_SIZE = 56;
  var EDGE = 16;
  var POS_KEY = 'wuyou-ai-fab-position-v1';
  var desktopQuery = window.matchMedia('(min-width: 901px)');
  var stored = readPosition();

  var root = document.createElement('div');
  root.className = 'ai-widget';
  root.innerHTML =
    '<div class="ai-panel" id="aiPanel" role="dialog" aria-label="WUYOU BOT 智能选卡">' +
      '<iframe id="aiFrame" title="WUYOU BOT 智能选卡" data-src="bot.html?embed=1"></iframe>' +
    '</div>' +
    '<div class="ai-tip" id="aiTip" role="status" aria-hidden="true">把需求发我，我来帮您挑选套餐~</div>' +
    '<button class="ai-fab" id="aiFab" type="button" aria-label="打开 AI 客服 WUYOU BOT" aria-expanded="false" aria-controls="aiPanel">' +
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<rect x="4" y="7" width="16" height="12" rx="4"></rect>' +
        '<path d="M12 3v4M9 12h.01M15 12h.01M9 16h6M2 12v3M22 12v3"></path>' +
      '</svg>' +
    '</button>';

  document.body.appendChild(root);

  var panel = root.querySelector('#aiPanel');
  var frame = root.querySelector('#aiFrame');
  var tip = root.querySelector('#aiTip');
  var fab = root.querySelector('#aiFab');
  var tipTimer = null;
  var tipScrollTimer = null;
  var drag = null;
  var suppressClick = false;

  function readPosition() {
    try {
      var raw = window.localStorage.getItem(POS_KEY);
      if (!raw) return null;
      var pos = JSON.parse(raw);
      if (typeof pos.x !== 'number' || typeof pos.y !== 'number') return null;
      if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null;
      return pos;
    } catch (error) {
      return null;
    }
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), Math.max(min, max));
  }

  function applyPosition(x, y, persist) {
    var maxX = Math.max(EDGE, window.innerWidth - WIDGET_SIZE - EDGE);
    var maxY = Math.max(EDGE, window.innerHeight - WIDGET_SIZE - EDGE);
    x = clamp(x, 8, maxX);
    y = clamp(y, 8, maxY);
    root.style.left = x + 'px';
    root.style.top = y + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    stored = { x: x, y: y };
    if (persist) {
      try {
        window.localStorage.setItem(POS_KEY, JSON.stringify(stored));
      } catch (error) {
        /* A blocked storage should not break dragging. */
      }
    }
    if (isOpen()) positionPanel();
  }

  function isOpen() {
    return root.classList.contains('is-open');
  }

  function positionPanel() {
    if (!desktopQuery.matches || !isOpen()) return;
    panel.style.right = '';
    var rect = panel.getBoundingClientRect();
    if (rect.left < EDGE) {
      var shift = EDGE - rect.left;
      panel.style.right = 'calc(100% + ' + EDGE + 'px - ' + shift + 'px)';
    }
  }

  function hideTip() {
    window.clearTimeout(tipTimer);
    tipTimer = null;
    tip.classList.remove('is-visible');
    tip.setAttribute('aria-hidden', 'true');
  }

  function showTip() {
    if (desktopQuery.matches || isOpen()) return;
    tip.classList.add('is-visible');
    tip.setAttribute('aria-hidden', 'false');
    window.clearTimeout(tipTimer);
    tipTimer = window.setTimeout(function () {
      hideTip();
    }, 5000);
  }

  function setOpen(open) {
    if (!desktopQuery.matches) open = false;
    root.classList.toggle('is-open', open);
    fab.setAttribute('aria-expanded', String(open));
    fab.setAttribute('aria-label', open ? '收起 AI 客服 WUYOU BOT' : '打开 AI 客服 WUYOU BOT');
    if (open) {
      hideTip();
      if (!frame.getAttribute('src')) frame.src = frame.getAttribute('data-src');
      positionPanel();
    }
  }

  function persistPosition(x, y) {
    applyPosition(x, y, true);
  }

  fab.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (desktopQuery.matches && isOpen()) return;
    var rect = root.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      moved: false
    };
    try {
      fab.setPointerCapture(event.pointerId);
    } catch (error) {
      /* Pointer capture is optional for older browsers. */
    }
  });

  fab.addEventListener('pointermove', function (event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.moved && Math.sqrt(dx * dx + dy * dy) > 5) {
      drag.moved = true;
      suppressClick = true;
      root.classList.add('is-dragging');
      hideTip();
    }
    if (!drag.moved) return;
    event.preventDefault();
    applyPosition(drag.startLeft + dx, drag.startTop + dy, false);
  });

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var moved = drag.moved;
    drag = null;
    root.classList.remove('is-dragging');
    try {
      fab.releasePointerCapture(event.pointerId);
    } catch (error) {
      /* Ignore release errors from an already-lost pointer. */
    }
    if (moved) {
      var rect = root.getBoundingClientRect();
      persistPosition(rect.left, rect.top);
      window.setTimeout(function () {
        suppressClick = false;
      }, 0);
    }
  }

  fab.addEventListener('pointerup', finishDrag);
  fab.addEventListener('pointercancel', finishDrag);

  fab.addEventListener('click', function (event) {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!desktopQuery.matches) {
      hideTip();
      window.location.assign('bot.html');
      return;
    }
    setOpen(!isOpen());
  });

  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === 'wuyou-bot-close') setOpen(false);
  });

  window.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen() && desktopQuery.matches) setOpen(false);
  });

  window.addEventListener('scroll', function () {
    if (!tip.classList.contains('is-visible') || tipScrollTimer) return;
    tipScrollTimer = window.setTimeout(function () {
      tipScrollTimer = null;
      hideTip();
    }, 2000);
  }, { passive: true });

  window.addEventListener('resize', function () {
    if (stored) applyPosition(stored.x, stored.y, false);
    if (isOpen()) positionPanel();
  });

  function onViewportChange() {
    if (desktopQuery.matches) {
      hideTip();
      setOpen(true);
    } else {
      setOpen(false);
      showTip();
    }
  }

  if (desktopQuery.addEventListener) {
    desktopQuery.addEventListener('change', onViewportChange);
  } else if (desktopQuery.addListener) {
    desktopQuery.addListener(onViewportChange);
  }

  if (stored) {
    applyPosition(stored.x, stored.y, false);
  }

  if (desktopQuery.matches) {
    setOpen(true);
  } else {
    window.setTimeout(showTip, 300);
  }

  window.__wuyouAiWidget = {
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    isOpen: isOpen
  };
}());
