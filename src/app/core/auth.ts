import { computed, inject, Injectable, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { SUPABASE } from './supabase';

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

// Passwordless email sign-in. Signing in and creating an account are the same
// flow: Supabase emails a one-time code and creates the user on first verify.
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly client = inject(SUPABASE);

  // Undefined until Supabase has restored any saved session, so the UI can wait
  // rather than flash the sign-in form at someone who is already signed in.
  private readonly session = signal<Session | null | undefined>(undefined);

  readonly restoring = computed(() => this.session() === undefined);
  readonly user = computed(() => this.session()?.user ?? null);
  readonly username = computed<string | null>(() => this.user()?.user_metadata['username'] ?? null);
  // New accounts must pick a username before they can post.
  readonly ready = computed(() => !!this.username());

  constructor() {
    this.client.auth.onAuthStateChange((_event, session) => this.session.set(session));
  }

  async sendCode(email: string) {
    const { error } = await this.client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
  }

  async verifyCode(email: string, token: string) {
    const { error } = await this.client.auth.verifyOtp({ email, token, type: 'email' });
    if (error) throw error;
  }

  async setUsername(username: string) {
    const { error } = await this.client.auth.updateUser({ data: { username } });
    if (error) throw error;
  }

  async signOut() {
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
  }
}
