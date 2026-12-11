import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { SCOPE_LABELS } from '../../core/auth/auth.models';
import { AccessApiService, AccessOptions, ManagedUser, RoleAssignment } from './access-api.service';

@Component({
  selector: 'app-role-assignments-page', imports: [FormsModule, DatePipe], styleUrl: '../auth/security-pages.scss',
  template: `
    <section class="security-page">
      <span class="eyebrow">ADMINISTRATION</span><h1>ユーザー権限の割当</h1>
      <p class="muted">ユーザーにロールとデータ範囲を割り当て、利用できる業務を設定します。</p>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (message()) { <p class="success" role="status">{{ message() }}</p> }
      <div class="access-grid">
        <aside class="panel user-picker" aria-label="ユーザーを選択">
          <h2>ユーザー</h2>
          <form class="search-row" (ngSubmit)="searchUsers()">
            <label class="sr-only" for="user-search">ユーザー名・コードを検索</label>
            <input id="user-search" name="query" [(ngModel)]="query" placeholder="名前・ユーザーコード" maxlength="100" [disabled]="saving()">
            <button type="submit" [disabled]="searching() || saving()">検索</button>
          </form>
          @if (searching()) { <p class="muted" role="status">ユーザーを読込中…</p> }
          <div class="user-list">
            @for (user of users(); track user.id) {
              <button type="button" class="user-choice" [class.selected]="selected()?.id === user.id" [attr.aria-pressed]="selected()?.id === user.id" [disabled]="saving()" (click)="selectUser(user)">
                <strong>{{ user.name }}</strong><small>{{ user.code }}{{ !user.active ? ' ・停止中' : '' }}{{ user.id === auth.user()?.userId ? ' ・自分' : '' }}</small>
              </button>
            } @empty { <p class="muted">該当するユーザーがいません。</p> }
          </div>
          <p class="muted small">最大100件。見つからない場合は検索語を指定してください。</p>
        </aside>
        <div>
          @if (selected(); as user) {
            <section class="panel" aria-labelledby="assignment-title">
              <h2 id="assignment-title">{{ user.name }} さんへの割当</h2><p class="muted">{{ user.code }}</p>
              @if (isSelf()) { <p class="notice">自分自身の権限は変更できません。別の管理者に依頼してください。</p> }
              @if (!user.active) { <p class="notice">停止中のユーザーには新しい権限を割り当てられません。</p> }
              <form (ngSubmit)="save()">
                <fieldset [disabled]="isSelf() || !user.active || saving() || loading()">
                  <div class="form-grid">
                    <div><label for="role">ロール</label><select id="role" name="role" [(ngModel)]="roleId" (ngModelChange)="scopeId = null" required>
                      <option [ngValue]="null">ロールを選択</option>
                      @for (role of options().roles; track role.id) { <option [ngValue]="role.id">{{ role.name }}</option> }
                    </select></div>
                    <div><label for="scope">データ範囲</label><select id="scope" name="scope" [(ngModel)]="scopeId" required>
                      <option [ngValue]="null">データ範囲を選択</option>
                      @for (scope of availableScopes(); track scope.id) { <option [ngValue]="scope.id">{{ scope.name }}（{{ labels[scope.type] }}）</option> }
                    </select></div>
                    <div><label for="from">有効開始</label><input id="from" name="from" type="datetime-local" [(ngModel)]="validFrom" required></div>
                    <div><label for="to">有効終了（任意）</label><input id="to" name="to" type="datetime-local" [(ngModel)]="validTo"></div>
                  </div>
                  @if (selectedRole(); as role) { <div class="permission-preview"><strong>このロールに含まれる操作</strong><p>{{ permissionNames(role.permissions) || '有効な操作権限がありません' }}</p></div> }
                  @if (selectedScope(); as scope) { <p class="notice">対象：{{ scope.companyName || (scope.type === 'ALL_COMPANIES' ? '全会社' : 'システム全体') }}{{ scope.departmentName ? ' ／ ' + scope.departmentName : '' }} ／ {{ labels[scope.type] }}</p> }
                  <p class="muted small">日時はこの端末のタイムゾーンです。終了未指定は無期限、終了時刻以降は利用できません。</p>
                  <button class="primary" type="submit" [disabled]="!roleId || !scopeId || !validFrom || saving()">{{ saving() ? '保存中…' : '権限を割り当てる' }}</button>
                </fieldset>
              </form>
            </section>
            <section class="panel" aria-labelledby="current-title">
              <div class="panel-title"><h2 id="current-title">登録済みの割当</h2><button type="button" (click)="selectUser(user)" [disabled]="loading() || saving()">再読込</button></div>
              @if (loading()) { <p role="status">割当を読込中…</p> }
              <div class="table-scroll"><table>
                <thead><tr><th>ロール／データ範囲</th><th>有効期間</th><th>状態</th><th>操作</th></tr></thead>
                <tbody>@for (item of assignments(); track item.id) {
                  <tr><td><strong>{{ item.roleName }}</strong><small>{{ item.scopeName }} ・ {{ labels[item.scopeType] }}</small></td>
                    <td>{{ item.validFrom | date:'yyyy/MM/dd HH:mm' }}<small>〜 {{ item.validTo ? (item.validTo | date:'yyyy/MM/dd HH:mm') : '無期限' }}</small></td>
                    <td><span class="badge" [class.inactive]="!item.active">{{ status(item) }}</span></td>
                    <td>@if (item.active && !isSelf()) {
                      @if (pendingId() === item.id) {
                        <div role="alert"><span>この割当を取り消しますか？</span><div class="row-actions">
                          <button type="button" class="danger" (click)="revoke(item)" [disabled]="saving()">取消を確定</button>
                          <button type="button" (click)="pendingId.set(null)" [disabled]="saving()">戻る</button>
                        </div></div>
                      } @else { <button type="button" (click)="pendingId.set(item.id)" [disabled]="saving() || loading()">取消</button> }
                    }</td></tr>
                } @empty { <tr><td colspan="4" class="muted">{{ loading() ? '読込中…' : 'ロールはまだ割り当てられていません。' }}</td></tr> }</tbody>
              </table></div>
              <p class="muted small">ロール・範囲が無効な場合、有効期間内でも利用できません。取消済みの割当は履歴として残ります。</p>
            </section>
          } @else { <section class="panel"><p class="muted">左側の一覧からユーザーを選択してください。</p></section> }
        </div>
      </div>
    </section>`,
})
export class RoleAssignmentsPage implements OnInit {
  private readonly api = inject(AccessApiService); readonly auth = inject(AuthService);
  readonly labels = SCOPE_LABELS;
  readonly users = signal<ManagedUser[]>([]); readonly selected = signal<ManagedUser | null>(null);
  readonly options = signal<AccessOptions>({ roles: [], scopes: [] }); readonly assignments = signal<RoleAssignment[]>([]);
  readonly error = signal(''); readonly message = signal(''); readonly loading = signal(false);
  readonly saving = signal(false); readonly searching = signal(false); readonly pendingId = signal<number | null>(null);
  readonly isSelf = computed(() => this.selected()?.id === this.auth.user()?.userId);
  query = ''; roleId: number | null = null; scopeId: number | null = null;
  validFrom = this.localNow(); validTo = '';
  private selectionRequest = 0; private searchRequest = 0;
  async ngOnInit(): Promise<void> {
    this.searching.set(true);
    try {
      const result = await firstValueFrom(forkJoin({ users: this.api.users(), options: this.api.options() }));
      this.options.set(result.options); this.users.set(result.users);
      const first = result.users.find(u => u.id !== this.auth.user()?.userId) || result.users[0];
      if (first) await this.selectUser(first);
    } catch (error) { this.showError(error); } finally { this.searching.set(false); }
  }
  async searchUsers(): Promise<void> {
    const request = ++this.searchRequest; this.searching.set(true); this.error.set('');
    try { const users = await firstValueFrom(this.api.users(this.query)); if (request === this.searchRequest) this.users.set(users); }
    catch (error) { if (request === this.searchRequest) this.showError(error); }
    finally { if (request === this.searchRequest) this.searching.set(false); }
  }
  async selectUser(user: ManagedUser): Promise<void> {
    const request = ++this.selectionRequest;
    this.selected.set(user); this.assignments.set([]); this.pendingId.set(null); this.error.set(''); this.message.set('');
    this.roleId = null; this.scopeId = null; this.validFrom = this.localNow(); this.validTo = ''; this.loading.set(true);
    try { const assignments = await firstValueFrom(this.api.assignments(user.id)); if (request === this.selectionRequest) this.assignments.set(assignments); }
    catch (error) { if (request === this.selectionRequest) this.showError(error); }
    finally { if (request === this.selectionRequest) this.loading.set(false); }
  }
  selectedRole() { return this.options().roles.find(r => r.id === this.roleId); }
  permissionNames(codes: string[]): string {
    const resources: Record<string, string> = { app_user: 'ユーザー', user_identity: '外部認証対応', role: 'ロール', permission: '操作権限', role_permission: 'ロール権限', role_assignment: 'ロール割当', data_scope: 'データ範囲', company: '会社', department: '部門', purchase_order: '発注', journal: '仕訳' };
    const actions: Record<string, string> = { manage: '管理', read: '参照', create: '登録', edit: '編集', submit: '申請', approve: '承認', reject: '却下', withdraw: '取下げ', post: '転記', reverse: '逆仕訳' };
    return codes.map(code => { const [resource, action] = code.split('.'); return `${resources[resource] || resource}：${actions[action] || action}`; }).join(' ／ ');
  }
  selectedScope() { return this.options().scopes.find(s => s.id === this.scopeId); }
  availableScopes() { return this.options().scopes.filter(s => this.selectedRole()?.scopeKinds.includes(s.type === 'SYSTEM' ? 'SYSTEM' : 'DATA')); }
  async save(): Promise<void> {
    const user = this.selected();
    if (!user || this.isSelf() || !user.active || !this.roleId || !this.scopeId || this.saving() || this.loading()) return;
    const from = new Date(this.validFrom), to = this.validTo ? new Date(this.validTo) : null;
    if (!Number.isFinite(from.getTime()) || (to && (!Number.isFinite(to.getTime()) || to <= from))) {
      this.error.set('有効終了は有効開始より後の日時を指定してください。'); return;
    }
    this.saving.set(true); this.error.set(''); this.message.set('');
    try {
      await firstValueFrom(this.api.create(user.id, { roleId: this.roleId, scopeId: this.scopeId, validFrom: from.toISOString(), validTo: to?.toISOString() ?? null }));
      await this.selectUser(user); this.message.set('権限を割り当てました。');
    } catch (error) { this.showError(error); } finally { this.saving.set(false); }
  }
  async revoke(item: RoleAssignment): Promise<void> {
    const user = this.selected();
    if (!user || this.isSelf() || this.saving() || this.pendingId() !== item.id) return;
    this.saving.set(true); this.error.set(''); this.message.set('');
    try { await firstValueFrom(this.api.revoke(user.id, item)); await this.selectUser(user); this.message.set('権限の割当を取り消しました。'); }
    catch (error) { this.showError(error); this.pendingId.set(null); } finally { this.saving.set(false); }
  }
  status(item: RoleAssignment): string {
    if (!item.active) return '取消済み';
    const now = Date.now();
    return new Date(item.validFrom).getTime() > now ? '開始前' : item.validTo && new Date(item.validTo).getTime() <= now ? '期限切れ' : '有効';
  }
  private localNow(): string { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
  private showError(error: unknown): void {
    this.error.set(error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message
      : '処理を完了できませんでした。接続状況を確認して再度お試しください。');
  }
}
