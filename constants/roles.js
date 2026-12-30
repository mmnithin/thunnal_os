/**
 * Core Roles (4):
 *  - Super_Admin     : Global owner / multi-branch oversight (no order creation)
 *  - Admin           : Store / branch manager (full store control)
 *  - Boutique_Staff  : Front desk (orders, customers, measurements, delivery)
 *  - Tailor          : Workshop / production (assigned orders, sketch & specs)
 *
 * Optional Role (1 — toggled per store via Store.settings.enable_fashion_designer):
 *  - Fashion_Designer: Bridal / designer consultations, sketches & style tags
 */
module.exports = {
    SUPER_ADMIN: "Super_Admin",
    ADMIN: "Admin",
    STAFF: "Boutique_Staff",
    TAILOR: "Tailor",
    DESIGNER: "Fashion_Designer",
};
