import type { Property } from './property';
import { parseAmount } from './listing';

/** The applications table's text columns are varchar(255). */
export const APPLICATION_TEXT_MAX = 255;

/** What the backend returns for an application (it has no applicant field by design). */
export interface Application {
  id: number;
  property: Property;
  fullName: string;
  nationalId: string;
  employmentStatus: string;
  monthlyIncome: number;
  /** PENDING until the host approves or rejects it. */
  status: string;
  createdAt: string | null;
}

export interface ApplicationRequest {
  propertyId: number;
  fullName: string;
  nationalId?: string;
  employmentStatus?: string;
  monthlyIncome?: number;
}

/** The values sent as `employmentStatus`; the labels are the same. */
export const EMPLOYMENT_OPTIONS = ['Employed', 'Self-employed', 'Student', 'Unemployed', 'Other'] as const;
export type EmploymentOption = (typeof EMPLOYMENT_OPTIONS)[number];

/** What the apply form holds, as typed. */
export interface ApplicationForm {
  fullName: string;
  nationalId: string;
  employment: EmploymentOption | null;
  income: string;
}

export type ApplicationErrors = Partial<Record<'fullName' | 'nationalId' | 'income', string>>;

/** "12,000" and "12000.50" both work; anything else isn't a number. */
export function parseIncome(text: string): number | null {
  return parseAmount(text.trim().replace(/,/g, ''));
}

/** Same rules and messages as the app's apply screen (which mirror the backend's). */
export function validateApplication(form: ApplicationForm): ApplicationErrors {
  const errors: ApplicationErrors = {};
  const tooLong = `Keep this under ${APPLICATION_TEXT_MAX} characters`;

  const name = form.fullName.trim();
  if (name === '') errors.fullName = 'Enter your full name';
  else if (name.length > APPLICATION_TEXT_MAX) errors.fullName = tooLong;

  if (form.nationalId.trim().length > APPLICATION_TEXT_MAX) errors.nationalId = tooLong;

  const income = form.income.trim();
  if (income !== '') {
    const amount = parseIncome(income);
    if (amount === null || amount < 0) errors.income = 'Enter an amount of 0 or more';
  }
  return errors;
}

/** Blank optional fields are left out, as the backend defaults them. */
export function buildApplicationRequest(propertyId: number, form: ApplicationForm): ApplicationRequest {
  const nationalId = form.nationalId.trim();
  const income = parseIncome(form.income);
  return {
    propertyId,
    fullName: form.fullName.trim(),
    ...(nationalId !== '' ? { nationalId } : {}),
    ...(form.employment !== null ? { employmentStatus: form.employment } : {}),
    ...(income !== null ? { monthlyIncome: income } : {}),
  };
}

/**
 * Whether the signed-in person may apply: the listing must be open and not
 * their own. (Compared by id: the property response no longer carries the
 * owner's email.)
 */
export function canApplyFor(property: Property, viewerId: number | undefined): boolean {
  if (viewerId === undefined) return false;
  if (!property.available) return false;
  return property.owner?.id !== viewerId;
}
