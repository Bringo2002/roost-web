/**
 * The facts the legal pages state, in one place so a rename or a changed
 * retention period is a one-line edit and the privacy policy and the
 * deletion page can never disagree with each other.
 *
 * The retention numbers mirror what the backend actually does. If the
 * backend changes, change them here in the same release.
 */
export const LEGAL = {
  appName: 'Roost',
  /** Publisher named in the policy. Update together with the app name. */
  companyName: 'Roost Technologies Ltd',

  /**
   * TODO(launch): replace with the real privacy mailbox before the policy
   * is shown to Google Play. ".invalid" can never receive mail.
   */
  privacyEmail: 'privacy@your-domain.invalid',

  /** Shown at the top of the policy. Update whenever the text changes. */
  policyLastUpdated: '25 November 2026',

  /** Days between asking for deletion and the account being erased. */
  deletionGraceDays: 14,
  /** Days after erasure that uploaded files stay in storage before removal. */
  fileRetentionDays: 30,
  /** Months a move-in inspection is kept after it is completed. */
  inspectionRetentionMonths: 24,
  /**
   * TODO(verify): days automated database backups are kept. Confirm the
   * RDS "backup retention period" setting and make this match it.
   */
  backupRetentionDays: 7,
} as const;
