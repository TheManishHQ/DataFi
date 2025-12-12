import { AssetGrid } from '@/components/asset-grid';
import dbConnect from '@/lib/db';
import Asset from '@/models/Asset';

async function getInitialAssets() {
  try {
    await dbConnect();
    const assets = await Asset.find({})
      .sort({ createdAt: -1 })
      .limit(12)
      .select('title description category creatorWallet publicPreviewUrl price storyProtocol createdAt')
      .lean();
    
    const total = await Asset.countDocuments({});
    
    return {
      assets: JSON.parse(JSON.stringify(assets)),
      pagination: {
        page: 1,
        limit: 12,
        total,
        totalPages: Math.ceil(total / 12),
      },
    };
  } catch (error) {
    console.error('Error fetching initial assets:', error);
    return {
      assets: [],
      pagination: {
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
      },
    };
  }
}

export default async function Home() {
  const { assets, pagination } = await getInitialAssets();

  return (
    <div className="min-h-screen">
      <AssetGrid initialAssets={assets} initialPagination={pagination} />
    </div>
  );
}