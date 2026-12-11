import { Routes } from '@angular/router';
import { JournalCreatePage } from './pages/journal-create/journal-create.page';
import { JournalDetailPage } from './pages/journal-detail/journal-detail.page';

export const JOURNAL_ROUTES: Routes = [
  { path: 'accounting/journals', pathMatch: 'full', redirectTo: 'accounting/journals/list' },
  { path: 'accounting/journals/list', loadComponent: () => import('./pages/journal-list/journal-list.page').then(m => m.JournalListPage) },
  {
    path: 'accounting/journals/new', loadComponent: () => import('./pages/journal-create/journal-create.page').then(m => m.JournalCreatePage),
    canDeactivate: [(component: JournalCreatePage) => component.canLeave()]
  },
  { path: 'accounting/journals/approval', pathMatch: 'full', redirectTo: 'accounting/journals/list' },
  {
    path: 'accounting/journals/:journalId', loadComponent: () => import('./pages/journal-detail/journal-detail.page').then(m => m.JournalDetailPage),
    canDeactivate: [(component: JournalDetailPage) => component.canLeave()]
  },
];
