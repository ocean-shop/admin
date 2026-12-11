import { Component, computed, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { buildContentFieldId } from '../../helpers/content-form-schema/content-form-schema.helper';
import { ContentSelectOption } from '../../models/content-select-option.model';

/**
 * Picks a card icon from the list the API allows. A radio group of compact
 * icon tiles (name in the tooltip and for screen readers): the storefront font
 * ships only these icons, so free text is not an option.
 */
@Component({
  selector: 'app-content-icon-picker',
  templateUrl: './content-icon-picker.html',
  styleUrl: './content-icon-picker.scss',
})
export class ContentIconPicker {
  /** Radio group name, unique per field (list items repeat the same key). */
  public readonly name = input.required<string>();
  public readonly label = input<string>('');
  public readonly options = input.required<ContentSelectOption[]>();
  public readonly control = input.required<FieldTree<string>>();

  protected readonly selectedValue = computed(() => this.control()().value());
  /** Tiles show only the glyph, so the picked icon's name is spelled out next to the label. */
  protected readonly selectedLabel = computed(
    () => this.options().find((option) => option.value === this.selectedValue())?.label ?? '',
  );

  protected optionId(value: string): string {
    return buildContentFieldId(this.name(), value);
  }

  protected select(value: string): void {
    const state = this.control()();
    state.value.set(value);
    state.markAsTouched();
  }
}
