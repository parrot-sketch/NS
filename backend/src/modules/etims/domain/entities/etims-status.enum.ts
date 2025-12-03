/**
 * ETIMS Status Enumeration
 * Represents the various states of an invoice in the ETIMS system
 */
export enum EtimsStatus {
  /** Invoice has not been submitted to ETIMS yet */
  PENDING = 'PENDING',
  /** Invoice has been submitted to ETIMS and is awaiting validation */
  SUBMITTED = 'SUBMITTED',
  /** Invoice has been validated and accepted by KRA */
  VALIDATED = 'VALIDATED',
  /** Invoice submission failed or was rejected by KRA */
  FAILED = 'FAILED',
  /** Invoice submission is being retried */
  RETRYING = 'RETRYING',
}

