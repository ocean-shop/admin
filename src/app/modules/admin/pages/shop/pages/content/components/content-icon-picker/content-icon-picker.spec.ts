import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { ContentSelectOption } from '../../models/content-select-option.model';
import { ContentIconPicker } from './content-icon-picker';

const OPTIONS: ContentSelectOption[] = [
  { value: 'verified', label: 'Перевірено' },
  { value: 'local_shipping', label: 'Доставка' },
  { value: 'cake', label: 'День народження' },
];

@Component({
  imports: [ContentIconPicker],
  template: `<app-content-icon-picker
    name="icon"
    label="Іконка"
    [options]="options"
    [control]="iconForm.icon"
  />`,
})
class ContentIconPickerHost {
  readonly options = OPTIONS;
  readonly model = signal({ icon: 'verified' });
  readonly iconForm = form(this.model);
}

describe('ContentIconPicker', () => {
  let fixture: ComponentFixture<ContentIconPickerHost>;
  let host: ContentIconPickerHost;
  let element: HTMLElement;

  const radio = (value: string): HTMLInputElement =>
    element.querySelector(`#icon-${value}`) as HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentIconPickerHost],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentIconPickerHost);
    host = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('renders a tile with the glyph, tooltip and accessible name of every allowed icon', () => {
    const tiles = element.querySelectorAll('.content-icon-picker-option');

    expect(tiles).toHaveLength(OPTIONS.length);
    expect(tiles[1].querySelector('.content-icon-picker-glyph')?.textContent?.trim()).toBe(
      'local_shipping',
    );
    expect(tiles[1].getAttribute('title')).toBe('Доставка');
    expect(tiles[1].querySelector('.content-icon-picker-label')?.textContent).toBe('Доставка');
  });

  it('names the picked icon next to the label', async () => {
    expect(element.querySelector('legend')?.textContent).toContain('Іконка');
    expect(element.querySelector('legend')?.textContent).toContain('Перевірено');

    radio('cake').click();
    await fixture.whenStable();

    expect(element.querySelector('legend')?.textContent).toContain('День народження');
  });

  it('marks the current value as selected', () => {
    expect(radio('verified').checked).toBe(true);
    expect(radio('verified').closest('label')?.classList).toContain(
      'content-icon-picker-option-selected',
    );
  });

  it('writes the picked icon and marks the field touched', async () => {
    radio('cake').click();
    await fixture.whenStable();

    expect(host.model().icon).toBe('cake');
    expect(host.iconForm.icon().touched()).toBe(true);
    expect(radio('cake').closest('label')?.classList).toContain(
      'content-icon-picker-option-selected',
    );
  });

  it('groups the radios under one name for keyboard navigation', () => {
    const names = Array.from(element.querySelectorAll('input[type="radio"]')).map(
      (input) => (input as HTMLInputElement).name,
    );

    expect(new Set(names)).toEqual(new Set(['icon']));
  });
});
