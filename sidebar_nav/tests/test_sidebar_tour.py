from odoo.tests import HttpCase, tagged


class SidebarTourCase(HttpCase):
    """Tour chọn phần tử theo nhãn tiếng Anh (vd "Settings"): ghim ngôn ngữ admin."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.admin = cls.env.ref('base.user_admin')
        cls.admin.lang = 'en_US'

    def _admin_settings(self):
        return self.env['res.users.settings']._find_or_create_for_user(self.admin)


@tagged('post_install', '-at_install')
class TestSidebarTour(SidebarTourCase):

    def test_navigate_and_keep_collapsed_state_across_reload(self):
        self.start_tour('/odoo', 'sidebar_nav_tour', login='admin')
        # Tour kết thúc ở trạng thái mở rộng; giá trị trong DB phải theo.
        self.assertFalse(self._admin_settings().sidebar_nav_collapsed)

    def test_hidden_while_an_action_runs_fullscreen(self):
        self.start_tour('/odoo', 'sidebar_nav_fullscreen_tour', login='admin')


@tagged('post_install', '-at_install')
class TestSidebarSmallScreenTour(SidebarTourCase):
    browser_size = '375x667'
    touch_enabled = True

    def test_not_rendered_on_small_screens(self):
        self.start_tour('/odoo/action-base.action_res_users', 'sidebar_nav_small_screen_tour', login='admin')
