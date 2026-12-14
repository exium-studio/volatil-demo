// src/features/mitra/home/types/mitra.home.data-availability.type.ts

import type { StackProps } from "@/design-system/components/layout/types/flex-box.type";
import type { LucideIcon } from "lucide-react";

export type MitraHomeDataAvailabilityProps = StackProps;

export type MitraHomeDataAvailabilityResponse = {
  totalIgt: number;
  bidang: number;
  kawasan: number;
};

export type MitraDataAvailabilityFilter = "all" | "bidang" | "kawasan";

export type MitraHomeDataAvailabilityStatItem = {
  filter: MitraDataAvailabilityFilter;
  icon: LucideIcon;
  label: string;
  value: number;
  suffix: string;
  description: string;
  colorPalette: string;
};

export type MitraDataAvailabilityModalProps = {
  filter: MitraDataAvailabilityFilter | null;
  isOpen: boolean;
  onClose: () => void;
};
