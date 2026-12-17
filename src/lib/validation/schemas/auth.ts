import * as z from "zod";

// =============================================================================
// Login Schema
// =============================================================================

function createLoginSchema(messages: { email: string; password: string }) {
  return z.object({
    email: z.string().email(messages.email),
    password: z.string().min(6, messages.password),
  });
}

export const loginSchema = createLoginSchema({
  email: "Invalid email address",
  password: "Password must be at least 6 characters",
});

export type LoginFormValues = z.infer<typeof loginSchema>;

// =============================================================================
// Signup Schema
// =============================================================================

export function createSignupSchema(messages: { name: string; email: string; password: string }) {
  return createLoginSchema(messages).extend({
    name: z.string().min(2, messages.name),
  });
}

export type SignupFormValues = z.infer<ReturnType<typeof createSignupSchema>>;

// =============================================================================
// Initial Setup (Super Admin) Schema
// =============================================================================

export const initialSetupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type InitialSetupFormData = z.infer<typeof initialSetupSchema>;
