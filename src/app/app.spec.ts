import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/auth/auth.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: AuthService, useValue: {
        user: () => ({ userId: 1, userCode: 'TEST_USER', displayName: 'テスト利用者' }),
        authenticated: () => true,
        has: (resource: string) => ['purchase_order', 'production_report'].includes(resource),
        hasSystem: () => false,
        logout: () => Promise.resolve(),
      } }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the application brand', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand')?.textContent).toContain('Apparel Operations');
  });

  it('should render the production management navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('aside')?.textContent).toContain('生産管理');
    expect(compiled.querySelector('aside')?.textContent).toContain('製品発注書');
    expect(compiled.querySelector('aside')?.textContent).toContain('生産報告');
  });

  it('should toggle the mobile navigation', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    expect(app.navigationOpen()).toBe(false);
    app.toggleNavigation();
    expect(app.navigationOpen()).toBe(true);
  });

  it('should display the authenticated user and hide administrator controls', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.user-copy')?.textContent).toContain('テスト利用者');
    expect(compiled.textContent).not.toContain('ユーザー権限の割当');
  });
});
