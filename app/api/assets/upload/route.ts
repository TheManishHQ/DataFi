import { NextRequest, NextResponse } from 'next/server';
import { uploadToIPFS, uploadMetadataToIPFS } from '@/lib/ipfs';
import { createPreview } from '@/lib/watermark';
import { mintAndRegisterIPAsset, createIPMetadata, registerAndAttachLicenseTerms } from '@/lib/story';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';

export async function POST(req: NextRequest) {
    try {
        await dbConnect();

        const formData = await req.formData();
        const file = formData.get('file') as File;
        const title = formData.get('title') as string;
        const description = formData.get('description') as string;
        const category = formData.get('category') as string;
        const priceStr = formData.get('price') as string;
        const creatorWallet = formData.get('creatorWallet') as string;

        // Validation
        const errors: string[] = [];

        if (!file) {
            errors.push('File is required');
        } else if (file.size === 0) {
            errors.push('File cannot be empty');
        } else if (file.size > 100 * 1024 * 1024) { // 100MB limit
            errors.push('File size exceeds 100MB limit');
        }

        if (!title || title.trim().length === 0) {
            errors.push('Title is required');
        } else if (title.length > 200) {
            errors.push('Title must be less than 200 characters');
        }

        if (!description || description.trim().length === 0) {
            errors.push('Description is required');
        } else if (description.length > 2000) {
            errors.push('Description must be less than 2000 characters');
        }

        if (!category || !['image', 'dataset', 'sensor'].includes(category)) {
            errors.push('Category must be one of: image, dataset, sensor');
        }

        if (!priceStr) {
            errors.push('Price is required');
        } else {
            const price = parseFloat(priceStr);
            if (isNaN(price) || price < 0) {
                errors.push('Price must be a positive number');
            } else if (price > 1000000) {
                errors.push('Price cannot exceed 1,000,000 USDC');
            }
        }

        if (!creatorWallet) {
            errors.push('Creator wallet address is required');
        } else if (!/^0x[a-fA-F0-9]{40}$/.test(creatorWallet)) {
            errors.push('Invalid wallet address format');
        }

        if (errors.length > 0) {
            return NextResponse.json(
                { error: 'Validation failed', details: errors },
                { status: 400 }
            );
        }

        const price = parseFloat(priceStr);

        // 1. Create Preview
        let arrayBuffer: ArrayBuffer;
        let buffer: Buffer;
        let previewBuffer: Buffer;

        try {
            arrayBuffer = await file.arrayBuffer();
            buffer = Buffer.from(arrayBuffer);
            
            // Only create preview for image files
            try {
                previewBuffer = await createPreview(buffer);
            } catch (previewError: any) {
                // If preview creation fails (non-image file), use original
                console.warn('Preview creation failed, using original:', previewError.message);
                previewBuffer = buffer;
            }
        } catch (bufferError: any) {
            console.error('Error processing file:', bufferError);
            return NextResponse.json(
                { error: 'Failed to process file. Please ensure the file is valid.' },
                { status: 400 }
            );
        }

        // 2. Upload Preview to IPFS (Public)
        let previewUpload;
        try {
            previewUpload = await uploadToIPFS(
                previewBuffer,
                `preview-${file.name}`
            );
        } catch (ipfsError: any) {
            console.error('IPFS preview upload error:', ipfsError);
            return NextResponse.json(
                { error: 'Failed to upload preview to IPFS. Please try again.' },
                { status: 503 }
            );
        }

        // 3. Upload Original to IPFS (Encrypted/Hidden - for now just pinned)
        // In a real app, we would encrypt this buffer before uploading
        let originalUpload;
        try {
            originalUpload = await uploadToIPFS(
                buffer,
                `original-${file.name}`
            );
        } catch (ipfsError: any) {
            console.error('IPFS original upload error:', ipfsError);
            return NextResponse.json(
                { error: 'Failed to upload file to IPFS. Please try again.' },
                { status: 503 }
            );
        }

        // 4. Create & Upload IP Metadata
        let metadataUpload;
        try {
            const ipMetadata = createIPMetadata(
                title,
                description,
                creatorWallet,
                originalUpload.url
            );
            metadataUpload = await uploadMetadataToIPFS(ipMetadata);
        } catch (metadataError: any) {
            console.error('Metadata upload error:', metadataError);
            return NextResponse.json(
                { error: 'Failed to upload metadata. Please try again.' },
                { status: 503 }
            );
        }

        // 5. Mint & Register on Story Protocol
        // Note: We are using the default SPG NFT contract for simplicity
        let storyResponse;
        try {
            storyResponse = await mintAndRegisterIPAsset(
                undefined, // Use default SPG collection
                {
                    name: title,
                    description: description,
                    ipMetadata: {
                        ipMetadataURI: metadataUpload.url,
                        ipMetadataHash: '0x' + '0'.repeat(64), // Placeholder hash
                        nftMetadataURI: metadataUpload.url,
                        nftMetadataHash: '0x' + '0'.repeat(64), // Placeholder hash
                    },
                }
            );
        } catch (storyError: any) {
            console.error('Story Protocol registration error:', storyError);
            return NextResponse.json(
                { error: `Failed to register IP Asset on Story Protocol: ${storyError.message || 'Unknown error'}` },
                { status: 500 }
            );
        }

        // 6. Register and Attach License Terms
        let licenseResponse;
        try {
            licenseResponse = await registerAndAttachLicenseTerms(
                storyResponse.ipAssetId,
                price
            );
        } catch (licenseError: any) {
            console.error('License terms error:', licenseError);
            return NextResponse.json(
                { error: `Failed to attach license terms: ${licenseError.message || 'Unknown error'}` },
                { status: 500 }
            );
        }

        // 7. Save to Database
        const asset = await Asset.create({
            title,
            description,
            category,
            creatorWallet: creatorWallet.toLowerCase(),
            publicPreviewUrl: previewUpload.url,
            encryptedIpfsCid: originalUpload.cid,
            price,
            storyProtocol: {
                ipAssetId: storyResponse.ipAssetId,
                licenseTermsId: licenseResponse.licenseTermsId,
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
                licenseTermsId: asset.storyProtocol.licenseTermsId,
                txHash: storyResponse.txHash,
            },
        });

    } catch (error: any) {
        console.error('Upload error:', error);
        
        // Handle specific error types
        if (error.name === 'ValidationError') {
            return NextResponse.json(
                { error: 'Validation error', details: Object.values(error.errors || {}) },
                { status: 400 }
            );
        }

        if (error.message?.includes('MongoDB') || error.message?.includes('database')) {
            return NextResponse.json(
                { error: 'Database error. Please try again later.' },
                { status: 503 }
            );
        }

        return NextResponse.json(
            { error: error.message || 'Internal server error. Please try again.' },
            { status: 500 }
        );
    }
}
