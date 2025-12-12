import { notFound } from 'next/navigation';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';
import { AssetDetail } from '@/components/asset-detail';

async function getAsset(id: string) {
  try {
    await dbConnect();
    const asset = await Asset.findById(id)
      .select('title description category creatorWallet publicPreviewUrl encryptedIpfsCid price storyProtocol createdAt')
      .lean();

    if (!asset) {
      return null;
    }

    return JSON.parse(JSON.stringify(asset));
  } catch (error) {
    console.error('Error fetching asset:', error);
    return null;
  }
}

export default async function AssetDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const asset = await getAsset(params.id);

  if (!asset) {
    notFound();
  }

  return <AssetDetail asset={asset} />;
}



