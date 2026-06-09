import * as z from "zod"

export const eventFormSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(3, 'Description must be at least 3 characters').max(400, 'Description must be less than 400 characters'),
  location: z.string().min(3, 'Location must be at least 3 characters').max(400, 'Location must be less than 400 characters'),
  imageUrl: z.string(),
  startDateTime: z.date(),
  endDateTime: z.date(),
  categoryId: z.string(),
  price: z.string(),
  isFree: z.boolean(),
  url: z.union([z.string().url(), z.literal('')]),
}).superRefine((data, ctx) => {
  if (!data.isFree) {
    const trimmed = data.price.trim();
    if (!trimmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Price is required for paid events',
        path: ['price'],
      });
    } else if (isNaN(Number(trimmed)) || Number(trimmed) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Price must be a valid positive number',
        path: ['price'],
      });
    }
  }
})