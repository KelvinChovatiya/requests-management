import { z } from "zod";

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(100, "Title cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(1000, "Description cannot exceed 1000 characters."),
});

export const transitionRequestSchema = z.object({
  action: z.enum(["SUBMIT", "APPROVE", "REJECT", "CANCEL"]),
});

export const demoRoleSchema = z.object({
  role: z.enum(["Creator", "Reviewer"]),
});

export const statusFilterSchema = z.enum([
  "All",
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
]);

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type TransitionRequestInput = z.infer<typeof transitionRequestSchema>;
export type DemoRoleInput = z.infer<typeof demoRoleSchema>;
