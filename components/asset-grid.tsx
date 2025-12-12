'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Image as ImageIcon, Database, Radio } from 'lucide-react';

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

interface AssetGridProps {
  initialAssets?: Asset[];
  initialPagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function AssetGrid({ initialAssets = [], initialPagination }: AssetGridProps) {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(initialPagination || {
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    const fetchAssets = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '12',
        });
        if (category !== 'all') params.append('category', category);
        if (search) params.append('search', search);

        const response = await fetch(`/api/assets?${params}`);
        const data = await response.json();

        if (data.success) {
          setAssets(data.assets);
          setPagination(data.pagination);
        }
      } catch (error) {
        console.error('Error fetching assets:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, [category, page, search]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    // fetchAssets will be called automatically by useEffect when page changes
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

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Browse IP Assets</h1>
          <p className="text-muted-foreground text-lg">
            Discover and purchase licenses for unique datasets and images
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder="Search assets..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
          <Select value={category} onValueChange={(value) => { setCategory(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="image">Images</SelectItem>
              <SelectItem value="dataset">Datasets</SelectItem>
              <SelectItem value="sensor">Sensor Data</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Asset Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-48 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-8 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : assets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No assets found</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {assets.map((asset) => (
                <Link key={asset._id} href={`/assets/${asset._id}`}>
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col">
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
                    <CardContent className="flex-1 pt-4">
                      <CardTitle className="line-clamp-1">{asset.title}</CardTitle>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                        {asset.description}
                      </p>
                    </CardContent>
                    <CardFooter className="flex justify-between items-center">
                      <div className="text-lg font-bold">
                        {asset.price.toFixed(2)} USDC
                      </div>
                      <Button size="sm">View Details</Button>
                    </CardFooter>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <span className="flex items-center px-4 text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}



