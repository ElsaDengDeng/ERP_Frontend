import { Component, signal, computed, inject } from '@angular/core';
import { AuthService } from '../../../../core/auth/auth.service';
import { RouterLink } from '@angular/router';
import { ACCOUNTING_MENU } from '../../accounting-menu';

@Component({
  selector: 'app-accounting-menu',
  imports: [RouterLink],
  templateUrl: './accounting-menu.page.html',
  styleUrl: './accounting-menu.page.scss',
})
export class AccountingMenuPage {
  private readonly auth = inject(AuthService);
  readonly period = signal(this.currentMonth());
  readonly summaries = [
    { label: '売掛残高', caption: '対象月末時点の未回収額' },
    { label: '買掛残高', caption: '対象月末時点の未払額' },
    { label: '今月の入金', caption: '対象月内の入金合計' },
    { label: '今月の支払', caption: '対象月内の支払合計' },
  ];
  readonly tasks = ['承認待ちの仕訳', '転記待ちの仕訳', '入金期限を過ぎた売掛', '今後7日以内の支払予定', '未消込の入金'];
  readonly groups = computed(() => ACCOUNTING_MENU.filter(group => this.auth.has(group.resource, 'read')).map((group, index) => ({
    ...group,
    number: String(index + 1).padStart(2, '0'),
    description: [
      '日々の取引を記録し、承認・転記を管理します。',
      '請求から入金・消込まで、回収状況を確認します。',
      '仕入先への債務と支払予定を管理します。',
      '資産の取得から減価償却・残高までを確認します。',
      '転記済みの取引から、残高と経営状況を確認します。',
      '会計処理に必要なマスタと会計期間を管理します。',
    ][index],
  })));
  changePeriod(value: string): void {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) this.period.set(value);
  }

  private currentMonth(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  }
}

