import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { parseJournalJson, positiveId } from '../../features/accounting/journals/adapters/journal-json';
import {
  JournalAction, JournalDraft, JournalEvent, JournalOptions, JournalPage, JournalReverse,
  JournalSimulation, JournalSummary, JournalView
} from '../../features/accounting/journals/models/journal.model';

@Injectable({ providedIn: 'root' })
export class JournalApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/accounting/journals';
  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get(this.base + path, { params, responseType: 'text' }).pipe(map(text => parseJournalJson<T>(text)));
  }
  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post(this.base + path, body, { responseType: 'text' }).pipe(map(text => parseJournalJson<T>(text)));
  }
  list(page: number, size: number): Observable<JournalPage<JournalSummary>> {
    return this.get('', new HttpParams().set('page', page).set('size', size));
  }
  find(id: number): Observable<JournalView> { return this.get('/' + positiveId(id)); }
  create(draft: JournalDraft): Observable<JournalView> { return this.post('', draft); }
  update(id: number, draft: JournalDraft, action: JournalAction): Observable<JournalView> {
    return this.http.put(this.base + '/' + positiveId(id), { ...action, draft }, { responseType: 'text' })
      .pipe(map(text => parseJournalJson<JournalView>(text)));
  }
  action(id: number, operation: 'submit' | 'approve' | 'reject' | 'withdraw', action: JournalAction): Observable<JournalView> {
    return this.post('/' + positiveId(id) + '/' + operation, action);
  }
  simulate(id: number, action: JournalAction): Observable<JournalSimulation> { return this.post('/' + positiveId(id) + '/simulate', action); }
  requestPosting(id: number, expectedVersion: string, requestKey: string): Observable<JournalEvent> {
    return this.post('/' + positiveId(id) + '/post', { expectedVersion, requestKey, traceId: crypto.randomUUID() });
  }
  event(id: number): Observable<JournalEvent> { return this.get('/events/' + positiveId(id)); }
  retryEvent(id: number, action: JournalAction): Observable<JournalEvent> { return this.post('/events/' + positiveId(id) + '/retry', action); }
  reverse(id: number, body: JournalReverse): Observable<JournalView> { return this.post('/' + positiveId(id) + '/reverse', body); }
  reversal(id: number): Observable<JournalView> { return this.get('/' + positiveId(id) + '/reversal'); }
  updateReversal(id: number, body: JournalReverse): Observable<JournalView> {
    return this.http.put(this.base + '/' + positiveId(id) + '/reversal', body, { responseType: 'text' })
      .pipe(map(text => parseJournalJson<JournalView>(text)));
  }
  // 伝票日に有効な税区分と既存マスターをBackendから取得する。
  options(documentDate: string): Observable<JournalOptions> {
    return this.get('/options', new HttpParams().set('documentDate', documentDate));
  }
}
