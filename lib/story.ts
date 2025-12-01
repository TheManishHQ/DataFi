import { StoryClient, StoryConfig } from '@story-protocol/core-sdk';
import { http } from 'viem';
import { odyssey } from '@story-protocol/core-sdk';

// Story Protocol configuration
const config: StoryConfig = {
  account: process.env.WALLET_PRIVATE_KEY as `0x${string}`,
  transport: http(process.env.RPC_PROVIDER_URL),
  chainId: 'odyssey', // Use 'odyssey' for testnet or 'mainnet' for production
};

// Initialize Story Client
export const storyClient = StoryClient.newClient(config);

/**
 * Registers an IP Asset on Story Protocol
 * 
 * @param nftContract - The NFT contract address
 * @param tokenId - The token ID of the NFT
 * @param metadata - Metadata for the IP Asset
 * @returns Promise<{ ipAssetId: string; txHash: string }> - The IP Asset ID and transaction hash
 */
export async function registerIPAsset(
  nftContract: string,
  tokenId: string,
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
): Promise<{ ipAssetId: string; txHash: string }> {
  try {
    const response = await storyClient.ipAsset.register({
      nftContract: nftContract as `0x${string}`,
      tokenId: tokenId,
      metadata: metadata,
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
 * Attaches license terms to an IP Asset
 * 
 * @param ipAssetId - The IP Asset ID
 * @param licenseTerms - License terms configuration
 * @returns Promise<{ licenseTermsId: string; txHash: string }> - The license terms ID and transaction hash
 */
export async function attachLicenseTerms(
  ipAssetId: string,
  licenseTerms: {
    transferable: boolean;
    royaltyPolicy: string;
    defaultMintingFee: string;
    currency: string;
    uri: string;
  }
): Promise<{ licenseTermsId: string; txHash: string }> {
  try {
    const response = await storyClient.license.attachLicenseTerms({
      ipId: ipAssetId as `0x${string}`,
      licenseTermsId: licenseTerms.uri, // This should be the license terms template ID
    });

    return {
      licenseTermsId: response.licenseTermsId || '',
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
      licenseTermsId: licenseTermsId as `0x${string}`,
      licensorIpId: ipAssetId as `0x${string}`,
      receiver: recipient as `0x${string}`,
      amount: amount,
    });

    return {
      licenseTokenId: response.licenseTokenIds?.[0] || '',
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
  return {
    name: title,
    description: description,
    ipMetadata: {
      ipMetadataURI: ipfsUrl,
      ipMetadataHash: '', // You'll need to compute this
      nftMetadataURI: ipfsUrl,
      nftMetadataHash: '', // You'll need to compute this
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
