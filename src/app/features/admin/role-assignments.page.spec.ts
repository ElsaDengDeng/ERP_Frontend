import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { RoleAssignmentsPage } from './role-assignments.page';
import { AccessApiService, RoleAssignment } from './access-api.service';
import { AuthService } from '../../core/auth/auth.service';

describe('Role assignment management', () => {
  const user = { id: 2, code: 'USER', name: '一般ユーザー', active: true };
  const assignment: RoleAssignment = { id: 10, userId: 2, roleId: 1, roleName: '参照者', scopeId: 1, scopeName: 'A社', scopeType: 'COMPANY', validFrom: '2030-01-01T00:00:00Z', validTo: null, active: true, version: 'AAAAAAAAAAE=' };
  let api: { users: ReturnType<typeof vi.fn>; options: ReturnType<typeof vi.fn>; assignments: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn>; revoke: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    api = { users: vi.fn(() => of([user])), options: vi.fn(() => of({ roles: [{ id: 1, name: '参照者', code: 'READ', scopeKinds: ['DATA'], permissions: ['purchase_order.read'] }], scopes: [{ id: 1, name: 'A社', code: 'A', type: 'COMPANY', companyName: 'A社', departmentName: null }, { id: 2, name: '全体管理', code: 'SYS', type: 'SYSTEM', companyName: null, departmentName: null }] })), assignments: vi.fn(() => of([assignment])), create: vi.fn(() => of(assignment)), revoke: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({ imports: [RoleAssignmentsPage], providers: [{ provide: AccessApiService, useValue: api }, { provide: AuthService, useValue: { user: () => ({ userId: 1 }) } }] });
  });
  async function page() { const fixture = TestBed.createComponent(RoleAssignmentsPage); await fixture.whenStable(); return fixture; }
  it('loads user assignments and shows the selected person', async () => {
    const fixture = await page(); expect(fixture.nativeElement.textContent).toContain('一般ユーザー'); expect(fixture.componentInstance.assignments().length).toBe(1);
  });
  it('offers scopes matching the selected role kind', async () => {
    const fixture = await page(); fixture.componentInstance.roleId = 1;
    expect(fixture.componentInstance.availableScopes().map(s => s.id)).toEqual([1]);
  });
  it('blocks invalid date ranges before sending a request', async () => {
    const p = (await page()).componentInstance; p.roleId = 1; p.scopeId = 1; p.validFrom = '2030-02-01T10:00'; p.validTo = '2030-02-01T09:00';
    await p.save(); expect(api.create).not.toHaveBeenCalled(); expect(p.error()).toContain('有効終了');
  });
  it('prevents self assignment in addition to backend enforcement', async () => {
    const p = (await page()).componentInstance; await p.selectUser({ ...user, id: 1 }); p.roleId = 1; p.scopeId = 1;
    await p.save(); expect(api.create).not.toHaveBeenCalled();
  });
  it('submits one grant and reloads the current assignments', async () => {
    const p = (await page()).componentInstance; p.roleId = 1; p.scopeId = 1; p.validFrom = '2030-01-01T10:00';
    await p.save(); expect(api.create).toHaveBeenCalledTimes(1); expect(api.assignments).toHaveBeenCalledTimes(2); expect(p.message()).toContain('割り当てました');
  });
  it('requires confirmation and sends row version for cancellation', async () => {
    const p = (await page()).componentInstance; await p.revoke(assignment); expect(api.revoke).not.toHaveBeenCalled();
    p.pendingId.set(assignment.id); await p.revoke(assignment); expect(api.revoke).toHaveBeenCalledWith(2, assignment);
  });
  it('shows conflict without reporting successful cancellation', async () => {
    const p = (await page()).componentInstance;
    api.revoke.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { message: '再読込してください' } })));
    p.pendingId.set(assignment.id); await p.revoke(assignment);
    expect(p.error()).toBe('再読込してください'); expect(p.message()).toBe('');
  });
  it('does not replace a newly selected user with an older response', async () => {
    const p = (await page()).componentInstance; const old = new Subject<RoleAssignment[]>(); api.assignments.mockReturnValueOnce(old);
    const previous = p.selectUser(user); await p.selectUser({ ...user, id: 3 }); old.next([{ ...assignment, id: 99 }]); old.complete(); await previous;
    expect(p.selected()?.id).toBe(3); expect(p.assignments()[0].id).toBe(10);
  });
});
