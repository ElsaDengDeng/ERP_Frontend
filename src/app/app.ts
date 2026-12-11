import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { ACCOUNTING_MENU } from './features/accounting/accounting-menu';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly auth = inject(AuthService);
  readonly logoutBusy = signal(false);
  readonly logoutError = signal('');
  readonly productionNavigation = [
    { path: '/dashboard', resource: 'production_dashboard', label: 'ダッシュボード' },
    { path: '/projects', resource: 'project', label: '案件' },
    { path: '/estimation-request', resource: 'sample_request', label: '見積依頼' },
    { path: '/orders', resource: 'purchase_order', label: '製品発注書' },
    { path: '/processing-instructions', resource: 'processing_instruction', label: '加工指示' },
    { path: '/production-reports', resource: 'production_report', label: '生産報告' },
    { path: '/delivery-schedules', resource: 'delivery_schedule', label: '納品予定' },
  ];
  async logout(): Promise<void> {
    if (this.logoutBusy()) return;
    this.logoutBusy.set(true); this.logoutError.set('');
    try { await this.auth.logout(); this.closeNavigation(); await this.router.navigate(['/login']); }
    catch { this.logoutError.set('ログアウトできませんでした。もう一度お試しください。'); }
    finally { this.logoutBusy.set(false); }
  }
  readonly router = inject(Router);
  readonly accountingMenu = ACCOUNTING_MENU;
  hasAccounting(): boolean {
    return this.auth.has('accounting_dashboard', 'read') || this.accountingMenu.some(group => this.auth.has(group.resource, 'read'));
  }

  readonly navigationOpen = signal(false);

  toggleNavigation(): void {
    this.navigationOpen.update((open) => !open);
  }

  closeNavigation(): void {
    this.navigationOpen.set(false);
  }
}


