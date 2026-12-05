# Sidebar Navigation for Odoo 17

Every Odoo app one click away: a slim sidebar on the left of the backend lists
the apps the user can open, with the current app highlighted. It folds down to
icons, and that choice is remembered for each user.

![Sidebar Navigation](sidebar_nav/static/description/images/sidebar_expanded.png)

- The app list, icons and order come from Odoo's own menu, so users only see the
  apps their access rights allow.
- Entries are real links: <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + click opens an app in a new tab.
- Not drawn on phones (Odoo's own mobile menu is used there) or while an action
  runs full screen.
- Interface in English and Vietnamese.

**License:** [LGPL-3](LICENSE) · **Maintainer:** [RobertHoang](https://innovasol.tech) — support@innovasol.tech

## Branch convention

| Branch | Odoo version |
|--------|--------------|
| `17.0` | Odoo 17 |

## Installation

1. Put the `sidebar_nav` folder in a directory listed in your `addons_path`.
2. Update the apps list, then install **Sidebar Navigation**. It only depends on `web`.

## Tests

```bash
odoo-bin -d <db> -i sidebar_nav --test-enable --test-tags=/sidebar_nav --stop-after-init
```

The suite covers packaging (installable from the store with standard Odoo only),
the per-user setting, translations, and three browser tours: navigation and
collapse across a page reload, full-screen actions, and small screens.
