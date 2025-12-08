'use client';

import { ThemeProvider } from '@/components/theme-provider';
import { DynamicContextProvider } from '@/lib/dynamic';
import { EthereumWalletConnectors } from '@dynamic-labs/ethereum';

import { ZeroDevSmartWalletConnectors } from '@dynamic-labs/ethereum-aa';

export default function Providers({ children }: { children: React.ReactNode }) {
	return (
		<ThemeProvider
			attribute='class'
			defaultTheme='system'
			enableSystem
			disableTransitionOnChange
		>
			<DynamicContextProvider
				theme='light'
				settings={{
					environmentId:
						// replace with your own environment ID
						process.env.NEXT_PUBLIC_DYNAMIC_ENV_ID ||
						'2762a57b-faa4-41ce-9f16-abff9300e2c9',
					walletConnectors: [EthereumWalletConnectors, ZeroDevSmartWalletConnectors],
				}}
			>
				{children}
			</DynamicContextProvider>
		</ThemeProvider>
	);
}
