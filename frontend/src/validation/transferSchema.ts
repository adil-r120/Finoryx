import { z } from 'zod';

const POSITIVE_MONEY_REGEX = /^(?:\d+)(?:\.\d{1,2})?$/;

export function createTransferSchema(
  ownedAccountId: number | null,
  availableBalance: number | null
) {
  return z.object({
    recipientId: z
      .string()
      .trim()
      .min(1, 'Recipient account ID is required.')
      .regex(/^\d+$/, 'Recipient account ID must be a positive whole number.')
      .refine((val) => Number(val) > 0, 'Recipient account ID must be greater than zero.')
      .refine(
        (val) => ownedAccountId === null || Number(val) !== ownedAccountId,
        'You cannot transfer money to your own account.'
      ),
    amount: z
      .string()
      .trim()
      .min(1, 'Transfer amount is required.')
      .refine(
        (val) => POSITIVE_MONEY_REGEX.test(val),
        'Enter a valid positive amount with up to two decimal places.'
      )
      .refine((val) => {
        const num = Number(val);
        return Number.isFinite(num) && num > 0;
      }, 'Transfer amount must be greater than ₹0.00.')
      .refine((val) => Number(val) <= 10000000, 'Amount exceeds the single-transfer limit.')
      .refine(
        (val) => availableBalance === null || Number(val) <= availableBalance,
        'Transfer amount exceeds your available balance.'
      ),
  });
}

export type TransferFormValues = {
  recipientId: string;
  amount: string;
};
