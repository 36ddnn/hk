(function () {
  'use strict';

  var DATA = window.__PACKAGE_DATA__ || { packages: [], generatedAt: '' };
  var engine = window.WUYOU_BOT.create(DATA);
  var els = {
    main: document.getElementById('botMain'),
    welcome: document.getElementById('botWelcome'),
    questions: document.getElementById('botQuestions'),
    thread: document.getElementById('botThread'),
    form: document.getElementById('botForm'),
    input: document.getElementById('botInput'),
    send: document.getElementById('botSend'),
    fresh: document.getElementById('botNew'),
    close: document.getElementById('botClose'),
    back: document.getElementById('botBack'),
    topBar: document.getElementById('botTopBar')
  };

  var busy = false;
  var generation = 0;
  var moreUnlocked = false;
  var moreAnchor = null;
  var moreThreshold = Infinity;

  var BOT_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="4" y="7" width="16" height="12" rx="4"></rect>' +
    '<path d="M12 3v4M9 12h.01M15 12h.01M9 16h6M2 12v3M22 12v3"></path>' +
    '</svg>';
  var ARROW_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M5 12h14M13 6l6 6-6 6"></path>' +
    '</svg>';
  var LINK_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M7 17 17 7M9 7h8v8"></path>' +
    '</svg>';
  var MORE_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M6 9l6 6 6-6"></path>' +
    '</svg>';
  var CATEGORY_ICONS = {
    '全部': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"></rect><rect x="14" y="4" width="6" height="6" rx="1.5"></rect><rect x="4" y="14" width="6" height="6" rx="1.5"></rect><rect x="14" y="14" width="6" height="6" rx="1.5"></rect></svg>',
    '号卡': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v11a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"></path><path d="M14 3v4h4"></path><rect x="9" y="12" width="6" height="6" rx="1"></rect><path d="M12 12v6M9 15h6"></path></svg>',
    '线下卡': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9"></path><path d="M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"></path><path d="M9 20v-6h6v6"></path></svg>',
    '宽带': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a15 15 0 0 1 18 0"></path><path d="M6 13a10 10 0 0 1 12 0"></path><path d="M9 17a5 5 0 0 1 6 0"></path><circle cx="12" cy="20" r="1"></circle></svg>',
    '随身WiFi': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="12" width="14" height="8" rx="2"></rect><path d="M8 16h.01M12 16h.01M16 16h.01"></path><path d="M12 12V8"></path><path d="M8.5 6.5a5 5 0 0 1 7 0"></path></svg>'
  };

  function div(className) {
    var node = document.createElement('div');
    if (className) node.className = className;
    return node;
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  function shouldAutoFocusInput() {
    if (!window.matchMedia) return false;
    return window.matchMedia('(pointer: fine)').matches &&
      window.matchMedia('(hover: hover)').matches;
  }

  function embedUrl(params) {
    return 'order.html?data=' + encodeURIComponent(JSON.stringify(params));
  }

  function orderUrl(item) {
    return embedUrl({
      kind: 'order',
      id: item.id || '',
      title: item.title || '',
      url: item.link || ''
    });
  }

  function specsOf(item) {
    var specs = [];
    if (item.category === '随身WiFi') {
      if (item.deviceType) specs.push(['设备', item.deviceType]);
      return specs;
    }
    if (item.category === '宽带') {
      if (item.speed) specs.push(['速率', item.speed]);
      if (item.generalTraffic) specs.push(['流量', item.generalTraffic]);
      if (item.callMinutes) specs.push(['通话', item.callMinutes]);
      return specs;
    }
    if (item.generalTraffic) specs.push(['通用', item.generalTraffic]);
    if (item.targetTraffic) specs.push(['定向', item.targetTraffic]);
    if (item.callMinutes) specs.push(['通话', item.callMinutes]);
    return specs;
  }

  function buildCard(item) {
    var card = document.createElement('article');
    card.className = 'bot-card';

    var media = div('bot-card__media');
    if (item.image) {
      var img = document.createElement('img');
      img.src = item.image;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      media.appendChild(img);
    }
    card.appendChild(media);

    var body = div('bot-card__body');
    var title = div('bot-card__title');
    title.textContent = item.title || '';
    body.appendChild(title);

    var metaBits = [];
    if (item.category) metaBits.push(item.category);
    if (item.operator) metaBits.push(item.operator);
    if (item.ageLimit) metaBits.push(item.ageLimit);
    if (metaBits.length) {
      var meta = div('bot-card__meta');
      meta.textContent = metaBits.join(' · ');
      body.appendChild(meta);
    }

    var row = div('bot-card__row');
    var price = div('bot-card__price');
    var priceNumber = document.createElement('span');
    priceNumber.textContent = String(item.price == null ? '' : item.price);
    price.appendChild(priceNumber);
    var unit = document.createElement('small');
    unit.textContent = item.priceUnit ? ' 元' + item.priceUnit : ' 元';
    price.appendChild(unit);
    row.appendChild(price);

    var link = document.createElement('a');
    link.className = 'bot-card__link';
    link.href = orderUrl(item);
    link.target = '_top';
    link.textContent = '查看详情';
    link.insertAdjacentHTML('beforeend', LINK_ICON);
    row.appendChild(link);
    body.appendChild(row);

    var specs = specsOf(item);
    if (specs.length) {
      var specRow = div('bot-card__specs');
      specs.forEach(function (pair) {
        var part = document.createElement('span');
        part.appendChild(document.createTextNode(pair[0] + ' '));
        var strong = document.createElement('b');
        strong.textContent = pair[1];
        part.appendChild(strong);
        specRow.appendChild(part);
      });
      body.appendChild(specRow);
    }

    card.appendChild(body);
    return card;
  }

  function buildQuestions() {
    engine.questions.forEach(function (question) {
      var button = document.createElement('button');
      button.className = 'bot-question';
      button.type = 'button';
      var text = document.createElement('span');
      text.textContent = question;
      button.appendChild(text);
      button.insertAdjacentHTML('beforeend', ARROW_ICON);
      button.addEventListener('click', function () {
        if (busy) return;
        sendMessage(question);
      });
      els.questions.appendChild(button);
    });
  }

  function appendUser(text) {
    var row = div('bot-msg bot-msg--user');
    var bubble = div('bot-msg__bubble');
    bubble.textContent = text;
    row.appendChild(bubble);
    els.thread.appendChild(row);
  }

  function appendBotShell() {
    var row = div('bot-msg bot-msg--bot');
    var avatar = div('bot-avatar');
    avatar.innerHTML = BOT_ICON;
    row.appendChild(avatar);
    var body = div('bot-msg__body');
    var text = div('bot-msg__text');
    var extra = div('bot-msg__extra');
    body.appendChild(text);
    body.appendChild(extra);
    row.appendChild(body);
    els.thread.appendChild(row);
    return { text: text, extra: extra };
  }

  function scrollBottom() {
    els.main.scrollTop = els.main.scrollHeight;
  }

  function updateTopBar() {
    var show = moreUnlocked && moreAnchor !== null &&
      els.main.scrollTop - moreAnchor >= moreThreshold;
    els.topBar.hidden = !show;
  }

  function backToThreadTop() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.main.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  function appendExtras(bot, response) {
    if (response.links && response.links.length) {
      var links = div('bot-links');
      response.links.forEach(function (link) {
        var anchor = document.createElement('a');
        anchor.className = 'bot-link';
        anchor.href = embedUrl({
          kind: 'register',
          id: link.key || '',
          title: link.name || '',
          url: link.url || ''
        });
        anchor.target = '_top';
        anchor.setAttribute('aria-label', (link.name || '') + ' 注册入口');
        var label = document.createElement('span');
        label.textContent = link.name || '';
        anchor.appendChild(label);
        anchor.insertAdjacentHTML('beforeend', ARROW_ICON);
        links.appendChild(anchor);
      });
      bot.extra.appendChild(links);
    }
    if (response.packages && response.packages.length) {
      var cards = div('bot-cards');
      var allPackages = Array.isArray(response.allPackages) ? response.allPackages : response.packages;
      var categoryOrder = ['号卡', '线下卡', '宽带', '随身WiFi'];
      var present = categoryOrder.filter(function (group) {
        return allPackages.some(function (item) { return resultCategory(item) === group; });
      });
      var activeCategory = '全部';
      var expanded = false;
      var categoryButtons = [];
      var more = document.createElement('button');
      more.className = 'bot-more';
      more.type = 'button';
      more.textContent = '查看更多';
      more.insertAdjacentHTML('beforeend', MORE_ICON);

      function itemsFor(category) {
        if (category === '全部') return allPackages;
        return allPackages.filter(function (item) { return resultCategory(item) === category; });
      }

      function renderCards() {
        var items = itemsFor(activeCategory);
        cards.innerHTML = '';
        items.slice(0, expanded ? items.length : 3).forEach(function (item) {
          cards.appendChild(buildCard(item));
        });
        more.hidden = expanded || items.length <= 3;
      }

      if (present.length > 1) {
        var categories = div('bot-cats');
        categories.style.setProperty('--bot-cat-count', String(present.length + 1));
        categories.setAttribute('role', 'group');
        categories.setAttribute('aria-label', '套餐分类');
        ['全部'].concat(present).forEach(function (category) {
          var button = document.createElement('button');
          button.className = 'bot-cat';
          button.type = 'button';
          button.insertAdjacentHTML('beforeend', CATEGORY_ICONS[category] || '');
          var label = document.createElement('span');
          label.className = 'bot-cat__label';
          label.textContent = category;
          button.appendChild(label);
          button.setAttribute('aria-pressed', category === activeCategory ? 'true' : 'false');
          button.addEventListener('click', function () {
            activeCategory = category;
            expanded = false;
            moreUnlocked = false;
            moreAnchor = null;
            moreThreshold = Infinity;
            categoryButtons.forEach(function (other) {
              other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
            });
            renderCards();
            updateTopBar();
          });
          categoryButtons.push(button);
          categories.appendChild(button);
        });
        bot.extra.appendChild(categories);
      }
      bot.extra.appendChild(cards);
      more.addEventListener('click', function () {
        expanded = true;
        renderCards();
        moreUnlocked = true;
        moreAnchor = els.main.scrollTop;
        var room = els.main.scrollHeight - els.main.clientHeight - moreAnchor;
        moreThreshold = room > 0
          ? Math.min(room, Math.min(160, Math.max(24, Math.floor(room / 2))))
          : Infinity;
        updateTopBar();
      });
      bot.extra.appendChild(more);
      renderCards();
    }
    if (response.action === 'human') {
      var action = document.createElement('button');
      action.className = 'bot-action';
      action.type = 'button';
      action.textContent = '联系人工客服';
      action.addEventListener('click', function () {
        if (busy) return;
        sendMessage('转人工');
      });
      bot.extra.appendChild(action);
    }
    if (response.action === 'query') {
      var queryLink = document.createElement('a');
      queryLink.className = 'bot-action';
      queryLink.href = 'query.html';
      queryLink.target = '_top';
      queryLink.textContent = '查询订单';
      bot.extra.appendChild(queryLink);
    }
    if (response.showQr) {
      var qr = div('bot-qr');
      var img = document.createElement('img');
      img.className = 'bot-qr__img';
      img.src = 'assets/img/wechat-qr.jpg';
      img.alt = '无忧易连公众号二维码';
      img.loading = 'lazy';
      qr.appendChild(img);
      bot.extra.appendChild(qr);
    }
    scrollBottom();
  }

  function resultCategory(item) {
    if (item && (item.offline || (Array.isArray(item.categories) && item.categories.indexOf('线下卡') >= 0))) {
      return '线下卡';
    }
    return item && item.category ? item.category : '';
  }

  async function typeReply(bot, text, token) {
    bot.text.textContent = '';
    var characters = Array.from(text || '');
    var textNode = document.createTextNode('');
    var cursor = document.createElement('span');
    cursor.className = 'bot-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    bot.text.appendChild(textNode);
    bot.text.appendChild(cursor);

    for (var i = 0; i < characters.length; i += 1) {
      textNode.nodeValue += characters[i];
      if (i % 3 === 0) scrollBottom();
      var pause = /[，。；：！？\n]/.test(characters[i]) ? 110 : 22;
      await sleep(pause);
      if (token !== generation) return false;
    }
    cursor.remove();
    scrollBottom();
    return true;
  }

  async function sendMessage(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text || busy) return false;
    els.input.value = '';
    autosize();
    els.welcome.hidden = true;
    els.questions.hidden = true;
    appendUser(text);
    scrollBottom();
    busy = true;
    els.send.disabled = true;
    els.input.setAttribute('aria-busy', 'true');

    var token = generation;
    var response = engine.reply(text);
    var bot = appendBotShell();

    bot.text.appendChild(document.createTextNode('思考中'));
    var dots = document.createElement('span');
    dots.className = 'bot-thinking-dots';
    dots.textContent = '···';
    dots.setAttribute('aria-hidden', 'true');
    bot.text.appendChild(dots);
    scrollBottom();
    await sleep(760);
    if (token !== generation) return false;
    dots.remove();
    var completed = await typeReply(bot, response.text || '', token);
    if (!completed || token !== generation) return false;
    appendExtras(bot, response);
    busy = false;
    els.send.disabled = false;
    els.input.removeAttribute('aria-busy');
    return true;
  }

  function resetConversation() {
    generation += 1;
    busy = false;
    engine.reset();
    els.thread.innerHTML = '';
    els.welcome.hidden = false;
    els.questions.hidden = false;
    els.input.value = '';
    els.input.removeAttribute('aria-busy');
    els.send.disabled = false;
    autosize();
    els.main.scrollTop = 0;
    moreUnlocked = false;
    moreAnchor = null;
    moreThreshold = Infinity;
    els.topBar.hidden = true;
    if (shouldAutoFocusInput()) els.input.focus();
  }

  function autosize() {
    els.input.style.height = 'auto';
    var next = Math.min(els.input.scrollHeight, 96);
    els.input.style.height = Math.max(next, 40) + 'px';
  }

  function bindEmbeddedClose() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('embed') === '1' && window.parent !== window) {
      els.close.hidden = false;
      els.close.addEventListener('click', function () {
        window.parent.postMessage({ type: 'wuyou-bot-close' }, window.location.origin);
      });
      return;
    }
    if (window.parent === window) {
      els.back.hidden = false;
    }
  }

  function normalizeAreaName(value) {
    var name = String(value || '').trim().replace(/\s+/g, ' ');
    if (name.length > 2 && name.slice(-1) === '市') name = name.slice(0, -1);
    if (name === '省直辖县级行政区划' || name === '自治区直辖县级行政区划') return '';
    return name;
  }

  function detectArea() {
    if (!window.fetch || !window.AbortController) return Promise.resolve('');
    var controller = new AbortController();
    var timer = window.setTimeout(function () {
      controller.abort();
    }, 4000);
    return window.fetch('https://api.vore.top/api/IPdata', {
      signal: controller.signal,
      cache: 'no-store'
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (data) {
      var country = String((data.detail && data.detail.country_code) || '').toUpperCase();
      if (country && country !== 'CN') return '';
      return normalizeAreaName(
        (data.adcode && data.adcode.c) ||
        (data.detail && data.detail.city) ||
        (data.ipdata && data.ipdata.info3) ||
        (data.ipdata && data.ipdata.info2) ||
        ''
      );
    }).catch(function () {
      return '';
    }).finally(function () {
      window.clearTimeout(timer);
    });
  }

  buildQuestions();
  bindEmbeddedClose();
  els.form.addEventListener('submit', function (event) {
    event.preventDefault();
    sendMessage(els.input.value);
  });
  els.input.addEventListener('input', autosize);
  els.input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      sendMessage(els.input.value);
    }
  });
  els.fresh.addEventListener('click', resetConversation);
  els.topBar.addEventListener('click', backToThreadTop);
  els.main.addEventListener('scroll', updateTopBar, { passive: true });
  autosize();
  if (shouldAutoFocusInput()) els.input.focus();

  window.__wuyouBot = {
    engine: engine,
    send: sendMessage,
    reset: resetConversation,
    isBusy: function () { return busy; }
  };

  var initialText = '';
  try {
    initialText = (new URLSearchParams(window.location.search).get('text') || '').trim();
  } catch (error) {
    initialText = '';
  }
  if (initialText) {
    if (initialText.indexOf('{area}') === -1) {
      sendMessage(initialText);
    } else {
      detectArea().then(function (area) {
        sendMessage(initialText.split('{area}').join(area || '全国'));
      });
    }
  }
}());
