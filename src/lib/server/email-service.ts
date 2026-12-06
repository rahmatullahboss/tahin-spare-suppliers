import { Resend } from "resend";
import type {
  Attachment,
  GetReceivingEmailResponseSuccess,
  WebhookEventPayload
} from "resend";
import type { RuntimeEnv } from "./env";

export interface EmailResult {
  id: string;
  resendId: string;
}

export interface BulkEmailResult extends EmailResult {
  to: string;
}

export interface InlineEmailImageInput {
  id: string;
  filename: string;
  contentType: string;
  contentBase64: string;
  size?: number;
}

export interface EmailFileAttachmentInput {
  id?: string;
  filename: string;
  contentType: string;
  contentBase64: string;
  size?: number;
}

export interface SendEmailInput {
  to: string | string[];
  cc?: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  headers?: Record<string, string>;
  inlineImages?: InlineEmailImageInput[];
  fileAttachments?: EmailFileAttachmentInput[];
  idempotencyKey?: string;
}

export interface SendBulkEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  headers?: Record<string, string>;
  inlineImages?: InlineEmailImageInput[];
  fileAttachments?: EmailFileAttachmentInput[];
  idempotencyKey?: string;
}

const ALLOWED_INLINE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);
const MAX_INLINE_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_INLINE_IMAGE_COUNT = 5;
const MAX_FILE_ATTACHMENT_SIZE = 20 * 1024 * 1024;
const MAX_FILE_ATTACHMENT_COUNT = 10;
const MAX_TOTAL_ATTACHMENT_ENCODED_SIZE = 40 * 1024 * 1024;
const DEFAULT_FROM = "Tahin Spare Suppliers <sales@tahinspare.com>";
const DEFAULT_INBOUND_FORWARD_TO = "tahin591@gmail.com";
export const MAX_RECIPIENTS_PER_EMAIL = 50;
export const MAX_BULK_RECIPIENTS = 100;
export const MAX_BULK_RECIPIENTS_WITH_ATTACHMENTS = 40;
const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRIVATE_BULK_CONCURRENCY = 5;
const PRIVATE_BULK_THROTTLE_MS = 600;

export function normalizeEmailAddresses(
  value: unknown,
  maxRecipients: number = MAX_RECIPIENTS_PER_EMAIL
): string[] {
  const parts = (Array.isArray(value) ? value : [value])
    .flatMap((item) => typeof item === "string" ? item.split(/[;,\n]+/) : [])
    .map((item) => item.trim())
    .filter(Boolean);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const address of parts) {
    if (!EMAIL_ADDRESS_PATTERN.test(address)) {
      throw new Error(`Invalid email address: ${address}`);
    }
    const key = address.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(address);
    if (unique.length > maxRecipients) {
      throw new Error(`Maximum ${maxRecipients} recipients are allowed per field.`);
    }
  }
  return unique;
}

export function buildBulkEmailPayloads(input: SendBulkEmailInput) {
  const recipients = normalizeEmailAddresses(input.to, MAX_BULK_RECIPIENTS);
  if (recipients.length < 2) {
    throw new Error("Bulk email requires at least two recipients.");
  }

  return recipients.map((recipient) => ({
    from: input.from ?? DEFAULT_FROM,
    to: [recipient],
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: input.replyTo,
    headers: input.headers,
  }));
}

export function getBulkRecipientLimit(input: {
  inlineImages?: InlineEmailImageInput[];
  fileAttachments?: EmailFileAttachmentInput[];
}): number {
  const hasAttachments =
    (input.inlineImages?.length ?? 0) > 0
    || (input.fileAttachments?.length ?? 0) > 0;

  return hasAttachments
    ? MAX_BULK_RECIPIENTS_WITH_ATTACHMENTS
    : MAX_BULK_RECIPIENTS;
}

export function getResendClient(env: RuntimeEnv): Resend {
  if (!env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  return new Resend(env.RESEND_API_KEY);
}

function normalizeBase64(contentBase64: string): string {
  return contentBase64.replace(/\s/g, "");
}

function isCanonicalBase64(value: string): boolean {
  return value.length > 0 && value.length % 4 === 0 &&
    /^[A-Za-z0-9+/]*={0,2}(?![\s\S])/.test(value);
}

function validateBase64(contentBase64: string): { content: string; bytes: number } {
  // Browser-generated Base64 is normally canonical. Validate it directly;
  // only scan for whitespace if the canonical check fails.
  let normalized = contentBase64;
  if (!isCanonicalBase64(normalized)) {
    normalized = normalizeBase64(contentBase64);
    if (normalized === contentBase64 || !isCanonicalBase64(normalized)) {
      throw new Error("Invalid attachment content.");
    }
  }

  const padding = normalized.endsWith("==") ? 2 : normalized.endsWith("=") ? 1 : 0;
  return { content: normalized, bytes: Math.floor((normalized.length * 3) / 4) - padding };
}

function sanitizeAttachmentFilename(filename: string, fallback: string): string {
  const cleanName = filename.replace(/[^\w.\- ()]/g, "").trim();
  return cleanName || fallback;
}

function getReferencedInlineImageIds(body: string): Set<string> {
  const ids = new Set<string>();
  const cidPattern = /<img\b[^>]*\bsrc=["']cid:([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null = cidPattern.exec(body);

  while (match) {
    try {
      ids.add(decodeURIComponent(match[1]));
    } catch {
      throw new Error("Invalid inline image id.");
    }
    match = cidPattern.exec(body);
  }

  return ids;
}

export function filterReferencedInlineImages(
  body: string,
  inlineImages: InlineEmailImageInput[] = []
): InlineEmailImageInput[] {
  const referencedIds = getReferencedInlineImageIds(body);
  return inlineImages.filter((image) => referencedIds.has(image.id));
}

export function prepareInlineImageAttachments(
  body: string,
  inlineImages: InlineEmailImageInput[] = []
): Attachment[] {
  if (inlineImages.length > MAX_INLINE_IMAGE_COUNT) {
    throw new Error(`Maximum ${MAX_INLINE_IMAGE_COUNT} inline images are allowed.`);
  }

  const referencedIds = getReferencedInlineImageIds(body);
  const attachments: Attachment[] = [];

  for (const image of inlineImages) {
    if (!referencedIds.has(image.id)) continue;

    if (!/^[a-zA-Z0-9._-]{1,128}$/.test(image.id)) {
      throw new Error("Invalid inline image id.");
    }

    if (!ALLOWED_INLINE_IMAGE_TYPES.has(image.contentType)) {
      throw new Error(`Unsupported inline image type: ${image.contentType}`);
    }

    if (!image.contentBase64) {
      throw new Error("Inline image content is missing.");
    }

    const validated = validateBase64(image.contentBase64);
    if (validated.bytes > MAX_INLINE_IMAGE_SIZE) {
      throw new Error("Inline image is too large. Maximum size is 8MB.");
    }

    attachments.push({
      filename: sanitizeAttachmentFilename(image.filename, `${image.id}.jpg`),
      content: validated.content,
      contentType: image.contentType,
      contentId: image.id
    });
  }

  return attachments;
}

export function prepareFileAttachments(
  fileAttachments: EmailFileAttachmentInput[] = []
): Attachment[] {
  if (fileAttachments.length > MAX_FILE_ATTACHMENT_COUNT) {
    throw new Error(`Maximum ${MAX_FILE_ATTACHMENT_COUNT} files can be attached.`);
  }

  const attachments: Attachment[] = [];

  for (const file of fileAttachments) {
    if (!file.contentBase64) {
      throw new Error("Attachment content is missing.");
    }

    const validated = validateBase64(file.contentBase64);
    if (validated.bytes > MAX_FILE_ATTACHMENT_SIZE) {
      throw new Error("Attachment is too large. Maximum size is 20MB per file.");
    }

    attachments.push({
      filename: sanitizeAttachmentFilename(file.filename, "attachment"),
      content: validated.content,
      contentType: file.contentType || "application/octet-stream",
    });
  }

  return attachments;
}

export function prepareEmailAttachments(
  body: string,
  inlineImages: InlineEmailImageInput[] = [],
  fileAttachments: EmailFileAttachmentInput[] = []
): Attachment[] {
  const attachments = [
    ...prepareInlineImageAttachments(body, inlineImages),
    ...prepareFileAttachments(fileAttachments)
  ];
  const totalEncodedSize = attachments.reduce((total, attachment) => {
    if (typeof attachment.content !== "string") {
      throw new Error("Invalid attachment content.");
    }

    // All attachments have already been validated and normalized.
    return total + attachment.content.length;
  }, 0);

  if (totalEncodedSize > MAX_TOTAL_ATTACHMENT_ENCODED_SIZE) {
    throw new Error("Attachments are too large. Maximum encoded size is 40MB.");
  }

  return attachments;
}

async function sendPreparedEmail(
  resend: Resend,
  input: Omit<SendEmailInput, "to" | "cc" | "inlineImages" | "fileAttachments"> & {
    to: string[];
    cc: string[];
    attachments: Attachment[];
  }
): Promise<EmailResult> {
  const payload = {
    from: input.from ?? DEFAULT_FROM,
    to: input.to,
    cc: input.cc.length > 0 ? input.cc : undefined,
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: input.replyTo,
    headers: input.headers,
    attachments: input.attachments.length > 0 ? input.attachments : undefined,
  };
  const result = input.idempotencyKey
    ? await resend.emails.send(payload, { idempotencyKey: input.idempotencyKey })
    : await resend.emails.send(payload);

  if (result.error || !result.data?.id) {
    const code = result.error?.name;
    if (code === "daily_quota_exceeded" || code === "monthly_quota_exceeded" || code === "rate_limit_exceeded") {
      // These explicit HTTP 429 rejections are not ambiguous acceptance.
      const error = new Error(code === "daily_quota_exceeded"
        ? "Resend daily email quota exhausted. Retry after midnight UTC."
        : code === "monthly_quota_exceeded"
          ? "Resend monthly email quota exhausted. Check the billing/usage page."
          : "Resend API rate limit reached. Wait briefly before retrying.");
      error.name = "ResendLimitRejected";
      throw error;
    }
    throw new Error(result.error?.message ?? "Resend did not accept the email.");
  }

  return {
    id: crypto.randomUUID(),
    resendId: result.data.id,
  };
}

export async function sendEmail(
  env: RuntimeEnv,
  input: SendEmailInput
): Promise<EmailResult> {
  const resend = getResendClient(env);
  const attachments = prepareEmailAttachments(
    input.html,
    input.inlineImages,
    input.fileAttachments
  );
  const to = normalizeEmailAddresses(input.to);
  const cc = normalizeEmailAddresses(input.cc ?? []);
  if (to.length === 0) throw new Error("At least one recipient is required.");
  if (to.length > 1) {
    throw new Error("Multiple To recipients are not allowed in a single email. Use private bulk sending instead.");
  }

  return sendPreparedEmail(resend, {
    ...input,
    to,
    cc,
    attachments,
  });
}

export async function sendBulkEmails(
  env: RuntimeEnv,
  input: SendBulkEmailInput
): Promise<BulkEmailResult[]> {
  const resend = getResendClient(env);
  const recipients = normalizeEmailAddresses(input.to, MAX_BULK_RECIPIENTS);
  if (recipients.length < 2) {
    throw new Error("Bulk email requires at least two recipients.");
  }

  const recipientLimit = getBulkRecipientLimit(input);
  if (recipients.length > recipientLimit) {
    throw new Error(
      `Maximum ${recipientLimit} recipients are allowed per attachment-enabled bulk request.`
    );
  }

  const hasAttachments = recipientLimit === MAX_BULK_RECIPIENTS_WITH_ATTACHMENTS;
  if (hasAttachments) {
    const attachments = prepareEmailAttachments(
      input.html,
      input.inlineImages,
      input.fileAttachments
    );
    const results: BulkEmailResult[] = [];

    for (let start = 0; start < recipients.length; start += PRIVATE_BULK_CONCURRENCY) {
      const group = recipients.slice(start, start + PRIVATE_BULK_CONCURRENCY);
      const groupResults = await Promise.all(
        group.map(async (recipient, groupIndex) => {
          const recipientIndex = start + groupIndex;
          const idempotencyKey = input.idempotencyKey
            ? `${input.idempotencyKey}/recipient-${recipientIndex + 1}`
            : undefined;
          const result = await sendPreparedEmail(resend, {
            subject: input.subject,
            html: input.html,
            text: input.text,
            from: input.from,
            replyTo: input.replyTo,
            headers: input.headers,
            idempotencyKey,
            to: [recipient],
            cc: [],
            attachments,
          });

          return {
            ...result,
            to: recipient,
          };
        })
      );
      results.push(...groupResults);

      if (start + PRIVATE_BULK_CONCURRENCY < recipients.length) {
        await new Promise((resolve) => setTimeout(resolve, PRIVATE_BULK_THROTTLE_MS));
      }
    }

    return results;
  }

  const payloads = buildBulkEmailPayloads(input);
  const result = input.idempotencyKey
    ? await resend.batch.send(payloads, { idempotencyKey: input.idempotencyKey })
    : await resend.batch.send(payloads);

  if (result.error || !result.data) {
    throw new Error(result.error?.message ?? "Resend did not accept the email batch.");
  }

  const accepted = result.data.data;
  if (
    !Array.isArray(accepted)
    || accepted.length !== payloads.length
    || accepted.some((item) => typeof item?.id !== "string" || !item.id)
  ) {
    throw new Error("Resend did not accept the complete email batch.");
  }

  return payloads.map((payload, index) => ({
    id: crypto.randomUUID(),
    resendId: accepted[index].id,
    to: payload.to[0],
  }));
}

export async function getReceivedEmail(
  env: RuntimeEnv,
  emailId: string
): Promise<GetReceivingEmailResponseSuccess> {
  const resend = getResendClient(env);
  const result = await resend.emails.receiving.get(emailId);

  if (result.error || !result.data) {
    throw new Error(result.error?.message ?? "Failed to retrieve received email");
  }

  return result.data;
}

export async function getReceivedEmailAttachment(
  env: RuntimeEnv,
  emailId: string,
  attachmentId: string
) {
  const resend = getResendClient(env);

  try {
    const result = await resend.emails.receiving.attachments.get({
      emailId,
      id: attachmentId,
    });
    if (!result.error && result.data) return result.data;
  } catch {
    // Fall through to the list endpoint. Resend documents list attachments as
    // the canonical way to obtain attachment metadata + download_url.
  }

  const listResult = await resend.emails.receiving.attachments.list({ emailId });
  if (listResult.error || !listResult.data) {
    throw new Error(listResult.error?.message ?? "Failed to retrieve received attachment");
  }

  const items = Array.isArray(listResult.data)
    ? listResult.data
    : Array.isArray((listResult.data as unknown as { data?: unknown[] }).data)
      ? (listResult.data as unknown as { data: Array<Record<string, unknown>> }).data
      : [];
  const attachment = items.find((item: Record<string, unknown>) => item.id === attachmentId);
  if (!attachment) throw new Error("Received attachment not found");
  return attachment as Awaited<ReturnType<typeof resend.emails.receiving.attachments.get>>["data"] & { download_url: string; content_type?: string };
}

export async function getSentEmailAttachmentByMetadata(
  env: RuntimeEnv,
  emailId: string,
  metadata: { filename: string; contentId?: string }
) {
  const resend = getResendClient(env);
  const listResult = await resend.emails.attachments.list({ emailId });
  if (listResult.error || !listResult.data) {
    throw new Error(listResult.error?.message ?? "Failed to list sent attachments");
  }

  const items = Array.isArray(listResult.data)
    ? listResult.data
    : Array.isArray((listResult.data as unknown as { data?: unknown[] }).data)
      ? (listResult.data as unknown as { data: Array<Record<string, unknown>> }).data
      : [];
  const normalizedContentId = metadata.contentId?.replace(/^<|>$/g, "") ?? "";
  const attachment = items.find((item: Record<string, unknown>) => {
    const filename = typeof item.filename === "string" ? item.filename : "";
    const rawContentId = typeof item.content_id === "string" ? item.content_id : "";
    const contentId = rawContentId.replace(/^<|>$/g, "");
    if (filename !== metadata.filename) return false;
    return !normalizedContentId || !contentId || contentId === normalizedContentId;
  });

  const attachmentId = typeof attachment?.id === "string" ? attachment.id : "";
  if (!attachmentId) {
    throw new Error("Sent attachment not found");
  }

  const result = await resend.emails.attachments.get({ emailId, id: attachmentId });
  if (result.error || !result.data) {
    throw new Error(result.error?.message ?? "Failed to retrieve sent attachment");
  }

  return result.data as typeof result.data & { download_url: string; content_type?: string };
}

export function verifyResendWebhook(
  env: RuntimeEnv,
  payload: string,
  requestHeaders: Headers
): WebhookEventPayload {
  if (!env.RESEND_WEBHOOK_SECRET) {
    throw new Error("RESEND_WEBHOOK_SECRET is not configured");
  }

  const resend = getResendClient(env);
  const verificationRequest = {
    payload,
    headers: {
      id: requestHeaders.get("svix-id") ?? "",
      timestamp: requestHeaders.get("svix-timestamp") ?? "",
      signature: requestHeaders.get("svix-signature") ?? "",
    },
    ["webhook" + "Secret"]: env.RESEND_WEBHOOK_SECRET,
  } as Parameters<typeof resend.webhooks.verify>[0];

  return resend.webhooks.verify(verificationRequest);
}

export function buildInboundForwardRequest(
  emailId: string,
  toEmail: string = DEFAULT_INBOUND_FORWARD_TO
) {
  return {
    emailId,
    to: toEmail,
    from: DEFAULT_FROM,
  };
}

export async function forwardInboundEmail(
  env: RuntimeEnv,
  emailId: string,
  toEmail?: string
): Promise<void> {
  const resend = getResendClient(env);
  const destination = toEmail?.trim() || env.INBOUND_FORWARD_TO?.trim() || DEFAULT_INBOUND_FORWARD_TO;
  const result = await resend.emails.receiving.forward(
    buildInboundForwardRequest(emailId, destination)
  );

  if (result.error) {
    throw new Error(result.error.message ?? "Failed to forward received email");
  }
}
