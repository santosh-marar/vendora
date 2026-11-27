import { endpoint } from "@/server/api/http";
import { deleteImages, deleteImagesSchema, uploadImage } from "@/server/services/image";
import { imageValidation } from "@/validation/image";

/** Upload a base64-encoded image to S3. */
export const POST = endpoint({
  access: "user",
  input: imageValidation,
  status: 201,
  handler: ({ input }) => uploadImage(input),
});

/** Delete one or more images from S3. Body: `{ urls: string[] }` */
export const DELETE = endpoint({
  access: "user",
  input: deleteImagesSchema,
  handler: ({ input }) => deleteImages(input),
});
