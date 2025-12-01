import { PinataSDK } from 'pinata';

// Initialize Pinata SDK
const pinata = new PinataSDK({
  pinataJwt: process.env.PINATA_JWT!,
  pinataGateway: process.env.PINATA_GATEWAY,
});

/**
 * Uploads a file to IPFS via Pinata
 * 
 * @param file - The file to upload (Buffer or File)
 * @param filename - The name of the file
 * @returns Promise<{ cid: string; url: string }> - The IPFS CID and gateway URL
 */
export async function uploadToIPFS(
  file: Buffer | File,
  filename: string
): Promise<{ cid: string; url: string }> {
  try {
    let uploadFile: File;

    // Convert Buffer to File if needed
    if (Buffer.isBuffer(file)) {
      uploadFile = new File([file], filename);
    } else {
      uploadFile = file;
    }

    const upload = await pinata.upload.file(uploadFile);
    
    const url = `https://${process.env.PINATA_GATEWAY}/ipfs/${upload.cid}`;

    return {
      cid: upload.cid,
      url,
    };
  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    throw new Error('Failed to upload to IPFS');
  }
}

/**
 * Retrieves a file from IPFS via Pinata gateway
 * 
 * @param cid - The IPFS CID of the file
 * @returns Promise<Buffer> - The file data as a buffer
 */
export async function getFromIPFS(cid: string): Promise<Buffer> {
  try {
    const url = `https://${process.env.PINATA_GATEWAY}/ipfs/${cid}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error('Error fetching from IPFS:', error);
    throw new Error('Failed to fetch from IPFS');
  }
}

/**
 * Uploads JSON metadata to IPFS
 * 
 * @param metadata - The metadata object to upload
 * @returns Promise<{ cid: string; url: string }> - The IPFS CID and gateway URL
 */
export async function uploadMetadataToIPFS(
  metadata: Record<string, any>
): Promise<{ cid: string; url: string }> {
  try {
    const upload = await pinata.upload.json(metadata);
    
    const url = `https://${process.env.PINATA_GATEWAY}/ipfs/${upload.cid}`;

    return {
      cid: upload.cid,
      url,
    };
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error);
    throw new Error('Failed to upload metadata to IPFS');
  }
}

/**
 * Pins an existing IPFS CID to ensure it stays available
 * 
 * @param cid - The IPFS CID to pin
 * @returns Promise<void>
 */
export async function pinCID(cid: string): Promise<void> {
  try {
    await pinata.upload.cid(cid);
  } catch (error) {
    console.error('Error pinning CID:', error);
    throw new Error('Failed to pin CID');
  }
}

export default pinata;
