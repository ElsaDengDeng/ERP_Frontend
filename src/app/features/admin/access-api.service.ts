import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
export interface ManagedUser { id: number; code: string; name: string; active: boolean; }
export interface ManagedRole { id: number; code: string; name: string; scopeKinds: string[]; permissions: string[]; }
export interface DataScope { id: number; code: string; name: string; type: string; companyName: string | null; departmentName: string | null; }
export interface AccessOptions { roles: ManagedRole[]; scopes: DataScope[]; }
export interface RoleAssignment { id: number; userId: number; roleId: number; roleName: string; scopeId: number; scopeName: string; scopeType: string; validFrom: string; validTo: string | null; active: boolean; version: string; }
export interface CreateAssignment { roleId: number; scopeId: number; validFrom: string; validTo: string | null; }
@Injectable({ providedIn: 'root' })
export class AccessApiService {
  private readonly http = inject(HttpClient); private readonly url = '/api/admin/access';
  users(q = '') { return this.http.get<ManagedUser[]>(`${this.url}/users`, { params: new HttpParams().set('q', q) }); }
  options() { return this.http.get<AccessOptions>(`${this.url}/options`); }
  assignments(userId: number) { return this.http.get<RoleAssignment[]>(`${this.url}/users/${userId}/assignments`); }
  create(userId: number, request: CreateAssignment) { return this.http.post<RoleAssignment>(`${this.url}/users/${userId}/assignments`, request); }
  revoke(userId: number, assignment: RoleAssignment) {
    return this.http.post<void>(`${this.url}/users/${userId}/assignments/${assignment.id}/revoke`, { version: assignment.version });
  }
}
