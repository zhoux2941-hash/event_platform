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
  url: z.string().url('Please enter a valid URL').or(z.literal('')).optional(),
}).refine(
  (data) => {
    // Free events don't need a price; paid events must have a valid price
    if (!data.isFree) {
      const price = parseFloat(data.price);
      return !isNaN(price) && price >= 0;
    }
    return true;
  },
  {
    message: 'Please enter a valid price for paid events',
    path: ['price'],
  }
)