import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IOrder extends Document {
  buyerWallet: string;
  assetId: Types.ObjectId;
  licenseTokenId: string;
  txHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema: Schema = new Schema(
  {
    buyerWallet: {
      type: String,
      required: true,
      index: true,
      lowercase: true,
    },
    assetId: {
      type: Schema.Types.ObjectId,
      ref: 'Asset',
      required: true,
      index: true,
    },
    licenseTokenId: {
      type: String,
      required: true,
      unique: true,
    },
    txHash: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
OrderSchema.index({ buyerWallet: 1, assetId: 1 });
OrderSchema.index({ licenseTokenId: 1 });

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);

export default Order;
