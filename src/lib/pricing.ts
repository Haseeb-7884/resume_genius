// Single source for plan prices — was previously duplicated as separate
// magic numbers/strings in the payments route and the checkout page,
// which could drift out of sync with each other. Still TODOs pending a
// real pricing decision with the client (see payments/initiate route
// notes) — STANDARD_PRICE_PKR in particular is a rough placeholder
// (~half of Premium) with no checkout flow wired up to it yet. Change it
// here once a real number exists; nothing else needs to change.
export const STANDARD_PRICE_PKR = 799;
export const STANDARD_PRICE_LABEL = `PKR ${STANDARD_PRICE_PKR.toLocaleString('en-US')}`;

export const PREMIUM_PRICE_PKR = 1499;
export const PREMIUM_PRICE_LABEL = `PKR ${PREMIUM_PRICE_PKR.toLocaleString('en-US')}`;

export const BILLING_PERIOD = 'per month';
