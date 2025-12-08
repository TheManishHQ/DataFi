import { privateKeyToAccount } from 'viem/accounts';

async function main() {
    // 1. Load environment variables (Native Node.js 20.6+)
    try {
        process.loadEnvFile('.env');
    } catch (e) {
        try {
            process.loadEnvFile('.env.local');
        } catch (e) {
            console.warn('⚠️ Could not load .env or .env.local file');
        }
    }

    console.log('Creating new SPG NFT Collection...');

    // 2. Validate Private Key
    let privateKey = process.env.WALLET_PRIVATE_KEY;
    if (!privateKey) {
        console.error('❌ Error: WALLET_PRIVATE_KEY is missing in .env.local');
        process.exit(1);
    }

    // Ensure 0x prefix
    if (!privateKey.startsWith('0x')) {
        privateKey = `0x${privateKey}`;
    }

    // Validate length (64 hex chars + 2 for 0x = 66)
    if (privateKey.length !== 66) {
        console.error('❌ Error: WALLET_PRIVATE_KEY is invalid. Expected 32 bytes hex (64 chars).');
        process.exit(1);
    }

    // 3. Derive Wallet Address
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    console.log(`Using Wallet: ${account.address}`);

    // 4. Import storyClient AFTER loading env vars
    // We use dynamic import because lib/story.ts initializes the client at the top level
    // and needs the env vars to be present.
    const { storyClient } = await import('@/lib/story');

    try {
        const newCollection = await storyClient.nftClient.createNFTCollection({
            name: 'IPFi Assets',
            symbol: 'IPFI',
            isPublicMinting: true,
            mintOpen: true,
            mintFeeRecipient: account.address,
            contractURI: '',
            baseURI: '',
        });

        console.log('✅ Collection created successfully!');
        console.log('NFT Contract Address:', newCollection.spgNftContract);
        console.log('\n👇 Add this to your .env.local file:');
        console.log(`NFT_CONTRACT_ADDRESS=${newCollection.spgNftContract}`);

    } catch (error) {
        console.error('❌ Error creating collection:', error);
    }
}

main();
