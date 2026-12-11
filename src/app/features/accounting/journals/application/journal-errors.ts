import { HttpErrorResponse } from '@angular/common/http';
export function journalError(error: unknown,fallback: string): string {
  if(error instanceof HttpErrorResponse) {
    let body: unknown = error.error;
    if(typeof body === 'string') { try { body=JSON.parse(body); } catch { body=null; } }
    if(body && typeof body==='object') {
      const value=body as Record<string,unknown>;
      if(typeof value['message']==='string') return value['message'];
      if(typeof value['detail']==='string') return value['detail'];
    }
    if(error.status===401) return 'ログイン状態を確認してください。';
    if(error.status===403) return 'この操作の権限がありません。';
    if(error.status===409) return '状態が変更されています。再読み込みして確認してください。';
  }
  return error instanceof Error && !(error instanceof HttpErrorResponse) ? error.message : fallback;
}
export function uncertainMutation(error: unknown): boolean {
  return !(error instanceof HttpErrorResponse) || error.status===0 || error.status===401 ||
    error.status===403 || error.status===409 || error.status>=500;
}
