import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import { CsrfResponse, CurrentUser, PermissionGrant } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly current = signal<CurrentUser | null>(null);
  private readonly permissions = signal<PermissionGrant[]>([]);
  readonly user = this.current.asReadonly();
  readonly grants = this.permissions.asReadonly();
  readonly authenticated = computed(() => this.current() !== null);
  private loading: Promise<boolean> | null = null;
  private csrfRequest: Promise<CsrfResponse> | null = null;

  has(resource: string, action: string): boolean {
    return this.grants().some(g => g.resource === resource && g.action === action && g.scopeType !== 'SYSTEM');
  }
  hasSystem(resource: string, action = 'manage'): boolean {
    return this.grants().some(g => g.resource === resource && g.action === action && g.scopeType === 'SYSTEM');
  }
  restore(): Promise<boolean> {
    if (this.loading) return this.loading;
    this.loading = firstValueFrom(forkJoin({
      user: this.http.get<CurrentUser>('/api/auth/me'),
      grants: this.http.get<PermissionGrant[]>('/api/auth/permissions'),
    })).then(({ user, grants }) => {
      this.current.set(user); this.permissions.set(grants); return true;
    }).catch((error: unknown) => {
      this.clear();
      if (error instanceof HttpErrorResponse && error.status === 401) return false;
      throw error;
    }).finally(() => { this.loading = null; });
    return this.loading;
  }
  async login(username: string, password: string): Promise<void> {
    this.clearCsrf();
    await firstValueFrom(this.http.post('/api/auth/login', new HttpParams().set('username', username).set('password', password)));
    this.clearCsrf();
    if (!await this.restore()) throw new Error('ログイン状態を確認できませんでした。');
  }
  async logout(): Promise<void> {
    try { await firstValueFrom(this.http.post('/api/auth/logout', null)); }
    catch (error) { if (!(error instanceof HttpErrorResponse) || error.status !== 401) throw error; }
    this.clear();
  }
  csrf(): Promise<CsrfResponse> {
    this.csrfRequest ??= firstValueFrom(this.http.get<CsrfResponse>('/api/auth/csrf')).catch(error => {
      this.csrfRequest = null; throw error;
    });
    return this.csrfRequest;
  }
  clearCsrf(): void { this.csrfRequest = null; }
  clear(): void { this.current.set(null); this.permissions.set([]); this.clearCsrf(); }
}
