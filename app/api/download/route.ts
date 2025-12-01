import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import { getFromIPFS } from '@/lib/ipfs';
import { embedWatermark } from '@/lib/watermark';
import { verifyLicenseOwnership } from '@/lib/story';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const walletAddress = searchParams.get('wallet');

    if (!orderId || !walletAddress) {
      return NextResponse.json(
        { error: 'Missing orderId or wallet address' },
        { status: 400 }
      );
    }

    // Step 1: Verify the order exists and belongs to the wallet
    const order = await Order.findById(orderId).populate('assetId');

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.buyerWallet.toLowerCase() !== walletAddress.toLowerCase()) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Step 2: Verify license token ownership
    const hasLicense = await verifyLicenseOwnership(
      walletAddress,
      order.licenseTokenId
    );

    if (!hasLicense) {
      return NextResponse.json(
        { error: 'License token not found' },
        { status: 403 }
      );
    }

    // Step 3: Fetch the original file from IPFS
    const asset = order.assetId as any;
    const fileBuffer = await getFromIPFS(asset.encryptedIpfsCid);

    // Step 4: Apply watermark with buyer's wallet address
    const watermarkedBuffer = await embedWatermark(
      fileBuffer,
      `Licensed to: ${walletAddress}`
    );

    // Step 5: Stream the watermarked file to the client
    return new NextResponse(watermarkedBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="licensed_${asset.title}.png"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Failed to download asset' },
      { status: 500 }
    );
  }
}
