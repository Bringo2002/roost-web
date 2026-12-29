/** wa.me wants international digits only: no "+", spaces or trunk "0". */
export function whatsappNumber(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^2540/, '254').replace(/^0/, '254');
}
