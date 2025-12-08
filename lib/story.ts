import { StoryClient, StoryConfig } from '@story-protocol/core-sdk';
import { http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

// Story Protocol configuration
// Ensure private key has 0x prefix
const privateKey = (process.env.WALLET_PRIVATE_KEY?.startsWith('0x')
  ? process.env.WALLET_PRIVATE_KEY
  : `0x${process.env.WALLET_PRIVATE_KEY}`) as `0x${string}`;

const account = privateKeyToAccount(privateKey);

const config: StoryConfig = {
  account: account,
  transport: http(process.env.RPC_PROVIDER_URL),
  chainId: 'aeneid' as any, // Chain ID 1315
};

// Initialize Story Client
export const storyClient = StoryClient.newClient(config);

/**
 * Registers an IP Asset on Story Protocol
 * 
 * @param nftContract - The NFT contract address
 * @param tokenId - The token ID of the NFT
 * @param ipMetadata - Metadata for the IP Asset
 * @returns Promise<{ ipAssetId: string; txHash: string }> - The IP Asset ID and transaction hash
 */
export async function registerIPAsset(
  nftContract: string,
  tokenId: string,
  ipMetadata: {
    ipMetadataURI: string;
    ipMetadataHash: string;
    nftMetadataURI: string;
    nftMetadataHash: string;
  }
): Promise<{ ipAssetId: string; txHash: string }> {
  try {
    const response = await storyClient.ipAsset.register({
      nftContract: nftContract as `0x${string}`,
      tokenId: tokenId as any, // Cast to any to match TokenIdInput
      ipMetadata: {
        ipMetadataURI: ipMetadata.ipMetadataURI,
        ipMetadataHash: ipMetadata.ipMetadataHash as `0x${string}`,
        nftMetadataURI: ipMetadata.nftMetadataURI,
        nftMetadataHash: ipMetadata.nftMetadataHash as `0x${string}`,
      },
    });

    return {
      ipAssetId: response.ipId || '',
      txHash: response.txHash || '',
    };
  } catch (error) {
    console.error('Error registering IP Asset:', error);
    throw new Error('Failed to register IP Asset');
  }
}

/**
 * Mints an NFT and registers it as an IP Asset in one transaction
 * 
 * @param spgNftContract - The SPG NFT contract address (optional, uses default if not provided)
 * @param metadata - Metadata for the IP Asset
 * @returns Promise<{ ipAssetId: string; txHash: string; tokenId: string }>
 */
export async function mintAndRegisterIPAsset(
  spgNftContract: string | undefined,
  metadata: {
    name: string;
    description: string;
    ipMetadata: {
      ipMetadataURI: string;
      ipMetadataHash: string;
      nftMetadataURI: string;
      nftMetadataHash: string;
    };
  }
): Promise<{ ipAssetId: string; txHash: string; tokenId: string }> {
  try {
    const response = await storyClient.ipAsset.mintAndRegisterIp({
      spgNftContract: (spgNftContract || process.env.NFT_CONTRACT_ADDRESS) as `0x${string}`,
      ipMetadata: {
        ipMetadataURI: metadata.ipMetadata.ipMetadataURI,
        ipMetadataHash: metadata.ipMetadata.ipMetadataHash as `0x${string}`,
        nftMetadataURI: metadata.ipMetadata.nftMetadataURI,
        nftMetadataHash: metadata.ipMetadata.nftMetadataHash as `0x${string}`,
      },
    });

    return {
      ipAssetId: response.ipId || '',
      txHash: response.txHash || '',
      tokenId: response.tokenId?.toString() || '',
    };
  } catch (error) {
    console.error('Error minting and registering IP Asset:', error);
    throw new Error('Failed to mint and register IP Asset');
  }
}

/**
 * Attaches license terms to an IP Asset
 * 
 * @param ipAssetId - The IP Asset ID
 * @param licenseTermsId - The license terms ID
 * @returns Promise<{ txHash: string }> - The transaction hash
 */
export async function attachLicenseTerms(
  ipAssetId: string,
  licenseTermsId: string
): Promise<{ txHash: string }> {
  try {
    const response = await storyClient.license.attachLicenseTerms({
      ipId: ipAssetId as `0x${string}`,
      licenseTermsId: licenseTermsId as any,
    });

    return {
      txHash: response.txHash || '',
    };
  } catch (error) {
    console.error('Error attaching license terms:', error);
    throw new Error('Failed to attach license terms');
  }
}

/**
 * Mints a license token for an IP Asset
 * 
 * @param ipAssetId - The IP Asset ID
 * @param licenseTermsId - The license terms ID
 * @param recipient - The recipient wallet address
 * @param amount - The number of licenses to mint
 * @returns Promise<{ licenseTokenId: string; txHash: string }> - The license token ID and transaction hash
 */
export async function mintLicenseToken(
  ipAssetId: string,
  licenseTermsId: string,
  recipient: string,
  amount: number = 1
): Promise<{ licenseTokenId: string; txHash: string }> {
  try {
    const response = await storyClient.license.mintLicenseTokens({
      licenseTermsId: licenseTermsId as any,
      licensorIpId: ipAssetId as `0x${string}`,
      receiver: recipient as `0x${string}`,
      amount: amount,
    });

    return {
      licenseTokenId: response.licenseTokenIds?.[0]?.toString() || '',
      txHash: response.txHash || '',
    };
  } catch (error) {
    console.error('Error minting license token:', error);
    throw new Error('Failed to mint license token');
  }
}

/**
 * Checks if a wallet owns a specific license token
 * 
 * @param walletAddress - The wallet address to check
 * @param licenseTokenId - The license token ID
 * @returns Promise<boolean> - True if the wallet owns the license token
 */
export async function verifyLicenseOwnership(
  walletAddress: string,
  licenseTokenId: string
): Promise<boolean> {
  try {
    // This is a placeholder - you'll need to implement the actual verification
    // using the Story Protocol SDK or by querying the blockchain directly
    // The exact method depends on the Story Protocol SDK version and API

    // For now, this is a simplified version
    // You might need to use viem to read from the license token contract
    return true; // Replace with actual verification logic
  } catch (error) {
    console.error('Error verifying license ownership:', error);
    return false;
  }
}

/**
 * Creates IP metadata in the format required by Story Protocol
 * 
 * @param title - The title of the IP
 * @param description - The description of the IP
 * @param creator - The creator's wallet address
 * @param ipfsUrl - The IPFS URL of the content
 * @returns IP metadata object
 */
export function createIPMetadata(
  title: string,
  description: string,
  creator: string,
  ipfsUrl: string
) {
  // Generate a dummy hash for now if actual hashing is not implemented
  // In production, you should calculate the SHA-256 hash of the content
  const dummyHash = '0x' + '0'.repeat(64);

  return {
    name: title,
    description: description,
    ipMetadata: {
      ipMetadataURI: ipfsUrl,
      ipMetadataHash: dummyHash,
      nftMetadataURI: ipfsUrl,
      nftMetadataHash: dummyHash,
    },
    attributes: [
      {
        key: 'Creator',
        value: creator,
      },
    ],
  };
}

export default storyClient;
