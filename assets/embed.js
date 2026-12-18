(function () {
  'use strict';

  var els = {
    frame: document.getElementById('embedFrame'),
    error: document.getElementById('embedError'),
    noticeDialog: document.getElementById('noticeDialog'),
    noticeLater: document.getElementById('noticeLater'),
    noticeFollow: document.getElementById('noticeFollow'),
    contactBtn: document.getElementById('contactBtn'),
    contactDialog: document.getElementById('contactDialog')
  };

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function closeOnBackdrop(dialog) {
    dialog.addEventListener('click', function (event) {
      if (event.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) closeDialog(dialog);
    });
  }

  function readParams() {
    try {
      var raw = new URLSearchParams(window.location.search).get('data');
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  els.noticeLater.addEventListener('click', function () {
    closeDialog(els.noticeDialog);
  });

  els.noticeFollow.addEventListener('click', function () {
    closeDialog(els.noticeDialog);
    openDialog(els.contactDialog);
  });

  els.contactBtn.addEventListener('click', function () {
    closeDialog(els.noticeDialog);
    openDialog(els.contactDialog);
  });

  closeOnBackdrop(els.contactDialog);
  els.contactDialog.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeDialog(els.contactDialog);
  });

  var params = readParams();
  var rawUrl = params && typeof params.url === 'string' ? params.url.trim() : '';
  var url = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';

  if (!url) {
    els.frame.hidden = true;
    els.error.hidden = false;
    return;
  }

  var title = params && typeof params.title === 'string' ? params.title.trim() : '';
  if (title) document.title = title + ' · 号卡精选';
  els.frame.title = title ? '办理页面：' + title : '办理页面';
  els.frame.src = url;

  openDialog(els.noticeDialog);
})();
