import { RadioGroupOption } from '@ui/radio-group/models/radio-group-option.model';
import { CouponType } from '../../coupons/models/coupon-type.enum';
import { CouponEditorStatus } from '../models/coupon-editor-status.type';
import { CouponEditorStatusView } from '../models/coupon-editor-status-view.model';
import { CouponFormData } from '../models/coupon-form.model';

export const COUPONS_EDITOR_TEXTS = {
  CREATE_TITLE: 'Новий промокод',
  CREATE_DESCRIPTION: 'Задайте знижку та умови. Праворуч видно підсумок промокоду.',
  EDIT_TITLE: 'Редагування промокоду',
  EDIT_DESCRIPTION:
    'Зміни діятимуть для нових замовлень: оформлені замовлення зберігають свою знижку.',
  SHOP_ID_REQUIRED_MESSAGE:
    'Відкрийте сторінку з коректним шляхом магазину (/shop/:shopId/coupons/create), щоб створити промокод.',
  LOAD_ERROR_MESSAGE: 'Не вдалося завантажити промокод. Спробуйте ще раз.',
  LOADING_MESSAGE: 'Завантаження промокоду...',

  MAIN_TITLE: 'Основне',
  CODE_LABEL: 'Код промокоду *',
  CODE_PLACEHOLDER: 'Напр., XMAS-2026',
  CODE_HELP: 'Покупці вводять його в кошику. Великі й малі літери не розрізняються.',
  CODE_REQUIRED: 'Вкажіть код промокоду.',
  CODE_INVALID: 'Від 3 до 50 символів: латинські літери, цифри, дефіс і підкреслення.',
  GENERATE_LABEL: 'Згенерувати',
  ACTIVE_LABEL: 'Активний',
  ACTIVE_DESCRIPTION: 'Вимкнений промокод не приймається в кошику, але зберігається в історії.',

  DISCOUNT_TITLE: 'Знижка',
  TYPE_LABEL: 'Тип знижки',
  VALUE_PERCENT_LABEL: 'Розмір знижки, % *',
  VALUE_FIXED_LABEL: 'Розмір знижки, ₴ *',
  VALUE_PERCENT_HELP: 'Від 0,01 до 100%.',
  VALUE_FIXED_HELP: 'Не більше за суму товарів, на які діє промокод.',
  VALUE_REQUIRED: 'Вкажіть розмір знижки.',
  VALUE_PERCENT_TOO_HIGH: 'Не більше 100%.',
  MAX_DISCOUNT_LABEL: 'Максимальна знижка, ₴',
  MAX_DISCOUNT_REQUIRED: 'Вкажіть суму або оберіть «Без обмеження».',
  UNLIMITED_LABEL: 'Без обмеження',

  CONDITIONS_TITLE: 'Умови',
  MIN_ORDER_LABEL: 'Мінімальна сума замовлення, ₴',
  MIN_ORDER_PLACEHOLDER: '0',
  MIN_ORDER_HELP: 'Порожнє або 0 — без мінімальної суми. Рахується сума кошика до знижки.',
  EXCLUDE_SALE_LABEL: 'Не діє на товари зі знижкою',
  EXCLUDE_SALE_DESCRIPTION: 'Знижка рахується лише від товарів без старої ціни.',
  SINGLE_COUPON_NOTE:
    'До одного замовлення можна застосувати лише один промокод. Це правило діє для всіх промокодів магазину.',

  PERIOD_TITLE: 'Термін дії',
  STARTS_AT_LABEL: 'Початок',
  ENDS_AT_LABEL: 'Завершення',
  NO_END_LABEL: 'Без дати завершення',
  PERIOD_HELP: 'Обидві дати включно. Без дати початку промокод діє одразу після збереження.',
  ENDS_AT_REQUIRED: 'Вкажіть дату або оберіть «Без дати завершення».',
  ENDS_AT_BEFORE_START: 'Дата завершення раніше за початок.',

  LIMITS_TITLE: 'Ліміти використання',
  USAGE_LIMIT_LABEL: 'Загальна кількість використань',
  PER_CUSTOMER_LABEL: 'На одного покупця',
  LIMITS_HELP: 'Покупця визначаємо за акаунтом, а для гостьових замовлень — за номером телефону.',
  LIMIT_INVALID: 'Ціле число від 1 до 1 000 000.',

  AMOUNT_INVALID: 'Вкажіть число більше за 0, до двох знаків після коми.',
  AMOUNT_TOO_HIGH: 'Занадто велика сума.',

  SUMMARY_TITLE: 'Підсумок',
  SUMMARY_CODE_PLACEHOLDER: 'КОД',
  SUMMARY_DISCOUNT_PREFIX: 'Знижка',
  SUMMARY_TARGET_EXCLUDE_SALE: 'на товари без акції',
  SUMMARY_TARGET_ALL: 'на весь кошик',
  SUMMARY_UNCAPPED: 'без обмеження суми',
  SUMMARY_CAP_PREFIX: 'але не більше',
  SUMMARY_MIN_ORDER_PREFIX: 'Для замовлень',
  SUMMARY_ANY_AMOUNT: 'Для замовлень на будь-яку суму',
  SUMMARY_STARTS_NOW: 'Діє одразу',
  SUMMARY_STARTS_PREFIX: 'Діє з',
  SUMMARY_ENDS_PREFIX: 'до',
  SUMMARY_ENDS_INCLUSIVE: 'включно',
  SUMMARY_NO_END: 'без дати завершення',
  SUMMARY_TOTAL_PREFIX: 'Загальний ліміт:',
  SUMMARY_SINGLE_COUPON: 'Не поєднується з іншими промокодами',

  CANCEL_LABEL: 'Скасувати',
  CREATE_LABEL: 'Створити промокод',
  SAVE_LABEL: 'Зберегти зміни',
  CREATE_SUCCESS_TITLE: 'Промокод створено',
  UPDATE_SUCCESS_TITLE: 'Промокод збережено',
} as const;

export const COUPONS_EDITOR_ICONS = {
  MAIN: 'confirmation_number',
  DISCOUNT: 'percent',
  CONDITIONS: 'rule',
  PERIOD: 'date_range',
  LIMITS: 'data_usage',
  SUMMARY: 'summarize',
  GENERATE: 'casino',
  INFO: 'info',
  SAVE: 'check',
  SUMMARY_DISCOUNT: 'sell',
  SUMMARY_MIN_ORDER: 'shopping_bag',
  SUMMARY_PERIOD: 'event',
  SUMMARY_LIMITS: 'repeat',
  SUMMARY_SINGLE: 'looks_one',
} as const;

export const COUPONS_EDITOR_FIELD_IDS = {
  CODE: 'coupon-code',
  ACTIVE: 'coupon-active',
  VALUE: 'coupon-value',
  MAX_DISCOUNT: 'coupon-max-discount',
  UNLIMITED_MAX_DISCOUNT: 'coupon-unlimited-max-discount',
  MIN_ORDER: 'coupon-min-order',
  EXCLUDE_SALE: 'coupon-exclude-sale',
  STARTS_AT: 'coupon-starts-at',
  ENDS_AT: 'coupon-ends-at',
  NO_END: 'coupon-no-end',
  USAGE_LIMIT: 'coupon-usage-limit',
  UNLIMITED_USAGE: 'coupon-unlimited-usage',
  PER_CUSTOMER: 'coupon-per-customer',
  UNLIMITED_PER_CUSTOMER: 'coupon-unlimited-per-customer',
} as const;

export const COUPON_TYPE_RADIO_NAME = 'coupon-type';

export const COUPON_TYPE_OPTIONS: RadioGroupOption[] = [
  { id: 'coupon-type-percentage', value: CouponType.Percentage, label: 'Відсоток' },
  { id: 'coupon-type-fixed', value: CouponType.Fixed, label: 'Фіксована сума' },
];

export const COUPON_FORM_DEFAULT_VALUE: CouponFormData = {
  code: '',
  isActive: true,
  type: CouponType.Percentage,
  value: '',
  maxDiscountAmount: '',
  unlimitedMaxDiscount: true,
  minOrderAmount: '',
  excludeSaleItems: true,
  startsAt: '',
  endsAt: '',
  noEndDate: true,
  usageLimit: '',
  unlimitedUsage: true,
  usageLimitPerCustomer: '1',
  unlimitedPerCustomer: false,
};

export const COUPON_EDITOR_STATUS_VIEWS: Record<CouponEditorStatus, CouponEditorStatusView> = {
  pristine: { icon: 'edit_note', message: 'Новий промокод ще не збережено', tone: 'default' },
  clean: { icon: 'check_circle', message: 'Усі зміни збережено', tone: 'success' },
  dirty: { icon: 'edit_note', message: 'Є незбережені зміни', tone: 'default' },
  invalid: { icon: 'error', message: 'Виправте поля, позначені червоним', tone: 'error' },
};

/** Mirrors the API rules in `coupon.constants.ts`; the code is upper-cased before sending. */
export const COUPON_CODE_INPUT_PATTERN = /^[A-Za-z0-9_-]{3,50}$/;
export const COUPON_AMOUNT_INPUT_PATTERN = /^\d+([.,]\d{1,2})?$/;
export const COUPON_LIMIT_INPUT_PATTERN = /^\d+$/;
export const COUPON_DECIMAL_COMMA = ',';
export const COUPON_DECIMAL_POINT = '.';
export const COUPON_AMOUNT_MAX = 99_999_999.99;
export const COUPON_USAGE_LIMIT_MIN = 1;
export const COUPON_USAGE_LIMIT_MAX = 1_000_000;

/** `OCEAN-7KX2P`: no 0/O, 1/I/L, so it is easy to read aloud. */
export const COUPON_GENERATED_PREFIX = 'OCEAN-';
export const COUPON_GENERATED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const COUPON_GENERATED_LENGTH = 5;

/** `YYYY-MM-DD` of a date input. */
export const COUPON_DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const COUPON_DATE_PART_LENGTH = 2;
export const COUPON_DATE_PAD_CHAR = '0';
export const COUPON_DATE_INPUT_SEPARATOR = '-';
export const COUPON_END_OF_DAY = { HOURS: 23, MINUTES: 59, SECONDS: 59, MS: 999 } as const;
