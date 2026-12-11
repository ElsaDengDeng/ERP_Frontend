import { Component, input, output } from "@angular/core";
import { WorkflowState } from "../../../workflow/models/workflow-state.model";
import { WorkflowAction } from "../../../workflow/models/workflow-action.model";

@Component({
    selector: 'app-workflow-action-bar',
    templateUrl: './workflow-action-bar.component.html',
    styleUrl: './workflow-action-bar.component.scss',
})
export class WorkflowActionBarComponent {
    readonly workflow = input.required<WorkflowState>();

    readonly busy = input(false);

    readonly actionRequested = output<WorkflowAction>();
}