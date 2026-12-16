import { buildContentVariableViews } from './content-variables.helper';

describe('buildContentVariableViews', () => {
  it('wraps each key in braces', () => {
    expect(buildContentVariableViews([{ key: 'orderNumber', label: 'номер замовлення' }])).toEqual([
      { token: '{orderNumber}', label: 'номер замовлення' },
    ]);
  });

  it('returns nothing for a schema without variables', () => {
    expect(buildContentVariableViews(undefined)).toEqual([]);
  });
});
