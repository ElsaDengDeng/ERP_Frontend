import { TestBed } from '@angular/core/testing';

import { ValueResolverService } from './value-resolver.service';

describe('ValueResolverService', () => {
  let service: ValueResolverService;

  beforeEach(() => {
    service = TestBed.inject(ValueResolverService);
  });

  it('resolves a root field', () => {
    expect(service.resolve({ orderNo: 'PO-001' }, null, 'orderNo')).toBe('PO-001');
  });

  it('resolves a nested field using dataPath', () => {
    expect(service.resolve({ supplier: { name: '青山商事' } }, 'supplier', 'name'))
      .toBe('青山商事');
  });

  it('returns undefined for a missing path', () => {
    expect(service.resolve({}, 'supplier', 'name')).toBeUndefined();
  });
});
