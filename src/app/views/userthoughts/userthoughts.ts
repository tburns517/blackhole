import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { ParsedAddress } from '../../core/address';
import { CATEGORIES, CategoryId, ThoughtsStore, ThoughtsEntry } from '../../core/thoughts-store';
import { Comment } from '../../shared/components/comment/comment';
import { Slider } from '../../shared/components/slider/slider';

const COMMENT_LIMIT = 300;

@Component({
  selector: 'app-userthoughts',
  imports: [Slider, Comment],
  templateUrl: './userthoughts.html',
  styleUrl: './userthoughts.css',
})
export class UserThoughts {
  private readonly store = inject(ThoughtsStore);

  readonly address = input.required<ParsedAddress>();
  readonly submitted = output();

  protected readonly commentLimit = COMMENT_LIMIT;
  private readonly existing = computed(() => this.store.thoughtsFor(this.address()));

  // Linked to the address so moving to another home starts a fresh rating, and
  // seeded from any earlier submission so revisiting a home edits that rating.
  protected readonly ratings = CATEGORIES.map((category) => ({
    ...category,
    value: linkedSignal<ThoughtsEntry | null, number | null>({
      source: this.existing,
      computation: (existing) => existing?.ratings[category.id] ?? null,
    }),
  }));
  protected readonly comment = linkedSignal({
    source: this.existing,
    computation: (existing) => existing?.comment ?? '',
  });
  protected readonly toured = linkedSignal({
    source: this.existing,
    computation: (existing) => existing?.toured ?? false,
  });

  protected readonly allRated = computed(() => this.ratings.every(({ value }) => value() !== null));

  protected setToured(event: Event) {
    this.toured.set((event.target as HTMLInputElement).checked);
  }

  protected submit() {
    if (!this.allRated()) {
      return;
    }

    const ratings = Object.fromEntries(
      this.ratings.map(({ id, value }) => [id, value()!]),
    ) as Record<CategoryId, number>;

    this.store.submit(this.address(), {
      ratings,
      comment: this.comment().trim().slice(0, COMMENT_LIMIT),
      toured: this.toured(),
    });
    this.submitted.emit();
  }
}
