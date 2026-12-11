import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SCOPE_LABELS } from '../../core/auth/auth.models';

@Component({
  selector: 'app-home-page', imports: [RouterLink], styleUrl: './security-pages.scss',
  template: `
    <section class="security-page">
      <span class="eyebrow">WORKSPACE</span><h1>{{ auth.user()?.displayName }} さんのワークスペース</h1>
      <p class="muted">現在の権限に応じて、利用できる業務を表示しています。</p>
      @if (forbidden) { <p class="error" role="alert">この画面を利用する権限がありません。</p> }
      <div class="workspace-cards">
        @if (auth.has('production_dashboard', 'read')) {
          <a class="workspace-card" routerLink="/dashboard"><span class="eyebrow">PRODUCTION</span><h2>生産管理</h2><p>案件・見積・発注・加工指示を確認します。</p><strong>ダッシュボードを開く →</strong></a>
        }
        @if (auth.has('accounting_dashboard', 'read')) {
          <a class="workspace-card" routerLink="/accounting"><span class="eyebrow">ACCOUNTING</span><h2>会計管理</h2><p>仕訳・売掛・買掛・固定資産・帳票・設定の各メニューを開きます。</p><strong>会計管理を開く →</strong></a>
        }
        @if (auth.hasSystem('role_assignment')) {
          <a class="workspace-card" routerLink="/admin/permissions"><span class="eyebrow">ADMINISTRATION</span>
            <h2>ユーザー権限の割当</h2><p>ユーザーごとにロール・データ範囲・有効期間を管理します。</p><strong>管理画面を開く →</strong></a>
        }
        @if (auth.has('purchase_order', 'read')) {
          <a class="workspace-card" routerLink="/orders"><span class="eyebrow">PURCHASING</span>
            <h2>製品発注書</h2><p>担当する会社・部門の発注を参照します。</p><strong>発注一覧を開く →</strong></a>
        }
      </div>
      @if (!auth.hasSystem('role_assignment') && !auth.has('purchase_order', 'read') && !auth.has('production_dashboard', 'read') && !auth.has('accounting_dashboard', 'read')) {
        <div class="panel"><h2>利用できる業務がありません</h2><p>業務を利用するには、管理者にロールの割当をご依頼ください。</p></div>
      }
      <div class="panel"><h2>現在のアクセス範囲</h2>
        @for (scope of scopeTypes(); track scope) { <span class="badge">{{ labels[scope] || scope }}</span> }
        @if (auth.grants().length === 0) { <p class="muted">有効な権限が割り当てられていません。</p> }
      </div>
    </section>`,
})
export class HomePage {
  readonly auth = inject(AuthService); readonly labels = SCOPE_LABELS;
  readonly forbidden = inject(ActivatedRoute).snapshot.queryParamMap.get('forbidden') === '1';
  scopeTypes(): string[] { return [...new Set(this.auth.grants().map(g => g.scopeType))]; }
}
