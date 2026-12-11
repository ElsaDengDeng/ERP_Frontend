import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { ProjectListApiService } from '../../../core/api/project-list-api.service';
import { LayoutNode } from '../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../metadata/models/field-definition.model';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { ProjectListItem } from '../models/project-list.model';

interface ProjectListState {
  readonly loading: boolean;
  readonly error?: string;
  readonly projects: readonly ProjectListItem[];
  readonly fields: readonly FieldDefinition[];
  readonly layoutTree?: LayoutNode;
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

@Injectable()
export class ProjectListFacade {
  private readonly api = inject(ProjectListApiService);
  private readonly metadataService = inject(MetadataService);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly state = signal<ProjectListState>({
    loading: false, projects: [], fields: [], page: 0, size: 20,
    totalElements: 0, totalPages: 0, first: true, last: true,
  });

  load(page = 0): void {
    const current = this.state();
    if (current.loading || !Number.isInteger(page) || page < 0) return;
    this.state.update(state => ({ ...state, loading: true, error: undefined }));
    forkJoin({
      projects: this.api.getList(page, current.size),
      metadata: this.metadataService.getLayout('PROJECT_LIST'),
    }).pipe(
      map(({ projects, metadata }) => ({
        projects, fields: metadata.fields, tree: this.treeBuilder.build(metadata.nodes),
      })),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ projects, fields, tree }) => this.state.set({
        loading: false, projects: projects.content, fields, layoutTree: tree,
        page: projects.number, size: projects.size,
        totalElements: projects.totalElements, totalPages: projects.totalPages,
        first: projects.number === 0,
        last: projects.totalPages === 0 || projects.number + 1 >= projects.totalPages,
      }),
      error: () => this.state.update(state => ({
        ...state, loading: false,
        error: '案件一覧または画面レイアウトを取得できませんでした。',
      })),
    });
  }

  previousPage(): void {
    if (!this.state().first) this.load(this.state().page - 1);
  }

  nextPage(): void {
    if (!this.state().last) this.load(this.state().page + 1);
  }

  openProjectAt(rowIndex: number): void {
    const project = this.state().projects[rowIndex];
    if (project) void this.router.navigate(['/projects', project.projectId]);
  }
}
