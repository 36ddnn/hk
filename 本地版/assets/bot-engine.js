/* WUYOU BOT 1.0 — local rule-based package recommendation engine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WUYOU_BOT = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CITY_MAP = {"石家庄":"河北","唐山":"河北","秦皇岛":"河北","邯郸":"河北","邢台":"河北","保定":"河北","张家口":"河北","承德":"河北","沧州":"河北","廊坊":"河北","衡水":"河北","太原":"山西","大同":"山西","阳泉":"山西","长治":"山西","晋城":"山西","朔州":"山西","忻州":"山西","吕梁":"山西","晋中":"山西","临汾":"山西","运城":"山西","呼和浩特":"内蒙古","包头":"内蒙古","乌海":"内蒙古","赤峰":"内蒙古","呼伦贝尔":"内蒙古","兴安盟":"内蒙古","通辽":"内蒙古","锡林郭勒盟":"内蒙古","乌兰察布":"内蒙古","鄂尔多斯":"内蒙古","巴彦淖尔":"内蒙古","阿拉善盟":"内蒙古","沈阳":"辽宁","大连":"辽宁","鞍山":"辽宁","抚顺":"辽宁","本溪":"辽宁","丹东":"辽宁","锦州":"辽宁","营口":"辽宁","阜新":"辽宁","辽阳":"辽宁","盘锦":"辽宁","铁岭":"辽宁","朝阳":"辽宁","葫芦岛":"辽宁","长春":"吉林","四平":"吉林","辽源":"吉林","通化":"吉林","白山":"吉林","松原":"吉林","白城":"吉林","延边朝鲜族":"吉林","哈尔滨":"黑龙江","齐齐哈尔":"黑龙江","鸡西":"黑龙江","鹤岗":"黑龙江","双鸭山":"黑龙江","大庆":"黑龙江","伊春":"黑龙江","佳木斯":"黑龙江","七台河":"黑龙江","牡丹江":"黑龙江","黑河":"黑龙江","绥化":"黑龙江","大兴安岭地":"黑龙江","南京":"江苏","无锡":"江苏","徐州":"江苏","常州":"江苏","苏州":"江苏","南通":"江苏","连云港":"江苏","淮安":"江苏","盐城":"江苏","扬州":"江苏","镇江":"江苏","泰州":"江苏","宿迁":"江苏","杭州":"浙江","宁波":"浙江","温州":"浙江","嘉兴":"浙江","湖州":"浙江","绍兴":"浙江","金华":"浙江","衢州":"浙江","舟山":"浙江","台州":"浙江","丽水":"浙江","合肥":"安徽","芜湖":"安徽","蚌埠":"安徽","淮南":"安徽","马鞍山":"安徽","淮北":"安徽","铜陵":"安徽","安庆":"安徽","黄山":"安徽","滁州":"安徽","阜阳":"安徽","宿州":"安徽","六安":"安徽","宣城":"安徽","巢湖":"安徽","池州":"安徽","亳州":"安徽","福州":"福建","厦门":"福建","莆田":"福建","三明":"福建","泉州":"福建","漳州":"福建","南平":"福建","龙岩":"福建","宁德":"福建","南昌":"江西","景德镇":"江西","萍乡":"江西","九江":"江西","新余":"江西","鹰潭":"江西","赣州":"江西","宜春":"江西","上饶":"江西","吉安":"江西","抚州":"江西","济南":"山东","青岛":"山东","淄博":"山东","枣庄":"山东","东营":"山东","烟台":"山东","潍坊":"山东","济宁":"山东","泰安":"山东","威海":"山东","日照":"山东","临沂":"山东","德州":"山东","聊城":"山东","滨州":"山东","菏泽":"山东","郑州":"河南","开封":"河南","洛阳":"河南","平顶山":"河南","安阳":"河南","鹤壁":"河南","新乡":"河南","焦作":"河南","濮阳":"河南","许昌":"河南","漯河":"河南","三门峡":"河南","南阳":"河南","商丘":"河南","信阳":"河南","周口":"河南","驻马店":"河南","济源":"河南","武汉":"湖北","黄石":"湖北","十堰":"湖北","宜昌":"湖北","襄阳":"湖北","鄂州":"湖北","荆门":"湖北","孝感":"湖北","荆州":"湖北","黄冈":"湖北","咸宁":"湖北","恩施土家族苗族":"湖北","随州":"湖北","神农架林":"湖北","仙桃":"湖北","潜江":"湖北","天门":"湖北","长沙":"湖南","株洲":"湖南","湘潭":"湖南","衡阳":"湖南","邵阳":"湖南","岳阳":"湖南","常德":"湖南","张家界":"湖南","益阳":"湖南","郴州":"湖南","永州":"湖南","怀化":"湖南","娄底":"湖南","吉首":"湖南","湘西州":"湖南","广州":"广东","韶关":"广东","深圳":"广东","珠海":"广东","汕头":"广东","佛山":"广东","江门":"广东","湛江":"广东","茂名":"广东","肇庆":"广东","惠州":"广东","梅州":"广东","汕尾":"广东","河源":"广东","阳江":"广东","清远":"广东","东莞":"广东","中山":"广东","潮州":"广东","揭阳":"广东","云浮":"广东","南宁":"广西","柳州":"广西","桂林":"广西","梧州":"广西","北海":"广西","防城港":"广西","钦州":"广西","贵港":"广西","玉林":"广西","贺州":"广西","百色":"广西","河池":"广西","来宾":"广西","崇左":"广西","海口":"海南","三亚":"海南","琼海":"海南","万宁":"海南","儋州":"海南","东方":"海南","文昌":"海南","五指山":"海南","定安":"海南","屯昌":"海南","澄迈":"海南","临高":"海南","白沙黎族自治":"海南","昌江黎族自治":"海南","乐东黎族自治":"海南","陵水黎族自治":"海南","保亭黎族自治":"海南","琼中黎族自治":"海南","三沙":"海南","成都":"四川","自贡":"四川","攀枝花":"四川","泸州":"四川","德阳":"四川","绵阳":"四川","广元":"四川","遂宁":"四川","内江":"四川","乐山":"四川","南充":"四川","宜宾":"四川","广安":"四川","达州":"四川","雅安":"四川","阿坝藏族羌族":"四川","甘孜藏族":"四川","凉山彝族":"四川","巴中":"四川","眉山":"四川","资阳":"四川","贵阳":"贵州","六盘水":"贵州","遵义":"贵州","铜仁地":"贵州","黔西南布依族苗族":"贵州","毕节地":"贵州","安顺":"贵州","黔东南苗族侗族":"贵州","黔南布依族苗族":"贵州","昆明":"云南","曲靖":"云南","玉溪":"云南","昭通":"云南","楚雄彝族":"云南","红河哈尼族彝族":"云南","文山苗族":"云南","普洱":"云南","西双版纳傣族":"云南","大理白族":"云南","保山":"云南","德宏傣族景颇族":"云南","丽江":"云南","怒江傈僳族":"云南","迪庆藏族":"云南","临沧":"云南","拉萨":"西藏","昌都地":"西藏","山南地":"西藏","日喀则地":"西藏","那曲地":"西藏","阿里地":"西藏","林芝地":"西藏","西安":"陕西","铜川":"陕西","宝鸡":"陕西","咸阳":"陕西","渭南":"陕西","延安":"陕西","汉中":"陕西","安康":"陕西","商洛":"陕西","榆林":"陕西","兰州":"甘肃","嘉峪关":"甘肃","金昌":"甘肃","白银":"甘肃","天水":"甘肃","酒泉":"甘肃","张掖":"甘肃","武威":"甘肃","定西":"甘肃","陇南":"甘肃","平凉":"甘肃","庆阳":"甘肃","临夏":"甘肃","甘南藏族":"甘肃","西宁":"青海","海东地":"青海","海北藏族":"青海","黄南藏族":"青海","海南藏族":"青海","果洛藏族":"青海","玉树藏族":"青海","海西蒙古族藏族":"青海","银川":"宁夏","石嘴山":"宁夏","吴忠":"宁夏","固原":"宁夏","中卫":"宁夏","乌鲁木齐":"新疆","克拉玛依":"新疆","吐鲁番地":"新疆","哈密地":"新疆","昌吉":"新疆","博尔塔拉蒙古":"新疆","巴音郭楞蒙古族":"新疆","阿克苏地":"新疆","克孜勒苏柯尔克孜":"新疆","喀什地":"新疆","和田地":"新疆","奎屯地":"新疆","伊犁哈萨克":"新疆","塔城地":"新疆","阿勒泰地":"新疆","石河子":"新疆","阿拉尔":"新疆","图木舒克":"新疆","五家渠":"新疆","铁门关":"新疆","伊犁":"新疆","喀什":"新疆","哈密":"新疆","吐鲁番":"新疆","阿克苏":"新疆","和田":"新疆","塔城":"新疆","阿勒泰":"新疆","北屯":"新疆","双河":"新疆","可克达拉":"新疆","昆玉":"新疆","胡杨河":"新疆","新星":"新疆","白杨":"新疆","博尔塔拉":"新疆","巴音郭楞":"新疆","克孜勒苏":"新疆"};
  var CITY_NAMES = Object.keys(CITY_MAP).sort(function (a, b) { return b.length - a.length; });
  var PROVINCES = ['北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '香港', '澳门', '台湾'];
  var CATEGORY_ORDER = { '号卡': 0, '线下卡': 1, '宽带': 2, '随身WiFi': 3 };
  var VERSION = '1.0';
  // 引导式提问：一行一条，按展示顺序排列。
  var QUESTIONS = [
    '30岁，石家庄，有什么卡？',
    '广东深圳能发货吗？',
    '29元 192G 这个广电卡怎么样？',
    '低月租、大流量有哪些选择？',
    '山东可以办理哪些宽带？',
    '下单后怎么查询订单？',
    '号卡下单注意事项。'
  ];
  var NOTICE = '请确保填写内容真实有效，地址需要按照要求填写（写到门牌号，没有门牌号可以虚构，前面写清楚即可，不允许写包含学校、驿站、门口等模糊地址）。下单后需尽快联系客服跟进订单状态，可以关注微信公众号：无忧易连，发送转人工接入人工服务，接入后发送自己的下单信息并注明已下单即可。';
  var REGISTER_LINKS = [
    { key: 'yikayun', name: '翼卡云', url: 'https://lingqu.87haoka.cn/r/000001' },
    { key: '172', name: '172号卡', url: 'https://haoka.lot-ml.com/plugreg.html?agentid=352995' },
    { key: 'feilimao', name: '飞利猫', url: 'https://sales.feilimao.cn/#/register_choose/29eb23a7c20c623b' }
  ];

  function toNumber(value) {
    var m = String(value == null ? '' : value).match(/\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  }

  function trafficValue(item) {
    return toNumber(item.generalTraffic) + toNumber(item.targetTraffic);
  }

  function displayCategory(item) {
    if (item && (item.offline || (Array.isArray(item.categories) && item.categories.indexOf('线下卡') >= 0))) {
      return '线下卡';
    }
    return item && item.category ? item.category : '';
  }

  function categoryRank(item) {
    var value = CATEGORY_ORDER[displayCategory(item)];
    return value == null ? 9 : value;
  }

  function sortByCategory(items) {
    return items.slice().sort(function (a, b) { return categoryRank(a) - categoryRank(b); });
  }

  function coverage(item) {
    var provinces = item.provinces || [];
    return provinces.indexOf('全国') >= 0 ? 99 : provinces.length;
  }

  function plain(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/\s+/g, '');
  }

  function parseLocations(text) {
    var source = String(text || '');
    if (source.indexOf('全国') >= 0) return [{ province: '全国', city: '' }];
    var hits = [];
    PROVINCES.forEach(function (name) {
      var at = source.indexOf(name);
      if (at >= 0) hits.push({ start: at, end: at + name.length, province: name, city: '' });
    });
    CITY_NAMES.forEach(function (name) {
      var at = source.indexOf(name);
      if (at >= 0) hits.push({ start: at, end: at + name.length, province: CITY_MAP[name], city: name });
    });
    hits.sort(function (a, b) { return a.start - b.start || (b.end - b.start) - (a.end - a.start); });
    var useful = [];
    hits.forEach(function (hit) {
      var contained = useful.some(function (other) { return hit.start >= other.start && hit.end <= other.end; });
      if (!contained) useful.push(hit);
    });
    var cityProvince = {};
    var locations = [];
    useful.forEach(function (hit) {
      if (!hit.city) return;
      if (locations.some(function (loc) { return loc.city === hit.city; })) return;
      locations.push({ province: hit.province, city: hit.city });
      cityProvince[hit.province] = true;
    });
    useful.forEach(function (hit) {
      if (hit.city) return;
      if (cityProvince[hit.province]) return;
      if (locations.some(function (loc) { return loc.province === hit.province && !loc.city; })) return;
      locations.push({ province: hit.province, city: '' });
    });
    return locations;
  }

  function buildCityRules(packages) {
    var rules = {};
    var negative = /除外|禁发|暂停|不发|不可发|不发货|停发|不派送|勿拍|拒发/;
    packages.forEach(function (item) {
      var allowed = {};
      var excluded = {};
      var texts = [item.title, item.description, item.note].concat(item.tags || []);
      texts.forEach(function (text) {
        String(text || '').split(/[；;。\n\r]/).forEach(function (segment) {
          if (!segment) return;
          var found = CITY_NAMES.filter(function (city) { return segment.indexOf(city) >= 0; });
          if (!found.length) return;
          var bad = negative.test(segment);
          found.forEach(function (city) {
            if (bad) excluded[city] = true;
            else allowed[city] = true;
          });
        });
      });
      rules[item.id] = {
        allowed: Object.keys(allowed).filter(function (city) { return !excluded[city]; }),
        excluded: Object.keys(excluded)
      };
    });
    return rules;
  }

  function ageAllows(item, age) {
    if (age == null) return true;
    var value = String(item.ageLimit || '');
    if (!value || value.indexOf('不限') >= 0) return true;
    var range = value.match(/(\d+)\s*[-~至到]\s*(\d+)/);
    if (range) return age >= parseInt(range[1], 10) && age <= parseInt(range[2], 10);
    var above = value.match(/(\d+)\s*(?:周岁)?以上/);
    if (above) return age >= parseInt(above[1], 10);
    return true;
  }

  function matchLocation(item, location, rules) {
    if (location.province === '全国') return true;
    var provinces = item.provinces || [];
    var national = provinces.indexOf('全国') >= 0;
    if (!national && provinces.indexOf(location.province) < 0) return false;
    if (location.city) {
      var rule = rules[item.id] || { allowed: [], excluded: [] };
      if (rule.excluded.indexOf(location.city) >= 0) return false;
      if (rule.allowed.length && rule.allowed.indexOf(location.city) < 0) return false;
    }
    return true;
  }

  function detectIntent(text) {
    var query = String(text || '');
    var lower = query.toLowerCase();
    var intent = {
      age: null,
      locations: parseLocations(query),
      categories: [],
      operator: '',
      lowPrice: /低月租|低月费|便宜|低价|性价比/.test(lower),
      highTraffic: /大流量|高流量|流量大|流量多/.test(lower),
      priceMax: null,
      trafficMin: null
    };
    var ageMatch = query.match(/(\d{1,3})\s*(?:周岁|岁)/) || query.match(/(?:年龄|今年|我)\s*(\d{1,3})(?!\d)/);
    if (ageMatch) {
      var age = parseInt(ageMatch[1], 10);
      if (age >= 1 && age <= 120) intent.age = age;
    }
    ['移动', '联通', '电信', '广电', '飞利猫'].forEach(function (name) {
      if (!intent.operator && lower.indexOf(name) >= 0) intent.operator = name;
    });
    if (/随身\s*wifi|随身wifi|随身wi|飞利猫/.test(lower)) intent.categories.push('随身WiFi');
    if (lower.indexOf('宽带') >= 0) intent.categories.push('宽带');
    if (lower.indexOf('线下卡') >= 0) intent.categories.push('线下卡');
    if (/号卡|手机卡|电话卡|流量卡|有什么卡|有哪些卡|办卡|什么卡|哪个卡|能办.*卡/.test(lower)) intent.categories.push('号卡');
    var maxMatch = query.match(/(\d+(?:\.\d+)?)\s*元\s*(?:以内|以下|内|封顶|左右)/) || query.match(/预算\s*(\d+(?:\.\d+)?)/);
    if (maxMatch) intent.priceMax = parseFloat(maxMatch[1]);
    var trafficMatch = query.match(/(\d+)\s*(?:g|gb)\s*(?:以上|起|至少|不低于)/i) || query.match(/至少\s*(\d+)\s*(?:g|gb)/i);
    if (trafficMatch) intent.trafficMin = parseInt(trafficMatch[1], 10);
    return intent;
  }

  function findProducts(packages, text) {
    var query = plain(text).replace(/[，。？！、；：""''（）()【】]/g, '');
    var version = (query.match(/\d+\.\d+/) || [])[0] || '';
    var best = 0;
    var matches = [];
    packages.forEach(function (item) {
      var name = plain(String(item.title || '').replace(/【[^】]*】/g, ''));
      if (name.length < 2) return;
      if (query.indexOf(name) < 0) return;
      if (version && plain(item.title).indexOf(version) < 0) return;
      if (name.length > best) {
        best = name.length;
        matches = [];
      }
      if (name.length === best) matches.push(item);
    });
    return sortByCategory(matches.sort(function (a, b) { return (b.sales || 0) - (a.sales || 0); }));
  }

  function findBySpec(packages, text) {
    var query = plain(text);
    if (!/怎么样|如何|好不好|值不值|值得|介绍一下|介绍下|详情|详细|什么情况/.test(query)) return [];
    var priceMatch = query.match(/(\d+(?:\.\d+)?)\s*元/);
    var dataMatch = query.match(/(\d+)\s*(?:g|gb)/i);
    if (!priceMatch || !dataMatch) return [];
    var price = parseFloat(priceMatch[1]);
    var volume = parseInt(dataMatch[1], 10);
    var operator = '';
    ['移动', '联通', '电信', '广电', '飞利猫'].forEach(function (name) {
      if (!operator && query.indexOf(name) >= 0) operator = name;
    });
    if (!operator && !/卡|套餐|wifi|宽带/i.test(query)) return [];
    var matches = packages.filter(function (item) {
      return item.priceUnit === '/月' &&
        toNumber(item.price) === price &&
        trafficValue(item) === volume &&
        (!operator || item.operator === operator);
    });
    return matches.sort(function (a, b) { return (b.sales || 0) - (a.sales || 0); });
  }

  function regionLabel(locations) {
    return locations.map(function (loc) { return loc.city || loc.province; }).join('、');
  }

  function create(data) {
    var packages = (data && data.packages) || [];
    var rules = buildCityRules(packages);
    var memory = { age: null, locations: [] };

    function locationMatches(item, loc) {
      return matchLocation(item, loc, rules);
    }

    function rankPool(pool, locations, intent) {
      var sorted = pool.slice();
      var ranked;
      if (intent.highTraffic) {
        ranked = function (a, b) { return trafficValue(b) - trafficValue(a) || (b.sales || 0) - (a.sales || 0); };
      } else if (intent.lowPrice) {
        ranked = function (a, b) { return toNumber(a.price) - toNumber(b.price) || (b.sales || 0) - (a.sales || 0); };
      } else if (intent.trafficMin != null) {
        ranked = function (a, b) { return trafficValue(b) - trafficValue(a) || (b.sales || 0) - (a.sales || 0); };
      } else {
        ranked = function (a, b) {
          return categoryRank(a) - categoryRank(b) || (b.sales || 0) - (a.sales || 0);
        };
      }
      var hasLocation = locations.length > 0 && !(locations.length === 1 && locations[0].province === '全国');
      if (hasLocation) sorted.sort(ranked);
      else sorted.sort(function (a, b) { return coverage(b) - coverage(a) || ranked(a, b); });
      return sortByCategory(sorted);
    }

    function pickRanked(sorted, locations) {
      var top = [];
      var used = {};
      var titles = {};
      function add(item) {
        if (!item || used[item.id] || top.length >= 3) return;
        var key = plain(item.title);
        if (titles[key]) return;
        used[item.id] = true;
        titles[key] = true;
        top.push(item);
      }
      if (locations.length > 1) {
        locations.forEach(function (loc) {
          add(sorted.find(function (item) { return locationMatches(item, loc); }));
        });
      }
      for (var i = 0; i < sorted.length && top.length < 3; i += 1) add(sorted[i]);
      return top;
    }

    function withTopFirst(sorted, top) {
      var used = {};
      top.forEach(function (item) { used[item.id] = true; });
      return top.concat(sorted.filter(function (item) { return !used[item.id]; }));
    }

    function humanResult() {
      return {
        kind: 'human',
        text: '微信扫码关注公众号“无忧易连”，发“转人工”联系客服。',
        showQr: true
      };
    }

    function noResult(text) {
      return { kind: 'no-result', text: text || '没有找到合适的套餐，可以联系人工客服尝试解决。', action: 'human' };
    }

    function reply(input) {
      var text = String(input == null ? '' : input).trim();
      if (!text) return null;

      if (/^[\s，。.!！?？~～]*(你好|您好|嗨|hi|hello|在吗)[\s，。.!！?？~～]*$/i.test(text)) {
        return { kind: 'prompt', text: '告诉我年龄和收货地，帮你挑能办的卡。' };
      }
      if (/转人工|人工客服|人工服务|联系人工|找人工|客服|公众号|二维码/.test(text)) return humanResult();
      if (/什么模型|哪个模型|什么版本|版本号|你是谁|介绍.*自己|wuyou\s*bot/i.test(text)) {
        return { kind: 'text', text: '我是 WUYOU BOT ' + VERSION + ' 模型，版权归属为：无忧易连。' };
      }
      if (/更新时间|更新到|什么时候更新|数据.*时间|数据.*日期|几点|日期|时间[?？]?$/.test(text)) {
        var updated = (data && data.generatedAt) || '未知';
        return { kind: 'text', text: '套餐数据更新于 ' + updated + '。当前为本地部署小模型，时间显示的是上次知识库更新时间，不是实际时间。' };
      }
      if (/推卡|卖卡|招代理|做代理|当代理|成为代理|代理商|代理加盟|加盟|代理注册|注册代理|代理后台|分销|推广|怎么登录|如何登录|哪里登录|在哪登录|登录后台|后台登录|后台是什么|后台在哪|后台入口|后台怎么|注册后台|后台注册|想注册|我要注册|如何注册|怎么注册|注册链接|注册入口|注册账号|登录入口/.test(text)) {
        return {
          kind: 'register',
          text: '可以通过以下入口注册成为代理：',
          links: REGISTER_LINKS.map(function (item) {
            return { key: item.key, name: item.name, url: item.url };
          })
        };
      }
      if (/注意事项|下单.*注意|注意.*什么|下单须知|办理须知|怎么下单|如何下单|下单流程|怎么办理|如何办理|办理流程/.test(text)) {
        return { kind: 'notes', text: NOTICE };
      }
      if (/查询订单|订单查询|查订单|订单状态|订单进度|怎么查.*订单|如何查.*订单/.test(text)) {
        return {
          kind: 'query',
          text: '可点击下方「查询订单」，选择对应平台查询订单状态；也可以联系人工客服协助查询。',
          action: 'query'
        };
      }

      var matches = findProducts(packages, text);
      if (matches.length) {
        return {
          kind: 'recommend',
          text: matches.length === 1 ? '找到这款套餐：' : '找到这几款相关套餐：',
          packages: matches.slice(0, 3),
          allPackages: matches.slice(),
          disclaimer: true
        };
      }
      var specMatches = findBySpec(packages, text);
      if (specMatches.length) {
        return {
          kind: 'recommend',
          text: '找到这几款相关套餐：',
          packages: specMatches.slice(0, 3),
          allPackages: sortByCategory(specMatches),
          disclaimer: true
        };
      }
      if (/怎么样|如何|好不好|值不值|值得|介绍一下|介绍下|详情|详细|什么情况/.test(text) && /卡|套餐|wifi|宽带/i.test(text)) {
        return noResult('没有找到这款套餐，可以联系人工客服尝试解决。');
      }
      if (/找不到|没找到|不合适|都不行|都不合适/.test(text) || (text.indexOf('没有') >= 0 && text.indexOf('有没有') < 0)) {
        return noResult('没有找到合适的套餐，可以联系人工客服尝试解决。');
      }

      var intent = detectIntent(text);
      var hasIntent = intent.locations.length || intent.age != null || intent.categories.length || intent.operator || intent.lowPrice || intent.highTraffic || intent.priceMax != null || intent.trafficMin != null;
      if (!hasIntent) return noResult('这个问题我暂时无法理解，可以联系人工客服尝试解决。');

      if (intent.locations.length) memory.locations = intent.locations;
      if (intent.age != null) memory.age = intent.age;
      var locations = intent.locations.length ? intent.locations : memory.locations;
      var age = intent.age != null ? intent.age : memory.age;
      var all = intent.categories.indexOf('全部') >= 0;
      if (all) intent.categories = [];

      var pool = packages.filter(function (item) {
        if (intent.categories.length && !intent.categories.some(function (category) {
          return category === '号卡' ? item.category === '号卡' : displayCategory(item) === category;
        })) return false;
        if (intent.operator && item.operator !== intent.operator) return false;
        if (locations.length && !locations.some(function (loc) { return locationMatches(item, loc); })) return false;
        if (!ageAllows(item, age)) return false;
        if (intent.priceMax != null) {
          if (item.priceUnit !== '/月' || toNumber(item.price) > intent.priceMax) return false;
        }
        if (intent.trafficMin != null && trafficValue(item) < intent.trafficMin) return false;
        return true;
      });

      if (!pool.length) return noResult();

      if (intent.lowPrice && intent.highTraffic) {
        var monthly = pool.filter(function (item) {
          return item.priceUnit === '/月' && toNumber(item.price) > 0 && trafficValue(item) > 0;
        });
        if (monthly.length) {
          var prices = monthly.map(function (item) { return toNumber(item.price); }).sort(function (a, b) { return a - b; });
          var threshold = prices[Math.max(0, Math.floor((prices.length - 1) * 0.25))];
          pool = monthly.filter(function (item) { return toNumber(item.price) <= threshold; });
        }
      } else if (intent.lowPrice) {
        var cheap = pool.filter(function (item) { return item.priceUnit === '/月' && toNumber(item.price) > 0; });
        if (cheap.length) pool = cheap;
      } else if (intent.highTraffic) {
        var big = pool.filter(function (item) { return trafficValue(item) > 0; });
        if (big.length) pool = big;
      }

      if (!pool.length) return noResult();
      var ranked = rankPool(pool, locations, intent);
      var top = pickRanked(ranked, locations);
      top = sortByCategory(top);
      var labels = [];
      if (age != null) labels.push(age + '岁');
      if (locations.length) labels.push(regionLabel(locations));
      if (intent.categories.length) labels.push(intent.categories.join('、'));
      if (intent.operator) labels.push(intent.operator);
      if (intent.lowPrice) labels.push('低月租');
      if (intent.highTraffic) labels.push('大流量');
      if (intent.priceMax != null) labels.push(intent.priceMax + '元以内');
      if (intent.trafficMin != null) labels.push(intent.trafficMin + 'G以上');
      return {
        kind: 'recommend',
        text: '按 ' + labels.join('、') + ' 筛选，共 ' + pool.length + ' 个可选；先看这几个：',
        packages: top,
        allPackages: sortByCategory(withTopFirst(ranked, top)),
        disclaimer: true
      };
    }

    return {
      reply: reply,
      reset: function () { memory = { age: null, locations: [] }; },
      questions: QUESTIONS.slice(),
      version: VERSION
    };
  }

  return {
    create: create,
    version: VERSION,
    questions: QUESTIONS.slice(),
    parseLocations: parseLocations,
    trafficValue: trafficValue,
    toNumber: toNumber
  };
});
