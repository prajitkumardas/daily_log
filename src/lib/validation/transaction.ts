import { z } from 'zod'

export const transactionSchema = z.object({
  type: z.enum(['expense', 'income', 'investment']),
  amount: z.coerce.number().finite().positive('Enter an amount greater than zero').max(1_000_000_000),
  date: z.string().min(1, 'Choose a date'),
  category: z.string().trim().min(1, 'Choose a category').max(80),
  categoryId: z.string().min(1, 'Choose a category'),
  description: z.string().trim().min(1, 'Add a short description').max(160),
  paymentMethod: z.enum(['UPI', 'Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Other']),
  notes: z.string().trim().max(500).optional(),
})

export type TransactionInput = z.infer<typeof transactionSchema>
export type TransactionFormValues = z.input<typeof transactionSchema>
