import sanitizeHtml from "sanitize-html";
import { z } from "zod";

const cleanText = (max) =>
  z.string().transform((value) =>
    sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim(),
  ).pipe(z.string().max(max));

const optionalText = (max) => cleanText(max).optional();

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Must be a valid MongoDB identifier");
const password = z.string().min(8).max(128);

const userFields = {
  name: cleanText(80).pipe(z.string().min(1)),
  email,
  initials: optionalText(4),
  color: z.enum(["lilac", "peach", "blue", "mint"]).optional(),
  role: z.enum(["admin", "member"]).optional(),
};

export const createUserSchema = z.object(userFields).strict();
export const adminCreateUserSchema = z.object({ ...userFields, password }).strict();
export const updateUserSchema = z.object(userFields).partial().strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");
export const registerSchema = z.object({
  name: userFields.name,
  email,
  password,
}).strict();
export const loginSchema = z.object({ email, password }).strict();

const taskFields = {
  title: cleanText(80).pipe(z.string().min(3)),
  description: cleanText(280).optional(),
  project: cleanText(80).pipe(z.string().min(1)),
  assignee: objectId,
  priority: z.enum(["Low", "Medium", "High"]),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }, "Must be a valid calendar date"),
  status: z.enum(["To do", "In progress", "Complete"]).optional(),
};

export const createTaskSchema = z.object(taskFields).strict();
export const updateTaskSchema = z.object(taskFields).partial().strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const idSchema = objectId;

export const summarizeTaskSchema = z.object({
  title: cleanText(80).pipe(z.string().min(3)),
  description: optionalText(280),
  project: optionalText(80),
  priority: z.enum(["Low", "Medium", "High"]).optional(),
  status: z.enum(["To do", "In progress", "Complete"]).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).strict();
