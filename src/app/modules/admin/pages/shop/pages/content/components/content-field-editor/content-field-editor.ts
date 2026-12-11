import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { Button } from '@ui/button/button';
import { Dropdown } from '@ui/dropdown/dropdown';
import { Input } from '@ui/input/input';
import { Switch } from '@ui/switch/switch';
import { Textarea } from '@ui/textarea/textarea';
import { ContentIconPicker } from '../content-icon-picker/content-icon-picker';
import {
  CONTENT_FIELD_ID_PREFIX,
  CONTENT_FIELD_TEXTS,
  CONTENT_ICONS,
} from '../../constants/content.constants';
import {
  buildContentFieldHint,
  buildContentFieldLabel,
  buildContentSelectOptions,
  resolveContentEditorKind,
  resolveContentInputType,
  resolveContentTextareaRows,
} from '../../helpers/content-field-view/content-field-view.helper';
import {
  buildEmptyContentFormItem,
  moveContentItem,
} from '../../helpers/content-form-model/content-form-model.helper';
import {
  buildContentFieldId,
  buildContentFieldViews,
  getContentChildField,
} from '../../helpers/content-form-schema/content-form-schema.helper';
import { ContentField } from '../../models/content-field.model';
import { ContentFormItem } from '../../models/content-form-value.model';
import { ContentListItemView } from '../../models/content-list-item-view.model';
import { ContentMoveDirection } from '../../models/content-move-direction.type';

/**
 * Renders one schema field: an input, textarea, switch, select or icon picker, or — for
 * lists and groups — its nested fields, by rendering itself recursively.
 */
@Component({
  selector: 'app-content-field-editor',
  imports: [FormField, Input, Textarea, Switch, Dropdown, Button, ContentIconPicker],
  templateUrl: './content-field-editor.html',
  styleUrl: './content-field-editor.scss',
})
export class ContentFieldEditor {
  public readonly field = input.required<ContentField>();
  public readonly control = input.required<FieldTree<unknown>>();
  public readonly idPrefix = input<string>(CONTENT_FIELD_ID_PREFIX);

  protected readonly textData = CONTENT_FIELD_TEXTS;
  protected readonly icons = CONTENT_ICONS;

  protected readonly editorKind = computed(() => resolveContentEditorKind(this.field()));
  protected readonly fieldId = computed(() =>
    buildContentFieldId(this.idPrefix(), this.field().key),
  );
  protected readonly label = computed(() => buildContentFieldLabel(this.field()));
  protected readonly hint = computed(() => buildContentFieldHint(this.field()));
  protected readonly inputType = computed(() => resolveContentInputType(this.field()));
  protected readonly textareaRows = computed(() => resolveContentTextareaRows(this.field()));
  protected readonly selectOptions = computed(() => buildContentSelectOptions(this.field()));
  /** The select binds through `[formField]`, which needs the string-typed tree. */
  protected readonly selectControl = computed(() => this.control() as FieldTree<string>);

  protected readonly iconOptions = computed(() => {
    const field = this.field();
    return field.kind === 'icon' ? field.options : [];
  });

  /** Errors of lists, groups and selects, which have no input to show them. */
  protected readonly ownError = computed(() => this.control()().errors()[0]?.message ?? '');

  protected readonly groupFields = computed(() => {
    const field = this.field();
    return field.kind === 'group' ? buildContentFieldViews(field.fields, this.control()) : [];
  });

  private readonly listLength = computed(() => this.readItems().length);

  protected readonly listItems = computed<ContentListItemView[]>(() => {
    const field = this.field();
    if (field.kind !== 'list') {
      return [];
    }

    const length = this.listLength();
    return Array.from({ length }, (_, index) => {
      const itemControl = getContentChildField(this.control(), index);
      return {
        index,
        title: `${field.itemLabel} ${index + 1}`,
        idPrefix: buildContentFieldId(this.fieldId(), index),
        fields: itemControl ? buildContentFieldViews(field.fields, itemControl) : [],
        isFirst: index === 0,
        isLast: index === length - 1,
      };
    });
  });

  protected readonly maxItems = computed(() => {
    const field = this.field();
    return field.kind === 'list' ? field.maxItems : 0;
  });
  protected readonly canAddItem = computed(() => this.listLength() < this.maxItems());
  protected readonly addItemLabel = computed(() => {
    const field = this.field();
    return field.kind === 'list' ? `${CONTENT_FIELD_TEXTS.ADD_ITEM_PREFIX} ${field.itemLabel}` : '';
  });
  protected readonly limitLabel = computed(
    () => `${CONTENT_FIELD_TEXTS.ITEMS_LIMIT_PREFIX} ${this.maxItems()}`,
  );

  protected addItem(): void {
    const field = this.field();
    if (field.kind !== 'list' || !this.canAddItem()) {
      return;
    }

    this.writeItems([...this.readItems(), buildEmptyContentFormItem(field.fields)]);
  }

  protected removeItem(index: number): void {
    this.writeItems(this.readItems().filter((_, itemIndex) => itemIndex !== index));
  }

  protected moveItem(index: number, direction: ContentMoveDirection): void {
    this.writeItems(moveContentItem(this.readItems(), index, direction));
  }

  private readItems(): ContentFormItem[] {
    const value = this.control()().value();
    return Array.isArray(value) ? (value as ContentFormItem[]) : [];
  }

  private writeItems(items: ContentFormItem[]): void {
    this.control()().value.set(items);
  }
}
