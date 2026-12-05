import { Component, xml } from "@odoo/owl";
import { rpc } from "@web/core/network/rpc";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";

const SETTINGS_APP = ".o_sidebar_nav_item[data-menu-xmlid='base.menu_administration']";

/**
 * Chờ tới khi trạng thái thu gọn đã nằm trong DB. Tải lại trang ngay sau cú click
 * có thể cắt ngang RPC lưu, và tour sẽ đỏ ngẫu nhiên.
 */
async function waitForSavedState(collapsed) {
    for (let attempt = 0; attempt < 50; attempt++) {
        const [settings] = await rpc("/web/dataset/call_kw/res.users.settings/search_read", {
            model: "res.users.settings",
            method: "search_read",
            args: [[["user_id", "=", user.userId]], ["sidebar_nav_collapsed"]],
            kwargs: {},
        });
        if (settings?.sidebar_nav_collapsed === collapsed) {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`sidebar_nav_collapsed never became ${collapsed}`);
}

registry.category("web_tour.tours").add("sidebar_nav_tour", {
    steps: () => [
        {
            content: "The sidebar is shown and pushes the content",
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
        },
        {
            content: "Open Settings from the sidebar",
            trigger: SETTINGS_APP,
            run: "click",
        },
        {
            content: "Settings is open",
            trigger: ".o_main_navbar .o_menu_brand:contains(Settings)",
        },
        {
            content: "Settings is marked as the current app",
            trigger: `${SETTINGS_APP}[aria-current='page']`,
        },
        {
            content: "Collapse the sidebar",
            trigger: ".o_sidebar_nav_toggle[aria-expanded='true']",
            run: "click",
        },
        {
            content: "The sidebar and the content both switch to the narrow layout",
            trigger: "body.o_sidebar_nav_collapsed .o_sidebar_nav_toggle[aria-expanded='false']",
        },
        {
            content: "The state is saved for this user",
            trigger: "body.o_sidebar_nav_collapsed",
            async run() {
                await waitForSavedState(true);
            },
        },
        {
            content: "Reload the page",
            trigger: "body.o_sidebar_nav_collapsed",
            run() {
                window.location.reload();
            },
            expectUnloadPage: true,
        },
        {
            content: "Still collapsed after the reload, the app name stays as a tooltip",
            trigger: `body.o_sidebar_nav_collapsed ${SETTINGS_APP}[title='Settings']`,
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

function doAction(action) {
    return odoo.__WOWL_DEBUG__.root.env.services.action.doAction(action);
}

registry.category("web_tour.tours").add("sidebar_nav_fullscreen_tour", {
    steps: () => [
        {
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
            async run() {
                await doAction({
                    type: "ir.actions.client",
                    tag: "sidebar_nav.fullscreen_probe",
                    target: "fullscreen",
                });
            },
        },
        {
            content: "A fullscreen action hides the navbar, so the sidebar goes too",
            trigger: ".o_sidebar_nav_fullscreen_probe",
        },
        {
            trigger: "body:not(.o_sidebar_nav_open):not(:has(.o_sidebar_nav))",
            async run() {
                await doAction("base.action_res_users");
            },
        },
        {
            content: "A normal action brings it back",
            trigger: ".o_list_view",
        },
        {
            trigger: "body.o_sidebar_nav_open .o_sidebar_nav",
        },
    ],
});

registry.category("web_tour.tours").add("sidebar_nav_small_screen_tour", {
    steps: () => [
        {
            content: "The web client is ready",
            trigger: ".o_main_navbar",
        },
        {
            trigger: ".o_action_manager .o_view_controller",
        },
        {
            // Không render gì cả, kể cả bản ẩn. `.ovn-sidebar` là tên trước 19.0.1.1:
            // bản đó vẫn vẽ sidebar trên điện thoại rồi đẩy ra ngoài bằng transform,
            // nên bàn phím vẫn tab vào được các link vô hình.
            content: "No sidebar on a phone: Odoo's own app menu is used there",
            trigger: "body:not(.o_sidebar_nav_open):not(:has(.o_sidebar_nav, .ovn-sidebar))",
        },
    ],
});
