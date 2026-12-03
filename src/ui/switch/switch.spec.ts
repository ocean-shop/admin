import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { Switch } from './switch';

describe('Switch', () => {
  let fixture: ComponentFixture<Switch>;
  let element: HTMLElement;

  const input = (): HTMLInputElement => element.querySelector('input') as HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Switch],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(Switch);
    fixture.componentRef.setInput('label', 'Доступна');
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('renders a switch role checkbox with a generated id and label', () => {
    expect(input().getAttribute('role')).toBe('switch');
    expect(input().id).toMatch(/^admin-switch-\d+$/);
    expect(element.querySelector('label')?.getAttribute('for')).toBe(input().id);
    expect(element.textContent).toContain('Доступна');
    expect(element.querySelector('.admin-switch-description')).toBeNull();
  });

  it('uses the explicit id, description, checked and disabled inputs', async () => {
    fixture.componentRef.setInput('id', 'available');
    fixture.componentRef.setInput('description', 'Показувати покупцям');
    fixture.componentRef.setInput('checked', true);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();

    expect(input().id).toBe('available');
    expect(input().checked).toBe(true);
    expect(input().disabled).toBe(true);
    expect(element.querySelector('.admin-switch')?.classList).toContain('admin-switch-disabled');
    expect(element.querySelector('.admin-switch-description')?.textContent).toContain(
      'Показувати покупцям',
    );
  });

  it('has no aria-label and keeps the label after the toggle by default', () => {
    expect(input().hasAttribute('aria-label')).toBe(false);
    expect(element.querySelector('.admin-switch')?.classList).not.toContain(
      'admin-switch-label-start',
    );
  });

  it('hides the label visually only when labelHidden is set', async () => {
    const text = (): Element | null => element.querySelector('.admin-switch-text');
    expect(text()?.classList).not.toContain('sr-only');

    fixture.componentRef.setInput('labelHidden', true);
    await fixture.whenStable();

    expect(text()?.classList).toContain('sr-only');
  });

  it('applies aria-label and the start label position', async () => {
    fixture.componentRef.setInput('ariaLabel', 'Доставка Укрпоштою');
    fixture.componentRef.setInput('labelPosition', 'start');
    await fixture.whenStable();

    expect(input().getAttribute('aria-label')).toBe('Доставка Укрпоштою');
    expect(element.querySelector('.admin-switch')?.classList).toContain('admin-switch-label-start');
  });

  it('applies aria-label to the signal form bound input', async () => {
    const model = TestBed.runInInjectionContext(() => form(signal({ enabled: false })));
    fixture.componentRef.setInput('control', model.enabled);
    fixture.componentRef.setInput('ariaLabel', 'Вхід за телефоном');
    await fixture.whenStable();

    expect(input().getAttribute('aria-label')).toBe('Вхід за телефоном');
  });

  it('emits checkedChange on toggle', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.checkedChange, 'emit');

    input().click();

    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('binds to a signal form field when a control is given', async () => {
    const model = TestBed.runInInjectionContext(() => form(signal({ enabled: true })));
    fixture.componentRef.setInput('control', model.enabled);
    await fixture.whenStable();

    expect(input().checked).toBe(true);
  });
});
