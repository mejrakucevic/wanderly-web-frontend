import type { ActivityCategory } from './types';

/** Plan sections and their icons (Material Symbols names), the same as in the app. */
export type PlanCategory = {
  id: ActivityCategory;
  title: string;
  noun: string;
  icon: string;
  titlePlaceholder: string;
  dateLabel: string;
  endDateLabel?: string;
  timeLabel: string;
  icons: { id: string; symbol: string; label: string }[];
};

export const PLAN_CATEGORIES: PlanCategory[] = [
  { id: 'stay', title: 'Stays', noun: 'stay', icon: 'hotel', titlePlaceholder: 'Hotel, apartment or hostel name', dateLabel: 'Check-in', endDateLabel: 'Check-out', timeLabel: 'Check-in time', icons: [
    { id: 'hotel', symbol: 'hotel', label: 'Hotel' }, { id: 'apartment', symbol: 'apartment', label: 'Apartment' }, { id: 'hostel', symbol: 'bed', label: 'Hostel' },
    { id: 'lodge', symbol: 'cabin', label: 'Lodge' }, { id: 'camping', symbol: 'camping', label: 'Camping' },
  ] },
  { id: 'transport', title: 'Transport', noun: 'transport', icon: 'flight', titlePlaceholder: 'Flight Sarajevo → Lisbon, FlixBus to Porto…', dateLabel: 'Departure', timeLabel: 'Departure time', icons: [
    { id: 'plane', symbol: 'flight', label: 'Plane' }, { id: 'train', symbol: 'train', label: 'Train' }, { id: 'bus', symbol: 'directions_bus', label: 'Bus' },
    { id: 'car', symbol: 'directions_car', label: 'Car' }, { id: 'ferry', symbol: 'directions_boat', label: 'Ferry' }, { id: 'taxi', symbol: 'local_taxi', label: 'Taxi' },
  ] },
  { id: 'activity', title: 'Activities', noun: 'activity', icon: 'confirmation_number', titlePlaceholder: 'Museum, tour, concert…', dateLabel: 'Date', timeLabel: 'Start time', icons: [
    { id: 'museum', symbol: 'museum', label: 'Museum' }, { id: 'walk', symbol: 'directions_walk', label: 'Walk' }, { id: 'hike', symbol: 'hiking', label: 'Hike' },
    { id: 'movie', symbol: 'movie', label: 'Movie' }, { id: 'show', symbol: 'theater_comedy', label: 'Show' }, { id: 'beach', symbol: 'beach_access', label: 'Beach' },
    { id: 'tour', symbol: 'tour', label: 'Tour' }, { id: 'sport', symbol: 'sports_soccer', label: 'Sport' },
  ] },
  { id: 'food', title: 'Food & drinks', noun: 'restaurant', icon: 'restaurant', titlePlaceholder: 'Restaurant or café', dateLabel: 'Date', timeLabel: 'Reservation time', icons: [
    { id: 'restaurant', symbol: 'restaurant', label: 'Restaurant' }, { id: 'cafe', symbol: 'local_cafe', label: 'Café' },
    { id: 'bar', symbol: 'local_bar', label: 'Bar' }, { id: 'fast-food', symbol: 'fastfood', label: 'Fast food' },
  ] },
  { id: 'other', title: 'Other', noun: 'item', icon: 'more_horiz', titlePlaceholder: 'Insurance, SIM card, visa…', dateLabel: 'Date', timeLabel: 'Time', icons: [
    { id: 'documents', symbol: 'description', label: 'Documents' }, { id: 'insurance', symbol: 'health_and_safety', label: 'Insurance' },
    { id: 'sim', symbol: 'sim_card', label: 'SIM card' }, { id: 'shopping', symbol: 'shopping_bag', label: 'Shopping' },
  ] },
];

export function planCategory(id: string): PlanCategory {
  return PLAN_CATEGORIES.find((category) => category.id === id) ?? PLAN_CATEGORIES[PLAN_CATEGORIES.length - 1];
}

const DEFAULT_TITLES: Record<ActivityCategory, string> = { stay: 'Stay', transport: 'Transport', activity: 'Activity', food: 'Food & drinks', other: 'Other' };

/** The name used when none is typed (like the app): the chosen icon ("Train"), else the place, else the section ("Transport"). */
export function defaultPlanTitle(categoryId: string, icon: string | null, placeName?: string | null) {
  const category = planCategory(categoryId);
  return category.icons.find((choice) => choice.id === icon)?.label
    ?? (placeName?.trim() || null)
    ?? DEFAULT_TITLES[category.id];
}

/** The symbol for a plan item: the icon the user picked, or its section's default. */
export function planItemSymbol(item: { category: string; icon?: string | null }): string {
  const category = planCategory(item.category);
  return category.icons.find((choice) => choice.id === item.icon)?.symbol ?? category.icon;
}

/** "3 Jun → 6 Jun" for stays, "3 Jun · 14:30" when there's a time, otherwise "3 Jun". */
export function itemWhen(item: { activity_date: string; end_date?: string | null; start_time?: string | null }, format: (iso: string) => string) {
  if (item.end_date && item.end_date !== item.activity_date) return `${format(item.activity_date)} → ${format(item.end_date)}`;
  return item.start_time ? `${format(item.activity_date)} · ${item.start_time.slice(0, 5)}` : format(item.activity_date);
}
