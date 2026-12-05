/** @odoo-module **/

import { Component, xml } from "@odoo/owl";
import { registry } from "@web/core/registry";

// Odoo 17: tour cần `test: true`; bước không có `run` sẽ tự click nên bước chỉ
// kiểm tra phải ghi `isCheck: true`.
const SETTINGS_APP = ".o_sidebar_nav_item[data-menu-xmlid='base.menu_administration']";

function services() {
    return odoo.__WOWL_DEBUG__.root.env.services;
}

/**
 * Chờ tới khi trạng thái thu gọn đã nằm trong DB. Tải lại trang ngay sau cú click
 * có thể cắt ngang RPC lưu, và tour sẽ đỏ ngẫu nhiên.
 */
async function waitForSavedState(collapsed) {
    const { orm, user } = services();
    for (let attempt = 0; attempt < 50; attempt++) {
        const [settings] = await orm.searchRead(
            "res.users.settings",
            [["user_id", "=", user.userId]],
            ["sidebar_nav_collapsed"]
        );
        if (settings?.sidebar_nav_collapsed === collapsed) {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`sidebar_nav_collapsed never became ${collapsed}`);
}

registry.category("web_tour.tours").add("sidebar_nav_tour", {
    test: true,
    steps: () => [
        {
            content: "The sidebar is shown and pushes the content",
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
            isCheck: true,
        },
        {
            content: "Open Settings from the sidebar",
            trigger: SETTINGS_APP,
            run: "click",
        },
        {
            content: "Settings is open",
            trigger: ".o_main_navbar .o_menu_brand:contains(Settings)",
            isCheck: true,
        },
        {
            content: "Settings is marked as the current app",
            trigger: `${SETTINGS_APP}[aria-current='page']`,
            isCheck: true,
        },
        {
            content: "Collapse the sidebar",
            trigger: ".o_sidebar_nav_toggle[aria-expanded='true']",
            run: "click",
        },
        {
            content: "The sidebar and the content both switch to the narrow layout",
            trigger: "body.o_sidebar_nav_collapsed .o_sidebar_nav_toggle[aria-expanded='false']",
            isCheck: true,
        },
        {
            content: "The state is saved for this user",
            trigger: "body.o_sidebar_nav_collapsed",
            async run() {
                await waitForSavedState(true);
            },
        },
        {
            // Bộ chạy tour 17 lưu chỉ số bước TRƯỚC khi chạy action, nên sau khi tải
            // lại trang tour đi tiếp từ bước sau, không lặp lại bước reload.
            content: "Reload the page",
            trigger: "body.o_sidebar_nav_collapsed",
            run() {
                window.location.reload();
            },
        },
        {
            content: "Still collapsed after the reload, the app name stays as a tooltip",
            trigger: `body.o_sidebar_nav_collapsed ${SETTINGS_APP}[title='Settings']`,
            isCheck: true,
        },
        {
            content: "Expand it again",
            trigger: ".o_sidebar_nav_toggle[aria-expanded='false']",
            run: "click",
        },
        {
            content: "Back to the wide layout, and saved",
            trigger: "body.o_sidebar_nav_open:not(.o_sidebar_nav_collapsed)",
            async run() {
                await waitForSavedState(false);
            },
        },
    ],
});

/** Action client chạy fullscreen, chỉ dùng trong test. */
class FullscreenProbe extends Component {
    static template = xml`<div class="o_sidebar_nav_fullscreen_probe">Fullscreen</div>`;
    static props = ["*"];
}
registry.category("actions").add("sidebar_nav.fullscreen_probe", FullscreenProbe);

registry.category("web_tour.tours").add("sidebar_nav_fullscreen_tour", {
    test: true,
    steps: () => [
        {
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
            async run() {
                await services().action.doAction({
                    type: "ir.actions.client",
                    tag: "sidebar_nav.fullscreen_probe",
                    target: "fullscreen",
                });
            },
        },
        {
            content: "A fullscreen action hides the navbar, so the sidebar goes too",
            trigger: ".o_sidebar_nav_fullscreen_probe",
            isCheck: true,
        },
        {
            trigger: "body:not(.o_sidebar_nav_open):not(:has(.o_sidebar_nav))",
            async run() {
                // Odoo 17 giữ chế độ fullscreen khi còn một action fullscreen trong
                // breadcrumb; rời màn đó như người dùng bấm menu: xoá breadcrumb.
                await services().action.doAction("base.action_res_users", {
                    clearBreadcrumbs: true,
                });
            },
        },
        {
            content: "A normal action brings it back",
            trigger: ".o_list_view",
            isCheck: true,
        },
        {
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
            isCheck: true,
        },
    ],
});

registry.category("web_tour.tours").add("sidebar_nav_small_screen_tour", {
    test: true,
    steps: () => [
        {
            content: "The web client is ready",
            trigger: ".o_main_navbar",
            isCheck: true,
        },
        {
            trigger: ".o_action_manager .o_view_controller",
            isCheck: true,
        },
        {
            // Không render gì cả, kể cả bản ẩn. `.ovn-sidebar` là tên class của bản cũ:
            // bản đó vẫn vẽ sidebar trên điện thoại rồi đẩy ra ngoài bằng transform,
            // nên bàn phím vẫn tab vào được các link vô hình.
            content: "No sidebar on a phone: Odoo's own app menu is used there",
            trigger: "body:not(.o_sidebar_nav_open):not(:has(.o_sidebar_nav, .ovn-sidebar))",
            isCheck: true,
        },
    ],
});
