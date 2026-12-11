import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { businessGuard } from './core/auth/auth.guards';

describe('Application route configuration', () => {
  it('accepts the complete route configuration at runtime', () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    expect(() => TestBed.inject(Router).resetConfig(routes)).not.toThrow();
  });

  it('redirects journal entry URLs to a guarded list and keeps create/detail guarded', () => {
    const children = routes.find(route => route.path === '')!.children!;
    for (const path of ['accounting/journals', 'accounting/journals/approval']) {
      const redirect = children.find(route => route.path === path)!;
      expect(redirect.redirectTo).toBe('accounting/journals/list');
      expect(redirect.canActivate).toBeUndefined();
    }
    for (const [path, action] of [
      ['accounting/journals/list', 'read'],
      ['accounting/journals/new', 'create'],
      ['accounting/journals/:journalId', 'read'],
    ]) {
      const page = children.find(route => route.path === path)!;
      expect(page.canActivate).toContain(businessGuard);
      expect(page.data?.['resource']).toBe('journal');
      expect(page.data?.['action']).toBe(action);
    }
  });
});
