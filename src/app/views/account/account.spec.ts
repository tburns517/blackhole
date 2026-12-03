import { TestBed } from '@angular/core/testing';
import { FakeAuth, provideFakeAuth } from '../../core/auth.testing';
import { Account } from './account';

describe('Account', () => {
  let auth: FakeAuth;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({ providers: [provideFakeAuth(auth)] });
  });

  async function render() {
    const fixture = TestBed.createComponent(Account);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    async function type(selector: string, value: string) {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    }
    async function submit() {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    }

    return { fixture, el, type, submit };
  }

  it('signs in with an emailed code and asks a new account for a username', async () => {
    const { el, type, submit } = await render();
    expect(el.querySelector('.title')?.textContent).toContain('Sign in');

    const send = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    await type('#account-email', 'not-an-email');
    expect(send.disabled).toBe(true);
    await type('#account-email', ' mia@example.com ');
    expect(send.disabled).toBe(false);
    await submit();

    expect(auth.calls).toEqual(['sendCode mia@example.com']);
    expect(el.querySelector('.title')?.textContent).toContain('Check your email');
    expect(el.textContent).toContain('mia@example.com');

    await type('#account-code', '123 456');
    expect(el.querySelector<HTMLInputElement>('#account-code')!.value).toBe('123456');
    await submit();

    expect(auth.calls).toContain('verifyCode mia@example.com 123456');
    expect(el.querySelector('.title')?.textContent).toContain('Choose a username');

    await type('#account-username', 'Maple_Mia');
    expect(el.querySelector<HTMLInputElement>('#account-username')!.value).toBe('maple_mia');
    await submit();

    expect(auth.calls).toContain('setUsername maple_mia');
    expect(el.querySelector('.title')?.textContent).toContain('My Account');
    expect(el.querySelector('.name')?.textContent).toContain('maple_mia');
    expect(el.querySelector('.details')?.textContent).toContain('mia@example.com');
  });

  it('rejects usernames with spaces or symbols', async () => {
    auth.signInAs('mia@example.com');
    const { el, type } = await render();

    await type('#account-username', 'maple mia!');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
  });

  it('goes back to the email step to use a different address', async () => {
    const { fixture, el, type, submit } = await render();
    await type('#account-email', 'mia@example.com');
    await submit();

    const change = [...el.querySelectorAll<HTMLButtonElement>('.link')].find((b) =>
      b.textContent?.includes('different email'),
    )!;
    change.click();
    await fixture.whenStable();

    expect(el.querySelector<HTMLInputElement>('#account-email')).not.toBeNull();
  });

  it('shows the error when sending the code fails', async () => {
    auth.sendCode = async () => {
      throw new Error('Email rate limit exceeded');
    };
    const { el, type, submit } = await render();
    await type('#account-email', 'mia@example.com');
    await submit();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Email rate limit exceeded');
    expect(el.querySelector('#account-email')).not.toBeNull();
  });

  it('signs out back to the email step', async () => {
    auth.signInAs('mia@example.com', 'maple_mia');
    const { fixture, el } = await render();

    el.querySelector<HTMLButtonElement>('.secondary')!.click();
    await fixture.whenStable();

    expect(auth.calls).toEqual(['signOut']);
    expect(el.querySelector('#account-email')).not.toBeNull();
  });
});
