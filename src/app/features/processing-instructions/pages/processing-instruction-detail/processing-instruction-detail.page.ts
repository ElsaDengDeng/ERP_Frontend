import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { LayoutRendererComponent } from '../../../../metadata/renderer/layout-renderer/layout-renderer.component';
import { WorkflowActionBarComponent } from '../../../../metadata/renderer/workflow-action-bar/workflow-action-bar.component';
import { ProcessingInstructionDetailFacade } from '../../application/processing-instruction-detail.facade';

@Component({
  selector: 'app-processing-instruction-detail',
  imports: [RouterLink, LayoutRendererComponent, WorkflowActionBarComponent],
  providers: [ProcessingInstructionDetailFacade],
  templateUrl: './processing-instruction-detail.page.html',
  styleUrls: ['./processing-instruction-detail.page.scss'],
})
export class ProcessingInstructionDetailPage {
  protected readonly facade = inject(ProcessingInstructionDetailFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.route.paramMap.pipe(
      map(params => Number(params.get('processingInstructionId'))),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(id => this.facade.load(id));
  }

  protected reload(): void {
    if (this.facade.state().loading.page || this.facade.state().loading.workflow) return;
    this.facade.load(Number(this.route.snapshot.paramMap.get('processingInstructionId')));
  }
}
