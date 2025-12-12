import { StoryClient, StoryConfig } from '@story-protocol/core-sdk';
import { http, createPublicClient } from 'viem';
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
 * Registers PIL (Programmable IP License) terms
 * 
 * @param terms - The license terms parameters
 * @returns Promise<{ licenseTermsId: string; txHash: string }> - The license terms ID and transaction hash
 */
export async function registerLicenseTerms(terms: {
  transferable: boolean;
  royaltyPolicy?: string;
  defaultMintingFee?: string;
  currency?: string;
  commercialUse?: boolean;
  commercialAttribution?: boolean;
  commercialRevShare?: number;
  derivativesAllowed?: boolean;
  derivativesAttribution?: boolean;
  derivativesApproval?: boolean;
  derivativesReciprocal?: boolean;
  commercializerChecker?: string;
  commercializerCheckerData?: string;
}): Promise<{ licenseTermsId: string; txHash: string }> {
  try {
    const response = await storyClient.license.registerPILTerms({
      transferable: terms.transferable,
      royaltyPolicy: terms.royaltyPolicy as `0x${string}` | undefined,
      defaultMintingFee: terms.defaultMintingFee || '0',
      currency: terms.currency as `0x${string}` | undefined,
      commercialUse: terms.commercialUse || false,
      commercialAttribution: terms.commercialAttribution || false,
      commercialRevShare: terms.commercialRevShare || 0,
      derivativesAllowed: terms.derivativesAllowed || false,
      derivativesAttribution: terms.derivativesAttribution || false,
      derivativesApproval: terms.derivativesApproval || false,
      derivativesReciprocal: terms.derivativesReciprocal || false,
      commercializerChecker: terms.commercializerChecker as `0x${string}` | undefined,
      commercializerCheckerData: terms.commercializerCheckerData as `0x${string}` | undefined,
    });

    return {
      licenseTermsId: response.licenseTermsId?.toString() || '',
      txHash: response.txHash || '',
    };
  } catch (error) {
    console.error('Error registering license terms:', error);
    throw new Error('Failed to register license terms');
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
 * Registers and attaches license terms to an IP Asset in one flow
 * 
 * @param ipAssetId - The IP Asset ID
 * @param price - The license price in USDC (will be converted to wei)
 * @returns Promise<{ licenseTermsId: string; txHash: string }> - The license terms ID and transaction hash
 */
export async function registerAndAttachLicenseTerms(
  ipAssetId: string,
  price: number
): Promise<{ licenseTermsId: string; txHash: string }> {
  try {
    // Register license terms with commercial use enabled and price
    const registerResponse = await registerLicenseTerms({
      transferable: true,
      commercialUse: true,
      commercialAttribution: true,
      defaultMintingFee: (price * 1e18).toString(), // Convert to wei
      currency: '0x0000000000000000000000000000000000000000', // Native token (can be updated to USDC)
      derivativesAllowed: false,
    });

    // Attach the license terms to the IP Asset
    const attachResponse = await attachLicenseTerms(ipAssetId, registerResponse.licenseTermsId);

    return {
      licenseTermsId: registerResponse.licenseTermsId,
      txHash: attachResponse.txHash,
    };
  } catch (error) {
    console.error('Error registering and attaching license terms:', error);
    throw new Error('Failed to register and attach license terms');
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
    // Use Story Protocol SDK to get license token info
    // The SDK should have a method to check ownership
    // If not available, we can query the license registry contract directly
    
    // Try using the SDK first
    try {
      const licenseToken = await storyClient.license.getLicenseToken({
        tokenId: licenseTokenId as any,
      });
      
      // Check if the owner matches the wallet address
      if (licenseToken?.owner?.toLowerCase() === walletAddress.toLowerCase()) {
        return true;
      }
    } catch (sdkError) {
      // If SDK method doesn't exist, fall back to direct contract query
      console.warn('SDK method not available, using contract query:', sdkError);
    }

    // Fallback: Query the license registry contract directly using viem
    // This requires the license registry contract address
    // For now, we'll check the Order database as a backup verification
    // In production, you should query the actual contract
    
    // Note: In a production environment, you would query the LicenseRegistry contract
    // using viem's readContract function. For now, we'll rely on the database
    // and assume if an order exists, the license is valid.
    // TODO: Implement direct contract query when contract address is available
    
    return false;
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
