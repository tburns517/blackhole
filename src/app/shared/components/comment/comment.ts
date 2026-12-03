import { Component, computed, input, model } from '@angular/core';

let nextId = 0;

@Component({
  selector: 'app-comment',
  templateUrl: './comment.html',
  styleUrl: './comment.css',
})
export class Comment {
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly maxLength = input(300);
  readonly disabled = input(false);
  readonly value = model('');

  protected readonly id = `comment-${nextId++}`;
  protected readonly remaining = computed(() => this.maxLength() - this.value().length);

  protected update(event: Event) {
    this.value.set((event.target as HTMLTextAreaElement).value);
  }
}
