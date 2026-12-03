import { Component, computed, input, model } from '@angular/core';

let nextId = 0;

@Component({
  selector: 'app-slider',
  templateUrl: './slider.html',
  styleUrl: './slider.css',
})
export class Slider {
  readonly label = input.required<string>();
  readonly min = input(1);
  readonly max = input(5);

  // Null until the user interacts, so callers can tell an untouched slider
  // apart from one deliberately left at the midpoint.
  readonly value = model<number | null>(null);

  protected readonly id = `slider-${nextId++}`;
  protected readonly steps = computed(() =>
    Array.from({ length: this.max() - this.min() + 1 }, (_, i) => this.min() + i),
  );
  protected readonly position = computed(
    () => this.value() ?? Math.round((this.min() + this.max()) / 2),
  );
  protected readonly fill = computed(
    () => ((this.position() - this.min()) / (this.max() - this.min())) * 100,
  );

  // Also bound to pointerup: clicking the thumb without dragging fires no
  // input event, but it is still a deliberate choice of the midpoint.
  protected commit(event: Event) {
    this.value.set(Number((event.target as HTMLInputElement).value));
  }
}
