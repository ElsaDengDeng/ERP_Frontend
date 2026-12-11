import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LayoutRendererComponent } from '../../../../metadata/renderer/layout-renderer/layout-renderer.component';
import { ProjectDetailFacade } from '../../application/project-detail.facade';

import { ProjectSampleRequestEntryComponent } from '../../components/project-sample-request-entry.component';

@Component({
  selector: 'erp-project-detail',
  imports: [RouterLink, LayoutRendererComponent, ProjectSampleRequestEntryComponent],
  providers: [ProjectDetailFacade],
  templateUrl: './project-detail.page.html',
  styleUrl: './project-detail.page.scss',
})
export class ProjectDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly facade = inject(ProjectDetailFacade);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const projectId = Number(params.get('projectId'));
      if (Number.isSafeInteger(projectId) && projectId > 0) this.facade.load(projectId);
    });
  }
}


