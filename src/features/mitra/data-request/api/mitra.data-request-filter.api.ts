// src/features/mitra/data-request/api/mitra.data-request-filter.api.ts

import { fetchWfs } from "@/design-system/components/map/utils/fetch-wfs";
import { fetchPublicAdministrativeCatalogLayers } from "@/features/internal/integrations/api/administrative-region.api";
import { ADMIN_BOUNDARY_WFS_CONFIG } from "@/features/mitra/data-request/constants/igt.config";
import type {
  FilterKabupatenParams,
  FilterKecamatanParams,
  FilterKelurahanParams,
  FilterOptionItem,
  FilterOptionsResponse,
  ResolvedAdminBoundaryConfig,
} from "@/features/mitra/data-request/types/mitra.data-request-filter.type";
import { apiClient } from "@/shared/libs/api-client/api-client";
import type { ApiResponse } from "@/shared/types/common-response.type";
import type GeoJSON from "geojson";

const escapeCql = (val: string): string => val.trim().replace(/'/g, "''");

let cachedAdminConfig: ResolvedAdminBoundaryConfig | null = null;
let cachedAdminConfigAt = 0;
const ADMIN_CONFIG_CACHE_MS = 5 * 60 * 1000;

const getDynamicAdminBoundaryConfig = async (
  signal?: AbortSignal,
): Promise<ResolvedAdminBoundaryConfig> => {
  const now = Date.now();
  if (cachedAdminConfig && now - cachedAdminConfigAt < ADMIN_CONFIG_CACHE_MS) {
    return cachedAdminConfig;
  }

  try {
    const res = await fetchPublicAdministrativeCatalogLayers(signal);
    const layers = res?.data?.layers;
    if (layers) {
      cachedAdminConfig = {
        provinsi: {
          typeName:
            layers.provinsi?.typeName ||
            ADMIN_BOUNDARY_WFS_CONFIG.provinsi.typeName,
          wfsUrl:
            layers.provinsi?.wfsUrl ||
            ADMIN_BOUNDARY_WFS_CONFIG.provinsi.wfsUrl,
          attributeKey:
            layers.provinsi?.attributeKey ||
            ADMIN_BOUNDARY_WFS_CONFIG.provinsi.attributeKey,
        },
        kabupaten: {
          typeName:
            layers.kabupaten?.typeName ||
            ADMIN_BOUNDARY_WFS_CONFIG.kabupaten.typeName,
          wfsUrl:
            layers.kabupaten?.wfsUrl ||
            ADMIN_BOUNDARY_WFS_CONFIG.kabupaten.wfsUrl,
          attributeKey:
            layers.kabupaten?.attributeKey ||
            ADMIN_BOUNDARY_WFS_CONFIG.kabupaten.attributeKey,
        },
        kecamatan: {
          typeName:
            layers.kecamatan?.typeName ||
            ADMIN_BOUNDARY_WFS_CONFIG.kecamatan.typeName,
          wfsUrl:
            layers.kecamatan?.wfsUrl ||
            ADMIN_BOUNDARY_WFS_CONFIG.kecamatan.wfsUrl,
          attributeKey:
            layers.kecamatan?.attributeKey ||
            ADMIN_BOUNDARY_WFS_CONFIG.kecamatan.attributeKey,
        },
        kelurahan: {
          typeName:
            layers.kelurahan?.typeName ||
            ADMIN_BOUNDARY_WFS_CONFIG.kelurahan.typeName,
          wfsUrl:
            layers.kelurahan?.wfsUrl ||
            ADMIN_BOUNDARY_WFS_CONFIG.kelurahan.wfsUrl,
          attributeKey:
            layers.kelurahan?.attributeKey ||
            ADMIN_BOUNDARY_WFS_CONFIG.kelurahan.attributeKey,
        },
      };
      cachedAdminConfigAt = now;
      return cachedAdminConfig;
    }
  } catch {
    // Fallback to static config when endpoint is unavailable
  }

  return ADMIN_BOUNDARY_WFS_CONFIG;
};

const extractAdminFeatureName = (
  props: GeoJSON.GeoJsonProperties,
  primaryKeys: string[],
): string => {
  if (!props) return "";
  for (const key of primaryKeys) {
    const val =
      props[key] ?? props[key.toLowerCase()] ?? props[key.toUpperCase()];
    if (typeof val === "string" && val.trim() !== "") {
      return val.trim();
    }
  }
  return "";
};

export const fetchFilterOptionsBasisApi = async (
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  const response = await apiClient.get<ApiResponse<FilterOptionsResponse>>(
    "/api/mitra/data-request/filter-options/basis",
    { signal },
  );
  return response.data ?? { data: [] };
};

export const fetchFilterOptionsTemaApi = async (
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  const response = await apiClient.get<ApiResponse<FilterOptionsResponse>>(
    "/api/mitra/data-request/filter-options/tema",
    { signal },
  );
  return response.data ?? { data: [] };
};

/**
 * Wraps fetchWfs for administrative boundaries to surface a user-friendly
 * message when the admin region layer has not been configured yet (404).
 */
const fetchAdminWfs: typeof fetchWfs = async (params) => {
  try {
    return await fetchWfs(params);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const status = (error as { status?: number } | undefined)?.status;
    if (
      status === 404 ||
      message.includes("404") ||
      message.includes("tidak ditemukan di database backend")
    ) {
      throw new Error(
        "Data wilayah administrasi belum tersedia. Silakan hubungi administrator.",
        { cause: error },
      );
    }
    throw error;
  }
};

/**
 * Fetches unique Provinsi options directly from GeoServer WFS BATAS_ADMIN_PROVINSI layer.
 */
export const fetchFilterOptionsProvinsiApi = async (
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  const adminConfig = await getDynamicAdminBoundaryConfig(signal);
  const config = adminConfig.provinsi;
  const res = await fetchAdminWfs({
    typeName: config.typeName,
    wfsUrl: config.wfsUrl,
    version: "2.0.0",
    propertyName: config.attributeKey,
    maxFeatures: 100,
    signal,
  });

  const keys = [
    config.attributeKey,
    "WADMPR",
    "wadmpr",
    "provinsi",
    "NAMA",
    "nama",
  ];
  const uniqueNames = Array.from(
    new Set(
      res.features
        .map((f) => extractAdminFeatureName(f.properties, keys))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const data: FilterOptionItem[] = uniqueNames.map((name) => ({
    label: name,
    value: name,
  }));
  return { data };
};

/**
 * Fetches unique Kabupaten/Kota options directly from GeoServer WFS regencies layer.
 * Filtered strictly by parent Provinsi attributeKey when provided.
 */
export const fetchFilterOptionsKabupatenApi = async (
  params?: FilterKabupatenParams,
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  if (!params?.provinsiId) {
    return { data: [] };
  }

  const adminConfig = await getDynamicAdminBoundaryConfig(signal);
  const config = adminConfig.kabupaten;
  const provKey = adminConfig.provinsi.attributeKey;
  const cleanProv = escapeCql(params.provinsiId);
  const cqlFilter = cleanProv ? `${provKey} ILIKE '${cleanProv}'` : undefined;

  const res = await fetchAdminWfs({
    typeName: config.typeName,
    wfsUrl: config.wfsUrl,
    version: "2.0.0",
    cqlFilter,
    propertyName: `${config.attributeKey},${provKey}`,
    maxFeatures: 1000,
    signal,
  });

  const keys = [
    config.attributeKey,
    "WADMKK",
    "wadmkk",
    "kabupaten",
    "kota",
    "NAMA",
    "nama",
  ];
  const uniqueNames = Array.from(
    new Set(
      res.features
        .map((f) => extractAdminFeatureName(f.properties, keys))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const data: FilterOptionItem[] = uniqueNames.map((name) => ({
    label: name,
    value: name,
  }));
  return { data };
};

/**
 * Fetches unique Kecamatan options directly from GeoServer WFS BATAS_ADMIN_KECAMATAN layer.
 * Filtered strictly by parent Provinsi (WADMPR) and Kabupaten (WADMKK) when provided.
 */
export const fetchFilterOptionsKecamatanApi = async (
  params?: FilterKecamatanParams,
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  if (!params?.kabupatenId) {
    return { data: [] };
  }

  const adminConfig = await getDynamicAdminBoundaryConfig(signal);
  const config = adminConfig.kecamatan;
  const provKey = adminConfig.provinsi.attributeKey;
  const kabKey = adminConfig.kabupaten.attributeKey;
  const clauses: string[] = [];

  if (params.provinsiId) {
    const cleanProv = escapeCql(params.provinsiId);
    if (cleanProv) clauses.push(`${provKey} ILIKE '${cleanProv}'`);
  }

  const cleanKab = escapeCql(params.kabupatenId);
  if (cleanKab) {
    clauses.push(`${kabKey} ILIKE '${cleanKab}'`);
  }

  const cqlFilter = clauses.length > 0 ? clauses.join(" AND ") : undefined;

  const res = await fetchAdminWfs({
    typeName: config.typeName,
    wfsUrl: config.wfsUrl,
    version: "2.0.0",
    cqlFilter,
    propertyName: `${config.attributeKey},${kabKey}`,
    maxFeatures: 2000,
    signal,
  });

  const keys = [
    config.attributeKey,
    "WADMKC",
    "wadmkc",
    "kecamatan",
    "NAMA",
    "nama",
  ];
  const uniqueNames = Array.from(
    new Set(
      res.features
        .map((f) => extractAdminFeatureName(f.properties, keys))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const data: FilterOptionItem[] = uniqueNames.map((name) => ({
    label: name,
    value: name,
  }));
  return { data };
};

export const fetchFilterOptionsKelurahanApi = async (
  params?: FilterKelurahanParams,
  signal?: AbortSignal,
): Promise<FilterOptionsResponse> => {
  if (!params?.kecamatanId) {
    return { data: [] };
  }

  const adminConfig = await getDynamicAdminBoundaryConfig(signal);
  const config = adminConfig.kelurahan;
  const provKey = adminConfig.provinsi.attributeKey;
  const kabKey = adminConfig.kabupaten.attributeKey;
  const kecKey = adminConfig.kecamatan.attributeKey;
  const cleanKec = escapeCql(params.kecamatanId);

  // Strategy 1: Strict match with kecamatan & parent kab/prov
  const strictClauses: string[] = [];
  if (params.provinsiId) {
    const cleanProv = escapeCql(params.provinsiId);
    if (cleanProv) strictClauses.push(`${provKey} ILIKE '${cleanProv}'`);
  }
  if (params.kabupatenId) {
    const cleanKab = escapeCql(params.kabupatenId);
    if (cleanKab) strictClauses.push(`${kabKey} ILIKE '${cleanKab}'`);
  }
  if (cleanKec) {
    strictClauses.push(`${kecKey} ILIKE '${cleanKec}'`);
  }

  let res = await fetchAdminWfs({
    typeName: config.typeName,
    wfsUrl: config.wfsUrl,
    version: "2.0.0",
    cqlFilter:
      strictClauses.length > 0 ? strictClauses.join(" AND ") : undefined,
    propertyName: `${config.attributeKey},${kecKey}`,
    maxFeatures: 5000,
    signal,
  }).catch(async (err) => {
    // If strict match fails, try relaxed match by only kecKey
    console.warn(
      "Strict Kelurahan WFS query failed, retrying with relaxed filter:",
      err,
    );
    return fetchAdminWfs({
      typeName: config.typeName,
      wfsUrl: config.wfsUrl,
      version: "2.0.0",
      cqlFilter: `${kecKey} ILIKE '${cleanKec}'`,
      propertyName: `${config.attributeKey},${kecKey}`,
      maxFeatures: 5000,
      signal,
    });
  });

  // Strategy 2: If strict query returned 0 features, try filtering purely by Kecamatan
  if (res.features.length === 0 && (params.provinsiId || params.kabupatenId)) {
    try {
      const relaxedRes = await fetchAdminWfs({
        typeName: config.typeName,
        wfsUrl: config.wfsUrl,
        version: "2.0.0",
        cqlFilter: `${kecKey} ILIKE '${cleanKec}'`,
        propertyName: `${config.attributeKey},${kecKey}`,
        maxFeatures: 5000,
        signal,
      });
      if (relaxedRes.features.length > 0) {
        res = relaxedRes;
      }
    } catch {
      // Ignore relaxed failure
    }
  }

  const keys = [
    config.attributeKey,
    "NAMBOJ",
    "namboj",
    "NAMOBJ",
    "namobj",
    "WADMKD",
    "wadmkd",
    "kelurahan",
    "desa",
    "NAMA",
    "nama",
  ];
  const uniqueNames = Array.from(
    new Set(
      res.features
        .map((f) => extractAdminFeatureName(f.properties, keys))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  if (uniqueNames.length === 0) {
    throw new Error(
      `Data kelurahan/desa untuk kecamatan "${params.kecamatanId}" tidak ditemukan atau belum dipublish di GeoServer.`,
    );
  }

  const data: FilterOptionItem[] = uniqueNames.map((name) => ({
    label: name,
    value: name,
  }));
  return { data };
};
