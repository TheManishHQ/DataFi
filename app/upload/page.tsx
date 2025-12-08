import { UploadForm } from '@/components/upload-form';

export default function UploadPage() {
    return (
        <div className="container mx-auto py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-4xl font-bold tracking-tight">Mint IP Asset</h1>
                    <p className="text-muted-foreground text-lg">
                        Upload your data, set your terms, and register it on Story Protocol.
                    </p>
                </div>

                <UploadForm />
            </div>
        </div>
    );
}
