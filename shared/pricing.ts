// Единый источник цен на допуслуги для фронта.
// Бэкенд берёт цены из backend/src/constants/addons.ts (тот же набор).

// ─── Addon Prices (slug → price in rubles) ─────────────────────────────────

export const ADDON_PRICES: Record<string, number> = {
  "microwave-cleaning": 649,
  "fridge-cleaning": 849,
  "standard-window": 1399,
  "balcony-block": 1999,
  "tile-joint-cleaning": 449,
  "facade-washing": 249,
};

/** Минимальная стоимость заказа (₽) — должна совпадать с MIN_ORDER_PRICE в бэкенде */
export const MIN_ORDER_PRICE = 7500;
