import { NgTemplateOutlet } from "@angular/common";
import { Component, inject, input } from "@angular/core";
import { FieldDefinition } from "../../models/field-definition.model";
import { LayoutNode } from "../../layout-tree/layout-node.model";
import { RendererFactory } from "../renderer-factory.service";
import { SectionRendererComponent } from "../section-renderer/section-renderer.component";
import { FieldRendererComponent } from "../field-renderer/field-renderer.component";
import { GridRendererComponent } from "../grid-renderer/grid-renderer.component";
import { FormControl, FormGroup } from "@angular/forms";
import { SelectOption } from "../../../shared/models/select-option.model";

@Component({
    selector: 'app-layout-renderer',
    imports: [
        NgTemplateOutlet,
        SectionRendererComponent,
        GridRendererComponent,
        FieldRendererComponent,
    ],
    templateUrl: './layout-renderer.component.html',
})
export class LayoutRendererComponent {
    readonly rowSelectOptions = input<ReadonlyMap<string, readonly SelectOption[]>>(new Map());
    readonly layoutTree = input.required<LayoutNode>();

    readonly fieldDefinitions = input.required<ReadonlyMap<string, FieldDefinition>>();

    readonly dataContext = input.required<unknown>();

    protected readonly rendererFactory = inject(RendererFactory);

    readonly formGroup =
        input<FormGroup | undefined>(undefined);

    readonly selectOptions = input<
        ReadonlyMap<
            string,
            readonly SelectOption[]
        >
    >(new Map());

    protected control(
        node: LayoutNode,
    ): FormControl | null {
        const fieldKey = node.fieldKey;

        if (!fieldKey) {
            return null;
        }

        const path = [
            node.dataPath,
            fieldKey,
        ]
            .filter(
                (segment): segment is string =>
                    Boolean(segment),
            )
            .join('.');

        const control =
            this.formGroup()?.get(path);

        return control instanceof FormControl
            ? control
            : null;
    }

    protected options(
        node: LayoutNode,
    ): readonly SelectOption[] {
        return node.fieldKey
            ? this.selectOptions().get(
                node.fieldKey,
            ) ?? []
            : [];
    }

}
