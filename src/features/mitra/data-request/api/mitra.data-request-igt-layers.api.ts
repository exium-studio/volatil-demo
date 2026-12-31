// src/features/mitra/data-request/api/mitra.data-request-igt-layers.api.ts

import type {
  IgtLayerItem,
  IgtLayersResponse,
} from "@/design-system/components/map/types/map.type";
import type { IgtLayersApiResponse } from "@/features/mitra/data-request/types/mitra.data-request.type";
import { apiClient } from "@/shared/libs/api-client/api-client";
import { createPaginationMeta } from "@/shared/types/common-response.type";
import { normalizeApiUrl } from "@/shared/utils/url/url.utils";
import { getUserSession } from "@/shared/utils/user/user-session.utils";

const IGT_LAYERS_PAGE_LIMIT = 200;

export async function getIgtLayers(
  signal?: AbortSignal,
): Promise<IgtLayersResponse> {
  const user = getUserSession();
  if (!user?.id) {
    return {
      items: [],
      pagination: createPaginationMeta(1, 10, 0),
    };
  }

  const isInternal = user.role === "internal";
  const endpoint = isInternal
    ? "/api/internal/igt-layers"
    : "/api/mitra/igt-layers";

  const firstResponse = await apiClient.get<IgtLayersApiResponse>(endpoint, {
    params: {
      page: 1,
      limit: IGT_LAYERS_PAGE_LIMIT,
    },
    signal,
  });

  const resolvedData = firstResponse.data ?? firstResponse;
  const firstPageItems = resolvedData.items;

  if (Array.isArray(firstPageItems)) {
    const rawPag = resolvedData.pagination;
    const totalPages = Math.max(1, Number(rawPag?.totalPages) || 1);
    const rawItems = [...firstPageItems];

    if (totalPages > 1) {
      const remainingRequests = [];
      for (let page = 2; page <= totalPages; page += 1) {
        remainingRequests.push(
          apiClient.get<IgtLayersApiResponse>(endpoint, {
            params: {
              page,
              limit: IGT_LAYERS_PAGE_LIMIT,
            },
            signal,
          }),
        );
      }

      const remainingResponses = await Promise.all(remainingRequests);
      for (const pageResponse of remainingResponses) {
        const pageData = pageResponse.data ?? pageResponse;
        if (Array.isArray(pageData.items)) {
          rawItems.push(...pageData.items);
        }
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: IgtLayerItem[] = rawItems.map((raw: any) => {
      const workspaceName =
        raw.workspaceName ||
        (raw.typeName && raw.typeName.includes(":")
          ? raw.typeName.split(":")[0]
          : "");
      const layerName =
        raw.layerName !== undefined
          ? raw.layerName
          : raw.typeName && raw.typeName.includes(":")
            ? raw.typeName.split(":")[1]
            : null;
      const typeName =
        raw.typeName ||
        (layerName ? `${workspaceName}:${layerName}` : workspaceName) ||
        raw.wms?.layers ||
        raw.wfs?.wfsTypeName ||
        "";
      const rawWmsUrl = raw.wms?.url ?? raw.wms?.wmsUrl ?? raw.wmsUrl;
      const rawWfsUrl = raw.wfs?.url ?? raw.wfs?.wfsUrl ?? raw.wfsUrl;
      const rawWmsBaseUrl = raw.wms?.baseUrl ?? raw.wmsBaseUrl ?? rawWmsUrl;
      const rawWfsBaseUrl = raw.wfs?.baseUrl ?? raw.wfsBaseUrl ?? rawWfsUrl;
      const igtBasis = raw.igtBasis ?? raw.spatialBasis ?? "kawasan";

      return {
        id: raw.id,
        workspaceName,
        layerName,
        typeName,
        title: raw.title,
        igtBasis,
        spatialBasis: igtBasis,
        bbox: raw.bbox as [number, number, number, number],
        visible: raw.visible ?? raw.isActive ?? true,
        defaultVisible: Boolean(
          raw.defaultVisible ?? raw.default_visible ?? false,
        ),
        zIndex: raw.zIndex ?? 1,
        minZoom: raw.minZoom ?? raw.minzoom ?? 12,
        attributes: Array.isArray(raw.attributes) ? raw.attributes : undefined,
        wms: raw.wms
          ? {
              ...raw.wms,
              url: raw.wms.url,
              baseUrl: normalizeApiUrl(rawWmsBaseUrl),
              layers: raw.wms.layers || typeName,
              wmsUrl: normalizeApiUrl(rawWmsUrl),
            }
          : {
              url: rawWmsUrl ? normalizeApiUrl(rawWmsUrl) : undefined,
              baseUrl: normalizeApiUrl(rawWmsBaseUrl),
              layers: typeName,
              wmsUrl: normalizeApiUrl(rawWmsUrl),
              format: raw.format ?? "image/png",
              transparent: raw.transparent ?? true,
              tileSize: raw.tileSize ?? 512,
              version: raw.version ?? "1.1.1",
              srs: raw.srs ?? "EPSG:3857",
              styles: raw.styles ?? "",
            },
        wfs: raw.wfs
          ? {
              ...raw.wfs,
              url: raw.wfs.url,
              baseUrl: normalizeApiUrl(rawWfsBaseUrl),
              wfsTypeName: raw.wfs.wfsTypeName || typeName,
              wfsUrl: normalizeApiUrl(rawWfsUrl),
            }
          : {
              url: rawWfsUrl ? normalizeApiUrl(rawWfsUrl) : undefined,
              baseUrl: normalizeApiUrl(rawWfsBaseUrl),
              wfsTypeName: typeName,
              wfsUrl: normalizeApiUrl(rawWfsUrl),
              type: igtBasis === "kawasan" ? "wfs-line" : "wfs-fill",
              version: "2.0.0",
              srsName: "EPSG:4326",
            },
      };
    });

    const pagination = rawPag
      ? {
          totalItems: rawPag.totalItems ?? items.length,
          totalPages: 1,
          currentPage: 1,
          itemsPerPage: items.length || IGT_LAYERS_PAGE_LIMIT,
          hasNextPage: false,
          hasPrevPage: false,
        }
      : createPaginationMeta(1, items.length || IGT_LAYERS_PAGE_LIMIT, items.length);

    return {
      items,
      pagination,
    };
  }

  throw new Error(
    firstResponse.message || "Gagal memuat data layer IGT dari server.",
  );
}
