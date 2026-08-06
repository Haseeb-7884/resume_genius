import { Schema, models, model } from 'mongoose';

// 'card' covers any Visa/Mastercard debit or credit card, regardless of
// issuer — that includes NayaPay's and SadaPay's own debit cards, since a
// card gateway processes by card network, not by which bank/wallet issued
// it. There's no such thing as "pay via NayaPay" vs "pay via SadaPay" as
// distinct card rails, so this isn't split into per-issuer values the way
// the wallet methods are (Easypaisa/JazzCash genuinely are separate rails).
export type PaymentMethod = 'easypaisa' | 'jazzcash' | 'card' | 'bank_transfer';
export type PaymentStatus = 'pending' | 'awaiting_verification' | 'completed' | 'failed';
export type PaymentPlan = 'standard' | 'premium';

export interface IPayment {
  _id: string;
  userId: string;
  plan: PaymentPlan;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentStatus;
  reference: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// Logs every payment attempt regardless of method. Real gateways (Easypaisa/
// JazzCash/a card processor like Safepay or NayaPay Arc) will eventually
// flip `status` to 'completed' via a webhook; bank_transfer has no live API
// and stays 'awaiting_verification' until an admin reviews it by hand.
// Nothing here upgrades a user's tier — that trigger still needs to be
// wired up once real gateway keys exist.
const PaymentSchema = new Schema<IPayment>({
  userId: { type: String, required: true, index: true },
  plan: { type: String, enum: ['standard', 'premium'], required: true, default: 'premium' },
  method: {
    type: String,
    enum: ['easypaisa', 'jazzcash', 'card', 'bank_transfer'],
    required: true,
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'PKR' },
  status: {
    type: String,
    enum: ['pending', 'awaiting_verification', 'completed', 'failed'],
    default: 'pending',
  },
  reference: { type: String, required: true, unique: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export default models.Payment || model<IPayment>('Payment', PaymentSchema);
