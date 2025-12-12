'use client';

import { useEffect, useState } from 'react';
import { useDynamicContext } from '@dynamic-labs/sdk-react-core';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, ExternalLink, Image as ImageIcon, Database, Radio } from 'lucide-react';
import Link from 'next/link';
import { AuthGuard, AuthButton } from '@/components/auth-button';

interface Asset {
  _id: string;
  title: string;
  description: string;
  category: 'image' | 'dataset' | 'sensor';
  creatorWallet: string;
  publicPreviewUrl: string;
  price: number;
  storyProtocol: {
    ipAssetId: string;
    licenseTermsId: string;
    status: string;
  };
  createdAt: string;
}

interface Order {
  _id: string;
  buyerWallet: string;
  assetId: Asset;
  licenseTokenId: string;
  txHash: string;
  createdAt: string;
}

export default function DashboardPage() {
  const { user, primaryWallet } = useDynamicContext();
  const [myAssets, setMyAssets] = useState<Asset[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!primaryWallet?.address) {
      setLoading(false);
      return;
    }

    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [assetsRes, ordersRes] = await Promise.all([
          fetch(`/api/assets/my?wallet=${primaryWallet.address}`),
          fetch(`/api/orders?wallet=${primaryWallet.address}`),
        ]);

        const assetsData = await assetsRes.json();
        const ordersData = await ordersRes.json();

        if (assetsData.success) {
          setMyAssets(assetsData.assets);
        }
        if (ordersData.success) {
          setMyOrders(ordersData.orders);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [primaryWallet?.address]);

  const handleDownload = (orderId: string, wallet: string) => {
    const url = `/api/download?orderId=${orderId}&wallet=${wallet}`;
    window.open(url, '_blank');
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'image':
        return <ImageIcon className="w-4 h-4" />;
      case 'dataset':
        return <Database className="w-4 h-4" />;
      case 'sensor':
        return <Radio className="w-4 h-4" />;
      default:
        return null;
    }
  };

  if (!user || !primaryWallet) {
    return (
      <div className="container mx-auto py-10 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>Please sign in to view your dashboard.</CardDescription>
          </CardHeader>
          <CardFooter>
            <AuthButton />
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your uploaded assets and purchased licenses
          </p>
        </div>

        <Tabs defaultValue="uploads" className="w-full">
          <TabsList>
            <TabsTrigger value="uploads">My Uploads ({myAssets.length})</TabsTrigger>
            <TabsTrigger value="purchases">My Purchases ({myOrders.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="uploads" className="space-y-4">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-48 w-full" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-4 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : myAssets.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-muted-foreground mb-4">You haven't uploaded any assets yet.</p>
                  <Button asChild>
                    <Link href="/upload">Upload Your First Asset</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myAssets.map((asset) => (
                  <Link key={asset._id} href={`/assets/${asset._id}`}>
                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                      <CardHeader className="p-0">
                        <div className="relative w-full aspect-square overflow-hidden rounded-t-xl">
                          <img
                            src={asset.publicPreviewUrl}
                            alt={asset.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-md flex items-center gap-1 text-xs">
                            {getCategoryIcon(asset.category)}
                            <span className="capitalize">{asset.category}</span>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <CardTitle className="line-clamp-1">{asset.title}</CardTitle>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                          {asset.description}
                        </p>
                        <div className="mt-4 flex justify-between items-center">
                          <span className="text-lg font-bold">
                            {asset.price.toFixed(2)} USDC
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="purchases" className="space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardContent className="pt-6">
                      <Skeleton className="h-32 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : myOrders.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-muted-foreground mb-4">You haven't purchased any licenses yet.</p>
                  <Button asChild>
                    <Link href="/">Browse Assets</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {myOrders.map((order) => (
                  <Card key={order._id}>
                    <CardContent className="pt-6">
                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="relative w-full md:w-48 aspect-square overflow-hidden rounded-lg">
                          <img
                            src={order.assetId.publicPreviewUrl}
                            alt={order.assetId.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 space-y-4">
                          <div>
                            <h3 className="text-xl font-bold mb-2">{order.assetId.title}</h3>
                            <p className="text-muted-foreground line-clamp-2">
                              {order.assetId.description}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">License Token:</span>{' '}
                              <span className="font-mono">
                                {order.licenseTokenId.slice(0, 6)}...{order.licenseTokenId.slice(-4)}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Purchased:</span>{' '}
                              {new Date(order.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleDownload(order._id, primaryWallet.address)}
                              variant="outline"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              Download
                            </Button>
                            <Button variant="outline" asChild>
                              <Link href={`/assets/${order.assetId._id}`}>
                                View Details
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}



