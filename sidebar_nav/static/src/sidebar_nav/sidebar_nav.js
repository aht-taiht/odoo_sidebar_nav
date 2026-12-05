import { Component, onWillDestroy, proxy, useEffect } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { computeAppsAndMenuItems } from "@web/webclient/menus/menu_helpers";

/** Field của res.users.settings; Odoo gửi sẵn trong session nên đọc được ngay lúc khởi động. */
const COLLAPSED_SETTING = "sidebar_nav_collapsed";
const BODY_CLASSES = ["o_sidebar_nav_open", "o_sidebar_nav_collapsed"];

export class SidebarNav extends Component {
    static template = "sidebar_nav.SidebarNav";

    setup() {
        this.menu = useService("menu");
        this.ui = proxy(useService("ui"));
        this.state = proxy({
            collapsed: Boolean(user.settings[COLLAPSED_SETTING]),
            fullscreen: false,
            currentAppId: this.menu.getCurrentApp()?.id,
        });
        // Cùng cách WebClient quyết định có vẽ navbar hay không: action fullscreen
        // (vd trình sửa website) ẩn navbar thì sidebar cũng phải nhường chỗ.
        useBus(this.env.bus, "ACTION_MANAGER:UI-UPDATED", ({ detail: mode }) => {
            if (mode !== "new") {
                this.state.fullscreen = mode === "fullscreen";
            }
        });
        // OWL 3 không còn this.render(): app đang mở giữ trong state để template tự vẽ lại.
        useBus(this.env.bus, "MENUS:APP-CHANGED", () => {
            this.state.currentAppId = this.menu.getCurrentApp()?.id;
        });
        // Class trên body để đẩy nội dung sang phải đúng bằng bề rộng sidebar.
        // Effect của OWL 3 tự theo dõi các giá trị đọc bên trong và chạy lại khi chúng đổi.
        useEffect(() => {
            const visible = this.visible;
            const body = document.body.classList;
            body.toggle("o_sidebar_nav_open", visible);
            body.toggle("o_sidebar_nav_collapsed", visible && this.state.collapsed);
        });
        onWillDestroy(() => document.body.classList.remove(...BODY_CLASSES));
        this.toggleLabels = {
            expand: _t("Expand sidebar"),
            collapse: _t("Collapse sidebar"),
        };
    }

    get apps() {
        return computeAppsAndMenuItems(this.menu.getMenuAsTree("root")).apps;
    }

    /** Điện thoại dùng menu ứng dụng sẵn có của Odoo, không vẽ sidebar. */
    get visible() {
        return !this.ui.isSmall && !this.state.fullscreen;
    }

    get toggleLabel() {
        return this.state.collapsed ? this.toggleLabels.expand : this.toggleLabels.collapse;
    }

    onAppClick(app, ev) {
        // Ctrl/Cmd/Shift + click: để trình duyệt mở href ở tab hoặc cửa sổ mới.
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) {
            return;
        }
        ev.preventDefault();
        this.menu.selectMenu(app.id);
    }

    async toggleCollapsed() {
        this.state.collapsed = !this.state.collapsed;
        await user.setUserSettings(COLLAPSED_SETTING, this.state.collapsed);
    }
}

registry.category("main_components").add("sidebar_nav.SidebarNav", { Component: SidebarNav });
