import { Component, computed, input, output } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { SwitchLabelPosition } from './models/switch-label-position.type';

/** On/off toggle for instant boolean states ("Доступна", "Не індексувати"). Same API as Checkbox. */
@Component({
  selector: 'app-switch',
  imports: [FormField],
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
})
export class Switch {
  public readonly id = input<string>('');
  public readonly label = input.required<string>();
  public readonly description = input<string>('');
  /** Accessible name when the visible label is only a state ("Увімкнено"). */
  public readonly ariaLabel = input<string>('');
  public readonly labelPosition = input<SwitchLabelPosition>('end');
  /** Keeps the label for screen readers only (e.g. a switch inside a table row). */
  public readonly labelHidden = input<boolean>(false);
  public readonly control = input<any>();
  public readonly checked = input<boolean>(false);
  public readonly disabled = input<boolean>(false);
  public readonly inputId = computed(() => this.id().trim() || this.generatedId);
  public readonly checkedChange = output<boolean>();

  protected onChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.checkedChange.emit(target.checked);
  }

  private static nextSwitchId = 0;
  private readonly generatedId = `admin-switch-${Switch.nextSwitchId++}`;
}
