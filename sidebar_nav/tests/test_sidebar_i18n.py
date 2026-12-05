import re
from pathlib import Path

from odoo.tests import TransactionCase, tagged

I18N_DIR = Path(__file__).resolve().parents[1] / 'i18n'
VIETNAMESE = re.compile(r'[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]', re.I)


def _entries(po_path):
    """(msgid, msgstr) cho từng mục của file .po, bỏ header (msgid rỗng)."""
    entries, current, key = [], {}, None
    for line in po_path.read_text().splitlines() + ['']:
        match = re.match(r'^(msgid|msgstr) "(.*)"$', line)
        if match:
            key = match.group(1)
            current[key] = match.group(2)
        elif line.startswith('"') and key:
            current[key] += line[1:-1]
        elif not line.strip():
            if current.get('msgid'):
                entries.append((current['msgid'], current.get('msgstr', '')))
            current, key = {}, None
    return entries


@tagged('post_install', '-at_install')
class TestSidebarI18n(TransactionCase):
    """Chuỗi gốc tiếng Anh trong code, tiếng Việt nằm ở i18n/vi.po (như bộ dashboard)."""

    def test_source_strings_are_english(self):
        source = Path(__file__).resolve().parents[1]
        for path in [*source.glob('static/src/**/*.js'), *source.glob('static/src/**/*.xml'),
                     *source.glob('models/*.py')]:
            for line in path.read_text().splitlines():
                if line.strip().startswith(('//', '#', '*', '/*', '<!--')):
                    continue
                self.assertIsNone(VIETNAMESE.search(line), f"{path.name}: {line.strip()}")

    def test_vietnamese_translation_covers_the_template(self):
        pot = I18N_DIR / 'sidebar_nav.pot'
        vi = I18N_DIR / 'vi.po'
        self.assertTrue(pot.is_file() and vi.is_file(), "thiếu i18n/sidebar_nav.pot hoặc i18n/vi.po")
        translated = {msgid: msgstr for msgid, msgstr in _entries(vi)}
        for msgid, _ in _entries(pot):
            self.assertTrue(translated.get(msgid), f"vi.po thiếu bản dịch: {msgid!r}")
