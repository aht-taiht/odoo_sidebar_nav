from odoo import fields, models


class ResUsersSettings(models.Model):
    _inherit = 'res.users.settings'

    # Mọi field của res.users.settings được gửi xuống client trong session
    # (`user.settings`) và lưu lại qua `user.setUserSettings()`.
    sidebar_nav_collapsed = fields.Boolean(string="Sidebar Collapsed", default=False)
