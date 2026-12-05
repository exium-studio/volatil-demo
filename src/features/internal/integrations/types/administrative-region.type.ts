// src/features/internal/integrations/types/administrative-region.type.ts

export type AdministrativeRegionLevel =
  | "provinsi"
  | "kabupaten"
  | "kecamatan"
  | "kelurahan";

export type AdministrativeRegionLayerConfig = {
  level: AdministrativeRegionLevel;
  label: string;
  workspace: string;
  storeName: string;
  layerName: string;
  attributeKey: string;
  typeName: string;
  wfsUrl: string;
  fileName: string | null;
  updatedAt: string | null;
  isCustom: boolean;
};

export type AdministrativeRegionConfigResponse = {
  workspace: string;
  layers: Record<AdministrativeRegionLevel, AdministrativeRegionLayerConfig>;
};

export type UpdateAdministrativeRegionPayload = {
  layerName: string;
  attributeKey: string;
};

export type AdministrativeRegionSlotCardProps = {
  layer: AdministrativeRegionLayerConfig;
  isBusy: boolean;
  onUploadShp: (
    level: AdministrativeRegionLevel,
    file: File,
    meta: UpdateAdministrativeRegionPayload,
  ) => Promise<void>;
  onSaveMeta: (
    level: AdministrativeRegionLevel,
    meta: UpdateAdministrativeRegionPayload,
  ) => Promise<void>;
  onReset: (level: AdministrativeRegionLevel) => Promise<void>;
};
