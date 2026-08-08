"use strict";
// Единый источник цен на допуслуги для фронта.
// Бэкенд берёт цены из backend/src/constants/addons.ts (тот же набор).
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIN_ORDER_PRICE = exports.ADDON_PRICES = void 0;
// ─── Addon Prices (slug → price in rubles) ─────────────────────────────────
exports.ADDON_PRICES = {
    "microwave-cleaning": 649,
    "fridge-cleaning": 849,
    "standard-window": 1399,
    "balcony-block": 1999,
    "tile-joint-cleaning": 449,
    "facade-washing": 249,
};
/** Минимальная стоимость заказа (₽) — должна совпадать с MIN_ORDER_PRICE в бэкенде */
exports.MIN_ORDER_PRICE = 7500;
