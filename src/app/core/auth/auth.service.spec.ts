import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpParams, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { safeReturnUrl } from './auth.models';
import { adminGuard } from './auth.guards';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';

describe('Session authentication', () => {
  let auth: AuthService; let http: HttpTestingController; let client: HttpClient; let router: Router;
  const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService); http = TestBed.inject(HttpTestingController); client = TestBed.inject(HttpClient); router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });
  afterEach(() => http.verify());
  function session(admin = false) {
    http.expectOne('/api/auth/me').flush({ userId: 1, userCode: 'DEMO_ADMIN', displayName: 'テスト' });
    http.expectOne('/api/auth/permissions').flush(admin ? [{ resource: 'role_assignment', action: 'manage', scopeType: 'SYSTEM', companyId: null, departmentId: null }] : []);
  }
  it('restores user and checks explicit grants rather than administrator username', async () => {
    const result = auth.restore(); session(false); expect(await result).toBe(true);
    expect(auth.user()?.userCode).toBe('DEMO_ADMIN'); expect(auth.hasSystem('role_assignment')).toBe(false);
  });
  it('handles expired sessions without keeping the previous user', async () => {
    const result = auth.restore();
    http.expectOne('/api/auth/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/permissions');
    expect(await result).toBe(false); expect(auth.user()).toBeNull();
  });
  it('uses form login with CSRF and obtains a new token for the next change', async () => {
    const result = auth.login('DEMO_ADMIN', 'test-password');
    http.expectOne('/api/auth/csrf').flush({ headerName: 'X-CSRF-TOKEN', token: 'before-login' }); await tick();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.body instanceof HttpParams).toBe(true);
    expect(request.request.body.get('username')).toBe('DEMO_ADMIN');
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('before-login');
    expect(request.request.withCredentials).toBe(true); request.flush({ authenticated: true }); await tick();
    session(true); await result;
    const change = firstValueFrom(client.post('/api/admin/access/change', {}));
    http.expectOne('/api/auth/csrf').flush({ headerName: 'X-CSRF-TOKEN', token: 'after-login' }); await tick();
    const mutation = http.expectOne('/api/admin/access/change');
    expect(mutation.request.headers.get('X-CSRF-TOKEN')).toBe('after-login'); mutation.flush({}); await change;
  });
  it('does not retry denied mutations and refreshes CSRF on the next attempt', async () => {
    const result = firstValueFrom(client.post('/api/admin/access/change', {})).catch(error => error.status);
    http.expectOne('/api/auth/csrf').flush({ headerName: 'X-CSRF-TOKEN', token: 'one' }); await tick();
    http.expectOne('/api/admin/access/change').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(await result).toBe(403); http.expectNone('/api/admin/access/change');
    const retry = firstValueFrom(client.post('/api/admin/access/change', {}));
    http.expectOne('/api/auth/csrf').flush({ headerName: 'X-CSRF-TOKEN', token: 'two' }); await tick();
    http.expectOne('/api/admin/access/change').flush({}); await retry;
  });
  it('does not forward credentials or tokens to external services', async () => {
    const result = firstValueFrom(client.post('https://example.invalid/api/change', {}));
    const request = http.expectOne('https://example.invalid/api/change');
    expect(request.request.withCredentials).toBe(false); expect(request.request.headers.has('X-CSRF-TOKEN')).toBe(false);
    request.flush({}); await result; http.expectNone('/api/auth/csrf');
  });
  it('redirects business requests to login when the session expires', async () => {
    const restored = auth.restore(); session(true); await restored;
    const result = firstValueFrom(client.get('/api/admin/access/options')).catch(error => error.status);
    http.expectOne('/api/admin/access/options').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(await result).toBe(401); expect(auth.user()).toBeNull(); expect(router.navigate).toHaveBeenCalled();
  });
  it('prevents direct navigation to administrator pages without a system grant', async () => {
    const result = TestBed.runInInjectionContext(() => adminGuard({} as ActivatedRouteSnapshot, { url: '/admin/permissions' } as RouterStateSnapshot)) as Promise<boolean | UrlTree>;
    session(false); const redirect = await result;
    expect(redirect instanceof UrlTree).toBe(true); expect(String(redirect)).toContain('/home');
  });
  it('allows administrators based on the actual permission', async () => {
    const result = TestBed.runInInjectionContext(() => adminGuard({} as ActivatedRouteSnapshot, { url: '/admin/permissions' } as RouterStateSnapshot));
    session(true); expect(await result).toBe(true);
  });
  it('rejects external and login return destinations', () => {
    for (const value of ['https://example.invalid', '//example.invalid', '/\\example.invalid', '/login?returnUrl=/home']) expect(safeReturnUrl(value)).toBe('/home');
    expect(safeReturnUrl('/admin/permissions')).toBe('/admin/permissions');
  });
});
