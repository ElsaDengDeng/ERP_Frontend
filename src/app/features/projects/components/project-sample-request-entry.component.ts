import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { WorkflowState } from '../../../workflow/models/workflow-state.model';

interface EntryState {
  readonly loading: boolean;
  readonly workflow: WorkflowState | null;
  readonly error: string | null;
}

@Component({
  selector: 'app-project-sample-request-entry',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="entry" aria-labelledby="sample-entry-heading">
      <h2 id="sample-entry-heading">見積・サンプル依頼</h2>
      @if (state().loading) {
        <p role="status">作成可能な工程を確認しています…</p>
      } @else if (state().error; as message) {
        <p role="alert">{{ message }}</p>
      } @else if (canCreate()) {
        <p>この案件に紐付けて見積・サンプル依頼書を作成します。</p>
        <a class="primary"
          [routerLink]="['/projects', projectId(), 'sample-requests', 'new']">
          見積・サンプル依頼を作成
        </a>
      } @else {
        <p>現在の工程では見積・サンプル依頼を新規作成できません。</p>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .entry { background: #fff; border: 1px solid #dce4df; border-radius: 12px; padding: 24px; }
    h2 { margin-top: 0; }
    p { line-height: 1.7; }
    .primary { display: inline-block; padding: 10px 16px; border-radius: 8px;
      background: #356a50; color: #fff; text-decoration: none; }
    .primary:focus-visible { outline: 3px solid #a8cdb8; outline-offset: 3px; }
  `],
})
export class ProjectSampleRequestEntryComponent {
  readonly projectId = input.required<number>();
  private readonly service = inject(WorkflowService);
  readonly state = signal<EntryState>({ loading: true, workflow: null, error: null });
  readonly canCreate = computed(() =>
    this.state().workflow?.status === 'RUNNING'
    && this.state().workflow?.currentNode === 'SAMPLE_REQUEST',
  );

  constructor() {
    toObservable(this.projectId).pipe(
      switchMap(id => this.service.getRuntime('PROJECT', id).pipe(
        map((workflow): EntryState => ({ loading: false, workflow, error: null })),
        catchError((error: unknown) => of<EntryState>({
          loading: false,
          workflow: null,
          error: error instanceof HttpErrorResponse && error.status === 404
            ? '案件の業務フローが未開始です。案件のWorkflowを開始してください。'
            : '案件の業務フローを確認できませんでした。',
        })),
        startWith<EntryState>({ loading: true, workflow: null, error: null }),
      )),
      takeUntilDestroyed(),
    ).subscribe(state => this.state.set(state));
  }
}

