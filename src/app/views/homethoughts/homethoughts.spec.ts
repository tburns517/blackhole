import { TestBed } from '@angular/core/testing';
import { ParsedAddress } from '../../core/address';
import { FakeAuth, provideFakeAuth } from '../../core/auth.testing';
import { ThoughtsStore } from '../../core/thoughts-store';
import { HomeThoughts } from './homethoughts';

const ADDRESS: ParsedAddress = {
  site: 'zillow',
  line: '2127 Woodale Ave Ypsilanti',
  state: 'MI',
  zip: '48198',
};

describe('HomeThoughts', () => {
  let auth: FakeAuth;

  beforeEach(() => {
    auth = new FakeAuth();
    auth.signInAs('mia@example.com', 'maple_mia');
    TestBed.configureTestingModule({ providers: [provideFakeAuth(auth)] });
  });

  async function render() {
    const fixture = TestBed.createComponent(HomeThoughts);
    fixture.componentRef.setInput('address', ADDRESS);
    await fixture.whenStable();
    return fixture;
  }

  async function openUserThoughts(el: HTMLElement, fixture: Awaited<ReturnType<typeof render>>) {
    el.querySelector<HTMLButtonElement>('.thoughts-button')!.click();
    await fixture.whenStable();
  }

  it('shows the homescore and category breakdown first', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.score-value')?.textContent).toMatch(/\d\.\d\s*\/5/);
    expect(el.textContent).toContain('homescore™');
    expect(el.querySelectorAll('.category').length).toBe(6);
    expect(el.querySelector('app-userthoughts')).toBeNull();
  });

  it('shows usernames and marks commenters who toured the home', async () => {
    const fixture = await render();
    const comments = (fixture.nativeElement as HTMLElement).querySelectorAll('.comment');

    expect(comments[0].querySelector('.comment-username')?.textContent).toContain(
      'maplestreet_mia',
    );
    expect(comments[0].querySelector('.comment-toured')).not.toBeNull();
    expect(comments[1].querySelector('.comment-toured')).toBeNull();
  });

  it('keeps the comment box disabled until every category is rated', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    await openUserThoughts(el, fixture);

    const sliders = el.querySelectorAll<HTMLInputElement>('input[type="range"]');
    expect(sliders.length).toBe(6);
    expect(el.querySelector('textarea')!.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);

    sliders.forEach((slider) => {
      slider.value = '4';
      slider.dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();

    expect(el.querySelector('textarea')!.disabled).toBe(false);
    expect(el.querySelector('textarea')?.getAttribute('maxlength')).toBe('300');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it('returns to the summary from the back arrow', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    await openUserThoughts(el, fixture);

    el.querySelector<HTMLButtonElement>('button[aria-label="Back to home thoughts"]')!.click();
    await fixture.whenStable();

    expect(el.querySelector('app-userthoughts')).toBeNull();
    expect(el.querySelector('.score-value')).not.toBeNull();
  });

  it('saves the rating and returns to the summary on submit', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    await openUserThoughts(el, fixture);

    el.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((slider) => {
      slider.value = '2';
      slider.dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();

    const textarea = el.querySelector('textarea')!;
    textarea.value = 'Great yard, tiny kitchen.';
    textarea.dispatchEvent(new Event('input'));
    el.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(el.querySelector('app-userthoughts')).toBeNull();
    expect(el.querySelector('.thoughts-button')?.textContent?.trim()).toBe('Edit Your Thoughts');
    expect(TestBed.inject(ThoughtsStore).thoughtsFor(ADDRESS)).toMatchObject({
      ratings: { exterior: 2, interior: 2, layout: 2, property: 2, location: 2, value: 2 },
      comment: 'Great yard, tiny kitchen.',
      toured: true,
    });

    const own = el.querySelector('.comment')!;
    expect(own.querySelector('.comment-username')?.textContent).toContain('maple_mia');
    expect(own.querySelector('.comment-date')?.textContent).toContain('just now');
    expect(own.querySelector('.comment-toured')?.getAttribute('title')).toBe(
      'User has toured this home',
    );
  });

  it('offers to add thoughts until the signed-in user has rated the home', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.thoughts-button')?.textContent?.trim()).toBe('Add Your Thoughts');

    const ratings = { exterior: 4, interior: 4, layout: 4, property: 4, location: 4, value: 4 };
    TestBed.inject(ThoughtsStore).submit(ADDRESS, { ratings, comment: '', toured: false });
    await fixture.whenStable();
    expect(el.querySelector('.thoughts-button')?.textContent?.trim()).toBe('Edit Your Thoughts');

    // Another account on the same browser hasn't rated it.
    auth.signInAs('frank@example.com', 'first_time_frank');
    await fixture.whenStable();
    expect(el.querySelector('.thoughts-button')?.textContent?.trim()).toBe('Add Your Thoughts');
  });

  it('sends a signed-out user to sign in before rating, then on to the rating', async () => {
    auth.current.set(null);
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const thoughtsButton = () => el.querySelector<HTMLButtonElement>('.thoughts-button')!;

    expect(thoughtsButton().textContent?.trim()).toBe('Sign In to Add Your Thoughts');
    thoughtsButton().click();
    await fixture.whenStable();

    expect(el.querySelector('app-account')).not.toBeNull();
    expect(el.querySelector('app-userthoughts')).toBeNull();

    // Back from sign-in returns to the summary, not the menu.
    el.querySelector<HTMLButtonElement>('button[aria-label="Back"]')!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-account')).toBeNull();
    expect(el.querySelector('app-menu')).toBeNull();
    expect(el.querySelector('.score-value')).not.toBeNull();

    thoughtsButton().click();
    await fixture.whenStable();
    auth.signInAs('mia@example.com', 'maple_mia');
    await fixture.whenStable();

    expect(el.querySelector('app-account')).toBeNull();
    expect(el.querySelector('app-userthoughts')).not.toBeNull();
  });

  it('drops back to the summary if the user signs out mid-rating', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    await openUserThoughts(el, fixture);

    auth.current.set(null);
    await fixture.whenStable();

    expect(el.querySelector('app-userthoughts')).toBeNull();
    expect(el.querySelector('.thoughts-button')?.textContent).toContain(
      'Sign In to Add Your Thoughts',
    );
  });

  it('opens a page from the menu and returns to the summary', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const menuButton = () => el.querySelector<HTMLButtonElement>('.icon-button.menu')!;

    menuButton().click();
    await fixture.whenStable();

    const items = [...el.querySelectorAll<HTMLButtonElement>('.item')];
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'My Account',
      'How it Works',
      'Leaderboards',
      'Contact',
    ]);
    expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    // The summary stays underneath, inert, rather than being replaced.
    expect(el.querySelector('.card')!.hasAttribute('inert')).toBe(true);

    items[1].click();
    await fixture.whenStable();
    expect(el.querySelector('app-menu')).toBeNull();
    expect(el.querySelector('app-info .title')?.textContent).toContain('How it Works');
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');

    el.querySelector<HTMLButtonElement>('button[aria-label="Back"]')!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-info')).toBeNull();
    expect(el.querySelector('app-menu')).toBeNull();
    expect(el.querySelector('.card')!.hasAttribute('inert')).toBe(false);
  });

  it('moves from one page to another through the menu', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const menuButton = () => el.querySelector<HTMLButtonElement>('.icon-button.menu')!;
    const pick = async (label: string) => {
      menuButton().click();
      await fixture.whenStable();
      [...el.querySelectorAll<HTMLButtonElement>('.item')]
        .find((item) => item.textContent?.includes(label))!
        .click();
      await fixture.whenStable();
    };

    await pick('Leaderboards');
    expect(el.querySelector('app-leaderboards')).not.toBeNull();
    await pick('My Account');
    expect(el.querySelector('app-leaderboards')).toBeNull();
    expect(el.querySelector('app-account')).not.toBeNull();
  });

  it('keeps an in-progress rating while the menu is open', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    await openUserThoughts(el, fixture);

    const slider = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    slider.value = '4';
    slider.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const menuButton = el.querySelector<HTMLButtonElement>('.icon-button.menu')!;
    menuButton.click();
    await fixture.whenStable();
    expect(el.querySelector('button[aria-label="Back to home thoughts"]')).toBeNull();

    menuButton.click();
    await fixture.whenStable();
    expect(el.querySelector('app-userthoughts')).not.toBeNull();
    expect(el.querySelector<HTMLInputElement>('input[type="range"]')!.value).toBe('4');
  });

  it('closes the menu with Escape', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;

    el.querySelector<HTMLButtonElement>('.icon-button.menu')!.click();
    await fixture.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(el.querySelector('app-menu')).toBeNull();
  });
});
