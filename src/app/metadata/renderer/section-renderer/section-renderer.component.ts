import { Component, input } from "@angular/core";
import { LayoutNode } from "../../layout-tree/layout-node.model";

@Component({
    selector: 'app-section-renderer',
    templateUrl: './section-renderer.component.html',
    styleUrl: './section-renderer.component.scss',
})
export class SectionRendererComponent {
    readonly node = input.required<LayoutNode>();
}