"""抓 YouTube 頻道最新影片，存成 assets/videos.json，給 courses.html（放映室）用。

由 .github/workflows/youtube.yml 每 6 小時自動執行一次，不用手動改任何程式。
- CHANNEL 可以填頻道網址（https://www.youtube.com/@xxx）、@xxx，或 UC 開頭的頻道 ID。
- YouTube 的 RSS 一次只給最新 15 支，所以這裡會把新影片「累加」進舊的清單，舊影片不會被刪掉；
  頻道上刪掉或改成不公開的影片，之後檢查不到就會自動拿掉（只檢查最新 15 支以內的）。
"""
import json, os, re, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone

OUT = 'assets/videos.json'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; suhao-site-bot/1.0)', 'Accept-Language': 'zh-TW,zh;q=0.9'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')

def channel_id(ch):
    ch = ch.strip()
    if re.fullmatch(r'UC[\w-]{22}', ch):
        return ch
    m = re.search(r'/channel/(UC[\w-]{22})', ch)
    if m:
        return m.group(1)
    handle = ch if ch.startswith('http') else 'https://www.youtube.com/' + (ch if ch.startswith('@') else '@' + ch)
    html = get(handle)
    for pat in (r'"channelId":"(UC[\w-]{22})"', r'"externalId":"(UC[\w-]{22})"', r'channel/(UC[\w-]{22})'):
        m = re.search(pat, html)
        if m:
            return m.group(1)
    sys.exit('找不到頻道 ID，請把 CHANNEL 改成 UC 開頭的頻道 ID')

def main():
    ch = os.environ.get('CHANNEL', '').strip()
    if not ch:
        sys.exit('workflow 裡的 CHANNEL 還沒填')
    cid = channel_id(ch)
    xml = get(f'https://www.youtube.com/feeds/videos.xml?channel_id={cid}')
    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015', 'media': 'http://search.yahoo.com/mrss/'}
    root = ET.fromstring(xml)
    title = (root.findtext('a:title', '', ns) or '').strip()
    feed = []
    for e in root.findall('a:entry', ns):
        vid = e.findtext('yt:videoId', '', ns)
        link = e.find('a:link', ns)
        href = link.get('href') if link is not None else ''
        desc = e.findtext('media:group/media:description', '', ns) or ''
        feed.append({
            'id': vid,
            'title': (e.findtext('a:title', '', ns) or '').strip(),
            'published': e.findtext('a:published', '', ns),
            'short': '/shorts/' in href,
            'desc': re.sub(r'\s+', ' ', desc).strip()[:160],
        })
    old = {}
    if os.path.exists(OUT):
        try:
            old = {v['id']: v for v in json.load(open(OUT, encoding='utf-8')).get('videos', [])}
        except Exception:
            old = {}
    feed_ids = {v['id'] for v in feed}
    # RSS 範圍內（最新 15 支的時間之後）卻不見了 → 被刪掉或不公開，拿掉
    oldest = min((v['published'] for v in feed), default='')
    merged = {k: v for k, v in old.items() if not (v.get('published', '') >= oldest and k not in feed_ids)}
    for v in feed:
        merged[v['id']] = v
    videos = sorted(merged.values(), key=lambda v: v.get('published', ''), reverse=True)
    data = {'channel_id': cid, 'channel_title': title, 'channel_url': f'https://www.youtube.com/channel/{cid}', 'videos': videos}
    before = json.dumps({k: v for k, v in json.load(open(OUT, encoding='utf-8')).items() if k != 'updated'}, ensure_ascii=False, sort_keys=True) if os.path.exists(OUT) else ''
    after = json.dumps(data, ensure_ascii=False, sort_keys=True)
    if before == after:
        print('沒有新影片')
        return
    data['updated'] = datetime.now(timezone.utc).isoformat(timespec='seconds')
    os.makedirs('assets', exist_ok=True)
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'已更新：{len(videos)} 支影片（最新：{videos[0]["title"] if videos else "-"}）')

if __name__ == '__main__':
    main()
