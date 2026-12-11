/**
 * Form-side shape of a page document. Every schema field is present: scalars
 * are edited as strings (numbers, dates and text lists included), booleans as
 * booleans, lists as arrays of items and groups as nested items.
 */
export type ContentFormItem = {
  [key: string]: ContentFormValue;
};

export type ContentFormValue = string | boolean | ContentFormItem | ContentFormItem[];
