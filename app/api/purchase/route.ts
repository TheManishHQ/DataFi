import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';
import Order from '@/models/Order';
import { mintLicenseToken } from '@/lib/story';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    const { assetId, buyerWallet, txHash } = body;

    // Validation
    const errors: string[] = [];

    if (!assetId) {
      errors.push('Asset ID is required');
    }

    if (!buyerWallet) {
      errors.push('Buyer wallet address is required');
    } else if (!/^0x[a-fA-F0-9]{40}$/.test(buyerWallet)) {
      errors.push('Invalid wallet address format');
    }

    if (!txHash) {
      errors.push('Transaction hash is required');
    } else if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      errors.push('Invalid transaction hash format');
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    // Step 1: Verify the asset exists
    const asset = await Asset.findById(assetId);

    if (!asset) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    if (!asset.storyProtocol.ipAssetId || !asset.storyProtocol.licenseTermsId) {
      return NextResponse.json(
        { error: 'Asset is not properly configured with license terms' },
        { status: 400 }
      );
    }

    // Step 2: Check if order already exists for this transaction
    const existingOrder = await Order.findOne({ txHash });

    if (existingOrder) {
      return NextResponse.json(
        { error: 'Order already processed for this transaction' },
        { status: 400 }
      );
    }

    // Step 3: Mint license token via Story Protocol
    let licenseTokenId: string;
    let mintTxHash: string;

    try {
      const mintResponse = await mintLicenseToken(
        asset.storyProtocol.ipAssetId,
        asset.storyProtocol.licenseTermsId,
        buyerWallet,
        1
      );
      licenseTokenId = mintResponse.licenseTokenId;
      mintTxHash = mintResponse.txHash;
    } catch (mintError: any) {
      console.error('License minting error:', mintError);
      return NextResponse.json(
        { error: `Failed to mint license token: ${mintError.message || 'Unknown error'}` },
        { status: 500 }
      );
    }

    if (!licenseTokenId || !mintTxHash) {
      return NextResponse.json(
        { error: 'License token minting did not return valid data' },
        { status: 500 }
      );
    }

    // Step 4: Create order record
    let order;
    try {
      order = await Order.create({
        buyerWallet: buyerWallet.toLowerCase(),
        assetId: asset._id,
        licenseTokenId,
        txHash: mintTxHash,
      });
    } catch (dbError: any) {
      console.error('Database error creating order:', dbError);
      return NextResponse.json(
        { error: 'Failed to create order record' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        licenseTokenId: order.licenseTokenId,
        txHash: order.txHash,
      },
    });
  } catch (error: any) {
    console.error('Purchase error:', error);
    
    if (error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: Object.values(error.errors || {}) },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to process purchase. Please try again.' },
      { status: 500 }
    );
  }
}
