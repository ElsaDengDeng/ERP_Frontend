export interface CurrentUser { userId: number; userCode: string; displayName: string; }
export interface PermissionGrant { resource: string; action: string; scopeType: string; companyId: number | null; departmentId: number | null; }
export interface CsrfResponse { headerName: string; token: string; }
export const SCOPE_LABELS: Record<string, string> = {
  SYSTEM: 'システム管理', ALL_COMPANIES: '全会社', COMPANY: '会社全体', DEPARTMENT: '部門', OWN: '会社内の本人分',
};
export function safeReturnUrl(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !value.startsWith('/login') ? value : '/home';
}
