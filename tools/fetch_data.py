#!/usr/bin/env python3
"""Fetch, normalize, and write data/packages.js.

By default the generated data keeps each source site's original image URL.
Optional flags can still download images locally and rewrite them to local paths.

Run:  python tools/fetch_data.py
Options:
  --cache-dir DIR    reuse/recreate raw API caches (default ./_cache)
  --fresh            ignore caches and fetch the latest data from all sources
  --download-images  download source images to assets/img and use local paths
"""
import argparse
import concurrent.futures
import datetime
import html
import json
import random
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SSL_CONTEXT = None
for _ca_bundle in (ROOT / "runtime" / "certs" / "cacert.pem", ROOT.parent / "runtime" / "certs" / "cacert.pem"):
    if _ca_bundle.is_file():
        SSL_CONTEXT = ssl.create_default_context(cafile=str(_ca_bundle))
        break
IMG_DIR = ROOT / "assets" / "img"
DATA_FILE = ROOT / "data" / "packages.js"

PROVINCES = [
    "北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江",
    "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南",
    "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州",
    "云南", "西藏", "陕西", "甘肃", "青海", "宁夏", "新疆",
]

S1_ID = "82a856fc9ba85314"
S1_API = "https://h5api.lot-ml.com/api/ProductEn"
S2_BASE = "https://lingqu.87haoka.cn"
S2_PROMO = "RjI4MOmA"
S3_KEY = "29eb23a7c20c623b"
S3_API = "https://h5api.feilimao.cn/api"

UA_DESKTOP = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
)

INTERNAL_TAG_WORDS = [
    "私域", "公域", "高佣", "扣罚", "违规", "店铺私聊", "一对一销售",
    "渠道销售", "公域宣传", "公开露出", "禁止任何", "只允许", "仅可",
    "仅限店铺",
]

OFFLINE_WORDS = [
    "线下激活", "线下派送", "线下办理", "上门激活", "上门派送", "上门交付",
    "上门办理", "自有人员派送", "自有人员上门", "自有团队", "归属地",
    "收货地归属地", "外呼", "当面激活", "当面派送", "当面交付",
]

PROVINCE_ALIASES = [("内蒙", "内蒙古")]

CITY_ALIASES = {
    "伊犁": "新疆", "喀什": "新疆", "哈密": "新疆", "吐鲁番": "新疆",
    "昌吉": "新疆", "阿克苏": "新疆", "和田": "新疆", "塔城": "新疆",
    "阿勒泰": "新疆", "石河子": "新疆", "阿拉尔": "新疆", "五家渠": "新疆",
    "北屯": "新疆", "铁门关": "新疆", "双河": "新疆", "可克达拉": "新疆",
    "昆玉": "新疆", "胡杨河": "新疆", "新星": "新疆", "白杨": "新疆",
    "博尔塔拉": "新疆", "巴音郭楞": "新疆", "克孜勒苏": "新疆",
    "图木舒克": "新疆",
}

OPERATOR_MAP = {1: "移动", 2: "联通", 3: "电信", 4: "广电"}

S2_CATEGORY = {1: "号卡", 4: "宽带"}


# --------------------------------------------------------------------------
# HTTP + cache helpers
# --------------------------------------------------------------------------

def http_get(url, headers=None, timeout=30, tries=4):
    h = {
        "User-Agent": UA_DESKTOP,
        "Accept": "application/json, text/plain, */*",
    }
    if headers:
        h.update(headers)
    last = None
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers=h)
            with urllib.request.urlopen(req, timeout=timeout, context=SSL_CONTEXT) as resp:
                return resp.read()
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(1 + attempt)
    raise RuntimeError(f"GET failed: {url} ({last})")


def http_json(url, headers=None, timeout=30, tries=4):
    raw = http_get(url, headers=headers, timeout=timeout, tries=tries)
    return json.loads(raw.decode("utf-8-sig"))


def cached_json(cache_dir, name, fetcher):
    path = Path(cache_dir) / name
    if path.exists() and path.stat().st_size > 0:
        return json.loads(path.read_text(encoding="utf-8"))
    data = fetcher()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def fetch_s1_citys():
    url = f"{S1_API}/GetCitys?id={S1_ID}"
    return http_json(url, headers={"Referer": "https://web.haokalingqu.com/"})


def fetch_s1_city(province, city):
    objects = {}
    page = 1
    while page <= 12:
        params = urllib.parse.urlencode({
            "Id": S1_ID, "title": "", "Province": province, "City": city,
            "PriceTime": "优惠时间", "LiuLiang": "可用流量",
            "Tonghua": "通话时长", "Operator": "精选",
            "page": page, "limit": 100,
        })
        data = http_json(f"{S1_API}/Index2?{params}",
                         headers={"Referer": "https://web.haokalingqu.com/"})
        rows = data.get("data") or []
        for row in rows:
            pid = row.get("productIDStr")
            if pid:
                objects[pid] = row
        count = data.get("count") or 0
        if not rows or len(objects) >= count:
            break
        page += 1
    return objects


def fetch_s1_all():
    raw = fetch_s1_citys()
    entries = raw.get("data") if isinstance(raw, dict) else raw
    pairs = []
    for entry in entries:
        province = entry.get("province", "")
        if province == "全部":
            continue
        for city in entry.get("cities") or []:
            if city and city != "全部":
                pairs.append((province, city))
    products, avail = {}, {}

    def work(pair):
        province, city = pair
        try:
            return province, city, fetch_s1_city(province, city)
        except Exception as exc:  # noqa: BLE001
            print(f"  [警告] 来源1城市获取失败：{province}/{city}：{exc}")
            return province, city, {}

    total = len(pairs)
    print(f"  共 {total} 个城市，正在并行获取套餐列表（每完成一个城市显示进度）...", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        future_map = {pool.submit(work, pair): pair for pair in pairs}
        for index, future in enumerate(concurrent.futures.as_completed(future_map), 1):
            province, city, objs = future.result()
            new_count = 0
            for pid, obj in objs.items():
                if pid not in products:
                    new_count += 1
                products[pid] = obj
                avail.setdefault(pid, set()).add(province)
            label = city if city == province else f"{province}{city}"
            print(
                f"  [{index}/{total}] 正在获取{label}套餐列表..."
                f" 获取到 {len(objs)} 个套餐（累计 {len(products)} 个，新增 {new_count} 个）",
                flush=True,
            )

    avail_out = {
        "by_province": {},
        "by_city": {},
        "id2prov": {pid: [p for p in PROVINCES if p in provs]
                    for pid, provs in avail.items()},
    }
    for pid, provs in avail.items():
        for p in provs:
            avail_out["by_province"].setdefault(p, []).append(pid)
    return {"products": products, "avail": avail_out, "citys": raw}


def fetch_s1_cached(cache_dir, fresh=False):
    p_prod = Path(cache_dir) / "s1_products.json"
    p_avail = Path(cache_dir) / "s1_avail.json"
    p_city = Path(cache_dir) / "s1_citys.json"
    if not fresh and p_prod.exists() and p_avail.exists() and p_city.exists():
        return {
            "products": json.loads(p_prod.read_text(encoding="utf-8")),
            "avail": json.loads(p_avail.read_text(encoding="utf-8")),
            "citys": json.loads(p_city.read_text(encoding="utf-8")),
        }
    data = fetch_s1_all()
    if not fresh:
        Path(cache_dir).mkdir(parents=True, exist_ok=True)
        p_prod.write_text(json.dumps(data["products"], ensure_ascii=False), encoding="utf-8")
        p_avail.write_text(json.dumps(data["avail"], ensure_ascii=False), encoding="utf-8")
        p_city.write_text(json.dumps(data["citys"], ensure_ascii=False), encoding="utf-8")
    return data


def fetch_s2():
    url = f"{S2_BASE}/api/hk/firstGoodsList?promoCode={S2_PROMO}"
    return http_json(url, headers={
        "Referer": "https://lingqu.87haoka.cn/h5/",
        "Origin": "https://lingqu.87haoka.cn",
    })


def fetch_s3():
    params = urllib.parse.urlencode({
        "KeySn": S3_KEY, "PlatType": 1,
        "Keywords": int(time.time() * 1000),
        "PageNo": 1, "PageSize": 100,
    })
    return http_json(f"{S3_API}/ShopPro/Index?{params}",
                     headers={"Referer": "https://h5.feilimao.cn/"})


# --------------------------------------------------------------------------
# Normalization helpers
# --------------------------------------------------------------------------

def clean_text(value):
    if value is None:
        return ""
    text = html.unescape(str(value))
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def num(value):
    try:
        n = float(value)
    except (TypeError, ValueError):
        return value
    if n.is_integer():
        return int(n)
    return round(n, 2)


def ordered_provinces(found):
    return [p for p in PROVINCES if p in found]


class Detector:
    def __init__(self, city_payload):
        entries = city_payload.get("data") if isinstance(city_payload, dict) else city_payload
        city_map = {}
        for entry in entries or []:
            province = entry.get("province", "")
            if province == "全部" or province not in PROVINCES:
                continue
            for city in entry.get("cities") or []:
                if not city or city == "全部":
                    continue
                base = re.sub(r"(市|地区|自治州|盟|区)$", "", city)
                if len(base) >= 2:
                    city_map.setdefault(base, province)
        city_map.update(CITY_ALIASES)
        self.cities = sorted(city_map.items(), key=lambda kv: -len(kv[0]))

    @staticmethod
    def provinces_in(text):
        found = set()
        for p in PROVINCES:
            if p in text:
                found.add(p)
        for alias, province in PROVINCE_ALIASES:
            if alias in text:
                found.add(province)
        return found

    def detect(self, text):
        text = text or ""
        found = self.provinces_in(text)
        if not found:
            for city, province in self.cities:
                if city in text:
                    found.add(province)
        return found

    def detect_layers(self, texts):
        for text in texts:
            found = self.detect(text)
            if found:
                return ordered_provinces(found)
        return []


def parse_age(text):
    if not text:
        return ""
    if "不限年龄" in text:
        return "不限年龄"
    match = re.search(
        r"(\d{2})\s*(?:周?岁)?\s*(?:[-—~～至到]|--)\s*(\d{2})\s*(?:周?岁)",
        text,
    )
    if match:
        return f"{match.group(1)}-{match.group(2)}周岁"
    match = re.search(r"(\d{2})\s*(?:[-—~～至到]|--)\s*(\d{2})(?!\d)", text)
    if match and 16 <= int(match.group(1)) <= 60:
        return f"{match.group(1)}-{match.group(2)}周岁"
    match = re.search(r"年龄\s*(\d{2})\s*[-—~～至到]\s*(\d{2})", text)
    if match:
        return f"{match.group(1)}-{match.group(2)}周岁"
    return ""


def pick_tags(labels, detector):
    out = []
    province_forms = set(PROVINCES) | {"内蒙"}
    for raw in labels:
        label = clean_text(raw)
        if not label or label in out:
            continue
        if any(word in label for word in INTERNAL_TAG_WORDS):
            continue
        if parse_age(label):
            continue
        if label in province_forms or label.rstrip("省") in PROVINCES:
            continue
        if len(label) > 16:
            continue
        out.append(label)
        if len(out) >= 4:
            break
    return out


def price_from_name(name):
    match = re.search(r"(\d+(?:\.\d+)?)\s*元", name)
    return num(match.group(1)) if match else ""


def term_from_name(name):
    if "半年" in name:
        return "半年"
    for label, unit in (("1年", 1), ("一年", 1), ("2年", 2), ("两年", 2),
                        ("3年", 3), ("三年", 3)):
        if label in name:
            return f"{unit}年"
    if "1月" in name or "一个月" in name:
        return "1个月"
    return ""


def flow_from_name(name):
    match = re.search(r"(\d+)\s*G", name)
    if match:
        return f"{match.group(1)}G"
    match = re.search(r"(\d+)\s*GB", name, re.I)
    return f"{match.group(1)}G" if match else ""


def speed_from_name(name):
    match = re.search(r"(\d+)\s*M(?![a-zA-Z])", name)
    return f"{match.group(1)}M" if match else ""


def minutes_from_name(name):
    match = re.search(r"(\d+)\s*分钟", name)
    return f"{match.group(1)}分钟" if match else ""


def pick_description(des, name):
    text = clean_text(des)
    if not text or text == clean_text(name):
        return ""
    return text


# --------------------------------------------------------------------------
# Item builders
# --------------------------------------------------------------------------

def build_s1(products, avail, detector):
    id2prov = avail.get("id2prov", {})
    items = []
    for pid, row in products.items():
        name = clean_text(row.get("name"))
        provinces = ordered_provinces(set(id2prov.get(pid, [])))
        price = num(row.get("nowPrice"))
        unit = "/月"
        source_unit = clean_text(row.get("priceUnitStr"))
        if "年卡" in name or "包年" in name or source_unit == "一年费用":
            unit = "/年"
        general = f"{clean_text(row.get('tyLiuliang')) or '0'}G"
        target = f"{clean_text(row.get('dxLiuliang')) or '0'}G"
        minutes = f"{clean_text(row.get('tonghua')) or '0'}分钟"
        age1, age2 = num(row.get("age1")), num(row.get("age2"))
        if age1 and age2 and age2 > 0:
            age = f"{age1}-{age2}周岁"
        elif age1:
            age = f"{age1}周岁以上"
        else:
            age = "不限年龄"
        share = clean_text(row.get("shareUrl"))
        if not share:
            tui = clean_text(row.get("tuiPath"))
            share = "https://web.haokalingqu.com" + tui if tui else "https://web.haokalingqu.com/"
        keywords = [clean_text(k) for k in (row.get("keywords") or []) if clean_text(k)]
        tags = pick_tags(keywords, detector)
        items.append({
            "id": f"s1-{pid}",
            "source": "来源 1",
            "sourceName": "无忧易连",
            "categories": ["号卡"],
            "offline": False,
            "name": name,
            "price": price,
            "priceUnit": unit,
            "monthlyPrice": f"{price}元{unit}",
            "category": "号卡",
            "operator": clean_text(row.get("isp")) or "未知",
            "province": "全国" if provinces == ["全国"] else "/".join(provinces),
            "provinces": provinces,
            "description": "；".join(keywords),
            "note": "",
            "tags": tags,
            "ageLimit": age,
            "generalTraffic": general,
            "targetTraffic": target,
            "callMinutes": minutes,
            "speed": "",
            "contractTerm": "",
            "deviceType": "",
            "tiers": [],
            "image": clean_text(row.get("path")),
            "link": share,
            "sold": num(row.get("sales")),
            "isPhotos": clean_text(row.get("isPhotos")),
            "isSelectNum": clean_text(row.get("isSelectNum")),
        })
    return items


def build_s2(first_forest, detector):
    items = []
    rows = ((first_forest.get("data") or {}).get("list")) or []
    grouped = {}
    for row in rows:
        grouped.setdefault(row.get("category"), []).append(row)
    for category, group_rows in grouped.items():
        if category not in S2_CATEGORY:
            continue
        for row in group_rows:
            name = clean_text(row.get("name"))
            des = clean_text(row.get("des"))
            labels = [clean_text(t.get("label"))
                      for t in (row.get("tagsSelect") or []) if t.get("label")]
            tag_text = " ".join(labels)
            number_region = clean_text(row.get("numberRegionName"))
            provinces = detector.detect_layers([name, tag_text, f"{des} {number_region}"])
            is_card = category == 1
            offline_text = f"{name} {des} {tag_text} {number_region}"
            offline = is_card and (
                bool(provinces)
                or any(word in offline_text for word in OFFLINE_WORDS)
            )
            if is_card:
                safe_category = "号卡"
            else:
                safe_category = "宽带"
            if is_card and not provinces and not offline:
                provinces = ["全国"]
            if not is_card and not provinces:
                provinces = ["全国"]
            operator = OPERATOR_MAP.get(row.get("operatorType"), "")
            if not operator:
                for prefix in ("移动", "联通", "电信", "广电"):
                    if name.startswith(prefix):
                        operator = prefix
                        break
            forms = row.get("form") or []
            placeholders = []
            for form in forms:
                ph = clean_text(form.get("placeholder"))
                if ph and ph not in ("请输入", "请输入备注", "请输入内容"):
                    placeholders.append(ph)
            note = "；".join(dict.fromkeys(placeholders))
            age = parse_age(f"{name} {des} {tag_text}") or ""
            if not age and any("不限年龄" in t for t in labels):
                age = "不限年龄"
            tags = pick_tags(labels, detector)
            item = {
                "id": f"s2-{row.get('id')}",
                "source": "来源 2",
                "sourceName": "翼卡云科技",
                "name": name,
                "description": pick_description(des, name),
                "note": note,
                "tags": tags,
                "ageLimit": age,
                "province": "全国" if provinces == ["全国"] else "/".join(provinces),
                "provinces": provinces,
                "operator": operator or "未知",
                "category": safe_category,
                "categories": ["号卡", "线下卡"] if offline else [safe_category],
                "offline": bool(offline) if is_card else False,
                "image": clean_text(row.get("tips")) or clean_text(row.get("detailTips")),
                "sold": num(row.get("sales")),
                "link": (
                    f"{S2_BASE}{'/shop' if num(row.get('orderTemplate')) > 2 else '/h5'}"
                    f"/#/pages/goods/index?goodsId={row.get('id')}"
                    f"&promoCode={urllib.parse.quote(str(row.get('promoCode') or S2_PROMO))}"
                ),
                "callMinutes": f"{num(row.get('callDuration')) or 0}分钟",
                "deviceType": "",
                "tiers": [],
                "contractTerm": "",
            }
            if is_card:
                price = num(row.get("favourMonthFee")) or num(row.get("monthFee")) or 0
                item.update({
                    "price": price,
                    "priceUnit": "/月",
                    "monthlyPrice": f"{price}元/月",
                    "generalTraffic": f"{num(row.get('commonFlow')) or 0}G",
                    "targetTraffic": f"{num(row.get('fixedFlow')) or 0}G",
                    "speed": "",
                })
            else:
                monthly = num(row.get("favourMonthFee")) or num(row.get("monthFee"))
                if monthly:
                    price, unit = monthly, "/月"
                else:
                    price = price_from_name(name) or 0
                    term = term_from_name(name)
                    unit = f"/{term}" if term else "/月"
                speed = speed_from_name(name)
                if not speed and row.get("bandwidth"):
                    speed = f"{num(row.get('bandwidth'))}M"
                flow = flow_from_name(name)
                minutes = minutes_from_name(name) or f"{num(row.get('callDuration')) or 0}分钟"
                item.update({
                    "price": price,
                    "priceUnit": unit,
                    "monthlyPrice": f"{price}元{unit}",
                    "generalTraffic": flow,
                    "targetTraffic": "",
                    "speed": speed,
                    "callMinutes": minutes,
                    "contractTerm": term_from_name(name),
                })
            items.append(item)
    return items


def build_s3(payload):
    rows = ((payload.get("data") or {}).get("list")) or []
    items = []
    for row in rows:
        key = clean_text(row.get("keySn"))
        name = clean_text(row.get("productName"))
        pro_short = clean_text(row.get("proShortName"))
        price = num(row.get("basePrice"))
        tiers = [clean_text(x) for x in (row.get("h5RemarkStr") or []) if clean_text(x)]
        item = {
            "id": f"s3-{key}",
            "source": "来源 3",
            "sourceName": "飞利猫",
            "categories": ["随身WiFi"],
            "offline": False,
            "name": name,
            "description": clean_text(row.get("h5Remark")),
            "note": "",
            "tags": [t for t in ["随身WiFi", pro_short] if t],
            "ageLimit": "",
            "province": "全国",
            "provinces": ["全国"],
            "operator": "飞利猫",
            "category": "随身WiFi",
            "price": price,
            "priceUnit": "",
            "monthlyPrice": f"{price}元",
            "image": clean_text(row.get("picPath")),
            "generalTraffic": "",
            "targetTraffic": "",
            "callMinutes": "",
            "speed": "",
            "contractTerm": "",
            "deviceType": "随身WiFi",
            "tiers": tiers,
            "link": f"https://h5.feilimao.cn/#/goods_details/{S3_KEY}/1?pro_id={key}",
            "sold": num(row.get("sellCount")),
            "isSecKill": bool(row.get("isSecKill")),
            "isRecommend": bool(row.get("isRecommend")),
        }
        items.append(item)
    return items


# --------------------------------------------------------------------------
# Images
# --------------------------------------------------------------------------

def image_filename(item_id, url):
    path = urllib.parse.urlparse(url).path
    suffix = Path(path).suffix.lower()
    if suffix not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
        suffix = ".jpg"
    return f"{item_id}{suffix}"


def download_image(item):
    url = item.get("image", "")
    if not url:
        return item, ""
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    filename = image_filename(item["id"], url)
    target = IMG_DIR / filename
    if not (target.exists() and target.stat().st_size > 200):
        try:
            data = http_get(url, headers={"Referer": ""}, timeout=25, tries=3)
            if data:
                target.write_bytes(data)
        except Exception as exc:  # noqa: BLE001
            print(f"  [警告] 图片处理失败 {item['id']}：{exc}")
            return item, url
    item["image"] = f"assets/img/{filename}"
    return item, ""


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------

def randomize_source_order(items):
    """按分类随机混排 172 号卡与翼卡云，飞利猫（随身WiFi）保持原顺序并放在末尾。"""
    keep_last = [item for item in items if item.get("sourceName") == "飞利猫"]
    groups = {}
    order = []
    for item in items:
        if item.get("sourceName") == "飞利猫":
            continue
        category = item.get("category") or ""
        if category not in groups:
            groups[category] = []
            order.append(category)
        groups[category].append(item)
    mixed = []
    for category in order:
        group = groups[category]
        random.shuffle(group)
        mixed.extend(group)
    return mixed + keep_last


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache-dir", default=str(ROOT / "_cache"))
    parser.add_argument("--fresh", action="store_true",
                        help="ignore caches and fetch the latest data from all sources")
    parser.add_argument("--download-images", action="store_true",
                        help="download source images to assets/img and use local paths")
    args = parser.parse_args()
    cache_dir = Path(args.cache_dir)

    print("正在读取来源1（无忧易连）...", flush=True)
    if args.fresh:
        print("  正在按城市获取全部套餐，可能需要几分钟...", flush=True)
    s1 = fetch_s1_cached(cache_dir, fresh=args.fresh)
    print(f"  来源1读取完成，共获取到 {len(s1['products'])} 个套餐", flush=True)
    print("正在读取来源2（翼卡云科技）...", flush=True)
    s2_raw = fetch_s2() if args.fresh else cached_json(cache_dir, "s2_first.json", fetch_s2)
    s2_count = len(((s2_raw.get("data") or {}).get("list")) or [])
    print(f"  来源2读取完成，共获取到 {s2_count} 个套餐", flush=True)
    print("正在读取来源3（飞利猫）...", flush=True)
    s3_raw = fetch_s3() if args.fresh else cached_json(cache_dir, "s3_list.json", fetch_s3)
    s3_count = len(((s3_raw.get("data") or {}).get("list")) or [])
    print(f"  来源3读取完成，共获取到 {s3_count} 个套餐", flush=True)

    detector = Detector(s1["citys"])
    items = []
    items += build_s1(s1["products"], s1["avail"], detector)
    items += build_s2(s2_raw, detector)
    items += build_s3(s3_raw)

    # Drop items without a usable link, report any other data gaps.
    valid = []
    for item in items:
        if not item.get("link") or not item.get("name"):
            print(f"  [跳过] 缺少必要字段：{item.get('id')}")
            continue
        if "【代客下单】" in str(item.get("name") or ""):
            print(f"  [跳过] 已排除指定标题：{item.get('id')}：{item.get('name')}")
            continue
        valid.append(item)
    items = valid
    for item in items:
        item["title"] = item.pop("name")
        item["sales"] = item.pop("sold")
    items = randomize_source_order(items)

    do_images = args.download_images
    if not do_images:
        print("保留源站图片 URL（不下载图片）。")
    remote_fallback = 0
    if do_images:
        total = len(items)
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            for item, failed_url in pool.map(download_image, items):
                done += 1
                if failed_url:
                    remote_fallback += 1
                if done % 50 == 0 or done == total:
                    print(f"  图片 {done}/{total}")
        if remote_fallback:
            print(f"  [警告] {remote_fallback} 张图片保留远程 URL")

    if not items:
        print("[错误] 未获取到任何套餐，data/packages.js 未修改。", file=sys.stderr)
        return 1

    by_id = {item["id"]: item for item in items}
    banners = []

    def add_banner(item_id, title, specs, action):
        item = by_id.get(item_id)
        if not item:
            return
        banners.append({
            "id": item_id,
            "title": title,
            "spec": " / ".join(specs),
            "image": item["image"],
            "action": action,
        })

    s1_banner = by_id.get("s1-d7226dc2f8b658a9")
    if s1_banner:
        add_banner(
            s1_banner["id"], s1_banner["title"].split("【")[0],
            [
                s1_banner["monthlyPrice"],
                s1_banner["generalTraffic"],
                f"可发{len(s1_banner['provinces'])}省",
            ],
            "查看套餐",
        )
    s2_banner = by_id.get("s2-6592")
    if s2_banner:
        add_banner(
            s2_banner["id"], s2_banner["title"].split("【")[0],
            [
                s2_banner["monthlyPrice"],
                s2_banner["generalTraffic"],
                s2_banner["speed"],
                s2_banner["callMinutes"],
            ],
            "查看套餐",
        )
    s3_banner = by_id.get("s3-2ef55a21d082c980")
    if s3_banner:
        s3_specs = [s3_banner["monthlyPrice"], s3_banner["deviceType"]]
        if s3_banner.get("tiers"):
            s3_specs.append(s3_banner["tiers"][0])
        add_banner(s3_banner["id"], s3_banner["title"], s3_specs, "查看套餐")

    payload = {
        "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "sources": [
            {"name": "172号卡-无忧易连", "home": "https://web.haokalingqu.com/home/82a856fc9ba85314"},
            {"name": "翼卡云科技", "home": "https://lingqu.87haoka.cn/s/RjI4MOmA"},
            {"name": "飞利猫", "home": "https://h5.feilimao.cn/#/index/29eb23a7c20c623b/1"},
        ],
        "packages": items,
        "banners": banners,
    }
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    text = "window.__PACKAGE_DATA__ = " + json.dumps(
        payload, ensure_ascii=False, separators=(",", ":")
    ) + ";\n"
    DATA_FILE.write_text(text, encoding="utf-8")

    counts = {}
    for item in items:
        key = (item["category"], item["sourceName"])
        counts[key] = counts.get(key, 0) + 1
    print(f"已写入 {DATA_FILE}，共 {len(items)} 个套餐、{len(banners)} 个轮播项")
    for (category, source), count in sorted(counts.items()):
        print(f"  {category} / {source}：{count} 个")
    print(f"  标记线下：{sum(1 for i in items if i.get('offline'))} 个")
    missing_img = [item["id"] for item in items if not item.get("image")]
    if missing_img:
        print(f"  [警告] 缺少图片：{len(missing_img)} -> {missing_img[:5]}")
    no_prov = [item["id"] for item in items
               if item["category"] in ("号卡", "宽带") and not item["provinces"]]
    if no_prov:
        print(f"  [警告] 无省份信息：{len(no_prov)} -> {no_prov[:10]}")


if __name__ == "__main__":
    sys.exit(main())
