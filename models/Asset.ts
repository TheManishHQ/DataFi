import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAsset extends Document {
  title: string;
  description: string;
  category: 'image' | 'dataset' | 'sensor';
  creatorWallet: string;
  publicPreviewUrl: string;
  encryptedIpfsCid: string;
  price: number;
  storyProtocol: {
    ipAssetId: string;
    licenseTermsId: string;
    status: 'PENDING' | 'MINTED';
  };
  createdAt: Date;
  updatedAt: Date;
}

const AssetSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ['image', 'dataset', 'sensor'],
      required: true,
    },
    creatorWallet: {
      type: String,
      required: true,
      index: true,
      lowercase: true,
    },
    publicPreviewUrl: {
      type: String,
      required: true,
    },
    encryptedIpfsCid: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    storyProtocol: {
      ipAssetId: {
        type: String,
        default: '',
      },
      licenseTermsId: {
        type: String,
        default: '',
      },
      status: {
        type: String,
        enum: ['PENDING', 'MINTED'],
        default: 'PENDING',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
AssetSchema.index({ creatorWallet: 1, createdAt: -1 });
AssetSchema.index({ 'storyProtocol.ipAssetId': 1 });

const Asset: Model<IAsset> =
  mongoose.models.Asset || mongoose.model<IAsset>('Asset', AssetSchema);

export default Asset;
