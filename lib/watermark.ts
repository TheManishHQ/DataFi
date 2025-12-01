import sharp from 'sharp';

/**
 * Embeds a watermark into an image using LSB (Least Significant Bit) steganography
 * The watermark text is hidden in the alpha channel of the image
 * 
 * @param buffer - The original image buffer
 * @param text - The text to embed (e.g., buyer's wallet address)
 * @returns Promise<Buffer> - The watermarked image buffer
 */
export async function embedWatermark(
  buffer: Buffer,
  text: string
): Promise<Buffer> {
  try {
    // Get image metadata and raw pixel data
    const image = sharp(buffer);
    const metadata = await image.metadata();
    
    // Ensure the image has an alpha channel
    const { data, info } = await image
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Convert text to binary
    const watermarkBinary = textToBinary(text);
    
    // Check if the image is large enough to hold the watermark
    const maxBits = (info.width * info.height * info.channels) / 8;
    if (watermarkBinary.length > maxBits) {
      throw new Error('Image too small to hold watermark');
    }

    // Embed watermark in the LSB of the alpha channel
    const watermarkedData = Buffer.from(data);
    let bitIndex = 0;

    // Embed length of watermark first (32 bits for length)
    const lengthBinary = numberToBinary(watermarkBinary.length, 32);
    for (let i = 0; i < lengthBinary.length; i++) {
      const pixelIndex = Math.floor(i / info.channels) * info.channels + (info.channels - 1);
      watermarkedData[pixelIndex] = (watermarkedData[pixelIndex] & 0xfe) | parseInt(lengthBinary[i]);
    }

    // Embed the actual watermark
    const startBit = 32;
    for (let i = 0; i < watermarkBinary.length; i++) {
      const totalBit = startBit + i;
      const pixelIndex = Math.floor(totalBit / info.channels) * info.channels + (info.channels - 1);
      watermarkedData[pixelIndex] = (watermarkedData[pixelIndex] & 0xfe) | parseInt(watermarkBinary[i]);
    }

    // Convert back to image
    const watermarkedImage = await sharp(watermarkedData, {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels,
      },
    })
      .png() // Use PNG to preserve alpha channel
      .toBuffer();

    return watermarkedImage;
  } catch (error) {
    console.error('Error embedding watermark:', error);
    throw new Error('Failed to embed watermark');
  }
}

/**
 * Extracts a watermark from an image
 * 
 * @param buffer - The watermarked image buffer
 * @returns Promise<string> - The extracted watermark text
 */
export async function extractWatermark(buffer: Buffer): Promise<string> {
  try {
    const image = sharp(buffer);
    const { data, info } = await image
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Extract length (first 32 bits)
    let lengthBinary = '';
    for (let i = 0; i < 32; i++) {
      const pixelIndex = Math.floor(i / info.channels) * info.channels + (info.channels - 1);
      lengthBinary += (data[pixelIndex] & 1).toString();
    }
    const length = parseInt(lengthBinary, 2);

    // Extract watermark
    let watermarkBinary = '';
    const startBit = 32;
    for (let i = 0; i < length; i++) {
      const totalBit = startBit + i;
      const pixelIndex = Math.floor(totalBit / info.channels) * info.channels + (info.channels - 1);
      watermarkBinary += (data[pixelIndex] & 1).toString();
    }

    return binaryToText(watermarkBinary);
  } catch (error) {
    console.error('Error extracting watermark:', error);
    throw new Error('Failed to extract watermark');
  }
}

/**
 * Converts text to binary string
 */
function textToBinary(text: string): string {
  return text
    .split('')
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('');
}

/**
 * Converts binary string to text
 */
function binaryToText(binary: string): string {
  const bytes = binary.match(/.{8}/g) || [];
  return bytes.map((byte) => String.fromCharCode(parseInt(byte, 2))).join('');
}

/**
 * Converts number to binary string with specified length
 */
function numberToBinary(num: number, length: number): string {
  return num.toString(2).padStart(length, '0');
}

/**
 * Creates a low-resolution preview of an image
 * 
 * @param buffer - The original image buffer
 * @param maxWidth - Maximum width for the preview (default: 800px)
 * @returns Promise<Buffer> - The preview image buffer
 */
export async function createPreview(
  buffer: Buffer,
  maxWidth: number = 800
): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .resize(maxWidth, null, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 70 })
      .toBuffer();
  } catch (error) {
    console.error('Error creating preview:', error);
    throw new Error('Failed to create preview');
  }
}
