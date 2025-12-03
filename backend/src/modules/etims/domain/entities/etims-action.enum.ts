/**
 * ETIMS Action Enumeration
 * Represents the various actions that can be performed on an invoice in ETIMS
 */
export enum EtimsAction {
  /** Submit invoice to ETIMS */
  SUBMIT = 'SUBMIT',
  /** Retry failed submission */
  RETRY = 'RETRY',
  /** Check invoice status */
  STATUS_CHECK = 'STATUS_CHECK',
  /** Validate invoice data before submission */
  VALIDATE = 'VALIDATE',
  /** Handle error response */
  ERROR = 'ERROR',
}

