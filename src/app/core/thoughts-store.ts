import { inject, Injectable, signal } from '@angular/core';
import { ParsedAddress } from './address';
import { Auth } from './auth';

export const CATEGORIES = [
  {
    id: 'exterior',
    label: 'Exterior',
    question: 'Does this home have curb appeal?',
    details: 'Curb appeal, landscaping, exterior condition, entrance',
    icon: 'assets/exterior_icon.png',
  },
  {
    id: 'interior',
    label: 'Interior',
    question: 'Is this home move-in ready?',
    details: 'Finishes, condition, kitchen, bathrooms, overall feel',
    icon: 'assets/interior_icon.png',
  },
  {
    id: 'layout',
    label: 'Layout',
    question: 'How well does this home flow and function?',
    details: 'Room arrangement, openness, size, awkward spaces',
    icon: 'assets/layout_icon.png',
  },
  {
    id: 'property',
    label: 'Property',
    question: 'How is the outdoor space?',
    details: 'Yard, lot size, backyard, privacy, patio/deck',
    icon: 'assets/property_icon.png',
  },
  {
    id: 'location',
    label: 'Location',
    question: 'How is the area where this home is located?',
    details: 'Neighborhood, surroundings, convenience, setting',
    icon: 'assets/location_icon.png',
  },
  {
    id: 'value',
    label: 'Value',
    question: 'Does the price feel worth it?',
    details: "Listing price, what you're getting, overall value",
    icon: 'assets/value_icon.png',
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export interface ThoughtsEntry {
  ratings: Record<CategoryId, number>;
  comment: string;
  // Whether the user has been inside the home (open house or private showing).
  toured: boolean;
  // ISO timestamp, set by the store when the thoughts are submitted.
  submittedAt: string;
  // Set by the store from the signed-in account.
  username: string;
}

export interface ThoughtComment {
  username: string;
  // ISO timestamp, kept to the minute so it can read as "3 hours ago".
  date: string;
  text: string;
  toured: boolean;
}

export interface ThoughtsSummary {
  score: number;
  ratings: Record<CategoryId, number>;
  comments: ThoughtComment[];
}

// Placeholder until summaries come from a backend; every home shows the same numbers.
const MOCK_SUMMARY: Omit<ThoughtsSummary, 'score'> = {
  ratings: { exterior: 4.1, interior: 3.2, layout: 3.8, property: 2.9, location: 4.4, value: 3.0 },
  comments: [
    {
      username: 'maplestreet_mia',
      date: '2024-06-01T14:20:00Z',
      text: 'Love the curb appeal, but the kitchen needs a full redo.',
      toured: true,
    },
    {
      username: 'househunter88',
      date: '2024-06-02T09:05:00Z',
      text: 'Great street and close to everything. Backyard is tiny though.',
      toured: false,
    },
    {
      username: 'first_time_frank',
      date: '2024-06-03T18:42:00Z',
      text: 'Feels overpriced for how much work the bathrooms need.',
      toured: true,
    },
    {
      username: 'porchlight',
      date: '2024-06-04T11:30:00Z',
      text: 'Open floor plan flows really well. Would definitely tour this one.',
      toured: false,
    },
  ],
};

// In-memory only for now: thoughts reset whenever the side panel reloads.
@Injectable({ providedIn: 'root' })
export class ThoughtsStore {
  private readonly auth = inject(Auth);
  private readonly entries = signal<Record<string, ThoughtsEntry>>({});

  // The signed-in user's own thoughts on the home, if they've given any.
  thoughtsFor(address: ParsedAddress): ThoughtsEntry | null {
    const username = this.auth.username();
    return username ? (this.entries()[keyFor(username, address)] ?? null) : null;
  }

  summaryFor(address: ParsedAddress): ThoughtsSummary {
    const scores = Object.values(MOCK_SUMMARY.ratings);
    const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;

    // Until thoughts come from a backend, the user's own comment is merged into
    // the mock list so it shows up alongside everyone else's.
    const own = this.thoughtsFor(address);
    const comments = own?.comment
      ? [
          { username: own.username, text: own.comment, date: own.submittedAt, toured: own.toured },
          ...MOCK_SUMMARY.comments,
        ]
      : MOCK_SUMMARY.comments;

    return { ...MOCK_SUMMARY, score, comments };
  }

  submit(address: ParsedAddress, thoughts: Omit<ThoughtsEntry, 'submittedAt' | 'username'>) {
    const username = this.auth.username();
    if (!username) {
      throw new Error('Thoughts can only be submitted from an account with a username.');
    }
    const entry = { ...thoughts, username, submittedAt: new Date().toISOString() };
    this.entries.update((entries) => ({ ...entries, [keyFor(username, address)]: entry }));
  }
}

// Keyed on the address rather than the URL so the same home listed on several
// sites shares one set of thoughts, and on the user so each account has its own.
function keyFor(username: string, { line, state, zip }: ParsedAddress): string {
  return [username, line, state, zip].join('|').toLowerCase();
}
