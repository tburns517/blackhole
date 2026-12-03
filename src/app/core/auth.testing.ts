import { computed, Provider, signal } from '@angular/core';
import { User } from '@supabase/supabase-js';
import { Auth } from './auth';

// Stands in for Auth in tests: any code verifies, and calls are recorded.
export class FakeAuth {
  readonly current = signal<User | null>(null);
  readonly calls: string[] = [];

  readonly restoring = signal(false);
  readonly user = this.current.asReadonly();
  readonly username = computed<string | null>(
    () => this.current()?.user_metadata['username'] ?? null,
  );
  readonly ready = computed(() => !!this.username());

  signInAs(email: string, username: string | null = null) {
    this.current.set({
      id: 'user-1',
      email,
      created_at: '2026-01-15T12:00:00Z',
      user_metadata: username ? { username } : {},
      app_metadata: {},
      aud: 'authenticated',
    });
  }

  async sendCode(email: string) {
    this.calls.push(`sendCode ${email}`);
  }

  async verifyCode(email: string, token: string) {
    this.calls.push(`verifyCode ${email} ${token}`);
    this.signInAs(email);
  }

  async setUsername(username: string) {
    this.calls.push(`setUsername ${username}`);
    this.signInAs(this.current()!.email!, username);
  }

  async signOut() {
    this.calls.push('signOut');
    this.current.set(null);
  }
}

export function provideFakeAuth(fake = new FakeAuth()): Provider {
  return { provide: Auth, useValue: fake };
}
