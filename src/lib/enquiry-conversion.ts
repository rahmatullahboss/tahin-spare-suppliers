/** Conversion is opt-in on the explicit persisted-enquiry response contract. */
export function isAcceptedEnquiryLead(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return result.ok === true && result.leadAccepted === true;
}
