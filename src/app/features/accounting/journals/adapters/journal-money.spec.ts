import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatJpy } from './journal-money';
import { JournalMoneyInputDirective } from './journal-money-input.directive';
import { yen } from './journal-json';

@Component({imports:[ReactiveFormsModule,JournalMoneyInputDirective],template:'<input journalMoneyInput [formControl]="amount">'})
class MoneyHost {
  readonly amount=new FormControl('52800',{nonNullable:true,validators:[control=>{
    try { yen(control.value); return null; } catch { return {yen:true}; }
  }]});
}
describe('JPY display precision',()=>{
  it('formats grouping, two decimal places, zero and a negative balance without Number conversion',()=>{
    expect(formatJpy('52800')).toBe('52,800.00');
    expect(formatJpy('52800.00')).toBe('52,800.00');
    expect(formatJpy('0')).toBe('0.00');
    expect(formatJpy('-52800')).toBe('-52,800.00');
    expect(formatJpy('12.5')).toBe('12.50');
    expect(formatJpy('99999999999999999')).toBe('99,999,999,999,999,999.00');
    expect(formatJpy('199999999999999998')).toBe('199,999,999,999,999,998.00');
  });
  it('does not hide invalid precision by rounding it',()=>{
    for(const value of [null,undefined,'NaN','1.005',Number.MAX_SAFE_INTEGER+2]) expect(formatJpy(value)).toBe('—');
  });
});
describe('JPY editing',()=>{
  it('formats blur and retains the exact plain value sent to the existing form',()=>{
    const fixture=TestBed.createComponent(MoneyHost); fixture.detectChanges();
    const input=fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('52,800.00');
    input.dispatchEvent(new Event('focus')); expect(input.value).toBe('52800');
    input.value='99,999,999,999,999,999'; input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.amount.value).toBe('99999999999999999');
    expect(fixture.componentInstance.amount.valid).toBe(true);
    expect(input.value).toBe('99,999,999,999,999,999.00');
    expect(yen(fixture.componentInstance.amount.value)).toBe('99999999999999999');
  });
  it('does not dirty an untouched amount merely by focusing and blurring',()=>{
    const fixture=TestBed.createComponent(MoneyHost); fixture.detectChanges();
    const input=fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new Event('focus')); input.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.amount.pristine).toBe(true);
    expect(fixture.componentInstance.amount.value).toBe('52800');
  });
  it('keeps the existing fractional-yen validation and disabled state',()=>{
    const fixture=TestBed.createComponent(MoneyHost); fixture.detectChanges();
    const input=fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value='52,800.50'; input.dispatchEvent(new Event('input')); input.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.amount.invalid).toBe(true);
    fixture.componentInstance.amount.disable(); expect(input.disabled).toBe(true);
  });
});
