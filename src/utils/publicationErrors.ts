// Maps the backend's publication violations onto the wizard's fields, exactly
// as the Android app does, so each problem is shown next to the field to fix.

interface Violation {
  field: string;
  message: string;
}

const WIZARD_TARGETS: Record<string, { step: number; key: string }> = {
  imageUrls: { step: 0, key: 'photos' },
  title: { step: 1, key: 'title' },
  price: { step: 1, key: 'price' },
  location: { step: 2, key: 'locationText' },
  coordinates: { step: 2, key: 'gps' },
  landlordPhone: { step: 4, key: 'phone' },
  caretakerName: { step: 4, key: 'caretakerName' },
  caretakerPhone: { step: 4, key: 'caretakerPhone' },
};

export interface WizardPublicationErrors {
  /** Field key to message, ready to show beside the field. First message per field wins. */
  errors: Record<string, string>;
  /** The earliest step that has an error, or null if none map to a field. */
  firstStep: number | null;
  /** Problems that don't belong to any one field. */
  unplacedMessages: string[];
}

export function wizardPublicationErrors(violations: Violation[]): WizardPublicationErrors {
  const errors: Record<string, string> = {};
  const unplacedMessages: string[] = [];
  let firstStep: number | null = null;

  for (const violation of violations) {
    const target = WIZARD_TARGETS[violation.field];
    if (!target) {
      unplacedMessages.push(violation.message);
      continue;
    }
    if (!(target.key in errors)) errors[target.key] = violation.message;
    if (firstStep === null || target.step < firstStep) firstStep = target.step;
  }
  return { errors, firstStep, unplacedMessages };
}
