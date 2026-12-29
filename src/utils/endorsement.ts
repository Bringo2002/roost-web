import type { HostedListing } from '../types/hosting';
import { whatsappNumber } from './phone';


/**
 * A WhatsApp link with the app's endorsement request. Without an owner number,
 * WhatsApp asks who to send it to.
 */
export function endorsementShareUrl(listing: HostedListing, token: string, origin: string): string {
  const ownerName = listing.ownerVerifyName || 'Landlord';
  const title = listing.title || 'a property';
  const link = `${origin}/endorse?token=${encodeURIComponent(token)}`;
  const message = `Hi ${ownerName}, I listed ${title} on Roost. Please open the link below to confirm me as your caretaker & grant the Landlord Endorsement trust badge:\n\n${link}`;
  return `https://wa.me/${whatsappNumber(listing.ownerVerifyPhone ?? '')}?text=${encodeURIComponent(message)}`;
}
