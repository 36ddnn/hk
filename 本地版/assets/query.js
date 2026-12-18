(function () {
  'use strict';

  var SOURCES = {
    '172': {
      title: '172号卡订单查询',
      url: 'https://web.haokalingqu.com/Search/Index'
    },
    yikayun: {
      title: '翼卡云订单查询',
      url: 'https://lingqu.87haoka.cn/h5/#/pages/orderQuery/index?promoCode=RjI4MOmA'
    },
    feilimao: {
      title: '飞利猫订单查询',
      url: 'https://h5.feilimao.cn/#/order_query'
    }
  };

  var frame = document.getElementById('queryFrame');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.query-tab'));
  var contactBtn = document.getElementById('contactBtn');
  var contactDialog = document.getElementById('contactDialog');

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

  function setSource(key, updateUrl) {
    var source = SOURCES[key] || SOURCES['172'];
    key = SOURCES[key] ? key : '172';

    tabs.forEach(function (tab) {
      var selected = tab.getAttribute('data-source') === key;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
    });

    frame.title = source.title;
    frame.src = source.url;
    document.title = source.title + '｜号卡精选';

    if (updateUrl && window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(null, '', '?source=' + encodeURIComponent(key));
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      setSource(tab.getAttribute('data-source'), true);
    });

    tab.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      var index = tabs.indexOf(tab);
      var next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      setSource(next.getAttribute('data-source'), true);
    });
  });

  var initial = '172';
  try {
    initial = new URLSearchParams(window.location.search).get('source') || '172';
  } catch (error) {
    initial = '172';
  }
  setSource(SOURCES[initial] ? initial : '172', false);

  contactBtn.addEventListener('click', function () {
    openDialog(contactDialog);
  });

  contactDialog.addEventListener('click', function (event) {
    if (event.target !== contactDialog) return;
    var rect = contactDialog.getBoundingClientRect();
    var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) closeDialog(contactDialog);
  });

  contactDialog.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeDialog(contactDialog);
  });
})();
