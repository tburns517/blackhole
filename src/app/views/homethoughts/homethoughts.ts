import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { ParsedAddress } from '../../core/address';
import { Auth } from '../../core/auth';
import { CATEGORIES, ThoughtsStore } from '../../core/thoughts-store';
import { TimeAgoPipe } from '../../shared/pipes/time-ago/time-ago';
import { Account } from '../account/account';
import { Info } from '../info/info';
import { Menu, MenuItem } from '../menu/menu';
import { UserThoughts } from '../userthoughts/userthoughts';
import { Leaderboards } from '../leaderboards/leaderboards';

export type Page = Exclude<MenuItem, 'contact'>;

@Component({
  selector: 'app-homethoughts',
  imports: [UserThoughts, Menu, Account, Info, Leaderboards, DecimalPipe, DatePipe, TimeAgoPipe],
  templateUrl: './homethoughts.html',
  styleUrl: './homethoughts.css',
  host: { '(document:keydown.escape)': 'closeOverlay()' },
})
export class HomeThoughts {
  private readonly store = inject(ThoughtsStore);
  protected readonly auth = inject(Auth);

  readonly address = input.required<ParsedAddress>();

  // Both linked to the address so moving to another home lands on its summary
  // with nothing open over it.
  protected readonly view = linkedSignal<ParsedAddress, 'summary' | 'userthoughts'>({
    source: this.address,
    computation: () => 'summary',
  });
  // The menu and its pages overlay the card rather than replacing it, so an
  // in-progress rating survives a trip to either.
  protected readonly overlay = linkedSignal<ParsedAddress, 'menu' | Page | null>({
    source: this.address,
    computation: () => null,
  });
  // Set when the thoughts button sent a signed-out user to sign in, so finishing
  // sign-in carries on to their thoughts rather than leaving them on their account.
  private readonly userThoughtsAfterSignIn = signal(false);

  protected readonly menuOpen = computed(() => this.overlay() === 'menu');
  protected readonly page = computed(() => {
    const overlay = this.overlay();
    return overlay === 'menu' ? null : overlay;
  });
  // Guarded on the account too, so signing out mid-rating drops back to the summary.
  protected readonly showUserThoughts = computed(
    () => this.view() === 'userthoughts' && this.auth.ready(),
  );

  protected readonly summary = computed(() => this.store.summaryFor(this.address()));
  protected readonly categories = computed(() =>
    CATEGORIES.map((category) => ({ ...category, score: this.summary().ratings[category.id] })),
  );
  protected readonly hasThoughts = computed(() => !!this.store.thoughtsFor(this.address()));

  constructor() {
    effect(() => {
      if (this.userThoughtsAfterSignIn() && this.auth.ready()) {
        this.userThoughtsAfterSignIn.set(false);
        this.overlay.set(null);
        this.view.set('userthoughts');
      }
    });
  }

  protected openUserThoughts() {
    if (this.auth.ready()) {
      this.view.set('userthoughts');
    } else {
      this.userThoughtsAfterSignIn.set(true);
      this.overlay.set('account');
    }
  }

  protected select(item: MenuItem) {
    // Contact will open a new browser tab rather than a page.
    if (item === 'contact') return;
    this.userThoughtsAfterSignIn.set(false);
    this.overlay.set(item);
  }

  protected closeOverlay() {
    this.userThoughtsAfterSignIn.set(false);
    this.overlay.set(null);
  }
}
