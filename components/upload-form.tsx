'use client';

import { useState } from 'react';
import { useDynamicContext } from '@dynamic-labs/sdk-react-core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Upload, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AuthGuard, AuthButton } from '@/components/auth-button';

export function UploadForm() {
    const { user, primaryWallet } = useDynamicContext();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [txHash, setTxHash] = useState('');
    const [file, setFile] = useState<File | null>(null);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!file || !primaryWallet) return;

        setLoading(true);
        const formData = new FormData(event.currentTarget);
        formData.append('creatorWallet', primaryWallet.address);

        try {
            const response = await fetch('/api/assets/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Upload failed');
            }

            setSuccess(true);
            setTxHash(data.txHash);
            // Optional: Redirect after delay
            // setTimeout(() => router.push('/dashboard'), 3000);
        } catch (error) {
            console.error('Upload error:', error);
            alert('Failed to upload asset');
        } finally {
            setLoading(false);
        }
    }

    if (!user || !primaryWallet) {
        return (
            <Card className="w-full max-w-md mx-auto">
                <CardHeader>
                    <CardTitle>Sign In Required</CardTitle>
                    <CardDescription>Please sign in to upload assets.</CardDescription>
                </CardHeader>
                <CardFooter>
                    <AuthButton />
                </CardFooter>
            </Card>
        );
    }

    if (success) {
        return (
            <Card className="w-full max-w-md mx-auto border-green-500/50 bg-green-500/5">
                <CardContent className="pt-6 flex flex-col items-center text-center space-y-4">
                    <CheckCircle className="w-12 h-12 text-green-500" />
                    <div className="space-y-2">
                        <h3 className="text-xl font-bold text-green-500">Asset Minted!</h3>
                        <p className="text-muted-foreground">
                            Your asset has been successfully uploaded and registered on Story Protocol.
                        </p>
                        {txHash && (
                            <a
                                href={`https://odyssey.storyscan.xyz/tx/${txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-primary hover:underline break-all"
                            >
                                Tx: {txHash}
                            </a>
                        )}
                    </div>
                    <Button onClick={() => {
                        setSuccess(false);
                        setFile(null);
                        setTxHash('');
                    }}>Upload Another</Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle>Upload Asset</CardTitle>
                <CardDescription>
                    Mint your data as an IP Asset on Story Protocol.
                </CardDescription>
            </CardHeader>
            <form onSubmit={onSubmit}>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" name="title" required placeholder="e.g. Sunset over Tokyo" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            name="description"
                            required
                            placeholder="Describe your dataset or image..."
                            className="min-h-[100px]"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Select name="category" required defaultValue="image">
                                <SelectTrigger>
                                    <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="image">Image</SelectItem>
                                    <SelectItem value="dataset">Dataset</SelectItem>
                                    <SelectItem value="sensor">Sensor Data</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="price">License Price (USDC)</Label>
                            <Input
                                id="price"
                                name="price"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                placeholder="50.00"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="file">File</Label>
                        <div className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
                            <Input
                                id="file"
                                name="file"
                                type="file"
                                required
                                accept="image/*"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                            />
                            <div className="flex flex-col items-center space-y-2 pointer-events-none">
                                <Upload className="w-8 h-8 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">
                                    {file ? file.name : "Drag & drop or click to upload"}
                                </span>
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Minting IP Asset...
                            </>
                        ) : (
                            'Mint Asset'
                        )}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}
