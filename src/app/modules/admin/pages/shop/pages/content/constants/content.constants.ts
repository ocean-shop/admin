import { ContentEditorStatus } from '../models/content-editor-status.type';
import { ContentPageGroup } from '../models/content-page-group.type';
import { ContentPageSectionConfig } from '../models/content-page-section-config.model';
import { ContentPageStatus } from '../models/content-page-status.type';
import { ContentPatternKind } from '../models/content-pattern-kind.type';
import { ContentStatusBadge } from '../models/content-status-badge.model';
import { ContentStatusView } from '../models/content-status-view.model';

export const CONTENT_TEXTS = {
  PAGE_TITLE: 'Контент сайту',
  PAGE_DESCRIPTION:
    'Тексти вітрини (контакти, банер головної, інформаційні сторінки) та email-листів покупцям. Зміни діють лише після публікації.',
  SHOP_ID_REQUIRED_MESSAGE:
    'Відкрийте сторінку з коректним шляхом магазину (/shop/:shopId/content), щоб керувати контентом.',
  LOAD_ERROR_MESSAGE: 'Не вдалося завантажити контент. Спробуйте ще раз.',
  LOADING_MESSAGE: 'Завантаження контенту...',
  SITE_PAGES_TITLE: 'Сторінки сайту',
  EMAIL_PAGES_TITLE: 'Email-листи',
  EDIT_LABEL: 'Редагувати',
  META_DEFAULT: 'Показується стандартний текст',
  META_PUBLISHED_PREFIX: 'Опубліковано',
  META_DRAFT_PREFIX: 'Чернетка від',
  META_DRAFT_UNPUBLISHED: 'Ще не опубліковано',
} as const;

export const CONTENT_EDITOR_TEXTS = {
  PAGE_NOT_FOUND_MESSAGE: 'Такої сторінки контенту не існує.',
  FIELDS_TITLE: 'Вміст сторінки',
  FIELDS_DESCRIPTION: 'Порожні необовʼязкові поля на сайті не показуються.',
  STOREFRONT_PATHS_LABEL: 'На сайті:',
  VARIABLES_TITLE: 'Змінні для тексту листа',
  VARIABLES_DESCRIPTION:
    'Вставте змінну у фігурних дужках, і в листі її замінить значення. Посилання: [текст](https://...).',
  RESET_TO_DEFAULTS_LABEL: 'Стандартний текст',
  DISCARD_LABEL: 'Скасувати',
  SAVE_LABEL: 'Зберегти чернетку',
  PUBLISH_LABEL: 'Опублікувати',
  SAVE_AND_PUBLISH_LABEL: 'Зберегти й опублікувати',
  DISCARD_DRAFT_LABEL: 'Видалити чернетку',
  DISCARD_DRAFT_TITLE: 'Видалити чернетку?',
  DISCARD_DRAFT_MESSAGE: 'Неопубліковані зміни сторінки',
  DISCARD_DRAFT_SUFFIX: ' буде втрачено. Сайт не зміниться.',
  SAVE_SUCCESS_TITLE: 'Чернетку збережено',
  PUBLISH_SUCCESS_TITLE: 'Опубліковано',
  PUBLISH_SUCCESS_MESSAGE: 'Покупці побачать зміни протягом кількох хвилин.',
  DISCARD_SUCCESS_TITLE: 'Чернетку видалено',
} as const;

export const CONTENT_FIELD_TEXTS = {
  REQUIRED_MARK: '*',
  SELECT_EMPTY_OPTION: '— Не вибрано —',
  TEXT_LIST_HINT: 'Кожен пункт з нового рядка',
  ADD_ITEM_PREFIX: 'Додати',
  REMOVE_ITEM_LABEL: 'Видалити',
  MOVE_UP_LABEL: 'Вище',
  MOVE_DOWN_LABEL: 'Нижче',
  EMPTY_LIST: 'Список порожній',
  ITEMS_LIMIT_PREFIX: 'Максимум',
} as const;

export const CONTENT_VALIDATION_TEXTS = {
  REQUIRED: 'Обовʼязкове поле',
  TOO_LONG: 'Занадто довге значення, максимум символів:',
  TOO_MANY_ITEMS: 'Забагато пунктів, максимум:',
  NOT_A_NUMBER: 'Введіть число',
  TOO_SMALL: 'Мінімальне значення:',
  TOO_LARGE: 'Максимальне значення:',
  INVALID_DATETIME: 'Некоректна дата',
  INVALID_OPTION: 'Оберіть значення зі списку',
  INVALID_URL: 'Посилання має починатися з https://, http://, mailto:, tel: або /',
  INVALID_EMAIL: 'Некоректний email',
  INVALID_ICON: 'Оберіть іконку зі списку',
  INVALID_SLUG: 'Лише малі латинські літери, цифри та дефіс',
} as const;

export const CONTENT_SECTION_PATH = 'content';

/** Pages from an API that sends no group are storefront pages. */
export const CONTENT_DEFAULT_PAGE_GROUP: ContentPageGroup = 'site';

/** The cards of the content list, in display order. */
export const CONTENT_PAGE_SECTIONS: readonly ContentPageSectionConfig[] = [
  { group: 'site', title: CONTENT_TEXTS.SITE_PAGES_TITLE, icon: 'article' },
  { group: 'email', title: CONTENT_TEXTS.EMAIL_PAGES_TITLE, icon: 'mail' },
];

export const CONTENT_ICONS = {
  PAGES: 'article',
  FIELDS: 'edit_note',
  EDIT: 'edit',
  RESET: 'restart_alt',
  SAVE: 'save',
  PUBLISH: 'publish',
  DELETE: 'delete',
  ADD: 'add',
  MOVE_UP: 'arrow_upward',
  MOVE_DOWN: 'arrow_downward',
  STOREFRONT: 'storefront',
} as const;

export const CONTENT_STATUS_BADGES: Record<ContentPageStatus, ContentStatusBadge> = {
  default: { label: 'Стандартний', tone: 'neutral' },
  draft: { label: 'Чернетка', tone: 'warning' },
  published: { label: 'Опубліковано', tone: 'success' },
};

export const CONTENT_EDITOR_STATUS_VIEWS: Record<ContentEditorStatus, ContentStatusView> = {
  invalid: { icon: 'error', message: 'Виправте поля, позначені червоним', tone: 'error' },
  dirty: { icon: 'edit_note', message: 'Є незбережені зміни', tone: 'default' },
  default: {
    icon: 'info',
    message: 'На сайті стандартний текст. Збережіть зміни, щоб створити чернетку',
    tone: 'default',
  },
  draft: {
    icon: 'pending',
    message: 'Чернетку збережено, але покупці її ще не бачать',
    tone: 'default',
  },
  published: { icon: 'check_circle', message: 'Сайт показує цю версію', tone: 'success' },
};

/** Prefix of input ids; the field path follows, e.g. `content-field-items-0-question`. */
export const CONTENT_FIELD_ID_PREFIX = 'content-field';
export const CONTENT_FIELD_ID_SEPARATOR = '-';

export const CONTENT_TEXTAREA_ROWS = 4;
/** Long legal sections get a taller box. */
export const CONTENT_LONG_TEXTAREA_ROWS = 10;
/** A multiline field longer than this is treated as a long document section. */
export const CONTENT_LONG_TEXT_THRESHOLD = 5000;

export const CONTENT_TEXT_LIST_SEPARATOR = '\n';

/** Mirror the API (`content-pages.constants.ts`), so errors show before saving. */
export const CONTENT_PATTERNS: Record<ContentPatternKind, RegExp> = {
  url: /^(?:https?:\/\/[^\s]+|mailto:[^\s]+|tel:\+?[0-9]+|\/[^\s]*)$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
};

export const CONTENT_PATTERN_MESSAGES: Record<ContentPatternKind, string> = {
  url: CONTENT_VALIDATION_TEXTS.INVALID_URL,
  email: CONTENT_VALIDATION_TEXTS.INVALID_EMAIL,
  slug: CONTENT_VALIDATION_TEXTS.INVALID_SLUG,
};

/** Kind of the error the tree validator puts on a field. */
export const CONTENT_VALIDATION_ERROR_KIND = 'content';

/** Schemas change only with an API deploy. */
export const CONTENT_SCHEMAS_STALE_TIME_MS = 60 * 60 * 1000;

/** `datetime-local` value length: `YYYY-MM-DDTHH:mm`. */
export const CONTENT_DATETIME_LOCAL_LENGTH = 16;
