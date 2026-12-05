{
    'name': 'Sidebar Navigation',
    'version': '19.0.1.1.1',
    'category': 'Extra Tools',
    'summary': 'Collapsible app sidebar for the Odoo backend: every app one click away, remembered per user',
    'author': 'RobertHoang',
    'maintainer': 'RobertHoang',
    'website': 'https://innovasol.tech',
    'live_test_url': 'https://odoo19.innovasol.tech',
    'support': 'support@innovasol.tech',
    'license': 'LGPL-3',
    'images': ['static/description/banner.png'],
    'depends': ['web'],
    'data': [],
    'assets': {
        'web.assets_backend': [
            'sidebar_nav/static/src/sidebar_nav/sidebar_nav.scss',
            'sidebar_nav/static/src/sidebar_nav/sidebar_nav.js',
            'sidebar_nav/static/src/sidebar_nav/sidebar_nav.xml',
        ],
        'web.assets_tests': [
            'sidebar_nav/static/tests/tours/sidebar_nav_tours.js',
        ],
    },
    'installable': True,
    'application': False,
}
