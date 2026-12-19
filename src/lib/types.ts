/** Shapes returned by the Wanderly web backend (wanderly-backend, MongoDB). */
export type Role = 'owner' | 'editor' | 'viewer';
export type User = { id: string; email: string };
export type Session = { access_token: string; token_type: 'bearer'; expires_at: number };
export type AuthResult = { user: User; session: Session };

export type Trip = {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  description: string | null;
  cover_image_path: string | null;
  /** Signed link to the cover photo, or null for the colored placeholder. */
  cover_url: string | null;
  budget: number;
  currency: string;
  role: Role;
  created_at: string;
  updated_at: string;
};

export type ActivityCategory = 'stay' | 'transport' | 'activity' | 'food' | 'other';
export type Activity = {
  id: string;
  trip_id: string;
  category: ActivityCategory;
  title: string;
  description: string | null;
  activity_date: string;
  end_date: string | null;
  start_time: string | null;
  cost: number | null;
  icon: string | null;
  sort_order: number;
  place: Place | null;
};

export const EXPENSE_CATEGORIES = ['accommodation', 'transport', 'food', 'activities', 'other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type SplitType = 'equal' | 'exact' | 'percent';
export type Share = { user_id: string; amount: number; amount_in_base: number; percent: number | null };
export type Expense = {
  id: string;
  trip_id: string;
  user_id: string;
  title: string;
  amount: number;
  currency: string | null;
  category: ExpenseCategory;
  expense_date: string;
  paid_by: string | null;
  split_type: SplitType | null;
  shares: Share[];
  amount_in_base: number | null;
  fx: { base: string; rate: number; rate_date: string; source: string } | null;
  is_settlement: boolean;
};
export type Split =
  | { type: 'equal'; user_ids: string[] }
  | { type: 'exact'; shares: { user_id: string; amount: number }[] }
  | { type: 'percent'; shares: { user_id: string; percent: number }[] };

export type Balances = {
  currency: string;
  total_spent: number;
  members: { user_id: string; email: string | null; paid: number; share: number; balance: number }[];
  settle_up: { from_user_id: string; from_email: string | null; to_user_id: string; to_email: string | null; amount: number }[];
};

export type Visibility = 'private' | 'trip' | 'public';
export type DiaryEntry = {
  id: string;
  trip_id: string;
  user_id: string;
  title: string;
  content: string;
  entry_date: string;
  visibility: Visibility;
  place: Place | null;
  /** When the author posted it to the Wanderly feed; null when it isn't there. */
  posted_at: string | null;
  created_at: string;
};

/** What others see of a person in the feed (never their email). */
export type PersonSummary = { id: string; name: string; username: string | null; avatar_url: string | null };
/** GET /api/people/:id. With limited (private, not friends) bio, posts, countries and trips_completed are null. */
export type Person = PersonSummary & {
  private: boolean; limited: boolean; relationship: 'self' | 'friends' | 'request_sent' | 'request_received' | 'none'; request_id: string | null;
  bio: string | null; posts: number | null; countries: string[] | null; trips_completed: number | null;
};
export type PersonFound = PersonSummary & { posts: number };
export type FeedPost = {
  id: string; title: string; content: string; entry_date: string; place: Place | null; posted_at: string; mine: boolean;
  author: PersonSummary; photos: { id: string; url: string | null }[];
};

export type Member = { user_id: string; email: string | null; role: Role; joined_at: string };
export type Invite = { id: string; role: 'editor' | 'viewer'; max_uses: number | null; uses: number; expires_at: string; token?: string };
export type InvitePreview = {
  trip: { id: string; title: string; destination: string; start_date: string; end_date: string };
  role: 'editor' | 'viewer';
  expires_at: string;
  already_member: boolean;
};
export type ShareLink = {
  id: string; label: string | null; show_plan: boolean; show_diary: boolean;
  expires_at: string | null; view_count: number; last_viewed_at: string | null; created_at: string; token?: string;
};
export type PublicTrip = {
  trip: Pick<Trip, 'title' | 'destination' | 'start_date' | 'end_date' | 'description' | 'cover_image_path' | 'cover_url'>;
  plan: Pick<Activity, 'category' | 'icon' | 'title' | 'description' | 'activity_date' | 'end_date' | 'start_time' | 'place'>[] | null;
  diary: Pick<DiaryEntry, 'title' | 'content' | 'entry_date' | 'place'>[] | null;
};
/** A photo in a diary entry; `url` is a signed link (about an hour). */
export type DiaryPhoto = { id: string; entry_id: string; user_id: string; storage_path: string; sort_order: number; url: string | null; created_at: string };
export type Country = { id: string; country_code: string; status: 'visited' | 'wishlist'; visited_at: string | null; created_at?: string };

/** A pinned place on a plan item or diary entry. */
export type Place = { name: string; address?: string | null; lat: number; lng: number; country_code?: string | null; provider_id?: string | null };
export type PlaceResult = Place & { provider_id: string; kind: string | null };

/** A packing or to-do list of a trip. `personal` lists are only for their creator. */
export type ChecklistItem = {
  id: string;
  text: string;
  checked: boolean;
  quantity: number;
  category: string | null;
  assigned_to: string | null;
  checked_by: string | null;
  checked_at: string | null;
};
export type Checklist = {
  id: string;
  trip_id: string;
  user_id: string;
  title: string;
  kind: 'packing' | 'todo';
  personal: boolean;
  items: ChecklistItem[];
  can_edit: boolean;
  created_at: string;
};
export type ChecklistTemplate = {
  id: string;
  title: string;
  kind: 'packing' | 'todo';
  description: string;
  items: { text: string; category: string; quantity?: number }[];
};

/** A city I have been to or want to visit (OpenStreetMap place). */
export type City = {
  id: string;
  place_id: string;
  name: string;
  country_code: string;
  region: string | null;
  latitude: number;
  longitude: number;
  status: 'visited' | 'wishlist';
  visited_at: string | null;
  created_at: string;
};
/** A result of the city search (GET /api/places/search). */
export type CityResult = Pick<City, 'place_id' | 'name' | 'country_code' | 'region' | 'latitude' | 'longitude'>;

/** Explore (GET /api/explore/...), same shapes as the app's backend. */
export type Weather = { temperature_c: number; text: string; emoji: string; local_time: string; timezone: string | null };
export type WikiSummary = { title: string; description: string | null; extract: string | null; image: string | null; thumbnail: string | null; url: string | null };
export type Holiday = { date: string; name: string; local_name: string; country_code: string };
export type ExploreCountry = {
  code: string; name: string; capital: string | null; capital_coordinates: { latitude: number; longitude: number } | null;
  population: number | null; languages: string[]; currencies: string[];
  about: WikiSummary | null; weather: Weather | null; holidays: Holiday[]; sources: string[];
};
export type ExplorePlace = WikiSummary & { weather: Weather | null; sources: string[] };
export type Destination = { title: string; country_code: string; theme: string; name: string; description: string | null; extract: string | null; image: string | null; url: string | null };
export type Featured = { themes: { id: string; label: string; emoji: string }[]; destinations: Destination[]; sources: string[] };
