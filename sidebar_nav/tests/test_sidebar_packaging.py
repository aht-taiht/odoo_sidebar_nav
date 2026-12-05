import ast
from pathlib import Path

from odoo.tests import TransactionCase, tagged

MODULE_DIR = Path(__file__).resolve().parents[1]


def _manifest():
    return ast.literal_eval((MODULE_DIR / '__manifest__.py').read_text())


@tagged('post_install', '-at_install')
class TestSidebarPackaging(TransactionCase):
    """Module phát hành riêng trên Odoo Apps: phải tự cài được chỉ với Odoo chuẩn."""

    def test_depends_only_on_web(self):
        # Mọi phụ thuộc ngoài Odoo chuẩn (vd theme VN) đều không cài được từ Odoo Apps.
        self.assertEqual(_manifest()['depends'], ['web'])

    def test_every_asset_file_exists(self):
        for bundle, paths in _manifest()['assets'].items():
            for path in paths:
                relative = Path(path).relative_to('sidebar_nav')
                self.assertTrue(
                    (MODULE_DIR / relative).is_file(),
                    f"{bundle}: {path} không tồn tại",
                )

    def test_no_reference_to_the_vietnam_theme_service(self):
        # Service `ovn_theme` thuộc backend_theme_base; gọi nó khi module đó không cài
        # là lỗi "Service ovn_theme is not available" ngay lúc mở web client.
        for js in (MODULE_DIR / 'static' / 'src').rglob('*.js'):
            self.assertNotIn('ovn_theme', js.read_text(), js.name)

    def test_store_page_assets_exist(self):
        description = MODULE_DIR / 'static' / 'description'
        for name in ('icon.png', 'index.html'):
            self.assertTrue((description / name).is_file(), name)
        for image in _manifest().get('images', []):
            self.assertTrue((MODULE_DIR / image).is_file(), image)
        self.assertTrue(_manifest().get('images'), "manifest cần ảnh banner cho trang store")
