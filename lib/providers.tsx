'use client';

import { useMemo } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { DynamicContextProvider } from '@/lib/dynamic';
import { EthereumWalletConnectors } from '@dynamic-labs/ethereum';
import { ZeroDevSmartWalletConnectors } from '@dynamic-labs/ethereum-aa';

export default function Providers({ children }: { children: React.ReactNode }) {
	const dynamicSettings = useMemo(() => ({
		environmentId:
			process.env.NEXT_PUBLIC_DYNAMIC_ENV_ID ||
			'2762a57b-faa4-41ce-9f16-abff9300e2c9',
		walletConnectors: [EthereumWalletConnectors, ZeroDevSmartWalletConnectors],
		appName: 'IPFi',
		appLogoUrl: '/logo.png',
		appUrl: typeof window !== 'undefined' ? window.location.origin : '',
		overrides: {
			evmNetworks: [
				{
					chainId: 1315,
					name: 'Story Protocol Odyssey',
					nativeCurrency: {
						name: 'Ether',
						symbol: 'ETH',
						decimals: 18,
					},
					rpcUrls: {
						default: {
							http: ['https://odyssey.storyrpc.io'],
						},
					},
					blockExplorers: {
						default: {
							name: 'StoryScan',
							url: 'https://odyssey.storyscan.xyz',
						},
					},
				},
			],
		},
	}), []);

	return (
		<ThemeProvider
			attribute='class'
			defaultTheme='system'
			enableSystem
			disableTransitionOnChange
		>
			<DynamicContextProvider settings={dynamicSettings}>
				{children}
			</DynamicContextProvider>
		</ThemeProvider>
	);
}
