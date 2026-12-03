import { BadgeTone } from '@ui/badge/models/badge-tone.type';
import { CouponStatus } from '../models/coupon-status.enum';
import { CouponTab } from '../models/coupon-tab.type';
import { CouponTabOption } from '../models/coupon-tab-option.model';

export const COUPONS_TEXTS = {
  PAGE_TITLE: 'Промокоди',
  PAGE_DESCRIPTION:
    'Створюйте знижки для покупців і стежте, як часто їх використовують. До одного замовлення можна застосувати лише один промокод.',
  CREATE_LABEL: 'Створити промокод',
  SHOP_ID_REQUIRED_MESSAGE:
    'Відкрийте сторінку з коректним шляхом магазину (/shop/:shopId/coupons), щоб керувати промокодами.',
  LOAD_ERROR_MESSAGE: 'Не вдалося завантажити промокоди. Спробуйте ще раз.',
  SEARCH_LABEL: 'Код промокоду',
  SEARCH_PLACEHOLDER: 'Напр., WINTER',
  FILTER_APPLY_LABEL: 'Застосувати',
  FILTER_RESET_LABEL: 'Скинути',
  TABS_LABEL: 'Стан промокодів',
  TABLE_LABEL: 'Список промокодів',
  TABLE_CODE_HEADER: 'Код',
  TABLE_DISCOUNT_HEADER: 'Знижка',
  TABLE_CONDITIONS_HEADER: 'Умови',
  TABLE_PERIOD_HEADER: 'Термін дії',
  TABLE_USAGE_HEADER: 'Використано',
  TABLE_STATUS_HEADER: 'Статус',
  TABLE_ACTIVE_HEADER: 'Активний',
  TABLE_ACTIONS_HEADER: 'Дії',
  TABLE_LOADING_TEXT: 'Завантаження промокодів...',
  EMPTY_TITLE: 'Промокодів не знайдено',
  EMPTY_TEXT: 'Змініть пошук або вкладку чи створіть новий промокод.',
  PAGINATION_LABEL: 'промокодів',
  COPY_LABEL_PREFIX: 'Скопіювати код',
  EDIT_LABEL_PREFIX: 'Редагувати',
  DELETE_LABEL_PREFIX: 'Видалити',
  ACTIVE_SWITCH_LABEL_PREFIX: 'Промокод активний:',
  EXCLUDE_SALE_LABEL: 'крім акційних товарів',
  COPY_SUCCESS_TITLE: 'Код скопійовано',
  COPY_ERROR_TITLE: 'Не вдалося скопіювати код',
  COPY_ERROR_MESSAGE: 'Браузер заборонив доступ до буфера обміну. Виділіть код і скопіюйте вручну.',
  ACTIVATE_SUCCESS_TITLE: 'Промокод активовано',
  DEACTIVATE_SUCCESS_TITLE: 'Промокод деактивовано',
  DELETE_SUCCESS_TITLE: 'Промокод видалено',
  MODAL_DELETE_TITLE: 'Видалити промокод',
  MODAL_DELETE_CONFIRM_LABEL: 'Видалити',
  MODAL_DELETE_MESSAGE: 'Видалити промокод',
  MODAL_DELETE_MESSAGE_SUFFIX:
    '? Його ще не використали в жодному замовленні. Видалення не можна скасувати.',
  MODAL_BLOCKED_TITLE: 'Промокод не можна видалити',
  MODAL_BLOCKED_MESSAGE_PREFIX: 'Промокод',
  MODAL_BLOCKED_MESSAGE_SUFFIX:
    'вже застосовано в замовленнях, тому він потрібен для історії. Щоб він більше не діяв, деактивуйте його.',
  MODAL_BLOCKED_CONFIRM_LABEL: 'Деактивувати',
  MODAL_BLOCKED_CANCEL_LABEL: 'Закрити',
} as const;

/** Phrases the table cells are built from. */
export const COUPON_FORMAT_TEXTS = {
  DISCOUNT_MAX_PREFIX: 'не більше',
  DISCOUNT_UNCAPPED: 'без обмеження суми',
  DISCOUNT_FIXED: 'фіксована сума',
  MIN_ORDER_PREFIX: 'від',
  MIN_ORDER_NONE: 'Без мінімальної суми',
  PERIOD_UNLIMITED: 'Без обмеження',
  PERIOD_ALWAYS: 'діє завжди',
  PERIOD_FROM_PREFIX: 'з',
  PERIOD_UNTIL_PREFIX: 'до',
  PERIOD_OPEN_ENDED: 'безстроково',
  PERIOD_STARTS_IN_PREFIX: 'почнеться через',
  PERIOD_LEFT_PREFIX: 'ще',
  PERIOD_ENDED_PREFIX: 'завершився',
  USAGE_NO_TOTAL_LIMIT: 'без загального ліміту',
  PER_CUSTOMER_PREFIX: 'по',
  PER_CUSTOMER_SUFFIX: 'на покупця',
  PER_CUSTOMER_UNLIMITED: 'без ліміту на покупця',
} as const;

export const COUPONS_SECTION_PATH = 'coupons';
export const COUPONS_CREATE_PATH = 'create';
export const COUPONS_UPDATE_PATH = 'update';

export const COUPONS_PAGE_SIZE = 20;
/** Only `total` is needed for the tab counters, so one item per request is enough. */
export const COUPONS_COUNT_LIMIT = 1;
export const COUPONS_SEARCH_INPUT_ID = 'coupons-search-input';
export const COUPONS_ACTIVE_SWITCH_ID_PREFIX = 'coupon-active-';
export const COUPONS_ALL_TAB: CouponTab = 'all';
export const COUPONS_DEFAULT_TAB: CouponTab = COUPONS_ALL_TAB;

export const COUPONS_TABS: CouponTabOption[] = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Увімкнені' },
  { value: 'disabled', label: 'Вимкнені' },
];

/** `isActive` filter sent for each tab; `all` sends none. */
export const COUPONS_TAB_ACTIVE_FILTER: Record<CouponTab, boolean | undefined> = {
  all: undefined,
  active: true,
  disabled: false,
};

export const COUPONS_ICONS = {
  CREATE: 'add',
  EMPTY: 'confirmation_number',
  COPY: 'content_copy',
  EDIT: 'edit',
  DELETE: 'delete',
  EXCLUDE_SALE: 'block',
} as const;

export const COUPON_STATUS_LABELS: Record<CouponStatus, string> = {
  [CouponStatus.Active]: 'Діє',
  [CouponStatus.Scheduled]: 'Заплановано',
  [CouponStatus.Expired]: 'Завершено',
  [CouponStatus.Exhausted]: 'Ліміт вичерпано',
  [CouponStatus.Disabled]: 'Вимкнено',
};

export const COUPON_STATUS_BADGE_TONES: Record<CouponStatus, BadgeTone> = {
  [CouponStatus.Active]: 'success',
  [CouponStatus.Scheduled]: 'info',
  [CouponStatus.Expired]: 'neutral',
  [CouponStatus.Exhausted]: 'warning',
  [CouponStatus.Disabled]: 'neutral',
};

export const COUPON_LOCALE = 'uk-UA';
export const COUPON_PLURAL_LOCALE = 'uk';
export const COUPON_CURRENCY_SIGN = '₴';
export const COUPON_PERCENT_SIGN = '%';
export const COUPON_MINUS_SIGN = '−';
export const COUPON_RANGE_SEPARATOR = ' – ';
export const COUPON_USAGE_SEPARATOR = ' / ';
export const COUPON_LIST_SEPARATOR = ' · ';
export const COUPON_MONEY_MAX_FRACTION_DIGITS = 2;
export const COUPON_PERCENT_MAX = 100;
export const COUPON_MS_IN_DAY = 24 * 60 * 60 * 1000;
export const COUPON_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

/** Ukrainian plural forms keyed by `Intl.PluralRules` categories. */
export const COUPON_DAY_WORDS = {
  zero: 'днів',
  one: 'день',
  two: 'дні',
  few: 'дні',
  many: 'днів',
  other: 'дня',
} as const satisfies Record<Intl.LDMLPluralRule, string>;
