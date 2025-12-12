# IPfi - IP Assets Platform on Story Protocol

A hackathon project for the **Surreal World Assets Buildathon** that enables users to upload unique datasets (images, sensor data) and automatically register them as **IP Assets on Story Protocol**. Buyers can purchase licenses to download data, which is dynamically watermarked upon download.

## 🎯 Features

- **Upload & Mint**: Upload files and automatically register them as IP Assets on Story Protocol
- **License Management**: Attach customizable license terms with pricing
- **Secure Downloads**: Watermarked downloads with buyer's wallet address embedded using LSB steganography
- **Wallet Authentication**: Seamless wallet connection via Dynamic.xyz
- **IPFS Storage**: Decentralized storage via Pinata
- **MongoDB Backend**: Efficient data management with Mongoose

## 🏗️ Tech Stack

- **Framework**: Next.js 14+ (App Router, TypeScript)
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: MongoDB (via Mongoose)
- **Auth**: Dynamic.xyz (Wallet-based authentication)
- **Storage**: IPFS (via Pinata)
- **Blockchain**: Story Protocol (TypeScript SDK) + viem
- **Image Processing**: sharp (LSB watermarking)

## 📁 Project Structure

```
IPfi/
├── app/
│   ├── api/
│   │   ├── upload/route.ts      # Upload & mint IP assets
│   │   ├── purchase/route.ts    # Purchase licenses
│   │   └── download/route.ts    # Download with watermark
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/                      # shadcn/ui components
│   └── ...
├── lib/
│   ├── db.ts                    # MongoDB connection
│   ├── ipfs.ts                  # Pinata/IPFS integration
│   ├── story.ts                 # Story Protocol SDK
│   ├── watermark.ts             # LSB steganography
│   └── utils.ts
├── models/
│   ├── Asset.ts                 # Asset schema
│   └── Order.ts                 # Order schema
└── public/
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB database
- Pinata account (for IPFS)
- Dynamic.xyz account
- Story Protocol wallet with testnet funds

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd IPfi
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` and create a `.env.local` file:
   
   ```env
   # MongoDB
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ipfi?retryWrites=true&w=majority
   
   # Pinata (IPFS)
   PINATA_JWT=your_pinata_jwt_token
   PINATA_GATEWAY=your-gateway.mypinata.cloud
   
   # Story Protocol
   WALLET_PRIVATE_KEY=0x...
   RPC_PROVIDER_URL=https://odyssey.storyrpc.io
   
   # Dynamic.xyz
   NEXT_PUBLIC_DYNAMIC_ENV_ID=your_dynamic_environment_id
   
   # NFT Contract (for IP Asset registration)
   NFT_CONTRACT_ADDRESS=0x...
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔄 User Flow

### Phase A: Upload (The "Mint")
1. User uploads a file (e.g., image)
2. Server creates a low-res public preview
3. High-res original is encrypted and pinned to IPFS
4. IP Asset is minted on Story Protocol
5. License terms are attached (e.g., Commercial Use = 50 USDC)
6. Metadata is saved to MongoDB

### Phase B: Purchase (The "License")
1. Buyer connects wallet via Dynamic.xyz
2. Buyer pays for the license via Story Protocol
3. Protocol mints a License Token (NFT) to Buyer
4. Frontend sends transaction hash to backend
5. Backend verifies purchase and creates an Order record

### Phase C: Delivery (The "Watermark")
1. Buyer requests download
2. API verifies License Token ownership
3. Fetches high-res image from IPFS
4. Applies invisible LSB watermark with buyer's wallet address
5. Streams watermarked file to client

## 🔐 Security Features

- **LSB Steganography**: Invisible watermarks embedded in image alpha channels
- **License Verification**: On-chain verification of license token ownership
- **Wallet Authentication**: Secure wallet-based authentication via Dynamic.xyz
- **IPFS Encryption**: Original files stored securely on IPFS

## 📚 API Routes

### POST `/api/assets/upload`
Upload a file and register it as an IP Asset.

**Request**: `multipart/form-data`
- `file`: File to upload
- `title`: Asset title
- `description`: Asset description
- `category`: Asset category (image, dataset, sensor)
- `price`: License price in USDC
- `creatorWallet`: Creator's wallet address

**Response**:
```json
{
  "success": true,
  "asset": {
    "id": "...",
    "title": "...",
    "previewUrl": "...",
    "ipAssetId": "...",
    "licenseTermsId": "...",
    "txHash": "..."
  }
}
```

### POST `/api/purchase`
Purchase a license for an asset.

**Request**: `application/json`
```json
{
  "assetId": "...",
  "buyerWallet": "0x...",
  "txHash": "0x..."
}
```

**Response**:
```json
{
  "success": true,
  "order": {
    "id": "...",
    "licenseTokenId": "...",
    "txHash": "..."
  }
}
```

### GET `/api/download?orderId=...&wallet=0x...`
Download a watermarked asset.

**Request Parameters**:
- `orderId`: The order ID from the purchase
- `wallet`: The buyer's wallet address

**Response**: Binary file stream with watermark

## 🛠️ Development

### Database Models

**Asset Model** (`models/Asset.ts`)
- Title, description, category
- Creator wallet address
- Public preview URL
- Encrypted IPFS CID
- Price
- Story Protocol metadata (IP Asset ID, License Terms ID, status)

**Order Model** (`models/Order.ts`)
- Buyer wallet address
- Asset reference
- License Token ID
- Transaction hash

### Utility Libraries

**`lib/watermark.ts`**
- `embedWatermark()`: Embeds LSB watermark in images
- `extractWatermark()`: Extracts watermark from images
- `createPreview()`: Creates low-res previews

**`lib/ipfs.ts`**
- `uploadToIPFS()`: Uploads files to IPFS
- `getFromIPFS()`: Retrieves files from IPFS
- `uploadMetadataToIPFS()`: Uploads JSON metadata

**`lib/story.ts`**
- `registerIPAsset()`: Registers IP Assets on Story Protocol
- `attachLicenseTerms()`: Attaches license terms
- `mintLicenseToken()`: Mints license tokens
- `verifyLicenseOwnership()`: Verifies license ownership

## 📝 Next Steps

1. **Frontend Development**: Build UI components for upload, browse, and purchase flows
2. **NFT Integration**: Implement or integrate NFT minting for IP Asset registration
3. **Payment Integration**: Add payment processing for license purchases
4. **Testing**: Write comprehensive tests for API routes and utilities
5. **Deployment**: Deploy to Vercel or similar platform

## 🤝 Contributing

This is a hackathon project. Feel free to fork and build upon it!

## 📄 License

MIT License - feel free to use this code for your own projects.

## 🙏 Acknowledgments

- Story Protocol team for the amazing SDK
- Dynamic.xyz for seamless wallet authentication
- Pinata for IPFS infrastructure
