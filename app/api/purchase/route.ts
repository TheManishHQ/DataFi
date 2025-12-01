import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';
import Order from '@/models/Order';
import { mintLicenseToken } from '@/lib/story';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();
    const { assetId, buyerWallet, txHash } = body;

    if (!assetId || !buyerWallet || !txHash) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Step 1: Verify the asset exists
    const asset = await Asset.findById(assetId);

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    // Step 2: Check if order already exists for this transaction
    const existingOrder = await Order.findOne({ txHash });

    if (existingOrder) {
      return NextResponse.json(
        { error: 'Order already processed' },
        { status: 400 }
      );
    }

    // Step 3: Mint license token via Story Protocol
    const { licenseTokenId, txHash: mintTxHash } = await mintLicenseToken(
      asset.storyProtocol.ipAssetId,
      asset.storyProtocol.licenseTermsId,
      buyerWallet,
      1
    );

    // Step 4: Create order record
    const order = await Order.create({
      buyerWallet: buyerWallet.toLowerCase(),
      assetId: asset._id,
      licenseTokenId,
      txHash: mintTxHash,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        licenseTokenId: order.licenseTokenId,
        txHash: order.txHash,
      },
    });
  } catch (error) {
    console.error('Purchase error:', error);
    return NextResponse.json(
      { error: 'Failed to process purchase' },
      { status: 500 }
    );
  }
}
