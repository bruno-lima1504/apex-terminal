/** Body of every error response: one shape for validation, auth and domain errors. */
export interface ErrorResponse {
  statusCode: number;
  /** Stable, machine-readable code, e.g. VALIDATION_ERROR or SLOT_ALREADY_BOOKED. */
  code: string;
  message: string;
  /** Only on VALIDATION_ERROR: one entry per invalid field. */
  errors?: FieldError[];
}

export interface FieldError {
  field: string;
  message: string;
}
