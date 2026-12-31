// src/features/internal/order-review/pages/internal.order-review.detail.page.tsx

import { BackButton } from "@/design-system/components/button/ui/back-button";
import {
  Button,
  IconButton,
} from "@/design-system/components/button/ui/button";
import type {
  FormattedListItem,
  FormattedTableHeader,
} from "@/design-system/components/data-display/types/data-view-table.type";
import { DataViewTable } from "@/design-system/components/data-display/ui/data-view-table";
import { Collapsible } from "@/design-system/components/disclosure/ui/collapsible";
import { ConfirmationTrigger } from "@/design-system/components/feedback/ui/confirmation-trigger";
import { Skeleton } from "@/design-system/components/feedback/ui/skeleton";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { Switch } from "@/design-system/components/input/ui/switch";
import { Box } from "@/design-system/components/layout/ui/box";
import { Container } from "@/design-system/components/layout/ui/container";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { SimpleGrid } from "@/design-system/components/layout/ui/grid";
import { AppContentContainer } from "@/design-system/components/layout/ui/page-container";
import { Separator } from "@/design-system/components/layout/ui/separator";
import { useMapInstanceStore } from "@/design-system/components/map/stores/map.instance.store";
import { Tooltip } from "@/design-system/components/overlay/ui/tooltip";
import { HeaderContainer } from "@/design-system/components/shell/ui/header-container";
import { ClampedHeading } from "@/design-system/components/typography/ui/heading";
import { P } from "@/design-system/components/typography/ui/p";
import { Url } from "@/design-system/components/typography/ui/url";
import { InternalOrderReviewApproveTrigger } from "@/features/internal/order-review/components/internal.order-review.approve-modal";
import { InternalOrderReviewDetailTrigger } from "@/features/internal/order-review/components/internal.order-manual-payment-verification-modal";
import { InternalOrderReviewInputBillingTrigger } from "@/features/internal/order-review/components/internal.order-review.input-billing-modal";
import {
  useInternalOrderDetailQuery,
  useOrdersProvisionStream,
  useProvisionOrder,
} from "@/features/internal/order-review/hooks/use-order-review";
import { useOrderReviewLayerStore } from "@/features/internal/order-review/stores/order-review-layer.store";
import type {
  OrderLayerDataViewProps,
  OrderSummaryProps,
} from "@/features/internal/order-review/types/order-review.type";
import type { CartOrderItem } from "@/features/mitra/cart/types/mitra.cart.order.type";
import { getIgtLayers } from "@/features/mitra/data-request/api/mitra.data-request-igt-layers.api";
import { useFlyToLayer } from "@/features/mitra/data-request/hooks/use-fly-to-layer";
import { normalizePolygonFeature } from "@/features/mitra/data-request/utils/clip-and-union-kawasan";
import {
  highlightFeatureOnMap,
  removeFeatureHighlightFromMap,
} from "@/features/mitra/data-request/utils/highlight-feature-on-map";
import { IgtBasisBadge } from "@/features/shared/components/igt-basis.badge";
import { OrderStatusBadge } from "@/features/shared/components/order-status.badge";
import { SelectionTypeBadge } from "@/features/shared/components/selection-type.badge";
import { TteBadge } from "@/features/shared/components/tte.badge";
import { queryKeys } from "@/shared/libs/tanstack-query/query.keys";
import {
  formatCurrency,
  formatNumber,
} from "@/shared/utils/formatter/number.formatter";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  EyeOffIcon,
  FocusIcon,
  HandshakeIcon,
  InfoIcon,
  MapPlusIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { MAP_EVENTS_MAP } from "@/design-system/components/map/constants/map.config";
import { DRAW_FILL_LAYER_ID } from "@/design-system/components/map/hooks/use-map-draw";
import { useThemeStore } from "@/design-system/stores/theme-store";
import { getSelectionTypeMapColors } from "@/features/shared/constants/volatil.ssot-map";
import type GeoJSON from "geojson";
import type maplibregl from "maplibre-gl";

const ORDER_REVIEW_AOI_SOURCE_ID = "order-review-aoi-source";
const ORDER_REVIEW_AOI_FILL_ID = "order-review-aoi-fill";
const ORDER_REVIEW_AOI_LINE_ID = "order-review-aoi-line";

const removeOrderReviewAoiLayer = (map: maplibregl.Map) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!map || !(map as any).style) return;

  try {
    if (map.getLayer(ORDER_REVIEW_AOI_FILL_ID)) {
      map.removeLayer(ORDER_REVIEW_AOI_FILL_ID);
    }
    if (map.getLayer(ORDER_REVIEW_AOI_LINE_ID)) {
      map.removeLayer(ORDER_REVIEW_AOI_LINE_ID);
    }
    if (map.getSource(ORDER_REVIEW_AOI_SOURCE_ID)) {
      map.removeSource(ORDER_REVIEW_AOI_SOURCE_ID);
    }
  } catch (err) {
    console.warn("Failed to remove order review AOI layer:", err);
  }
};

const renderOrderReviewAoiLayer = (
  map: maplibregl.Map,
  feature: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>,
  selectionType?: string,
) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!map || !(map as any).style) return;

  const { fillColor, lineColor } = getSelectionTypeMapColors(selectionType);

  try {
    const existingSource = map.getSource(ORDER_REVIEW_AOI_SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;

    if (existingSource) {
      existingSource.setData(feature);
    } else {
      map.addSource(ORDER_REVIEW_AOI_SOURCE_ID, {
        type: "geojson",
        data: feature,
      });
    }

    const beforeId = map.getLayer(DRAW_FILL_LAYER_ID)
      ? DRAW_FILL_LAYER_ID
      : undefined;

    if (!map.getLayer(ORDER_REVIEW_AOI_FILL_ID)) {
      map.addLayer(
        {
          id: ORDER_REVIEW_AOI_FILL_ID,
          type: "fill",
          source: ORDER_REVIEW_AOI_SOURCE_ID,
          paint: {
            "fill-color": fillColor,
            "fill-opacity": 0.25,
          },
        } as maplibregl.LayerSpecification,
        beforeId,
      );
    } else {
      map.setPaintProperty(ORDER_REVIEW_AOI_FILL_ID, "fill-color", fillColor);
    }

    if (!map.getLayer(ORDER_REVIEW_AOI_LINE_ID)) {
      map.addLayer(
        {
          id: ORDER_REVIEW_AOI_LINE_ID,
          type: "line",
          source: ORDER_REVIEW_AOI_SOURCE_ID,
          paint: {
            "line-color": lineColor,
            "line-width": 2.5,
            "line-opacity": 1,
          },
        } as maplibregl.LayerSpecification,
        beforeId,
      );
    } else {
      map.setPaintProperty(ORDER_REVIEW_AOI_LINE_ID, "line-color", lineColor);
    }
  } catch (err) {
    console.warn("Failed to render order review AOI layer:", err);
  }
};

export const InternalOrderReviewDetailPage = () => {
  // Hooks
  const { orderId } = useParams({ strict: false }) as { orderId: string };
  const navigate = useNavigate();
  const map = useMapInstanceStore((state) => state.map);

  // Stores
  const { isAoiVisible, setAoiPolygon, setAoiVisible, setLayerEnabled } =
    useOrderReviewLayerStore();

  // Queries
  const { data: order, isLoading } = useInternalOrderDetailQuery(orderId);
  const { data: masterIgtData } = useQuery({
    queryKey: queryKeys.map.layers(),
    queryFn: ({ signal }) => getIgtLayers(signal),
    staleTime: 1000 * 60 * 5,
  });

  // Mutations
  const provisionOrderMutation = useProvisionOrder();

  // Refs
  const hasFlownAoiRef = useRef<string | null>(null);

  // Background SSE listening if current order is 'processing'
  const processingOrderIds = useMemo(() => {
    return order?.status === "processing" && order.orderId
      ? [order.orderId]
      : [];
  }, [order]);

  useOrdersProvisionStream(processingOrderIds);

  // Sync order AOI Polygon with store on load (auto ON)
  useEffect(() => {
    if (order?.aoiPolygon) {
      setAoiPolygon(order.aoiPolygon, true);
    }
  }, [order?.aoiPolygon, setAoiPolygon]);

  // Effects — Auto-enable purchased IGT layers based on defaultVisible from master IGT layers
  useEffect(() => {
    if (!order?.items || order.items.length === 0) return;

    const masterItems = masterIgtData?.items ?? [];
    const defaultMasterLayers = masterItems.filter((m) =>
      Boolean(m.defaultVisible),
    );

    const layersToAutoEnable = order.items.filter((orderItem) => {
      if (defaultMasterLayers.length > 0) {
        const matchExact = defaultMasterLayers.some((m) => {
          const mTitle = m.title?.toLowerCase().trim();
          const itemTitle = orderItem.sourceLayerTitle?.toLowerCase().trim();

          return (
            m.id === orderItem.sourceLayerId ||
            m.typeName === orderItem.sourceLayerId ||
            (mTitle && itemTitle && mTitle === itemTitle)
          );
        });
        if (matchExact) return true;

        const hasDefaultBidangMaster = defaultMasterLayers.some(
          (m) => (m.spatialBasis ?? m.igtBasis) === "bidang",
        );
        if (
          hasDefaultBidangMaster &&
          (orderItem.spatialBasis === "bidang" ||
            orderItem.igtBasis === "bidang")
        ) {
          return true;
        }
        return false;
      }

      return (
        orderItem.spatialBasis === "bidang" || orderItem.igtBasis === "bidang"
      );
    });

    layersToAutoEnable.forEach((item) => {
      const previewUrl = item.previewWmsUrl || item.wmsUrl || "";
      setLayerEnabled(item.sourceLayerId, true, {
        wmsUrl: previewUrl,
        layers: item.sourceLayerId,
        spatialBasis: item.spatialBasis,
      });
    });
  }, [order?.items, masterIgtData, setLayerEnabled]);

  // Effects — Auto fly camera to AOI polygon on initial load
  useEffect(() => {
    if (
      !map ||
      !order?.aoiPolygon ||
      hasFlownAoiRef.current === order.orderId
    ) {
      return;
    }

    const feature = normalizePolygonFeature(order.aoiPolygon);
    if (!feature) return;

    hasFlownAoiRef.current = order.orderId;

    const triggerFly = () => {
      highlightFeatureOnMap(map, feature, {
        zoom: 15,
        timeoutMs: 1000,
        fitCamera: true,
      });
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((map as any).style && map.isStyleLoaded()) {
      triggerFly();
    } else {
      map.once("style.load", () => {
        triggerFly();
      });
    }
  }, [map, order?.aoiPolygon, order?.orderId]);

  // Effects — Reactive sync for permanent AOI layer (survives style ready)
  useEffect(() => {
    if (!map) return;

    const syncAoiLayer = () => {
      if (isAoiVisible && order?.aoiPolygon) {
        const feature = normalizePolygonFeature(order.aoiPolygon);
        if (feature) {
          renderOrderReviewAoiLayer(map, feature, order.selectionType);
        }
      } else {
        removeOrderReviewAoiLayer(map);
      }
    };

    const handleReady = () => {
      syncAoiLayer();
    };

    map.on(MAP_EVENTS_MAP.styleReady as string, handleReady);
    map.on(MAP_EVENTS_MAP.layersReady as string, handleReady);
    syncAoiLayer();

    return () => {
      map.off(MAP_EVENTS_MAP.styleReady as string, handleReady);
      map.off(MAP_EVENTS_MAP.layersReady as string, handleReady);
      removeOrderReviewAoiLayer(map);
    };
  }, [map, isAoiVisible, order]);

  // Effects — cleanup review preview layers & highlights on unmount / route change
  useEffect(() => {
    return () => {
      useOrderReviewLayerStore.getState().resetLayers();
      if (map) {
        removeFeatureHighlightFromMap(map);
        removeOrderReviewAoiLayer(map);
      }
    };
  }, [map]);

  // Handlers — Toggle AOI layer on/off (purely sets permanent layer visibility)
  const handleToggleAoi = useCallback(
    (checked: boolean) => {
      setAoiVisible(checked);
    },
    [setAoiVisible],
  );

  // Handlers — Zoom/Fly map camera to AOI polygon with temporary 1-second gray highlight
  const handleFlyToAoi = useCallback(() => {
    if (!map || !order?.aoiPolygon) return;
    const feature = normalizePolygonFeature(order.aoiPolygon);
    if (!feature) return;

    // Trigger temporary 1-second gray highlight + camera flyTo without affecting permanent AOI layer toggle
    highlightFeatureOnMap(map, feature, {
      zoom: 15,
      timeoutMs: 1000,
      fitCamera: true,
    });
  }, [map, order]);

  if (isLoading || !order) {
    return (
      <AppContentContainer flex={1}>
        <Container.Root flex={1}>
          <Container.Body flex={1}>
            <VStack flex={1} gap={"md"} p={"md"}>
              <Skeleton />
            </VStack>
          </Container.Body>
        </Container.Root>
      </AppContentContainer>
    );
  }

  const hasAoi = Boolean(order.aoiPolygon);

  return (
    <AppContentContainer>
      <Container.Root withContext={true} flex={1}>
        <Container.Body overflowY={"auto"}>
          {/* Header */}
          <HeaderContainer px={"xs"}>
            <HStack
              justify={"space-between"}
              align={"center"}
              w={"full"}
              gap={"md"}
            >
              <HStack align={"center"} gap={"sm"}>
                <BackButton
                  onClick={() => navigate({ to: "/internal/order-review" })}
                />

                <ClampedHeading>{`Review Permintaan`}</ClampedHeading>
              </HStack>

              <HStack gap={2}>
                {order.status === "paid" && (
                  <ConfirmationTrigger
                    modalKey={`provision-wms-${order.orderId}`}
                    icon={MapPlusIcon}
                    colorPalette={"blue"}
                    title={"Buat Layanan WMS"}
                    description={`Apakah Anda yakin ingin memulai pembuatan layanan WMS untuk pesanan "${order.orderNumber || order.orderId}" (Mitra: ${order.mitraName})? Proses ini akan menyiapkan workspace dan service layer di latar belakang.`}
                    confirmLabel={"Buat Layanan WMS"}
                    onConfirm={() => {
                      provisionOrderMutation.mutate({ orderId: order.orderId });
                    }}
                  >
                    <Button
                      primary={true}
                      colorPalette={"blue"}
                      loading={provisionOrderMutation.isPending}
                    >
                      <AppIcon icon={MapPlusIcon} />
                      {"Buat Layanan WMS"}
                    </Button>
                  </ConfirmationTrigger>
                )}

                {(order.status === "processing" ||
                  order.status === "wms_failed") && (
                  <ConfirmationTrigger
                    modalKey={`re-provision-wms-detail-${order.orderId}`}
                    icon={RefreshCwIcon}
                    colorPalette={"orange"}
                    title={"Buat Ulang Layanan WMS"}
                    description={`Apakah Anda yakin ingin membuat ulang layanan WMS untuk pesanan "${order.orderNumber || order.orderId}" (Mitra: ${order.mitraName})? Gunakan aksi ini jika proses pembuatan layanan WMS sebelumnya mengalami kendala atau terhenti.`}
                    confirmLabel={"Buat Ulang Layanan WMS"}
                    onConfirm={() => {
                      provisionOrderMutation.mutate({ orderId: order.orderId });
                    }}
                  >
                    <Button
                      primary={order.status === "wms_failed"}
                      colorPalette={"orange"}
                      loading={provisionOrderMutation.isPending}
                    >
                      <AppIcon icon={RefreshCwIcon} />
                      {"Buat Ulang WMS"}
                    </Button>
                  </ConfirmationTrigger>
                )}

                {order.status === "pending_billing_code" && (
                  <InternalOrderReviewInputBillingTrigger
                    order={order}
                    modalKey={`input-billing-detail-header-${order.orderId}`}
                  >
                    <Button primary={true} colorPalette={"blue"}>
                      <AppIcon icon={ReceiptTextIcon} />
                      {"Input Kode Billing"}
                    </Button>
                  </InternalOrderReviewInputBillingTrigger>
                )}

                {order.status === "pending_manual_payment_verification" && (
                  <InternalOrderReviewDetailTrigger
                    order={order}
                    modalKey={`verify-payment-detail-header-${order.orderId}`}
                  >
                    <Button primary={true} colorPalette={"purple"}>
                      <AppIcon icon={ShieldCheckIcon} />
                      {"Verifikasi Pembayaran"}
                    </Button>
                  </InternalOrderReviewDetailTrigger>
                )}

                {order.status === "pending_review" && (
                  <>
                    {/* <InternalOrderReviewRejectTrigger
                      order={order}
                      modalKey={`reject-detail-${order.orderId}`}
                      onSuccessRedirect={() => {
                        void navigate({
                          to: "/internal/order-review",
                          search: (old: Record<string, unknown>) => {
                            const { activeModalKey: _, ...rest } = old;
                            return rest;
                          },
                        });
                      }}
                    >
                      <Button variant={"outline"} colorPalette={"red"}>
                        <AppIcon icon={XCircleIcon} />
                        {"Tolak Permintaan"}
                      </Button>
                    </InternalOrderReviewRejectTrigger> */}

                    <InternalOrderReviewApproveTrigger
                      order={order}
                      modalKey={`approve-detail-${order.orderId}`}
                      onSuccessRedirect={() => {
                        void navigate({
                          to: "/internal/order-review",
                          search: (old: Record<string, unknown>) => {
                            const { activeModalKey: _, ...rest } = old;
                            return rest;
                          },
                        });
                      }}
                    >
                      <Button primary={true} colorPalette={"green"}>
                        <AppIcon icon={CheckCircleIcon} />
                        {"Setujui Permintaan"}
                      </Button>
                    </InternalOrderReviewApproveTrigger>
                  </>
                )}
              </HStack>
            </HStack>
          </HeaderContainer>

          <Separator borderColor={"bg.canvas"} />

          {/* Metadata Summary */}
          <OrderSummary
            order={order}
            isAoiVisible={isAoiVisible}
            hasAoi={hasAoi}
            onToggleAoi={handleToggleAoi}
            onFlyToAoi={handleFlyToAoi}
          />

          {/* <Separator borderColor={"bg.canvas"} /> */}

          {/* Layer List */}
          <OrderLayerDataView order={order} />
        </Container.Body>
      </Container.Root>
    </AppContentContainer>
  );
};

const OrderSummary = (props: OrderSummaryProps) => {
  // Props
  const { order, isAoiVisible, hasAoi, onToggleAoi, onFlyToAoi } = props;

  // Stores
  const { theme } = useThemeStore();

  return (
    <VStack p={"md"} align={"stretch"} w={"full"}>
      <VStack gap={"md"} rounded={theme.radii.container} w={"full"}>
        {/* Top Header Section: Order Number, Status Badge, Mitra & Draw AOI Method */}
        <VStack align={"stretch"} gap={"xs"}>
          <HStack
            justify={"space-between"}
            align={"flex-start"}
            wrap={"wrap"}
            gap={"sm"}
          >
            <VStack align={"start"} gap={"2xs"}>
              <P fontSize={"xl"} fontWeight={"bold"} lineHeight={"short"}>
                {order.orderNumber || order.orderId}
              </P>
            </VStack>

            <OrderStatusBadge>{order.status}</OrderStatusBadge>
          </HStack>

          <HStack wrap={"wrap"} align={"center"} gap={"xs"}>
            <HStack align={"center"} gap={"2xs"}>
              <AppIcon icon={HandshakeIcon} size={"sm"} color={"fg.subtle"} />

              <P fontSize={"sm"} color={"fg.muted"}>
                {order.mitraName}
              </P>
            </HStack>
          </HStack>
        </VStack>

        <VStack gap={"sm"}>
          {/* Middle Metric Cards Grid */}
          <SimpleGrid minChildWidth={"240px"} gap={"sm"}>
            {/* Card: Total Estimasi PNBP */}
            <VStack
              align={"start"}
              justify={"space-between"}
              p={"md"}
              rounded={theme.radii.container}
              border={"1px solid"}
              borderColor={"border.subtle"}
              minH={"110px"}
            >
              <P fontSize={"xs"} color={"fg.subtle"}>
                {"Total estimasi PNBP"}
              </P>

              <P fontSize={"xl"} fontWeight={"bold"} color={"fg.emphasized"}>
                {formatCurrency(order.totalPrice ?? 0)}
              </P>
            </VStack>

            {/* Card: TTE dan Faktur */}
            <VStack
              align={"start"}
              justify={"space-between"}
              p={"md"}
              rounded={theme.radii.container}
              border={"1px solid"}
              borderColor={"border.subtle"}
              minH={"110px"}
            >
              <P fontSize={"xs"} color={"fg.subtle"}>
                {"TTE dan faktur"}
              </P>

              <TteBadge
                tte={order.tte}
                invoiceUrl={order.invoiceUrl}
                tteInvoiceUrl={order.tteInvoiceUrl}
              />
            </VStack>

            {/* Card: AOI Polygon */}
            {hasAoi && (
              <VStack
                justify={"space-between"}
                p={"md"}
                rounded={theme.radii.container}
                border={"1px solid"}
                borderColor={"border.subtle"}
                minH={"110px"}
              >
                <HStack align={"center"} justify={"space-between"} gap={"xs"}>
                  <P fontSize={"xs"} color={"fg.subtle"}>
                    {"AOI polygon"}
                  </P>

                  <SelectionTypeBadge>{order.selectionType}</SelectionTypeBadge>
                </HStack>

                <HStack align={"center"} gap={"xs"} w={"full"}>
                  <Switch
                    checked={isAoiVisible}
                    onCheckedChange={({ checked }) => {
                      onToggleAoi(checked);
                    }}
                    tooltip={
                      isAoiVisible
                        ? "Sembunyikan Polygon AOI"
                        : "Tampilkan Polygon AOI"
                    }
                  />

                  <Tooltip content={"Zoom ke AOI Polygon"}>
                    <IconButton
                      aria-label={"Zoom to AOI polygon"}
                      size={"xs"}
                      onClick={onFlyToAoi}
                    >
                      <AppIcon icon={FocusIcon} />
                    </IconButton>
                  </Tooltip>
                </HStack>
              </VStack>
            )}
          </SimpleGrid>

          {/* Bottom Card: URL Workspace GeoServer Volatil (Internal) */}
          <VStack
            align={"start"}
            p={"md"}
            rounded={theme.radii.container}
            border={"1px solid"}
            borderColor={"border.subtle"}
            gap={"xs"}
            w={"full"}
          >
            <P fontSize={"xs"} color={"fg.subtle"}>
              {"URL workspace GeoServer Volatil (internal)"}
            </P>

            <Url
              url={
                order.internalWorkspaceUrl ||
                `https://geoserver.internal.volatil.atrbpn.go.id/geoserver/${order.workspaceName || `ws_${order.orderId}`}/ows`
              }
              label={"Salin URL Workspace Volatil"}
              isExternalLink={false}
              maxW={"full"}
              p={"2xs"}
              pl={"sm"}
              bg={"bg.subtle"}
              rounded={theme.radii.component}
            />
          </VStack>
        </VStack>
      </VStack>
    </VStack>
  );
};

const hasOrderLayerVolume = (item: CartOrderItem): boolean => {
  const basis = item.spatialBasis ?? item.igtBasis;
  if (basis === "bidang") {
    return (item.featuresCount ?? 0) > 0;
  }
  if (basis === "kawasan") {
    return (item.areaHa ?? 0) > 0;
  }
  return (item.featuresCount ?? 0) > 0 || (item.areaHa ?? 0) > 0;
};

const OrderLayerDataView = (props: OrderLayerDataViewProps) => {
  const { order } = props;

  // Stores
  const { theme } = useThemeStore();
  const { enabledLayerIds, setLayerEnabled } = useOrderReviewLayerStore();

  // States
  const [isZeroVolumeCollapsed, setIsZeroVolumeCollapsed] =
    useState<boolean>(true);

  // Hooks
  const { flyTo } = useFlyToLayer();
  const handleToggleLayer = useCallback(
    (item: CartOrderItem, enabled: boolean) => {
      const previewUrl = item.previewWmsUrl;

      if (enabled) {
        setLayerEnabled(item.sourceLayerId, true, {
          wmsUrl: previewUrl || "",
          layers: item.sourceLayerId,
          spatialBasis: item.spatialBasis,
        });
      } else {
        setLayerEnabled(item.sourceLayerId, false);
      }
    },
    [setLayerEnabled],
  );

  const handleFlyToLayer = useCallback(
    (item: CartOrderItem) => {
      console.log(item);
      void flyTo(
        {
          id: item.sourceLayerId,
          title: item.sourceLayerTitle,
          bbox: item.bbox ?? null,
          spatialBasis: item.spatialBasis,
        },
        {},
      );
    },
    [flyTo],
  );

  const dataList = useMemo(() => {
    const headers: FormattedTableHeader[] = [
      { th: "Layer IGT", sortable: true },
      { th: "Basis IGT", sortable: true },
      { th: "WMS URL (Volatil)", sortable: false },
      { th: "Jumlah / Luas", sortable: true, align: "end" },
      // { th: "Estimasi Biaya", sortable: true, align: "end" },
      { th: "Tampilkan di Peta", align: "center" },
    ];

    const mapOrderItemToRow = (
      item: CartOrderItem,
    ): FormattedListItem<CartOrderItem> => {
      const previewUrl = item.previewWmsUrl || item.wmsUrl || "";

      return {
        id: item.id,
        data: item,
        columns: [
          {
            value: item.sourceLayerTitle,
            td: (
              <VStack align={"start"}>
                <P>{item.sourceLayerTitle}</P>
                <P fontSize={"xs"} color={"fg.subtle"}>
                  {item.sourceLayerId}
                </P>
              </VStack>
            ),
            align: "start" as const,
          },
          {
            value: item.spatialBasis,
            td: <IgtBasisBadge>{item.spatialBasis}</IgtBasisBadge>,
            align: "start" as const,
          },
          {
            value: previewUrl,
            td: (
              <Url
                url={previewUrl}
                label={"Salin WMS URL"}
                isExternalLink={false}
                w={"240px"}
                minW={"240px"}
              />
            ),
            align: "start" as const,
          },
          {
            value: item.featuresCount,
            td: (
              <P textAlign={"center"}>
                {item.spatialBasis === "kawasan"
                  ? `${formatNumber(item.areaHa ?? 0)} ha`
                  : `${formatNumber(item.featuresCount ?? 0)} bidang`}
              </P>
            ),
            align: "end" as const,
          },
          // {
          //   value: item.subtotalPrice ?? 0,
          //   td: <P>{formatCurrency(item.subtotalPrice ?? 0)}</P>,
          //   align: "end" as const,
          // },
          {
            value: enabledLayerIds[item.sourceLayerId] ?? false,
            td: (
              <Switch
                checked={enabledLayerIds[item.sourceLayerId] ?? false}
                onCheckedChange={({ checked }) => {
                  handleToggleLayer(item, checked);
                }}
                tooltip={
                  (enabledLayerIds[item.sourceLayerId] ?? false)
                    ? "Sembunyikan dari Peta"
                    : "Tampilkan di Peta"
                }
              />
            ),
            align: "center" as const,
          },
        ],
      };
    };

    const orderItems = order.items ?? [];
    const items: FormattedListItem<CartOrderItem>[] = orderItems
      .filter(hasOrderLayerVolume)
      .map(mapOrderItemToRow);

    const zeroVolumeItems: FormattedListItem<CartOrderItem>[] = orderItems
      .filter((item) => !hasOrderLayerVolume(item))
      .map(mapOrderItemToRow);

    const itemActions = [
      {
        key: "toggle-map-visibility",
        label: (item: CartOrderItem) => {
          const isVisible = enabledLayerIds[item.sourceLayerId] ?? false;
          return isVisible ? "Sembunyikan dari Peta" : "Tampilkan di Peta";
        },
        icon: (item: CartOrderItem) => {
          const isVisible = enabledLayerIds[item.sourceLayerId] ?? false;
          return isVisible ? EyeOffIcon : EyeIcon;
        },
        onClick: (item: CartOrderItem) => {
          const current = enabledLayerIds[item.sourceLayerId] ?? false;
          handleToggleLayer(item, !current);
        },
      },
      {
        key: "fly-to-map",
        label: "Zoom ke Layer",
        icon: FocusIcon,
        onClick: (item: CartOrderItem) => {
          handleFlyToLayer(item);
        },
      },
    ];

    return { headers, items, zeroVolumeItems, itemActions };
  }, [order.items, enabledLayerIds, handleToggleLayer, handleFlyToLayer]);

  return (
    <VStack flex={1} w={"full"} gap={0} align={"stretch"}>
      {dataList.items.length > 0 && (
        <DataViewTable.Root<CartOrderItem>
          headers={dataList.headers}
          items={dataList.items}
          itemActions={dataList.itemActions}
          withNumbering={true}
          pb={0}
          rounded={0}
        >
          <DataViewTable.Header />
          <DataViewTable.Body />
        </DataViewTable.Root>
      )}

      {/* Collapsible Section for 0 Volume Layers */}
      {dataList.zeroVolumeItems.length > 0 && (
        <VStack w={"full"} gap={0} p={"md"}>
          <Collapsible.Root opened={!isZeroVolumeCollapsed} w={"full"}>
            <HStack
              justify={"space-between"}
              align={"center"}
              w={"full"}
              p={"sm"}
              bg={"bg.subtle"}
              rounded={theme.radii.component}
              cursor={"pointer"}
              onClick={() => setIsZeroVolumeCollapsed((prev) => !prev)}
            >
              <HStack gap={"xs"} align={"center"}>
                <AppIcon icon={InfoIcon} color={"fg.muted"} />
                <P fontSize={"sm"} fontWeight={"medium"}>
                  {`Layer tanpa data spasial pada AOI (${formatNumber(dataList.zeroVolumeItems.length)})`}
                </P>
              </HStack>

              <HStack gap={"2xs"} align={"center"}>
                <P fontSize={"xs"} color={"fg.muted"}>
                  {isZeroVolumeCollapsed ? "Lihat Layer" : "Tutup"}
                </P>
                <AppIcon
                  icon={isZeroVolumeCollapsed ? ChevronDownIcon : ChevronUpIcon}
                  color={"fg.muted"}
                />
              </HStack>
            </HStack>

            <Collapsible.Content>
              <VStack
                align={"stretch"}
                gap={0}
                mt={"xs"}
                rounded={theme.radii.component}
                border={"1px solid"}
                borderColor={"border.subtle"}
                bg={"bg.body"}
                overflow={"hidden"}
              >
                <Box p={"sm"} bg={"bg.subtle"}>
                  <P fontSize={"xs"} color={"fg.muted"}>
                    {
                      "Layer di bawah ini tidak memiliki objek spasial (0 bidang / 0 ha) pada area AOI yang dipilih."
                    }
                  </P>
                </Box>
                <Separator borderColor={"bg.canvas"} />
                <DataViewTable.Root<CartOrderItem>
                  headers={dataList.headers}
                  items={dataList.zeroVolumeItems}
                  itemActions={dataList.itemActions}
                  virtualized={false}
                  withNumbering={true}
                  roundedTop={0}
                  overflowY={"visible"}
                  overflowX={"auto"}
                  maxH={"none"}
                  flex={"unset"}
                >
                  <DataViewTable.Header />
                  <DataViewTable.Body />
                </DataViewTable.Root>
              </VStack>
            </Collapsible.Content>
          </Collapsible.Root>
        </VStack>
      )}
    </VStack>
  );
};
