import { Routes } from '@angular/router';

export const SAMPLE_REQUEST_CREATE_ROUTES: Routes = [
  {
    path: 'projects/:projectId/sample-requests/new',
    loadComponent: () =>
      import('./pages/sample-request-create/sample-request-create.page')
        .then(module => module.SampleRequestCreatePage),
  },
];

