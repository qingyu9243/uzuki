"""Build complete, searchable bilingual static library pages from shared data."""
import json
import re
import struct
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def read_json(name):
    return json.loads((ROOT / 'data' / name).read_text())

catalog = read_json('crystals.json')
guides = read_json('crystal-guides.json')
translations = read_json('crystals-en.json')
template = (ROOT / 'data/crystals.template.html').read_text()
assert len({row['id'] for row in catalog}) == len(catalog), 'Duplicate material IDs'
for row in catalog:
    if row.get('image'):
        assert (ROOT / row['image']).is_file(), row['image']

def e(value):
    return escape(str(value), quote=True)

def tr(zh, en, locale):
    return e(zh if locale == 'zh' else en)

def references(items, locale):
    label = tr('资料参考', 'References', locale)
    links = ' · '.join(f'<a href="{e(item["url"])}" target="_blank" rel="noreferrer">{e(item["label"])} ↗</a>' for item in items)
    return f'<p class="reference-links">{label}：{links}</p>'

def render_card(row, index, locale):
    value = lambda field: e(row[field][locale])
    name = value('name')
    secondary = row['name']['en' if locale == 'zh' else 'zh']
    # Shared bilingual index makes aliases searchable in either language.
    search = ' '.join([*row['name'].values(), *row.get('aliases', []), *row['family'].values()])
    if row.get('image'):
        width, height = struct.unpack('>II', (ROOT / row['image']).read_bytes()[16:24])
        art = f'<div class="specimen specimen-photo {e(row["id"])}" aria-hidden="true"><img src="{e(row["image"])}" alt="" width="{width}" height="{height}" loading="lazy" decoding="async"></div>'
        art_label = e(row['name']['en'].upper())
    else:
        art = '<div class="material-illustration" aria-hidden="true"><span></span></div>'
        art_label = tr('色彩示意 · 图片待补', 'COLOR STUDY · IMAGE TO COME', locale)
    sections = [('appearance','外观特征','Appearance'),('pairing','搭配灵感','Pairing notes'),('care','日常养护','Everyday care'),('note','多了解一点','A closer look')]
    detail = ''.join(f'<dt>{tr(zh,en,locale)}</dt><dd>{value(key)}</dd>' for key,zh,en in sections if key in row)
    poetic = f'<p class="poetic">{value("poetic")}</p>' if 'poetic' in row else ''
    aliases = ''
    if row.get('aliases'):
        aliases = f'<p class="material-aliases">{tr("检索词", "Search terms", locale)}: {e(" / ".join(row["aliases"]))}</p>'
    return f'''<article class="crystal-card" data-color="{e(' '.join(row['colors']))}" data-category="{e(row['category'])}" data-search="{e(search)}" id="{e(row['id'])}">
  <div class="card-art {e(row['id'])}-bg" style="--material-tint:{e(row['tint'])}"><span class="specimen-no">UZ / {index:02d}</span>{art}<span class="art-label">{art_label}</span></div>
  <div class="card-copy"><div class="name-row"><h3>{name}</h3><span class="family">{value('family')}</span></div>
  <p class="english" lang="{'en' if locale == 'zh' else 'zh-CN'}">{e(secondary)}</p>{poetic}<p class="description">{value('description')}</p>
  <div class="card-meta"><span>{tr('莫氏硬度','Mohs hardness',locale)} {value('hardness')}</span><a class="entry-link" href="#{e(row['id'])}" aria-label="{tr('此条目链接','Link to this entry',locale)}">↗</a></div>
  <details><summary>{tr('认识','Meet ',locale)}{name}<span aria-hidden="true">＋</span></summary><div class="detail-copy"><dl>{detail}</dl>{aliases}{references(row['sources'],locale)}</div></details></div>
</article>'''

def render_guides(locale):
    cards = []
    for index, guide in enumerate(guides, 1):
        sections = ''.join(f'<section><h4>{e(section["title"][locale])}</h4><p>{e(section["body"][locale])}</p></section>' for section in guide['sections'])
        cards.append(f'''<article class="guide-card" id="guide-{e(guide['id'])}"><p class="eyebrow">FIELD NOTES / 0{index}</p><h3>{e(guide['title'][locale])}</h3><p>{e(guide['intro'][locale])}</p><details><summary>{tr('打开指南','Read the guide',locale)}<span aria-hidden="true">＋</span></summary><div class="guide-content">{sections}{references(guide['sources'],locale)}</div></details></article>''')
    return f'''<section class="guides-section" id="guides" aria-labelledby="guides-title"><div class="collection-heading"><div><p class="eyebrow">02 / A LITTLE KNOWLEDGE</p><h2 id="guides-title">{tr('慢慢了解，安心选择','Learn a little. Choose with care.',locale)}</h2></div><p>{tr('从基础知识，到认真挑选。','From first discoveries to thoughtful choices.',locale)}</p></div><div class="guide-grid">{''.join(cards)}</div></section>'''

def translate_part(part):
    if part.startswith('<'):
        return re.sub(r'(aria-label|content|placeholder)="([^"]*)"',
                      lambda m: f'{m[1]}="{e(translations.get(m[2],m[2]))}"', part)
    key = part if part in translations else part.strip()
    if re.search('[\u4e00-\u9fff]', part) and key != '中文' and key not in translations:
        raise ValueError(f'Missing English translation: {part}')
    if key in translations:
        return part.replace(key, escape(translations[key], quote=False))
    return part

for locale, filename in [('zh','crystals.html'),('en','crystals-en.html')]:
    page = template
    if locale == 'en':
        page = ''.join(translate_part(part) for part in re.split('(<[^>]+>)', page))
        page = page.replace('<html lang="zh-CN">','<html lang="en">')
        page = page.replace('href="crystals.html" aria-current="page">Crystal Library', 'href="crystals-en.html" aria-current="page">Crystal Library')
    page = page.replace('{{cards}}','\n'.join(render_card(row,i,locale) for i,row in enumerate(catalog,1)))
    page = page.replace('{{guides}}',render_guides(locale))
    page = page.replace('{{language-label}}','Language' if locale == 'en' else '语言')
    page = page.replace('{{zh-current}}','aria-current="page"' if locale == 'zh' else '')
    page = page.replace('{{en-current}}','aria-current="page"' if locale == 'en' else '')
    assert '{{' not in page, 'Unresolved template marker'
    (ROOT / filename).write_text(page)
    print(f'Generated {filename}: {len(catalog)} materials, {len(guides)} guides')
