import { z } from 'zod';

import type { CreateProductInput, Product } from '@/api/types';
import { centsToInput, parseBRLToCents } from '@/lib/money';

/** Form values are strings (what the user types); payloads are cents. */
export const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200, 'Name is too long'),
  description: z.string().trim().max(2000, 'Description is too long'),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine((v) => parseBRLToCents(v) !== null, 'Enter a valid amount, e.g. 199,90')
    .refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Price must be greater than zero'),
  active: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const emptyProductForm: ProductFormValues = {
  name: '',
  description: '',
  price: '',
  active: true,
};

export function productToForm(p: Product): ProductFormValues {
  return {
    name: p.name,
    description: p.description ?? '',
    price: centsToInput(p.price_cents),
    active: p.active,
  };
}

/** Converts validated form values into the contract payload (BRL → cents). */
export function formToPayload(values: ProductFormValues): Required<Omit<CreateProductInput, 'currency'>> & {
  currency: 'BRL';
} {
  const cents = parseBRLToCents(values.price);
  if (cents === null) throw new Error('Invalid price');
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    description: description.length ? description : null,
    price_cents: cents,
    currency: 'BRL',
    active: values.active,
  };
}
