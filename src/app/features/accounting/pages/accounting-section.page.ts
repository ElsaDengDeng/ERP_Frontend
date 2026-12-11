import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-accounting-section',
  imports: [RouterLink],
  template: `
    <nav class="breadcrumb" aria-label="パンくずリスト">
      <a routerLink="/accounting">会計管理</a><span aria-hidden="true">/</span>
      <span>{{ page()['group'] }}</span><span aria-hidden="true">/</span>
      <span aria-current="page">{{ page()['title'] }}</span>
    </nav>
    <header><p class="eyebrow">ACCOUNTING</p><h1>{{ page()['title'] }}</h1></header>
    <section class="empty-panel" aria-labelledby="preparing-heading">
      <span class="badge">準備中</span>
      <h2 id="preparing-heading">{{ page()['title'] }}</h2>
      <p>この機能は現在準備中です。会計メニューから各業務画面へ移動できます。</p>
      <a routerLink="/accounting">会計ダッシュボードへ戻る →</a>
    </section>
  `,
  styles: `
    :host { display: block; color: #1d2923; }
    .breadcrumb { display: flex; flex-wrap: wrap; gap: 8px; font-size: .75rem; color: #64736a; margin-bottom: 24px; }
    a { color: #315840; text-underline-offset: 4px; }
    a:focus-visible { outline: 3px solid #5e8a70; outline-offset: 4px; }
    .eyebrow { color: #95743b; font-size: .68rem; font-weight: 800; letter-spacing: .14em; margin: 0 0 7px; }
    h1 { font-size: clamp(1.75rem, 3vw, 2.5rem); margin: 0 0 24px; }
    .empty-panel { background: white; border: 1px solid #dfe5e1; border-radius: 13px; padding: clamp(24px, 5vw, 56px); }
    .badge { display: inline-block; background: #edf2ef; color: #365741; padding: 5px 12px; border-radius: 6px; font-size: .75rem; }
    h2 { font-size: 1.2rem; margin-top: 20px; }
    .empty-panel p { color: #64736a; font-size: .85rem; line-height: 1.8; margin-bottom: 24px; }
  `,
})
export class AccountingSectionPage {
  private readonly route = inject(ActivatedRoute);
  readonly page = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
}
