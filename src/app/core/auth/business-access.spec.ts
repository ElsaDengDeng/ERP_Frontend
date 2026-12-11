import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { App } from '../../app';
import { routes } from '../../app.routes';
import { AuthService } from './auth.service';
import { businessGuard } from './auth.guards';
import { ACCOUNTING_MENU } from '../../features/accounting/accounting-menu';
import { AccountingMenuPage } from '../../features/accounting/pages/accounting-menu/accounting-menu.page';

describe('Business menu permissions', () => {
  const allowed = signal<string[]>([]);
  beforeEach(() => {
    allowed.set([]);
    TestBed.configureTestingModule({ imports: [App, AccountingMenuPage], providers: [provideRouter([]), {
      provide: AuthService, useValue: {
        user: () => ({ userId: 1, userCode: 'DEMO_ADMIN', displayName: '業務管理者' }), authenticated: () => true,
        has: (resource: string, action: string) => action === 'read' && allowed().includes(resource),
        hasSystem: () => false, restore: () => Promise.resolve(true),
      },
    }] });
  });
  it('shows all production and accounting menus for the explicit business role', async () => {
    allowed.set(['production_dashboard','project','sample_request','purchase_order','processing_instruction','production_report','delivery_schedule','accounting_dashboard',...ACCOUNTING_MENU.map(g => g.resource)]);
    const fixture = TestBed.createComponent(App); await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    for (const title of ['ダッシュボード','案件','見積依頼','製品発注書','加工指示','生産報告','納品予定','会計管理']) expect(text).toContain(title);
    for (const group of ACCOUNTING_MENU) for (const item of group.items) expect(text).toContain(item.label);
  });
  it('keeps general user menus restricted despite an administrator-like username', async () => {
    allowed.set(['purchase_order']);
    const fixture = TestBed.createComponent(App); await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('製品発注書'); expect(text).not.toContain('会計管理'); expect(text).not.toContain('仕訳管理'); expect(text).not.toContain('ユーザー権限の割当');
  });
  it('assigns a unique URL to every accounting menu item', () => {
    const paths = ACCOUNTING_MENU.flatMap(g => g.items.map(i => `accounting/${g.id}/${i.path}`));
    expect(new Set(paths).size).toBe(paths.length);
    const configured = routes.find(r => r.path === '')!.children!.map(r => r.path);
    for (const path of paths) expect(configured).toContain(path);
    expect(configured).toContain('production-reports'); expect(configured).toContain('delivery-schedules');
  });
  it('does not advertise accounting groups outside the assigned permissions', async () => {
    allowed.set(['receivable']);
    const fixture = TestBed.createComponent(AccountingMenuPage); await fixture.whenStable();
    expect(fixture.componentInstance.groups().map(g => g.resource)).toEqual(['receivable']);
  });
  it('guards direct accounting URLs with the matching business resource', async () => {
    const route = { data: { resource: 'fixed_asset' } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/accounting/assets/list' } as RouterStateSnapshot;
    const denied = await TestBed.runInInjectionContext(() => businessGuard(route, state));
    expect(denied instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(denied as UrlTree)).toContain('/home');
    allowed.set(['fixed_asset']);
    expect(await TestBed.runInInjectionContext(() => businessGuard(route, state))).toBe(true);
  });
});
