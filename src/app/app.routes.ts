import { authGuard, adminGuard, businessGuard } from './core/auth/auth.guards';
import { Routes } from '@angular/router';
import { ACCOUNTING_MENU } from './features/accounting/accounting-menu';
import { JOURNAL_ROUTES } from './features/accounting/journals/journal.routes';

const businessRoutes: Routes = [
  ...JOURNAL_ROUTES.map(route => ({ ...route, data: { resource: 'journal', action: route.path?.endsWith('/new') ? 'create' : 'read' } })),
  ...ACCOUNTING_MENU.filter(group => group.id !== 'journals').flatMap(group => group.items.map(item => ({
    path: `accounting/${group.id}/${item.path}`,
    data: { group: group.title, title: item.label, resource: group.resource },
    loadComponent: () => import('./features/accounting/pages/accounting-section.page')
      .then(module => module.AccountingSectionPage),
  }))),
  {
    path: 'accounting',
    loadComponent: () =>
      import('./features/accounting/pages/accounting-menu/accounting-menu.page')
        .then(module => module.AccountingMenuPage),
  },
  {
    path: 'purchase-orders/new/:sampleRequestId',
    loadComponent: () =>
      import('./features/purchase-orders/pages/purchase-order-create/purchase-order-create.page')
        .then(module => module.PurchaseOrderCreatePage),
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./features/purchase-orders/pages/purchase-order-list/purchase-order-list.page').then(
        (module) => module.PurchaseOrderListPage,
      ),
  },
  {
    path: 'orders-detail/:purchaseOrderId',
    loadComponent: () =>
      import('./features/purchase-orders/pages/purchase-order-detail/purchase-order-detail.page').then(
        (module) => module.PurchaseOrderDetailPage,
      ),
  },
  {
    path: 'processing-instructions/new/:purchaseOrderId',
    loadComponent: () =>
      import('./features/processing-instructions/pages/processing-instruction-create/processing-instruction-create.page').then(
        (module) => module.ProcessingInstructionCreatePage,
      ),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/production-dashboard/pages/production-dashboard/production-dashboard.page').then(
        (module) => module.ProductionDashboardPage,
      ),
  },
  {
    path: 'projects',
    loadComponent: () =>
      import('./features/projects/pages/project-list/project-list.page').then(
        (module) => module.ProjectListPage,
      ),
  },
  {
    path: 'projects/:projectId',
    loadComponent: () =>
      import('./features/projects/pages/project-detail/project-detail.page').then(
        (module) => module.ProjectDetailPage,
      ),
  },
  {
    path: 'estimation-request',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/sample-requests/pages/sample-request-list/sample-request-list.page')
        .then(module => module.SampleRequestListPage),
  },
  {
    path: 'estimation-request/:sampleRequestId',
    loadComponent: () =>
      import('./features/sample-requests/pages/sample-request-detail/sample-request-detail.page')
        .then(module => module.SampleRequestDetailPage),
  },
  {
    path: 'projects/:projectId/sample-requests/new',
    loadComponent: () =>
      import('./features/sample-requests/pages/sample-request-create/sample-request-create.page')
        .then(module => module.SampleRequestCreatePage),
  },
  {
    path: 'sample-requests',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/sample-requests/pages/sample-request-list/sample-request-list.page')
        .then(module => module.SampleRequestListPage),
  },
  {
    path: 'sample-requests/:sampleRequestId',
    loadComponent: () =>
      import('./features/sample-requests/pages/sample-request-detail/sample-request-detail.page')
        .then(module => module.SampleRequestDetailPage),
  },
  {
    path: 'processing-instructions',
    loadComponent: () =>
      import('./features/processing-instructions/pages/processing-instruction-list/processing-instruction-list.page').then(
        (module) => module.ProcessingInstructionListPage,
      ),
  },
  {
    path: 'processing-instructions/:processingInstructionId',
    loadComponent: () =>
      import('./features/processing-instructions/pages/processing-instruction-detail/processing-instruction-detail.page').then(
        (module) => module.ProcessingInstructionDetailPage,
      ),
  },


];



function businessPermission(path: string): { resource: string; action: string } {
  if (path.startsWith('accounting')) return { resource: 'accounting_dashboard', action: 'read' };
  if (path === 'projects/:projectId/sample-requests/new') return { resource: 'sample_request', action: 'create' };
  if (path.startsWith('projects')) return { resource: 'project', action: 'read' };
  if (path.startsWith('sample-requests') || path.startsWith('estimation-request')) return { resource: 'sample_request', action: 'read' };
  if (path.startsWith('purchase-orders/new')) return { resource: 'purchase_order', action: 'create' };
  if (path.startsWith('orders')) return { resource: 'purchase_order', action: 'read' };
  if (path.startsWith('processing-instructions/new')) return { resource: 'processing_instruction', action: 'create' };
  if (path.startsWith('processing-instructions')) return { resource: 'processing_instruction', action: 'read' };
  return { resource: 'production_dashboard', action: 'read' };
}

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.page').then(m => m.LoginPage) },
  {
    path: '', canActivate: [authGuard], canActivateChild: [authGuard], children: [
      { path: 'home', loadComponent: () => import('./features/auth/home.page').then(m => m.HomePage) },
      { path: 'admin/permissions', canActivate: [adminGuard], loadComponent: () => import('./features/admin/role-assignments.page').then(m => m.RoleAssignmentsPage) },
      { path: 'delivery-schedules', canActivate: [businessGuard], data: { resource: 'delivery_schedule', title: '納品予定' }, loadComponent: () => import('./features/auth/existing-feature.page').then(m => m.ExistingFeaturePage) },
      { path: 'delivery-schedules/:id', canActivate: [businessGuard], data: { resource: 'delivery_schedule', action: 'create', title: '納品予定登録' }, loadComponent: () => import('./features/auth/existing-feature.page').then(m => m.ExistingFeaturePage) },
      { path: 'production-reports', canActivate: [businessGuard], data: { resource: 'production_report', title: '生産報告' }, loadComponent: () => import('./features/auth/existing-feature.page').then(m => m.ExistingFeaturePage) },
      ...businessRoutes.map(route => route.redirectTo !== undefined ? route : ({
        ...route, canActivate: [businessGuard],
        data: { ...businessPermission(route.path || ''), ...route.data },
      })),
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: '**', redirectTo: 'home' },
    ],
  },
];
