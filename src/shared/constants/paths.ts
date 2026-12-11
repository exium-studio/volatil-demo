// src/shared/constants/paths.ts

export const PATH_CONFIG = {
  images: `${import.meta.env.VITE_BASE_PATH ?? ""}/assets/images`,
  svgs: `${import.meta.env.VITE_BASE_PATH ?? ""}/assets/svgs`,
} as const;
