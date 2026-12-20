"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import { Alert } from "@/components/ui/status";
import { TurnstileWidget } from "@/components/security/turnstile-widget";

export type MessageTopic =
  | "product-inquiry"
  | "order-support"
  | "skincare-routine"
  | "wholesale"
  | "general";

export const MESSAGE_TOPICS: Array<{ value: MessageTopic; label: string }> = [
  { value: "product-inquiry", label: "Product Inquiry" },
  { value: "order-support", label: "Order Support" },
  { value: "skincare-routine", label: "Skincare Routine Advice" },
  { value: "wholesale", label: "Wholesale & Stockists" },
  { value: "general", label: "General Question" },
];

export type ContactProductOption = {
  slug: string;
  name: string;
  category: string;
};

type FormValues = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  topic: MessageTopic;
  productSlug: string;
  subject: string;
  message: string;
};

type FieldKey = keyof FormValues;
type FieldErrors = Partial<Record<FieldKey, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateField(name: FieldKey, value: string): string | undefined {
  const trimmed = value.trim();
  switch (name) {
    case "customerName":
      if (!trimmed) return "Please enter your full name.";
      if (trimmed.length < 2) return "Please enter at least 2 characters for your name.";
      return undefined;
    case "customerEmail":
      if (!trimmed) return "Please enter your email address.";
      if (!EMAIL_PATTERN.test(trimmed)) {
        return "Enter a valid email address in the format you@example.com.";
      }
      return undefined;
    case "subject":
      if (!trimmed) return "Please enter a short subject for your message.";
      if (trimmed.length < 3) return "Subject should be at least 3 characters.";
      return undefined;
    case "message":
      if (!trimmed) return "Please enter your message so our team can help.";
      if (trimmed.length < 10) {
        return "Please share a few more details (at least 10 characters).";
      }
      return undefined;
    default:
      return undefined;
  }
}

export function ContactForm({
  products,
  initialTopic = "general",
  initialProductSlug = "",
}: {
  products: ContactProductOption[];
  initialTopic?: MessageTopic;
  initialProductSlug?: string;
}) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const [values, setValues] = useState<FormValues>({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    topic: initialTopic,
    productSlug: initialProductSlug,
    subject: "",
    message: "",
  });

  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [submittedRef, setSubmittedRef] = useState<{
    id?: string;
    customerName: string;
  } | null>(null);

  const handleChange = (field: FieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (touched[field] || errors[field]) {
      const nextErr = validateField(field, value);
      setErrors((prev) => {
        const updated = { ...prev };
        if (nextErr) updated[field] = nextErr;
        else delete updated[field];
        return updated;
      });
    }
  };

  const handleBlur = (field: FieldKey) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field, values[field]);
    setErrors((prev) => {
      const updated = { ...prev };
      if (err) updated[field] = err;
      else delete updated[field];
      return updated;
    });
  };

  const validateAll = (): FieldErrors => {
    const next: FieldErrors = {};
    const requiredFields: FieldKey[] = [
      "customerName",
      "customerEmail",
      "subject",
      "message",
    ];
    for (const key of requiredFields) {
      const err = validateField(key, values[key]);
      if (err) next[key] = err;
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const nextErrors = validateAll();
    setTouched({
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      topic: true,
      productSlug: true,
      subject: true,
      message: true,
    });
    setErrors(nextErrors);

    const firstInvalidKey = Object.keys(nextErrors)[0] as FieldKey | undefined;
    if (firstInvalidKey) {
      const el = formRef.current?.querySelector<HTMLElement>(
        `[name="${firstInvalidKey}"]`
      );
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: values.customerName.trim(),
          customerEmail: values.customerEmail.trim(),
          customerPhone: values.customerPhone.trim() || undefined,
          topic: values.topic,
          productSlug: values.productSlug || undefined,
          subject: values.subject.trim(),
          message: values.message.trim(),
          "cf-turnstile-response": turnstileToken ?? undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data?.fieldErrors && typeof data.fieldErrors === "object") {
          setErrors(data.fieldErrors as FieldErrors);
        }
        setServerError(
          typeof data?.error === "string"
            ? data.error
            : "We could not send your message right now. Please check your details and try again."
        );
        return;
      }

      setSubmittedRef({
        id: data?.message?.id ?? data?.id,
        customerName: values.customerName.trim(),
      });
      setValues({
        customerName: "",
        customerEmail: "",
        customerPhone: "",
        topic: initialTopic,
        productSlug: "",
        subject: "",
        message: "",
      });
      setTouched({});
      setErrors({});
    } catch {
      setServerError(
        "A network error occurred while sending your message. Please try again."
      );
    } finally {
      setSubmitting(false);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  if (submittedRef) {
    return (
      <div className="space-y-6">
        <Alert tone="success" className="rounded-[var(--radius-md)]">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-success"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="m-0 text-body font-bold text-ink">
                Thank you, {submittedRef.customerName}! Your message has been received.
              </p>
              <p className="m-0 text-body-sm text-ink-muted">
                Our Fynnestlady Skincare team has logged your inquiry and will
                respond to your email as soon as possible.
              </p>
              {submittedRef.id && (
                <p className="m-0 text-caption font-bold text-ink-muted">
                  Reference: {submittedRef.id}
                </p>
              )}
            </div>
          </div>
        </Alert>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className="ui-button"
            data-variant="primary"
          >
            Send Another Message
          </button>
          <Link href="/shop" className="ui-button" data-variant="secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting || undefined}
      className="space-y-5"
    >
      {serverError && (
        <Alert tone="error" className="rounded-[var(--radius-md)]">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-danger"
              aria-hidden="true"
            />
            <p className="m-0 text-body-sm font-bold text-ink">{serverError}</p>
          </div>
        </Alert>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="ui-field">
          <label htmlFor={`${formId}-name`} className="ui-field__label">
            Full Name <span aria-hidden="true" className="text-danger">*</span>
          </label>
          <input
            id={`${formId}-name`}
            name="customerName"
            type="text"
            required
            autoComplete="name"
            value={values.customerName}
            onChange={(e) => handleChange("customerName", e.target.value)}
            onBlur={() => handleBlur("customerName")}
            aria-invalid={Boolean(errors.customerName)}
            aria-describedby={
              errors.customerName ? `${formId}-name-error` : undefined
            }
            placeholder="e.g. Ama Mensah"
            className="ui-field__input"
          />
          {errors.customerName && (
            <p id={`${formId}-name-error`} className="ui-field__error m-0">
              <span className="sr-only">Error: </span>
              {errors.customerName}
            </p>
          )}
        </div>

        <div className="ui-field">
          <label htmlFor={`${formId}-email`} className="ui-field__label">
            Email Address <span aria-hidden="true" className="text-danger">*</span>
          </label>
          <span id={`${formId}-email-hint`} className="ui-field__hint">
            Format: you@example.com
          </span>
          <input
            id={`${formId}-email`}
            name="customerEmail"
            type="email"
            required
            autoComplete="email"
            value={values.customerEmail}
            onChange={(e) => handleChange("customerEmail", e.target.value)}
            onBlur={() => handleBlur("customerEmail")}
            aria-invalid={Boolean(errors.customerEmail)}
            aria-describedby={
              errors.customerEmail
                ? `${formId}-email-hint ${formId}-email-error`
                : `${formId}-email-hint`
            }
            placeholder="you@example.com"
            className="ui-field__input"
          />
          {errors.customerEmail && (
            <p id={`${formId}-email-error`} className="ui-field__error m-0">
              <span className="sr-only">Error: </span>
              {errors.customerEmail}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="ui-field">
          <label htmlFor={`${formId}-phone`} className="ui-field__label">
            Phone / WhatsApp{" "}
            <span className="font-normal text-ink-muted">(Optional)</span>
          </label>
          <input
            id={`${formId}-phone`}
            name="customerPhone"
            type="tel"
            autoComplete="tel"
            value={values.customerPhone}
            onChange={(e) => handleChange("customerPhone", e.target.value)}
            placeholder="e.g. +233 24 000 0000"
            className="ui-field__input"
          />
        </div>

        <div className="ui-field">
          <label htmlFor={`${formId}-topic`} className="ui-field__label">
            Topic
          </label>
          <select
            id={`${formId}-topic`}
            name="topic"
            value={values.topic}
            onChange={(e) =>
              handleChange("topic", e.target.value as MessageTopic)
            }
            className="ui-field__input"
          >
            {MESSAGE_TOPICS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ui-field">
        <label htmlFor={`${formId}-product`} className="ui-field__label">
          Product of Interest{" "}
          <span className="font-normal text-ink-muted">(Optional)</span>
        </label>
        <select
          id={`${formId}-product`}
          name="productSlug"
          value={values.productSlug}
          onChange={(e) => handleChange("productSlug", e.target.value)}
          className="ui-field__input"
        >
          <option value="">Not specific to one product</option>
          {products.map((product) => (
            <option key={product.slug} value={product.slug}>
              {product.name} ({product.category})
            </option>
          ))}
        </select>
      </div>

      <div className="ui-field">
        <label htmlFor={`${formId}-subject`} className="ui-field__label">
          Subject <span aria-hidden="true" className="text-danger">*</span>
        </label>
        <input
          id={`${formId}-subject`}
          name="subject"
          type="text"
          required
          value={values.subject}
          onChange={(e) => handleChange("subject", e.target.value)}
          onBlur={() => handleBlur("subject")}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={
            errors.subject ? `${formId}-subject-error` : undefined
          }
          placeholder="How can our skincare team help?"
          className="ui-field__input"
        />
        {errors.subject && (
          <p id={`${formId}-subject-error`} className="ui-field__error m-0">
            <span className="sr-only">Error: </span>
            {errors.subject}
          </p>
        )}
      </div>

      <div className="ui-field">
        <label htmlFor={`${formId}-message`} className="ui-field__label">
          Message <span aria-hidden="true" className="text-danger">*</span>
        </label>
        <span id={`${formId}-message-hint`} className="ui-field__hint">
          Share your skin goals, product questions, or order details.
        </span>
        <textarea
          id={`${formId}-message`}
          name="message"
          rows={5}
          required
          value={values.message}
          onChange={(e) => handleChange("message", e.target.value)}
          onBlur={() => handleBlur("message")}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message
              ? `${formId}-message-hint ${formId}-message-error`
              : `${formId}-message-hint`
          }
          placeholder="Tell us what you are looking for..."
          className="ui-field__input min-h-[8rem] resize-y"
        />
        {errors.message && (
          <p id={`${formId}-message-error`} className="ui-field__error m-0">
            <span className="sr-only">Error: </span>
            {errors.message}
          </p>
        )}
      </div>

      <TurnstileWidget
        action="contact"
        resetKey={turnstileResetKey}
        onToken={setTurnstileToken}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <p className="m-0 text-caption text-ink-muted">
          Guidance shared is for general skincare routine support and is not a
          medical diagnosis.
        </p>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="ui-button rounded-full px-7 py-3 text-utility uppercase tracking-wider"
          data-variant="primary"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? "Sending Message…" : "Send Message"}</span>
        </button>
      </div>
    </form>
  );
}
