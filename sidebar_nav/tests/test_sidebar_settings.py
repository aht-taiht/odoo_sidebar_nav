from odoo.tests import TransactionCase, new_test_user, tagged


@tagged('post_install', '-at_install')
class TestSidebarSettings(TransactionCase):
    """Trạng thái thu gọn sống trên res.users.settings, mỗi người dùng một giá trị."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.user = new_test_user(cls.env, login='sidebar_user', groups='base.group_user')

    def _settings(self, user):
        return self.env['res.users.settings']._find_or_create_for_user(user)

    def test_sidebar_starts_expanded(self):
        self.assertFalse(self._settings(self.user).sidebar_nav_collapsed)

    def test_state_is_sent_to_the_web_client_at_page_load(self):
        # session_info()['user_settings'] = _res_users_settings_format(): client đọc
        # trạng thái từ đây (`user.settings`), không cần gọi RPC lúc khởi động.
        formatted = self._settings(self.user)._res_users_settings_format()
        self.assertIn('sidebar_nav_collapsed', formatted)

    def test_internal_user_can_save_own_state(self):
        # Đúng đường client gọi: user.setUserSettings() -> set_res_users_settings,
        # chạy với quyền của chính người dùng, không sudo.
        settings = self._settings(self.user).with_user(self.user)
        changed = settings.set_res_users_settings({'sidebar_nav_collapsed': True})
        self.assertEqual(changed.get('sidebar_nav_collapsed'), True)
        self.assertTrue(self._settings(self.user).sidebar_nav_collapsed)

    def test_state_is_per_user(self):
        other = new_test_user(self.env, login='sidebar_other', groups='base.group_user')
        self._settings(self.user).with_user(self.user).set_res_users_settings(
            {'sidebar_nav_collapsed': True})
        self.assertFalse(self._settings(other).sidebar_nav_collapsed)
