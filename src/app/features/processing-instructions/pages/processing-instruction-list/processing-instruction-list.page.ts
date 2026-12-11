import { Component, inject, OnInit } from "@angular/core";
import { MetadataTableComponent } from "../../../../metadata/renderer/metadata-table.component";
import { ProcessingInstructionListFacade } from "../../application/processing-instruction-list.facade";

@Component({
    selector: 'app-processing-instruction-list',
    imports: [MetadataTableComponent],
    providers: [ProcessingInstructionListFacade],
    templateUrl: './processing-instruction-list.page.html',
    styleUrl: './processing-instruction-list.page.scss',
})
export class ProcessingInstructionListPage implements OnInit {
    protected readonly facade = inject(ProcessingInstructionListFacade);

    ngOnInit(): void {
        this.facade.load();
    }
}
