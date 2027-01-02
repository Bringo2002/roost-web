const KEY = 'onboarding_completed';
// Covers browsers where storage can't be written, so Skip can't loop back.
let doneThisVisit = false;

export function onboardingDone(): boolean {
  if (doneThisVisit) return true;
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    return true;
  }
}

export function finishOnboarding(): void {
  doneThisVisit = true;
  try {
    localStorage.setItem(KEY, 'true');
  } catch {
    /* shown again on the next visit */
  }
}

/** Kenya's tiers, from the app's country config. `search` is what the search box understands. */
export const BUDGETS = [
  { title: 'Under KES 15,000', badge: 'Budget Friendly', desc: 'Affordable studio & bedsitter listings', search: 'under 15000' },
  { title: 'KES 15k – 30k', badge: 'Popular', desc: 'Standard 1BR & 2BR apartments', search: '15000 to 30000' },
  { title: 'KES 30k – 60k', badge: 'Premium', desc: 'Modern 2BR & 3BR in prime areas', search: '30000 to 60000' },
  { title: 'KES 60,000+', badge: 'Luxury', desc: 'High-end penthouses & serviced units', search: 'over 60000' },
];

export const HOUSE_CHOICES = [
  { title: 'Bedsitter', desc: 'Compact & affordable', search: 'bedsitter' },
  { title: 'Studio', desc: 'Open plan layout', search: 'studio' },
  { title: '1 Bedroom', desc: 'Separate living area', search: '1 bedroom' },
  { title: '2 Bedroom', desc: 'Ideal for sharing/couples', search: '2 bedroom' },
  { title: '3 Bedroom+', desc: 'Spacious family homes', search: '3 bedroom' },
  { title: 'Any', desc: 'Show all property types', search: '' },
];

export const TIMEFRAMES = [
  { title: 'Immediately', desc: 'Ready to view and sign today' },
  { title: 'Within 2 Weeks', desc: 'Planning ahead for next move' },
  { title: 'This Month', desc: 'Exploring current month availability' },
  { title: 'Just Browsing', desc: 'Checking Nairobi market prices' },
];
