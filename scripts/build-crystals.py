"""Generate both static language pages from one shared template.
Run after editing data/crystals.template.html or data/crystals-en.json.
"""
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
template = (ROOT / 'data/crystals.template.html').read_text()
translations = json.loads((ROOT / 'data/crystals-en.json').read_text())

def translate_part(part):
    if part.startswith('<'):
        return re.sub(r'(aria-label|content)="([^"]*)"',
                      lambda m: f'{m[1]}="{escape(translations.get(m[2], m[2]), quote=True)}"', part)
    if re.search('[\u4e00-\u9fff]', part) and part != '中文':
        if part not in translations:
            raise ValueError(f'Missing English translation: {part}')
    return escape(translations.get(part, part), quote=False) if part in translations else part

for locale, filename in [('zh', 'crystals.html'), ('en', 'crystals-en.html')]:
    page = template
    if locale == 'en':
        page = ''.join(translate_part(part) for part in re.split('(<[^>]+>)', page))
        page = page.replace('<html lang="zh-CN">', '<html lang="en">')
        page = page.replace('href="crystals.html" aria-current="page">Crystal Library',
                            'href="crystals-en.html" aria-current="page">Crystal Library')
        # Keep the Chinese names as secondary labels on English cards.
        for zh in ['白水晶', '粉水晶', '紫水晶', '黄水晶', '海蓝宝', '月光石']:
            page = page.replace(f'<p class="english">{translations[zh]}</p>',
                                f'<p class="english" lang="zh-CN">{zh}</p>')
    page = page.replace('{{language-label}}', 'Language' if locale == 'en' else '语言')
    page = page.replace('{{zh-current}}', 'aria-current="page"' if locale == 'zh' else '')
    page = page.replace('{{en-current}}', 'aria-current="page"' if locale == 'en' else '')
    (ROOT / filename).write_text(page)
    print(f'Generated {filename}')
