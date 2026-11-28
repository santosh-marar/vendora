"use client";

import { useMutation } from "@tanstack/react-query";
import type { z } from "zod";

import { api, type ApiError } from "@/lib/api-client";
import type { deleteImages, uploadImage } from "@/server/services/image";
import type { imageValidation } from "@/validation/image";

import type { Data } from "./utils";

/** `POST /api/images` */
export function useUploadImage() {
  return useMutation<
    Data<typeof uploadImage>,
    ApiError,
    z.input<typeof imageValidation>
  >({
    mutationFn: (body) => api.post(`/images`, body),
  });
}

/** `DELETE /api/images` with `{ urls }` */
export function useDeleteImages() {
  return useMutation<Data<typeof deleteImages>, ApiError, { urls: string[] }>({
    mutationFn: (body) => api.delete(`/images`, body),
  });
}
