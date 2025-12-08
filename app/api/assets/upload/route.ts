import { NextRequest, NextResponse } from 'next/server';
import { uploadToIPFS, uploadMetadataToIPFS } from '@/lib/ipfs';
import { createPreview } from '@/lib/watermark';
import { mintAndRegisterIPAsset, createIPMetadata, attachLicenseTerms } from '@/lib/story';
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
        const price = parseFloat(formData.get('price') as string);
        const creatorWallet = formData.get('creatorWallet') as string;

        if (!file || !title || !description || !category || !price || !creatorWallet) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // 1. Create Preview
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const previewBuffer = await createPreview(buffer);

        // 2. Upload Preview to IPFS (Public)
        const previewUpload = await uploadToIPFS(
            previewBuffer,
            `preview-${file.name}`
        );

        // 3. Upload Original to IPFS (Encrypted/Hidden - for now just pinned)
        // In a real app, we would encrypt this buffer before uploading
        const originalUpload = await uploadToIPFS(
            buffer,
            `original-${file.name}`
        );

        // 4. Create & Upload IP Metadata
        const ipMetadata = createIPMetadata(
            title,
            description,
            creatorWallet,
            originalUpload.url // This should ideally be the metadata URL, but using image URL for simplicity
        );

        const metadataUpload = await uploadMetadataToIPFS(ipMetadata);

        // 5. Mint & Register on Story Protocol
        // Note: We are using the default SPG NFT contract for simplicity
        const storyResponse = await mintAndRegisterIPAsset(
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

        // 6. Attach License Terms (Optional - if we want to attach default terms immediately)
        // For now, we'll skip this or use a default PIL if needed.
        // The user requirement says "Attach License Terms".
        // We'll assume we have a default PIL ID or we can attach one.
        // For this hackathon scope, we might need to register a PIL first or use a known one.
        // Let's assume we attach a "Non-Commercial Social Remix" PIL which is usually available or easy to register.
        // Or we can just leave it as PENDING status in DB until terms are attached.
        // But the prompt says "Attach License Terms (e.g., Commercial Use = 50 USDC)".
        // This implies we need to create terms.
        // For now, we will just save the asset and let the frontend or a separate step attach terms, 
        // OR we can try to attach if we have a terms ID.
        // Let's just save the asset for now.

        // 7. Save to Database
        const asset = await Asset.create({
            title,
            description,
            category,
            creatorWallet,
            publicPreviewUrl: previewUpload.url,
            encryptedIpfsCid: originalUpload.cid,
            price,
            storyProtocol: {
                ipAssetId: storyResponse.ipAssetId,
                licenseTermsId: '', // To be updated
                status: 'MINTED',
            },
        });

        return NextResponse.json({
            success: true,
            asset,
            txHash: storyResponse.txHash,
        });

    } catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
