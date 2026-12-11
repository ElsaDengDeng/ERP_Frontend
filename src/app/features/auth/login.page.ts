import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';
import { safeReturnUrl } from '../../core/auth/auth.models';

@Component({
  selector: 'app-login-page', imports: [FormsModule], styleUrl: './security-pages.scss',
  template: `
    <div class="login-layout">
      <section class="login-intro" aria-label="Apparel Operations">
        <span class="eyebrow">APPAREL OPERATIONS</span>
        <h1>毎日の業務を、<br>ひとつの場所から。</h1>
        <p>生産・受発注管理を支えるERPワークスペース。</p>
        <div class="intro-line"></div><small>業務に必要な情報へ、安全にアクセス。</small>
      </section>
      <section class="login-card" aria-labelledby="login-title">
        <span class="brand-mark">AO</span><h2 id="login-title">ログイン</h2>
        <p class="muted">管理者から案内されたアカウントでログインしてください。</p>
        @if (expired) { <p class="notice" role="status">セッションの有効期限が切れました。再度ログインしてください。</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <form (ngSubmit)="submit()">
          <label for="username">ユーザーコード</label>
          <input id="username" name="username" [(ngModel)]="username" autocomplete="username" required maxlength="50" [disabled]="busy() || initializing()">
          <label for="password">パスワード</label>
          <input id="password" name="password" [(ngModel)]="password" type="password" autocomplete="current-password" required [disabled]="busy() || initializing()">
          <button class="primary full" type="submit" [disabled]="busy() || initializing() || !username || !password">
            {{ initializing() ? 'ログイン状態を確認中…' : busy() ? 'ログイン中…' : 'ログイン' }}
          </button>
        </form>
      </section>
    </div>`,
})
export class LoginPage implements OnInit {
  private readonly auth = inject(AuthService); private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  username = ''; password = '';
  readonly busy = signal(false); readonly initializing = signal(true); readonly error = signal('');
  readonly expired = this.route.snapshot.queryParamMap.get('expired') === '1';
  async ngOnInit(): Promise<void> {
    try { if (await this.auth.restore()) await this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))); }
    catch { this.error.set('サーバーに接続できません。接続状況を確認してください。'); }
    finally { this.initializing.set(false); }
  }
  async submit(): Promise<void> {
    if (this.busy() || this.initializing() || !this.username || !this.password) return;
    this.busy.set(true); this.error.set('');
    try {
      await this.auth.login(this.username.trim(), this.password);
      await this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl')));
    } catch (error) {
      this.error.set(error instanceof HttpErrorResponse && error.status === 401
        ? 'ユーザーコードまたはパスワードを確認してください。'
        : error instanceof HttpErrorResponse && error.status === 403
          ? 'ログインの確認情報を更新できませんでした。もう一度お試しください。'
          : 'ログインできませんでした。接続状況を確認して再度お試しください。');
    } finally { this.password = ''; this.busy.set(false); }
  }
}
