import { immutable } from "@lens-chain/storage-client";
import { CHAIN } from "@/data/chain";
import { storageClient } from "./storageClient";
import { getUploadTimeoutMs, withUploadTimeout } from "./uploadTimeout";

interface UploadResult {
  mimeType: string;
  uri: string;
}

const FALLBACK_TYPE = "image/jpeg";

const uploadToIPFS = async (
  data: FileList | File[]
): Promise<UploadResult[]> => {
  const files = Array.from(data) as File[];

  const attachments = await Promise.all(
    files.map(async (file: File) => {
      const storageNodeResponse = await withUploadTimeout(
        storageClient.uploadFile(file, {
          acl: immutable(CHAIN.id)
        }),
        getUploadTimeoutMs(file)
      );

      return {
        mimeType: file.type || FALLBACK_TYPE,
        uri: storageNodeResponse.uri
      };
    })
  );

  return attachments;
};

export const uploadFileToIPFS = async (file: File): Promise<UploadResult> => {
  const ipfsResponse = await uploadToIPFS([file]);
  const metadata = ipfsResponse[0];

  if (!metadata?.uri) {
    throw new Error("Failed to upload file");
  }

  return { mimeType: file.type || FALLBACK_TYPE, uri: metadata.uri };
};

export default uploadToIPFS;
