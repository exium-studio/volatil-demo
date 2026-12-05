// src/features/internal/integrations/api/administrative-region.api.ts

import type {
  AdministrativeRegionConfigResponse,
  AdministrativeRegionLevel,
  UpdateAdministrativeRegionPayload,
} from "@/features/internal/integrations/types/administrative-region.type";
import { apiClient } from "@/shared/libs/api-client/api-client";

export const fetchAdministrativeRegionConfig = async (
  signal?: AbortSignal,
): Promise<{ success: boolean; data: AdministrativeRegionConfigResponse }> => {
  return apiClient.get<{
    success: boolean;
    data: AdministrativeRegionConfigResponse;
  }>("/api/internal/integrations/administrative-region", { signal });
};

export const updateAdministrativeRegionMeta = async (
  level: AdministrativeRegionLevel,
  payload: UpdateAdministrativeRegionPayload,
): Promise<{
  success: boolean;
  message: string;
  data: AdministrativeRegionConfigResponse;
}> => {
  return apiClient.put<{
    success: boolean;
    message: string;
    data: AdministrativeRegionConfigResponse;
  }>(`/api/internal/integrations/administrative-region/${level}`, payload);
};

export const uploadAdministrativeRegionShp = async (
  level: AdministrativeRegionLevel,
  file: File,
  meta: UpdateAdministrativeRegionPayload,
): Promise<{
  success: boolean;
  message: string;
  data: AdministrativeRegionConfigResponse;
}> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("layerName", meta.layerName);
  formData.append("attributeKey", meta.attributeKey);

  return apiClient.post<{
    success: boolean;
    message: string;
    data: AdministrativeRegionConfigResponse;
  }>(
    `/api/internal/integrations/administrative-region/${level}/upload`,
    formData,
  );
};

export const resetAdministrativeRegionLayer = async (
  level: AdministrativeRegionLevel,
): Promise<{
  success: boolean;
  message: string;
  data: AdministrativeRegionConfigResponse;
}> => {
  return apiClient.delete<{
    success: boolean;
    message: string;
    data: AdministrativeRegionConfigResponse;
  }>(`/api/internal/integrations/administrative-region/${level}`);
};

export const fetchPublicAdministrativeCatalogLayers = async (
  signal?: AbortSignal,
): Promise<{ success: boolean; data: AdministrativeRegionConfigResponse }> => {
  return apiClient.get<{
    success: boolean;
    data: AdministrativeRegionConfigResponse;
  }>("/api/administrative-catalog/layers", { signal });
};
