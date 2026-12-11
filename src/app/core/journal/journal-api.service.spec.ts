import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { JournalApiService } from './journal-api.service';
import { JournalDraft } from '../../features/accounting/journals/models/journal.model';

describe('Journal Backend API connection', () => {
  let api: JournalApiService;
  let http: HttpTestingController;
  const base = '/api/accounting/journals';
  const action = { expectedVersion: '0000000000000001', reason: '修正', traceId: '4dca7dab-20b2-40bd-af50-cbe11bdb2bd4' };
  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    api = TestBed.inject(JournalApiService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('loads a paginated list without rounding SQL decimal amounts', () => {
    let debit = '';
    api.list(1,20).subscribe(page => debit = page.content[0].debitTotal);
    const request = http.expectOne(base + '?page=1&size=20');
    expect(request.request.method).toBe('GET');
    request.flush('{"content":[{"id":8,"debitTotal":99999999999999999.00}],"number":1,"size":20,"totalElements":21,"totalPages":2}');
    expect(debit).toBe('99999999999999999.00');
  });
  it('gets a journal and date-dependent input options', () => {
    api.find(8).subscribe(); http.expectOne(base + '/8').flush('{"id":8}');
    api.options('2026-12-10').subscribe();
    http.expectOne(base + '/options?documentDate=2026-12-10').flush('{}');
  });
  it('creates and updates drafts with decimal strings and the saved version', () => {
    const draft = { journalNo: 'API-TEST', fiscalPeriodId: 1, documentDate: '2026-12-10', postingDate: '2026-12-10', description: '接続検証', lines: [] } satisfies JournalDraft;
    api.create(draft).subscribe();
    const create = http.expectOne(base); expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(draft); create.flush('{"id":8}');
    api.update(8,draft,action).subscribe();
    const update = http.expectOne(base + '/8'); expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({...action,draft}); update.flush('{"id":8}');
  });
  it('uses journal command endpoints for approval and simulation', () => {
    for (const operation of ['submit','approve','reject','withdraw'] as const) {
      api.action(8,operation,action).subscribe();
      const request = http.expectOne(base + '/8/' + operation);
      expect(request.request.method).toBe('POST'); expect(request.request.body).toEqual(action); request.flush('{}');
    }
    api.simulate(8,action).subscribe(); http.expectOne(base + '/8/simulate').flush('{}');
  });
  it('polls posting events and submits the same explicit retry command', () => {
    api.requestPosting(8,action.expectedVersion,'posting-key').subscribe();
    const post = http.expectOne(base + '/8/post');
    expect(post.request.body.expectedVersion).toBe(action.expectedVersion);
    expect(post.request.body.requestKey).toBe('posting-key'); post.flush('{}');
    api.event(12).subscribe(); http.expectOne(base + '/events/12').flush('{}');
    api.retryEvent(12,action).subscribe(); const retry = http.expectOne(base + '/events/12/retry');
    expect(retry.request.body).toEqual(action); retry.flush('{}');
  });
  it('returns Backend business errors to the screen without resending a mutation', () => {
    let errorCode = '';
    api.action(8,'submit',action).subscribe({error: error => errorCode = JSON.parse(error.error).code});
    http.expectOne(base + '/8/submit').flush('{"code":"WORKFLOW_NOT_CONFIGURED","message":"承認連携が必要です。"}',
      {status:503,statusText:'Service Unavailable'});
    expect(errorCode).toBe('WORKFLOW_NOT_CONFIGURED');
  });
});
