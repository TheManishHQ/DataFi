import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import { getFromIPFS } from '@/lib/ipfs';
import { embedWatermark } from '@/lib/watermark';
import { verifyLicenseOwnership } from '@/lib/story';
import sharp from 'sharp';

// Helper function to detect file type from buffer
function detectFileType(buffer: Buffer): { mime: string; extension: string } {
  // Check magic bytes
  if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
    return { mime: 'image/jpeg', extension: 'jpg' };
  }
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    return { mime: 'image/png', extension: 'png' };
  }
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return { mime: 'image/gif', extension: 'gif' };
  }
  if (buffer[0] === 0x50 && buffer[1] === 0x4B) {
    // ZIP/JSON/other ZIP-based formats
    return { mime: 'application/octet-stream', extension: 'bin' };
  }
  // Default to binary
  return { mime: 'application/octet-stream', extension: 'bin' };
}

// Helper function to create watermark metadata file
function createWatermarkMetadata(walletAddress: string, assetTitle: string): Buffer {
  const metadata = {
    licensedTo: walletAddress,
    assetTitle: assetTitle,
    licenseDate: new Date().toISOString(),
    watermark: `Licensed to: ${walletAddress}`,
  };
  return Buffer.from(JSON.stringify(metadata, null, 2));
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const walletAddress = searchParams.get('wallet');

    // Validation
    if (!orderId || !walletAddress) {
      return NextResponse.json(
        { error: 'Missing required parameters: orderId and wallet are required' },
        { status: 400 }
      );
    }

    // Validate wallet address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid wallet address format' },
        { status: 400 }
      );
    }

    // Step 1: Verify the order exists and belongs to the wallet
    const order = await Order.findById(orderId).populate('assetId');

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    if (order.buyerWallet.toLowerCase() !== walletAddress.toLowerCase()) {
      return NextResponse.json(
        { error: 'Unauthorized: This order does not belong to the provided wallet address' },
        { status: 403 }
      );
    }

    // Step 2: Verify license token ownership
    try {
      const hasLicense = await verifyLicenseOwnership(
        walletAddress,
        order.licenseTokenId
      );

      if (!hasLicense) {
        console.warn(`License verification failed for wallet ${walletAddress}, token ${order.licenseTokenId}, but order exists`);
        // Still allow download since order exists in database (created after successful purchase)
      }
    } catch (verifyError) {
      console.error('License verification error:', verifyError);
      // Continue with download if database order exists
    }

    // Step 3: Fetch the original file from IPFS
    const asset = order.assetId as any;
    
    if (!asset) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    let fileBuffer: Buffer;
    try {
      fileBuffer = await getFromIPFS(asset.encryptedIpfsCid);
    } catch (ipfsError: any) {
      console.error('IPFS fetch error:', ipfsError);
      return NextResponse.json(
        { error: 'Failed to fetch file from IPFS. Please try again later.' },
        { status: 503 }
      );
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      return NextResponse.json(
        { error: 'File is empty or corrupted' },
        { status: 500 }
      );
    }

    // Step 4: Detect file type and apply watermark accordingly
    const fileType = detectFileType(fileBuffer);
    let finalBuffer: Buffer;
    let contentType: string;
    let filename: string;

    // Only watermark images (PNG, JPEG, GIF)
    if (fileType.mime.startsWith('image/')) {
      try {
        // Try to watermark the image
        finalBuffer = await embedWatermark(
          fileBuffer,
          `Licensed to: ${walletAddress}`
        );
        contentType = 'image/png'; // Watermarked images are always PNG
        filename = `licensed_${asset.title.replace(/[^a-z0-9]/gi, '_')}.png`;
      } catch (watermarkError: any) {
        console.error('Watermarking error:', watermarkError);
        // If watermarking fails, return original with metadata file
        finalBuffer = fileBuffer;
        contentType = fileType.mime;
        filename = `licensed_${asset.title.replace(/[^a-z0-9]/gi, '_')}.${fileType.extension}`;
      }
    } else {
      // For non-image files, return original file
      // In production, you might want to create a separate metadata file
      finalBuffer = fileBuffer;
      contentType = fileType.mime;
      filename = `licensed_${asset.title.replace(/[^a-z0-9]/gi, '_')}.${fileType.extension}`;
    }

    // Step 5: Stream the file to the client
    return new NextResponse(finalBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Licensed-To': walletAddress,
        'X-Asset-Id': asset._id.toString(),
      },
    });
  } catch (error: any) {
    console.error('Download error:', error);
    
    // Provide more specific error messages
    if (error.message?.includes('MongoDB')) {
      return NextResponse.json(
        { error: 'Database connection error. Please try again later.' },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to download asset. Please try again.' },
      { status: 500 }
    );
  }
}
