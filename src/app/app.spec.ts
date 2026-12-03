import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { ActiveTab } from './core/active-tab';
import { provideFakeAuth } from './core/auth.testing';

describe('App', () => {
  const url = signal<string | null>(null);

  beforeEach(async () => {
    url.set(null);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: ActiveTab, useValue: { url } }, provideFakeAuth()],
    }).compileComponents();
  });

  it('shows the empty state when the tab is not a home details page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('View home details to continue');
  });

  it('shows the details view when the tab URL contains an address', async () => {
    url.set(
      'https://www.zillow.com/homedetails/2127-Woodale-Ave-Ypsilanti-MI-48198/54812406_zpid/',
    );

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('2127 Woodale Ave Ypsilanti');
  });
});
