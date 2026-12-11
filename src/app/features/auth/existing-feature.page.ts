import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
@Component({
  selector: 'app-existing-feature-page', imports: [RouterLink],
  template: `<section><a routerLink="/home">ホームへ戻る</a><h1>{{ title }}</h1><p>このメニューの業務画面は現在準備中です。</p><p>利用できる既存の業務画面は、左側のメニューから開けます。</p></section>`,
  styles: `section { background: white; border: 1px solid #dce5df; border-radius: 14px; padding: 32px; } h1 { font-size: 1.7rem; } p { color: #64736a; line-height: 1.8; } a { color: #225e40; }`,
})
export class ExistingFeaturePage { readonly title = inject(ActivatedRoute).snapshot.data['title'] as string; }
