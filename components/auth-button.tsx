'use client';

import { DynamicWidget } from '@dynamic-labs/sdk-react-core';

export function AuthButton() {
  // DynamicWidget automatically handles authentication state
  // No need to manually check user/primaryWallet or set variant
  return <DynamicWidget />;
}

export function AuthGuard({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { user, primaryWallet } = useDynamicContext();

  if (!user || !primaryWallet) {
    return (
      fallback || (
        <div className="flex flex-col items-center justify-center p-8 space-y-4">
          <h3 className="text-lg font-semibold">Sign In Required</h3>
          <p className="text-muted-foreground text-sm text-center">
            Please sign in to continue
          </p>
          <AuthButton />
        </div>
      )
    );
  }

  return <>{children}</>;
}

