import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Auth, USERNAME_PATTERN } from '../../core/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Supabase codes are 6 digits by default but a project can set up to 10.
const CODE_PATTERN = /^\d{6,10}$/;

// Signs the user in (which also creates new accounts), has new accounts choose a
// username, and shows the account once that's done.
@Component({
  selector: 'app-account',
  imports: [DatePipe],
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account {
  protected readonly auth = inject(Auth);

  // Linked to the user so signing out starts again from the email step.
  protected readonly step = linkedSignal<unknown, 'email' | 'code'>({
    source: this.auth.user,
    computation: () => 'email',
  });
  protected readonly email = signal('');
  protected readonly code = signal('');
  protected readonly username = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly emailValid = computed(() => EMAIL_PATTERN.test(this.email().trim()));
  protected readonly codeValid = computed(() => CODE_PATTERN.test(this.code()));
  protected readonly usernameValid = computed(() => USERNAME_PATTERN.test(this.username()));

  protected read(event: Event) {
    return (event.target as HTMLInputElement).value;
  }

  // Codes are pasted as often as typed, often with spaces or dashes. The cleaned
  // value is written back because a stripped keystroke leaves the signal unchanged,
  // so the binding alone wouldn't remove it from the field.
  protected setCode(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/\D/g, '');
    this.code.set(input.value);
  }

  // Lowercased in place for the same reason as the code.
  protected setUsername(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.toLowerCase();
    this.username.set(input.value);
  }

  protected sendCode() {
    if (!this.emailValid()) return;
    this.run(async () => {
      await this.auth.sendCode(this.email().trim());
      this.code.set('');
      this.step.set('code');
    });
  }

  protected resendCode() {
    this.run(async () => {
      await this.auth.sendCode(this.email().trim());
      this.notice.set('A new code is on its way.');
    });
  }

  protected verifyCode() {
    if (!this.codeValid()) return;
    this.run(() => this.auth.verifyCode(this.email().trim(), this.code()));
  }

  protected changeEmail() {
    this.error.set(null);
    this.notice.set(null);
    this.step.set('email');
  }

  protected saveUsername() {
    if (!this.usernameValid()) return;
    this.run(() => this.auth.setUsername(this.username()));
  }

  protected signOut() {
    this.run(() => this.auth.signOut());
  }

  private async run(action: () => Promise<void>) {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      await action();
    } catch (error) {
      this.error.set(
        error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      );
    } finally {
      this.busy.set(false);
    }
  }
}
