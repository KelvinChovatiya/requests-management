"use client";

import { FormEvent, useState } from "react";
import { ApiErrorResponse, Request } from "@/types";

interface RequestFormProps {
  onSuccess: (created: Request) => void;
  onCancel: () => void;
}

interface FieldErrors {
  title?: string;
  description?: string;
}

export function RequestForm({ onSuccess, onCancel }: RequestFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateClient(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3) {
      errors.title = "Title must be at least 3 characters.";
    } else if (trimmedTitle.length > 100) {
      errors.title = "Title cannot exceed 100 characters.";
    }

    if (trimmedDescription.length < 10) {
      errors.description = "Description must be at least 10 characters.";
    } else if (trimmedDescription.length > 1000) {
      errors.description = "Description cannot exceed 1000 characters.";
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateClient();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
        }),
      });

      const payload = (await response.json()) as
        | { success: true; data: Request }
        | ApiErrorResponse;

      if (!response.ok || !payload.success) {
        if (!payload.success && payload.error.details) {
          setFieldErrors({
            title: payload.error.details.title?.[0],
            description: payload.error.details.description?.[0],
          });
        }
        setFormError(
          !payload.success
            ? payload.error.message
            : "Could not create request."
        );
        return;
      }

      setTitle("");
      setDescription("");
      setFieldErrors({});
      onSuccess(payload.data);
    } catch {
      setFormError("Network error while creating the request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="new-request-heading"
      className="border-y border-[#d0d7de] bg-[#fafbfc] px-4 py-4 sm:px-5"
    >
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2
          id="new-request-heading"
          className="text-[16px] font-semibold text-[#1f2328]"
        >
          New Request
        </h2>
        <span className="text-[12px] text-[#57606a]">
          Saved initially as Draft
        </span>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-3 border-l-2 border-[#cf222e] bg-[#fff5f5] px-3 py-2 text-[13px] text-[#a40e26]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-3">
        <div>
          <label
            htmlFor="request-title"
            className="mb-1 block text-[13px] font-medium text-[#1f2328]"
          >
            Title
          </label>
          <input
            id="request-title"
            name="title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) {
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }
            }}
            placeholder="e.g., Replacement keyboard"
            maxLength={100}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "title-error" : undefined}
            className={`block w-full rounded border bg-white px-2.5 py-1.5 text-[14px] text-[#1f2328] placeholder:text-[#8c959f] focus:border-[#1d4f91] focus:outline-none ${
              fieldErrors.title ? "border-[#cf222e]" : "border-[#d0d7de]"
            }`}
          />
          {fieldErrors.title && (
            <p id="title-error" className="mt-1 text-[12px] text-[#a40e26]">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="request-description"
            className="mb-1 block text-[13px] font-medium text-[#1f2328]"
          >
            Description
          </label>
          <textarea
            id="request-description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({
                  ...prev,
                  description: undefined,
                }));
              }
            }}
            placeholder="Briefly explain what is needed and why."
            maxLength={1000}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "description-error" : undefined
            }
            className={`block w-full rounded border bg-white px-2.5 py-1.5 text-[14px] text-[#1f2328] placeholder:text-[#8c959f] focus:border-[#1d4f91] focus:outline-none ${
              fieldErrors.description ? "border-[#cf222e]" : "border-[#d0d7de]"
            }`}
          />
          <div className="mt-1 flex items-center justify-between">
            {fieldErrors.description ? (
              <p
                id="description-error"
                className="text-[12px] text-[#a40e26]"
              >
                {fieldErrors.description}
              </p>
            ) : (
              <span className="text-[12px] text-[#57606a]">
                Minimum 10 characters
              </span>
            )}
            <span className="text-[12px] text-[#8c959f]">
              {description.length}/1000
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer rounded bg-[#1d4f91] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#163d70] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Request"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="cursor-pointer rounded border border-[#d0d7de] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#1f2328] hover:bg-[#f6f8fa] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
