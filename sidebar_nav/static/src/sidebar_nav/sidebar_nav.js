/** @odoo-module **/

import { Component, useEffect, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useBus, useService } from "@web/core/utils/hooks";

/** Field của res.users.settings; Odoo gửi sẵn trong session nên đọc được ngay lúc khởi động. */
const COLLAPSED_SETTING = "sidebar_nav_collapsed";
/** Màu chủ đạo của Odoo 17 Community, cho app không có ảnh icon lẫn icon font. */
const FALLBACK_ICON = { iconClass: "fa fa-th-large", color: "#FFFFFF", backgroundColor: "#71639E" };

/**
 * Odoo 17 gửi icon app dạng base64 thô (chưa có tiền tố data:) và helper menu của web
 * trỏ icon mặc định sang web_enterprise — Community không có. Tự dựng danh sách app
 * theo đúng cách command palette của 17 dựng icon (menu_providers.js).
 */
function toSidebarApp(app) {
    const item = {
        id: app.id,
        label: app.name,
        xmlid: app.xmlid,
        href: `/web#menu_id=${app.id}&action=${app.actionID}`,
    };
    if (app.webIconData) {
        const data = app.webIconData.replace(/\s/g, "");
        const prefix = data.startsWith("P") ? "data:image/svg+xml;base64," : "data:image/png;base64,";
        item.webIconData = data.startsWith("data:image") ? data : prefix + data;
    } else {
        const [iconClass, color, backgroundColor] = (app.webIcon || "").split(",");
        item.webIcon = backgroundColor !== undefined ? { iconClass, color, backgroundColor } : FALLBACK_ICON;
    }
    return item;
}

export class SidebarNav extends Component {
    static template = "sidebar_nav.SidebarNav";
    static props = {};

    setup() {
        this.menu = useService("menu");
        this.user = useService("user");
        this.ui = useState(useService("ui"));
        this.state = useState({
            collapsed: Boolean(this.user.settings?.[COLLAPSED_SETTING]),
            fullscreen: false,
        });
        // Cùng cách WebClient quyết định có vẽ navbar hay không: action fullscreen
        // ẩn navbar thì sidebar cũng phải nhường chỗ.
        useBus(this.env.bus, "ACTION_MANAGER:UI-UPDATED", ({ detail: mode }) => {
            if (mode !== "new") {
                this.state.fullscreen = mode === "fullscreen";
            }
        });
        useBus(this.env.bus, "MENUS:APP-CHANGED", () => this.render());
        // Class trên body để đẩy nội dung sang phải đúng bằng bề rộng sidebar.
        useEffect(
            (visible, collapsed) => {
                const body = document.body.classList;
                body.toggle("o_sidebar_nav_open", visible);
                body.toggle("o_sidebar_nav_collapsed", visible && collapsed);
                return () => body.remove("o_sidebar_nav_open", "o_sidebar_nav_collapsed");
            },
            () => [this.visible, this.state.collapsed]
        );
        this.toggleLabels = {
            expand: _t("Expand sidebar"),
            collapse: _t("Collapse sidebar"),
        };
    }

    get apps() {
        return this.menu.getApps().filter((app) => app.actionID).map(toSidebarApp);
    }

    get currentAppId() {
        return this.menu.getCurrentApp()?.id;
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
        await this.user.setUserSettings(COLLAPSED_SETTING, this.state.collapsed);
    }
}

registry.category("main_components").add("sidebar_nav.SidebarNav", { Component: SidebarNav });
