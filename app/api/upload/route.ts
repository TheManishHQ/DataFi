import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';
import { uploadToIPFS, uploadMetadataToIPFS } from '@/lib/ipfs';
import { createPreview } from '@/lib/watermark';
import { registerIPAsset, attachLicenseTerms, createIPMetadata } from '@/lib/story';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const price = parseFloat(formData.get('price') as string);
    const creatorWallet = formData.get('creatorWallet') as string;

    if (!file || !title || !description || !category || !price || !creatorWallet) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Step 1: Create low-res preview
    const previewBuffer = await createPreview(buffer);
    const previewUpload = await uploadToIPFS(previewBuffer, `preview_${file.name}`);

    // Step 2: Upload high-res original to IPFS
    const originalUpload = await uploadToIPFS(buffer, file.name);

    // Step 3: Create and upload metadata
    const metadata = {
      title,
      description,
      category,
      creator: creatorWallet,
      originalCID: originalUpload.cid,
      previewURL: previewUpload.url,
      createdAt: new Date().toISOString(),
    };
    const metadataUpload = await uploadMetadataToIPFS(metadata);

    // Step 4: Register IP Asset on Story Protocol
    const ipMetadata = createIPMetadata(
      title,
      description,
      creatorWallet,
      metadataUpload.url
    );

    // Note: You'll need to implement NFT minting first or use an existing NFT
    // This is a placeholder - replace with your actual NFT contract and token ID
    const nftContract = process.env.NFT_CONTRACT_ADDRESS!;
    const tokenId = Date.now().toString(); // Replace with actual token ID

    const { ipAssetId, txHash } = await registerIPAsset(
      nftContract,
      tokenId,
      ipMetadata
    );

    // Step 5: Attach license terms
    const licenseTerms = {
      transferable: true,
      royaltyPolicy: '0x0000000000000000000000000000000000000000',
      defaultMintingFee: (price * 1e18).toString(), // Convert to wei
      currency: '0x0000000000000000000000000000000000000000', // Native token
      uri: 'commercial-use-license', // Replace with actual license template ID
    };

    const { licenseTermsId } = await attachLicenseTerms(ipAssetId, licenseTerms);

    // Step 6: Save to database
    const asset = await Asset.create({
      title,
      description,
      category,
      creatorWallet: creatorWallet.toLowerCase(),
      publicPreviewUrl: previewUpload.url,
      encryptedIpfsCid: originalUpload.cid,
      price,
      storyProtocol: {
        ipAssetId,
        licenseTermsId,
        status: 'MINTED',
      },
    });

    return NextResponse.json({
      success: true,
      asset: {
        id: asset._id,
        title: asset.title,
        previewUrl: asset.publicPreviewUrl,
        ipAssetId: asset.storyProtocol.ipAssetId,
        txHash,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload asset' },
      { status: 500 }
    );
  }
}
