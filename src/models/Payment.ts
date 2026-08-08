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
  // The payment gateway's own reference for this attempt — e.g. Safepay's
  // `tracker` token. Optional because simulated methods (bank_transfer,
  // easypaisa, jazzcash) don't have a real gateway wired up yet and never
  // set this. This is what an incoming webhook is matched against.
  gatewayReference?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// Logs every payment attempt regardless of method. `card` is wired to
// Safepay's hosted checkout (see src/lib/safepay.ts + /api/payments/safepay/*)
// — its webhook flips `status` to 'completed' and upgrades the user's tier
// in the same place, which is the real, sole trigger for a tier upgrade on
// that path (never anything client-side). Easypaisa/JazzCash/bank_transfer
// remain the simulated flow from /api/payments/initiate until their own
// merchant APIs are wired up the same way.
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
  gatewayReference: { type: String, index: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export default models.Payment || model<IPayment>('Payment', PaymentSchema);
