'use client';

import { useState } from 'react';
import { useDynamicContext } from '@dynamic-labs/sdk-react-core';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ImageIcon, Database, Radio, Wallet, ExternalLink, Loader2, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AuthButton } from '@/components/auth-button';

interface Asset {
  _id: string;
  title: string;
  description: string;
  category: 'image' | 'dataset' | 'sensor';
  creatorWallet: string;
  publicPreviewUrl: string;
  encryptedIpfsCid: string;
  price: number;
  storyProtocol: {
    ipAssetId: string;
    licenseTermsId: string;
    status: string;
  };
  createdAt: string;
}

interface AssetDetailProps {
  asset: Asset;
}

export function AssetDetail({ asset }: AssetDetailProps) {
  const { user, primaryWallet } = useDynamicContext();
  const router = useRouter();
  const [purchasing, setPurchasing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'image':
        return <ImageIcon className="w-5 h-5" />;
      case 'dataset':
        return <Database className="w-5 h-5" />;
      case 'sensor':
        return <Radio className="w-5 h-5" />;
      default:
        return null;
    }
  };

  const handlePurchase = async () => {
    if (!primaryWallet || !user) {
      setError('Please sign in to purchase');
      return;
    }

    setPurchasing(true);
    setError(null);

    try {
      // Note: In a production app, you would:
      // 1. Trigger wallet transaction on frontend using Story Protocol SDK
      // 2. Get transaction hash from wallet
      // 3. Send transaction hash to backend to verify and create order
      
      // For now, we'll call the backend which handles the minting
      // In production, the frontend should handle the wallet transaction
      const orderResponse = await fetch('/api/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          assetId: asset._id,
          buyerWallet: primaryWallet.address,
          txHash: '0x' + Math.random().toString(16).substr(2, 64), // Placeholder - should be actual tx hash
        }),
      });

      const orderData = await orderResponse.json();

      if (!orderData.success) {
        throw new Error(orderData.error || 'Failed to purchase license');
      }

      setPurchaseSuccess(true);
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      console.error('Purchase error:', err);
      setError(err.message || 'Failed to purchase license');
    } finally {
      setPurchasing(false);
    }
  };

  const isOwner = primaryWallet?.address?.toLowerCase() === asset.creatorWallet.toLowerCase();

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Image Preview */}
          <div className="space-y-4">
            <Card>
              <CardContent className="p-0">
                <div className="relative w-full aspect-square overflow-hidden rounded-t-xl">
                  <img
                    src={asset.publicPreviewUrl}
                    alt={asset.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Details */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                {getCategoryIcon(asset.category)}
                <span className="text-sm text-muted-foreground capitalize">
                  {asset.category}
                </span>
              </div>
              <h1 className="text-4xl font-bold mb-4">{asset.title}</h1>
              <p className="text-muted-foreground text-lg leading-relaxed">
                {asset.description}
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>License Information</CardTitle>
                <CardDescription>Commercial use license</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Price</span>
                  <span className="text-2xl font-bold">{asset.price.toFixed(2)} USDC</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Creator</span>
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    <span className="font-mono text-sm">
                      {asset.creatorWallet.slice(0, 6)}...{asset.creatorWallet.slice(-4)}
                    </span>
                    <a
                      href={`https://odyssey.storyscan.xyz/address/${asset.creatorWallet}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">IP Asset ID</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">
                      {asset.storyProtocol.ipAssetId.slice(0, 6)}...{asset.storyProtocol.ipAssetId.slice(-4)}
                    </span>
                    <a
                      href={`https://odyssey.storyscan.xyz/ip/${asset.storyProtocol.ipAssetId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                {purchaseSuccess ? (
                  <div className="w-full flex items-center justify-center gap-2 text-green-500">
                    <CheckCircle className="w-5 h-5" />
                    <span>License purchased successfully! Redirecting...</span>
                  </div>
                ) : isOwner ? (
                  <Button disabled className="w-full">
                    You own this asset
                  </Button>
                ) : !user || !primaryWallet ? (
                  <div className="w-full space-y-2">
                    <p className="text-sm text-muted-foreground text-center">
                      Sign in to purchase this license
                    </p>
                    <AuthButton />
                  </div>
                ) : (
                  <Button
                    onClick={handlePurchase}
                    disabled={purchasing}
                    className="w-full"
                  >
                    {purchasing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      `Purchase License for ${asset.price.toFixed(2)} USDC`
                    )}
                  </Button>
                )}
                {error && (
                  <p className="text-sm text-destructive mt-2">{error}</p>
                )}
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

