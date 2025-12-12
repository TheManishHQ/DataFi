import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const wallet = searchParams.get('wallet');

    if (!wallet) {
      return NextResponse.json(
        { error: 'Wallet address required' },
        { status: 400 }
      );
    }

    const assets = await Asset.find({
      creatorWallet: wallet.toLowerCase(),
    })
      .sort({ createdAt: -1 })
      .select('title description category creatorWallet publicPreviewUrl price storyProtocol createdAt')
      .lean();

    return NextResponse.json({
      success: true,
      assets: JSON.parse(JSON.stringify(assets)),
    });
  } catch (error) {
    console.error('Error fetching user assets:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assets' },
      { status: 500 }
    );
  }
}



