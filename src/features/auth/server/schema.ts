import { z } from "zod";
export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1, "Required")
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Required"),
  email: z.email().trim().min(1, "Required"),
  password: z.string().min(8, "Minimum 8 character required")
});
