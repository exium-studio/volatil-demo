// src/features/mitra/data-request/constants/igt.config.ts

export const IGT_FILTER_KEYS_MAP = {
  BASIS: "igt_basis",
  TEMA: "igt_theme",
  PROVINSI: "WADMPR",
  KABUPATEN: "WADMKK",
  KECAMATAN: "WADMKC",
  KELURAHAN: "WADMKD",
} as const;

// Aliases for compatibility
export const WFS_IGT_FILTER_KEYS_MAP = IGT_FILTER_KEYS_MAP;

export const IGT_AREA_KEYS = [
  "luas",
  "luas_ha",
  "luasha",
  "luas_m2",
  "luasm2",
  "shape_area",
  "st_area",
  "area",
] as const;

// ---------------------------------------------------------------------------
// Default Active IGT Layer Config
// ---------------------------------------------------------------------------

export const DEFAULT_ACTIVE_IGT_LAYER_ID =
  "testing_workspace:TEST_BIDANG_TANAH";

export const DEFAULT_ACTIVE_IGT_BBOX: [number, number, number, number] = [
  115.134102, -8.685009, 115.183136, -8.622203,
];

// ---------------------------------------------------------------------------
// Administrative Boundary WFS Config (4 Hierarchical Levels)
// ---------------------------------------------------------------------------

export const ADMIN_BOUNDARY_WFS_CONFIG = {
  provinsi: {
    typeName: "administrative-region:provinces",
    wfsUrl:
      import.meta.env.VITE_WFS_ADMIN_PROVINCE_URL ||
      "/api/proxy/wfs?layerId=administrative-region:provinces",
    attributeKey: "WADMPR",
  },
  kabupaten: {
    typeName: "administrative-region:regencies",
    wfsUrl:
      import.meta.env.VITE_WFS_ADMIN_KABUPATEN_URL ||
      "/api/proxy/wfs?layerId=administrative-region:regencies",
    attributeKey: "WADMKK",
  },
  kecamatan: {
    typeName: "administrative-region:districts",
    wfsUrl:
      import.meta.env.VITE_WFS_ADMIN_KECAMATAN_URL ||
      "/api/proxy/wfs?layerId=administrative-region:districts",
    attributeKey: "WADMKC",
  },
  kelurahan: {
    typeName: "administrative-region:subdistricts",
    wfsUrl:
      import.meta.env.VITE_WFS_ADMIN_DESA_URL ||
      "/api/proxy/wfs?layerId=administrative-region:subdistricts",
    attributeKey: "NAMBOJ",
  },
} as const;
