(function () {
  'use strict';

  var DATA = window.__PACKAGE_DATA__ || {};
  var PACKAGES = Array.isArray(DATA.packages) ? DATA.packages : [];
  var BANNERS = Array.isArray(DATA.banners) ? DATA.banners : [];
  var SOURCES = Array.isArray(DATA.sources) ? DATA.sources : [];
  var PROVINCES = [
    '全国', '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江',
    '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北',
    '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州', '云南', '西藏',
    '陕西', '甘肃', '青海', '宁夏', '新疆'
  ];
  var CATEGORIES = ['全部', '号卡', '线下卡', '宽带', '随身WiFi'];
  var CATEGORY_HASHES = {
    '全部': 'all',
    '号卡': 'card',
    '线下卡': 'offline',
    '宽带': 'broadband',
    '随身WiFi': 'wifi'
  };
  var OPERATORS = ['全部', '移动', '联通', '电信', '广电', '随身WiFi'];
  var MUNICIPALITY_CITIES = {
    '北京': 'beijing',
    '天津': 'tianjin',
    '上海': 'shanghai',
    '重庆': 'chongqing'
  };
  var PAGE_SIZE = 12;

  var state = {
    province: '全国',
    operator: '全部',
    category: '全部',
    query: '',
    sort: 'default',
    limit: PAGE_SIZE,
    city: '',
    manualProvince: false
  };

  var els = {
    province: document.getElementById('province'),
    operator: document.getElementById('operator'),
    tabs: document.getElementById('tabs'),
    locHint: document.getElementById('locHint'),
    search: document.getElementById('search'),
    sort: document.getElementById('sort'),
    resultCount: document.getElementById('resultCount'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    emptyText: document.getElementById('emptyText'),
    clearSearch: document.getElementById('clearSearch'),
    loadMore: document.getElementById('loadMore'),
    factCount: document.getElementById('factCount'),
    factSources: document.getElementById('factSources'),
    factDate: document.getElementById('factDate'),
    sourceList: document.getElementById('sourceList'),
    footerMeta: document.getElementById('footerMeta'),
    banner: document.getElementById('banner'),
    bannerSlides: document.getElementById('bannerSlides'),
    bannerDots: document.getElementById('bannerDots'),
    bannerPrev: document.getElementById('bannerPrev'),
    bannerNext: document.getElementById('bannerNext'),
    contactBtn: document.getElementById('contactBtn'),
    contactDialog: document.getElementById('contactDialog')
  };

  var itemById = new Map();
  PACKAGES.forEach(function (item) {
    itemById.set(String(item.id), item);
  });

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createIcon(id) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function chip(text, variant) {
    return el('span', 'chip' + (variant ? ' chip--' + variant : ''), text);
  }

  function formatSales(value) {
    var num = Number(value);
    if (!isFinite(num) || num <= 0) return '';
    if (num >= 10000) {
      var wan = num / 10000;
      var text = wan >= 100 ? String(Math.round(wan)) : wan.toFixed(1).replace(/\.0$/, '');
      return '已售 ' + text + '万';
    }
    return '已售 ' + String(Math.round(num));
  }

  function provinceLabel(item) {
    var provinces = Array.isArray(item.provinces) ? item.provinces.filter(Boolean) : [];
    if (!provinces.length) return '';
    if (provinces.indexOf('全国') !== -1 || provinces.length === 1) return provinces[0];
    if (provinces.length >= 3) return '可发' + provinces.length + '省';
    return provinces.slice(0, 2).join('/');
  }

  function ageLabel(item) {
    var age = String(item.ageLimit || '').trim();
    return age ? '年龄 ' + age : '';
  }

  function isHotTag(tag) {
    return /限时|秒杀|抢购|限量/.test(tag);
  }

  function visibleTags(item) {
    var tags = Array.isArray(item.tags) ? item.tags : [];
    var placePattern = /(省|市|地区|省内|仅限|仅发|只发|可发|全国发货|发全国|归属地)/;
    var provinceNames = PROVINCES.filter(function (p) { return p !== '全国'; });
    var seen = new Set();
    var out = [];
    for (var i = 0; i < tags.length; i++) {
      var tag = String(tags[i] || '').trim();
      if (!tag || seen.has(tag)) continue;
      if (placePattern.test(tag)) continue;
      if (provinceNames.some(function (p) { return tag.indexOf(p) !== -1; })) continue;
      if (tag === item.operator || tag === item.category || tag === item.deviceType) continue;
      if (tag === '不限年龄' || /^\d+-\d+周岁$/.test(tag)) continue;
      seen.add(tag);
      out.push(tag);
      if (out.length >= 2) break;
    }
    return out;
  }

  function cardDescription(item, tags) {
    if (item.category === '随身WiFi') return '';
    var desc = String(item.description || '').trim();
    if (!desc) return '';
    if (item.sourceName === '无忧易连' || item.source === '来源 1') {
      var parts = desc.split(/[；;]/).map(function (part) { return part.trim(); }).filter(Boolean);
      var kept = parts.filter(function (part) {
        if (/(全国可发|可发\d+个?省份|仅发|只发|全国发货|发全国)/.test(part)) return false;
        if (tags.indexOf(part) !== -1) return false;
        return true;
      });
      return kept.join('；');
    }
    return desc;
  }

  function buildSpecs(item) {
    var specs = [];
    if (item.category === '随身WiFi') {
      if (item.deviceType) specs.push(['设备', item.deviceType]);
      return specs;
    }
    if (item.category === '宽带') {
      if (item.speed) specs.push(['速率', item.speed]);
      if (item.generalTraffic) specs.push(['流量', item.generalTraffic]);
      if (item.callMinutes) specs.push(['通话', item.callMinutes]);
      if (item.contractTerm) specs.push(['合约', item.contractTerm]);
      return specs;
    }
    if (item.generalTraffic) specs.push(['通用', item.generalTraffic]);
    if (item.targetTraffic) specs.push(['定向', item.targetTraffic]);
    if (item.callMinutes) specs.push(['通话', item.callMinutes]);
    if (item.contractTerm) specs.push(['合约', item.contractTerm]);
    return specs;
  }

  function embedUrl(params) {
    return 'order.html?data=' + encodeURIComponent(JSON.stringify(params));
  }

  function orderEmbedUrl(item) {
    return embedUrl({
      kind: 'order',
      id: item.id || '',
      title: item.title || '',
      url: item.link || ''
    });
  }

  function buildCard(item) {
    var card = el('article', 'card');

    function embeddedLink(className, text) {
      var a = el('a', className, text);
      a.href = item.link ? orderEmbedUrl(item) : '#';
      return a;
    }

    var media = embeddedLink('card__media', '');
    media.tabIndex = -1;
    media.setAttribute('aria-hidden', 'true');
    if (item.image) {
      var img = document.createElement('img');
      img.src = item.image;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      media.appendChild(img);
    }
    card.appendChild(media);

    var body = el('div', 'card__body');
    var meta = el('div', 'card__meta');
    if (item.operator) meta.appendChild(chip(item.operator, 'operator'));
    var place = provinceLabel(item);
    if (place) meta.appendChild(chip(place, 'region'));
    if (item.offline) meta.appendChild(chip('线下卡', 'offline'));
    var age = ageLabel(item);
    if (age) meta.appendChild(el('span', 'card__age', age));
    body.appendChild(meta);

    var title = el('h3', 'card__title');
    var titleLink = embeddedLink('', item.title || '');
    title.appendChild(titleLink);
    body.appendChild(title);

    var priceRow = el('div', 'card__price-row');
    var price = el('p', 'card__price');
    price.appendChild(el('span', 'card__price-num', String(item.price)));
    var unitText = item.priceUnit ? '元' + item.priceUnit : '元';
    price.appendChild(el('span', 'card__price-unit', unitText));
    priceRow.appendChild(price);
    var salesText = formatSales(item.sales);
    if (salesText) priceRow.appendChild(el('span', 'card__sales', salesText));
    body.appendChild(priceRow);

    var tags = visibleTags(item);
    if (tags.length) {
      var tagRow = el('div', 'card__tags');
      tags.forEach(function (tag) {
        tagRow.appendChild(chip(tag, isHotTag(tag) ? 'hot' : ''));
      });
      body.appendChild(tagRow);
    }

    var specs = buildSpecs(item);
    if (specs.length) {
      var dl = el('dl', 'card__specs');
      specs.forEach(function (pair) {
        var wrap = el('div', '');
        wrap.appendChild(el('dt', '', pair[0]));
        wrap.appendChild(el('dd', '', pair[1]));
        dl.appendChild(wrap);
      });
      body.appendChild(dl);
    }

    if (item.category === '随身WiFi' && Array.isArray(item.tiers) && item.tiers.length) {
      var tiers = el('ul', 'card__tiers');
      item.tiers.forEach(function (tier) {
        tiers.appendChild(el('li', '', tier));
      });
      body.appendChild(tiers);
    }

    var description = cardDescription(item, tags);
    if (description) {
      body.appendChild(el('p', 'card__desc', description));
    }
    if (item.note) {
      body.appendChild(el('p', 'card__note', item.note));
    }

    var button = embeddedLink('btn btn--primary', '立即办理');
    button.setAttribute('aria-label', '立即办理 ' + (item.title || ''));
    button.appendChild(createIcon('i-arrow-up-right'));
    body.appendChild(button);

    card.appendChild(body);
    return card;
  }

  function matchesProvince(item, province) {
    if (province === '全国') return true;
    var provinces = Array.isArray(item.provinces) ? item.provinces : [];
    return provinces.indexOf('全国') !== -1 || provinces.indexOf(province) !== -1;
  }

  function matchesQuery(item, query) {
    var parts = [
      item.title, item.operator, item.province, item.sourceName, item.category,
      item.description, item.note, item.speed, item.generalTraffic,
      item.targetTraffic, item.callMinutes
    ];
    if (Array.isArray(item.provinces)) parts = parts.concat(item.provinces);
    if (Array.isArray(item.tags)) parts = parts.concat(item.tags);
    if (Array.isArray(item.tiers)) parts = parts.concat(item.tiers);
    var haystack = parts.filter(Boolean).join(' ').toLowerCase();
    return haystack.indexOf(query) !== -1;
  }

  function metricNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
    var match = String(value || '').match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  }

  function trafficValue(item) {
    return metricNumber(item.generalTraffic) + metricNumber(item.targetTraffic);
  }

  function callValue(item) {
    return metricNumber(item.callMinutes);
  }

  function filteredPackages() {
    var query = state.query.trim().toLowerCase();
    var list = PACKAGES.filter(function (item) {
      if (!matchesProvince(item, state.province)) return false;
      if (state.operator !== '全部') {
        if (state.operator === '随身WiFi') {
          if (item.category !== '随身WiFi') return false;
        } else if (item.operator !== state.operator) {
          return false;
        }
      }
      if (state.category !== '全部') {
        var categories = Array.isArray(item.categories) ? item.categories : [];
        if (categories.indexOf(state.category) === -1) return false;
      }
      if (query && !matchesQuery(item, query)) return false;
      return true;
    });

    if (state.sort === 'sales') {
      list.sort(function (a, b) { return (Number(b.sales) || 0) - (Number(a.sales) || 0); });
    } else if (state.sort === 'priceAsc') {
      list.sort(function (a, b) { return Number(a.price) - Number(b.price); });
    } else if (state.sort === 'priceDesc') {
      list.sort(function (a, b) { return Number(b.price) - Number(a.price); });
    } else if (state.sort === 'trafficDesc') {
      list.sort(function (a, b) { return trafficValue(b) - trafficValue(a); });
    } else if (state.sort === 'callDesc') {
      list.sort(function (a, b) { return callValue(b) - callValue(a); });
    }
    return list;
  }

  function updateTabs() {
    var buttons = els.tabs.querySelectorAll('.tab');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', String(buttons[i].dataset.category === state.category));
    }
  }

  function render() {
    var filtered = filteredPackages();
    var visible = filtered.slice(0, state.limit);
    var fragment = document.createDocumentFragment();
    visible.forEach(function (item) {
      fragment.appendChild(buildCard(item));
    });
    els.grid.replaceChildren(fragment);
    els.grid.hidden = filtered.length === 0;
    els.resultCount.textContent = '共 ' + filtered.length + ' 个套餐';
    els.empty.hidden = filtered.length !== 0;
    els.emptyText.textContent = state.query.trim() ? '没有找到匹配的套餐' : '当前条件下暂无套餐';
    els.clearSearch.hidden = !state.query.trim();
    var moreWrap = els.loadMore.parentElement;
    var hasMore = filtered.length > state.limit;
    els.loadMore.hidden = !hasMore;
    els.loadMore.textContent = hasMore ? '加载更多（剩余 ' + (filtered.length - state.limit) + ' 个）' : '加载更多';
    if (moreWrap) moreWrap.hidden = !hasMore;
    updateTabs();
  }

  function buildProvinceSelect() {
    var fragment = document.createDocumentFragment();
    PROVINCES.forEach(function (province) {
      var option = document.createElement('option');
      option.value = province;
      option.textContent = province;
      fragment.appendChild(option);
    });
    els.province.replaceChildren(fragment);
    els.province.value = state.province;
  }

  function buildOperatorSelect() {
    var fragment = document.createDocumentFragment();
    OPERATORS.forEach(function (operator) {
      var option = document.createElement('option');
      option.value = operator;
      option.textContent = operator === '全部' ? '全部运营商' : operator;
      fragment.appendChild(option);
    });
    els.operator.replaceChildren(fragment);
    els.operator.value = state.operator;
  }

  function categoryFromHash() {
    var value = String(window.location.hash || '').replace(/^#/, '');
    if (!value) return '全部';
    try {
      value = decodeURIComponent(value);
    } catch (e) {
      // keep the raw hash
    }
    value = value.trim();
    var key = value.toLowerCase();
    if (key === 'all' || key === '全部') return '全部';
    if (key === 'card' || key === '号卡') return '号卡';
    if (key === 'offline' || key === '线下卡') return '线下卡';
    if (key === 'broadband' || key === '宽带') return '宽带';
    if (key === 'wifi' || key === '随身wifi') return '随身WiFi';
    return null;
  }

  function writeCategoryHash(category) {
    var hash = CATEGORY_HASHES[category];
    if (!hash || window.location.hash === '#' + hash) return;
    var base = window.location.pathname + window.location.search;
    try {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', base + '#' + hash);
      } else {
        window.location.hash = hash;
      }
    } catch (e) {
      window.location.hash = hash;
    }
  }

  function applyCategoryHash() {
    var category = categoryFromHash();
    if (!category || category === state.category) return;
    state.category = category;
    state.limit = PAGE_SIZE;
    render();
  }

  function buildTabs() {
    els.tabs.replaceChildren();
    CATEGORIES.forEach(function (category) {
      var button = el('button', 'tab', category);
      button.type = 'button';
      button.dataset.category = category;
      button.setAttribute('aria-pressed', String(category === state.category));
      button.addEventListener('click', function () {
        if (state.category === category) return;
        state.category = category;
        state.limit = PAGE_SIZE;
        writeCategoryHash(category);
        render();
      });
      els.tabs.appendChild(button);
    });
  }

  function beforeFilterChange() {
    state.limit = PAGE_SIZE;
  }

  function bindEvents() {
    els.province.addEventListener('change', function () {
      state.manualProvince = true;
      state.province = els.province.value;
      state.city = '';
      els.locHint.textContent = '';
      beforeFilterChange();
      render();
    });

    els.operator.addEventListener('change', function () {
      state.operator = els.operator.value;
      beforeFilterChange();
      render();
    });

    window.addEventListener('hashchange', applyCategoryHash);

    var searchTimer = null;
    els.search.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.query = els.search.value;
        beforeFilterChange();
        render();
      }, 120);
    });

    els.clearSearch.addEventListener('click', function () {
      els.search.value = '';
      state.query = '';
      beforeFilterChange();
      render();
      els.search.focus();
    });

    els.loadMore.addEventListener('click', function () {
      state.limit += PAGE_SIZE;
      render();
    });

    els.sort.addEventListener('change', function () {
      state.sort = els.sort.value;
      beforeFilterChange();
      render();
    });

    els.contactBtn.addEventListener('click', function () {
      if (typeof els.contactDialog.showModal === 'function') {
        els.contactDialog.showModal();
      } else {
        els.contactDialog.setAttribute('open', '');
      }
    });

    els.contactDialog.addEventListener('click', function (event) {
      if (event.target !== els.contactDialog) return;
      var rect = els.contactDialog.getBoundingClientRect();
      var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) els.contactDialog.close();
    });

    els.contactDialog.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') els.contactDialog.close();
    });
  }

  function initFacts() {
    var generated = DATA.generatedAt ? String(DATA.generatedAt) : '';
    els.factCount.textContent = PACKAGES.length + ' 个在售套餐';
    els.factSources.textContent = SOURCES.length + ' 个来源';
    els.factDate.textContent = generated ? '数据更新 ' + generated : '';
    els.footerMeta.textContent = (generated ? '数据更新于 ' + generated + ' · ' : '') + '共 ' + PACKAGES.length + ' 个套餐';
  }

  function buildSources() {
    els.sourceList.replaceChildren();
    SOURCES.forEach(function (source) {
      var li = document.createElement('li');
      var name = source.name || source.sourceName || source.label || '来源';
      var url = source.url || source.home || source.link || '';
      if (url) {
        var link = el('a', '', name);
        link.href = embedUrl({
          kind: 'source',
          title: name,
          url: url
        });
        li.appendChild(link);
      } else {
        li.textContent = name;
      }
      els.sourceList.appendChild(li);
    });
  }

  /* Banner carousel */
  var bannerIndex = 0;
  var bannerTimer = null;
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function bannerItem(banner) {
    return itemById.get(String(banner.id)) || null;
  }

  function stopBannerTimer() {
    if (bannerTimer !== null) {
      clearInterval(bannerTimer);
      bannerTimer = null;
    }
  }

  function startBannerTimer() {
    stopBannerTimer();
    if (BANNERS.length <= 1) return;
    if (reduceMotion && reduceMotion.matches) return;
    if (document.hidden) return;
    if (els.banner.matches(':hover') || els.banner.contains(document.activeElement)) return;
    bannerTimer = setInterval(function () {
      goToBanner(bannerIndex + 1, false);
    }, 6000);
  }

  function goToBanner(index, manual) {
    var slides = els.bannerSlides.children;
    var dots = els.bannerDots.children;
    if (!slides.length) return;
    bannerIndex = (index + slides.length) % slides.length;
    for (var i = 0; i < slides.length; i++) {
      var active = i === bannerIndex;
      slides[i].classList.toggle('is-active', active);
      slides[i].setAttribute('aria-hidden', String(!active));
      if (dots[i]) dots[i].setAttribute('aria-pressed', String(active));
    }
    if (manual) startBannerTimer();
  }

  function buildBanners() {
    if (!els.banner) return;
    if (!BANNERS.length) {
      els.banner.hidden = true;
      return;
    }
    els.bannerSlides.replaceChildren();
    els.bannerDots.replaceChildren();

    BANNERS.forEach(function (banner, index) {
      var item = bannerItem(banner);
      var slide = el('article', 'banner' + (index === 0 ? ' is-active' : ''));
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', '幻灯片');
      slide.setAttribute('aria-label', (index + 1) + ' / ' + BANNERS.length);
      slide.setAttribute('aria-hidden', String(index !== 0));

      var copy = el('div', 'banner__copy');
      copy.appendChild(el('h2', 'banner__title', banner.title || (item && item.title) || ''));
      if (banner.spec) copy.appendChild(el('p', 'banner__spec', banner.spec));

      var linkUrl = (item && item.link) || banner.link || '';
      if (linkUrl) {
        var link = el('a', 'btn btn--primary', '查看套餐');
        link.href = embedUrl({
          kind: 'order',
          id: (item && item.id) || banner.id || '',
          title: (item && item.title) || banner.title || '',
          url: linkUrl
        });
        link.setAttribute('aria-label', '查看套餐 ' + ((item && item.title) || banner.title || ''));
        link.appendChild(createIcon('i-arrow-up-right'));
        copy.appendChild(link);
      }

      var media = el('div', 'banner__media');
      if (banner.image) {
        var img = document.createElement('img');
        img.src = banner.image;
        img.alt = banner.title || (item && item.title) || '推荐套餐';
        img.loading = 'eager';
        img.decoding = 'async';
        media.appendChild(img);
      }

      slide.appendChild(copy);
      slide.appendChild(media);
      els.bannerSlides.appendChild(slide);

      var dot = el('button', 'dot');
      dot.type = 'button';
      dot.setAttribute('aria-label', '查看推荐套餐 ' + (index + 1) + '：' + (banner.title || ''));
      dot.setAttribute('aria-pressed', String(index === 0));
      dot.addEventListener('click', function () {
        goToBanner(index, true);
      });
      els.bannerDots.appendChild(dot);
    });

    var nav = els.bannerPrev.parentElement;
    if (BANNERS.length <= 1) {
      nav.hidden = true;
      els.bannerDots.hidden = true;
    } else {
      nav.hidden = false;
      els.bannerDots.hidden = false;
    }

    els.bannerPrev.addEventListener('click', function () {
      goToBanner(bannerIndex - 1, true);
    });
    els.bannerNext.addEventListener('click', function () {
      goToBanner(bannerIndex + 1, true);
    });
    els.banner.addEventListener('mouseenter', stopBannerTimer);
    els.banner.addEventListener('mouseleave', startBannerTimer);
    els.banner.addEventListener('focusin', stopBannerTimer);
    els.banner.addEventListener('focusout', function (event) {
      if (!els.banner.contains(event.relatedTarget)) startBannerTimer();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopBannerTimer();
      else startBannerTimer();
    });
    if (reduceMotion && reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', function () {
        if (reduceMotion.matches) stopBannerTimer();
        else startBannerTimer();
      });
    }

    bannerIndex = 0;
    startBannerTimer();
  }

  /* IP-based province detection */
  var REGION_CODES = {
    BJ: '北京', TJ: '天津', HE: '河北', SX: '山西', NM: '内蒙古', LN: '辽宁',
    JL: '吉林', HL: '黑龙江', SH: '上海', JS: '江苏', ZJ: '浙江', AH: '安徽',
    FJ: '福建', JX: '江西', SD: '山东', HA: '河南', HB: '湖北', HN: '湖南',
    GD: '广东', GX: '广西', HI: '海南', CQ: '重庆', SC: '四川', GZ: '贵州',
    YN: '云南', XZ: '西藏', SN: '陕西', GS: '甘肃', QH: '青海', NX: '宁夏',
    XJ: '新疆'
  };

  var REGION_NAMES = {
    'beijing': '北京', 'tianjin': '天津', 'hebei': '河北', 'shanxi': '山西',
    'inner mongolia': '内蒙古', 'nei mongol': '内蒙古', 'liaoning': '辽宁',
    'jilin': '吉林', 'heilongjiang': '黑龙江', 'shanghai': '上海', 'jiangsu': '江苏',
    'zhejiang': '浙江', 'anhui': '安徽', 'fujian': '福建', 'jiangxi': '江西',
    'shandong': '山东', 'henan': '河南', 'hubei': '湖北', 'hunan': '湖南',
    'guangdong': '广东', 'guangxi': '广西', 'hainan': '海南', 'chongqing': '重庆',
    'sichuan': '四川', 'guizhou': '贵州', 'yunnan': '云南', 'tibet': '西藏',
    'xizang': '西藏', 'shaanxi': '陕西', 'gansu': '甘肃', 'qinghai': '青海',
    'ningxia': '宁夏', 'xinjiang': '新疆'
  };

  function regionFromIp(region, regionCode) {
    var code = String(regionCode || '').trim().toUpperCase();
    if (code && REGION_CODES[code]) return REGION_CODES[code];

    var raw = String(region || '').trim();
    if (!raw) return '';

    for (var i = 0; i < PROVINCES.length; i++) {
      var province = PROVINCES[i];
      if (province !== '全国' && raw.indexOf(province) !== -1) return province;
    }

    var cleaned = raw.toLowerCase()
      .replace(/\b(sheng|shi|province|municipality|autonomous region|autonomous|region|zhuang|uygur|uyghur|hui|sar|special administrative region)\b/g, ' ')
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) return '';
    var keys = Object.keys(REGION_NAMES);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      if (cleaned === key || cleaned.indexOf(key) !== -1) return REGION_NAMES[key];
    }
    return '';
  }

  function fetchJson(url, timeoutMs) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, timeoutMs);
    return fetch(url, { signal: controller.signal, cache: 'no-store' }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).finally(function () {
      clearTimeout(timer);
    });
  }

  function normalizeCityName(rawCity) {
    var city = String(rawCity || '').trim().replace(/\s+/g, ' ');
    if (!city) return '';
    if (city.length > 2 && city.slice(-1) === '市') city = city.slice(0, -1);
    return city;
  }

  function normalizeVoreIp(data) {
    var detail = data.detail || {};
    var countryCode = String(detail.country_code || '').trim().toUpperCase();
    if (countryCode && countryCode !== 'CN') {
      return { province: '', city: '', foreign: true };
    }
    var ipdata = data.ipdata || {};
    var rawProvince = (data.adcode && data.adcode.p) || ipdata.info1 || '';
    var province = regionFromIp(rawProvince, '');
    if (!province) throw new Error('unmapped region');
    var city = normalizeCityName((data.adcode && data.adcode.c) || ipdata.info2 || '');
    if (city === province) city = '';
    return { province: province, city: city, foreign: false };
  }

  function normalizeIp(data) {
    if (!data) throw new Error('empty response');
    if (Number(data.code) === 200 && data.ipdata) return normalizeVoreIp(data);
    var country = String(data.country_code || data.country || '').trim().toUpperCase();
    if (country === 'CN' || country === 'CHINA') {
      var province = regionFromIp(data.region || data.province || '', data.region_code || '');
      if (!province) throw new Error('unmapped region');
      var city = normalizeCityName(data.city || '');
      if (city === province) city = '';
      if (city.toLowerCase() === (MUNICIPALITY_CITIES[province] || '')) city = '';
      return { province: province, city: city, foreign: false };
    }
    if (country) return { province: '', city: '', foreign: true };
    throw new Error('missing country');
  }

  function locateProvince() {
    var endpoints = [
      'https://api.vore.top/api/IPdata',
      'https://api.ip.sb/geoip',
      'https://ipinfo.io/json',
      'https://get.geojs.io/v1/ip/geo.json'
    ];
    var index = 0;
    function next() {
      if (index >= endpoints.length) return Promise.resolve({ province: '', city: '', foreign: false });
      var url = endpoints[index];
      index += 1;
      return fetchJson(url, 4000).then(normalizeIp).catch(next);
    }
    return next();
  }

  function applyLocation(result) {
    if (result.province) {
      state.province = result.province;
      state.city = result.city || '';
      els.province.value = result.province;
      els.locHint.textContent = '已定位到' + result.province + (state.city ? ' · ' + state.city : '');
    } else {
      state.province = '全国';
      state.city = '';
      els.province.value = '全国';
      els.locHint.textContent = result.foreign ? '未识别到境内省份' : '未定位到省份，请手动选择';
    }
    beforeFilterChange();
    render();
  }

  function initLocation() {
    if (!window.fetch || !window.AbortController) {
      els.locHint.textContent = '未定位到省份，请手动选择';
      return;
    }
    locateProvince().then(function (result) {
      if (state.manualProvince) return;
      applyLocation(result);
    });
  }

  function init() {
    var initialCategory = categoryFromHash();
    if (initialCategory) state.category = initialCategory;
    buildProvinceSelect();
    buildOperatorSelect();
    buildTabs();
    buildBanners();
    initFacts();
    buildSources();
    bindEvents();
    render();
    initLocation();
  }

  init();
})();
