import { Routes } from '@angular/router';

export const SAMPLE_REQUEST_ROUTES: Routes = [
  {
    path: 'sample-requests',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/sample-request-list/sample-request-list.page')
        .then(module => module.SampleRequestListPage),
  },
  {
    path: 'sample-requests/:sampleRequestId',
    loadComponent: () =>
      import('./pages/sample-request-detail/sample-request-detail.page')
        .then(module => module.SampleRequestDetailPage),
  },
];

