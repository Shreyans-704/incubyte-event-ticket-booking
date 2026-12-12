import { ZodSchema } from 'zod';
import { badRequest } from './httpError';

/** Parses input with a zod schema, turning failures into a 400 {error}. */
export function parseOr400<T>(schema: ZodSchema<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first.path.join('.');
    throw badRequest(field ? `${field}: ${first.message}` : first.message);
  }
  return result.data;
}
