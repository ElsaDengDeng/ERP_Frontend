import { Injectable } from '@angular/core';
export interface PostingRecovery {requestKey: string; eventId?: number;}
@Injectable({providedIn:'root'})
export class JournalPostingRecovery {
  private readonly memory = new Map<string,PostingRecovery>();
  private key(id: number,revision: number): string { return 'erp.journal.post.'+id+'.'+revision; }
  read(id: number,revision: number): PostingRecovery | null {
    const key=this.key(id,revision);
    if(this.memory.has(key)) return this.memory.get(key)!;
    try {
      const raw=sessionStorage.getItem(key); if(!raw) return null;
      const value=JSON.parse(raw) as PostingRecovery;
      if(typeof value.requestKey!=='string'||!/^[0-9a-f-]{36}$/i.test(value.requestKey) ||
        (value.eventId!==undefined&&(!Number.isSafeInteger(value.eventId)||value.eventId<=0))) return null;
      this.memory.set(key,value); return value;
    } catch { return null; }
  }
  request(id: number,revision: number): PostingRecovery {
    const existing=this.read(id,revision);
    if(existing) return existing;
    const result={requestKey:crypto.randomUUID()}; this.write(id,revision,result); return result;
  }
  write(id: number,revision: number,value: PostingRecovery): void {
    const key=this.key(id,revision); this.memory.set(key,value);
    try { sessionStorage.setItem(key,JSON.stringify(value)); } catch { /* 同一画面内ではmemoryを維持。 */ }
  }
  clear(id: number,revision: number): void {
    const key=this.key(id,revision); this.memory.delete(key);
    try {sessionStorage.removeItem(key);} catch { /* storageが使えなくても会計結果は変えない。 */ }
  }
}
