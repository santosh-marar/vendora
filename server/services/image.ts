import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";

import { s3Client } from "@/config/s3-config";
import { imageValidation } from "@/validation/image";

export const deleteImagesSchema = z.object({
  urls: z.array(z.string().url()).min(1),
});

const bucket = () => process.env.NEXT_PUBLIC_AWS_S3_BUCKET_NAME!;

const keyFromUrl = (url: string) =>
  decodeURIComponent(new URL(url).pathname.slice(1));

export async function uploadImage(input: z.output<typeof imageValidation>) {
  const buffer = Buffer.from(input.base64, "base64");
  const key = `${input.folder}/${crypto.randomUUID()}-${input.name}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: buffer,
      ContentType: input.type,
    })
  );

  return {
    url: `https://${bucket()}.s3.amazonaws.com/${key}`,
  };
}

export async function deleteImages(input: z.output<typeof deleteImagesSchema>) {
  const deletedUrls: string[] = [];

  for (const url of input.urls) {
    await s3Client.send(
      new DeleteObjectCommand({ Bucket: bucket(), Key: keyFromUrl(url) })
    );
    deletedUrls.push(url);
  }

  return { success: true, deletedUrls };
}
