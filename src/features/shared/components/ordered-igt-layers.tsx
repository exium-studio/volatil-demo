// src/features/shared/components/ordered-igt-layers.tsx

import { Collapsible } from "@/design-system/components/disclosure/ui/collapsible";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { Box } from "@/design-system/components/layout/ui/box";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { Separator } from "@/design-system/components/layout/ui/separator";
import { usePopModal } from "@/design-system/components/overlay/hooks/use-pop-modal";
import { Modal } from "@/design-system/components/overlay/ui/modal";
import { Tooltip } from "@/design-system/components/overlay/ui/tooltip";
import { Badge } from "@/design-system/components/typography/ui/badge";
import { ClampedP, P } from "@/design-system/components/typography/ui/p";
import { useThemeStore } from "@/design-system/stores/theme-store";
import { IgtBasisBadge } from "@/features/shared/components/igt-basis.badge";
import type {
  OrderedIgtLayerPreviewItem,
  OrderedIgtLayersPreviewCellProps,
  OrderedIgtLayersPreviewModalContentProps,
} from "@/features/shared/types/ordered-igt-layers-preview.type";
import { isEmptyArray } from "@/shared/utils/data/array";
import { formatNumber } from "@/shared/utils/formatter/number.formatter";
import { ChevronDownIcon, ChevronUpIcon, InfoIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";

const hasOrderedLayerVolume = (item: OrderedIgtLayerPreviewItem): boolean => {
  const basis = item.igtBasis ?? item.spatialBasis;
  if (basis === "bidang") {
    return (item.featuresCount ?? 0) > 0;
  }
  if (basis === "kawasan") {
    return (item.areaHa ?? 0) > 0;
  }
  return (item.featuresCount ?? 0) > 0 || (item.areaHa ?? 0) > 0;
};

export const OrderedIgtLayers = (props: OrderedIgtLayersPreviewCellProps) => {
  // Props
  const {
    items = [],
    orderNumber,
    coverageHa,
    bidangCoverageCount,
    maxVisible = 2,
    modalKey: customModalKey,
    ...restProps
  } = props;

  // Hooks
  const generatedId = useId();
  const effectiveModalKey =
    customModalKey || `ordered-layers-modal-${orderNumber || generatedId}`;
  const { modalKey, isOpen, open, close } = usePopModal({
    modalKey: effectiveModalKey,
  });

  // Derived Values
  const totalCount = items.length;
  const displayedItems = useMemo(
    () => items.slice(0, maxVisible),
    [items, maxVisible],
  );
  const remainingCount = Math.max(0, totalCount - maxVisible);

  const displayedNames = useMemo(
    () =>
      displayedItems
        .map((it) => it.sourceLayerTitle || it.title || it.sourceLayerId || "-")
        .join(", "),
    [displayedItems],
  );

  if (isEmptyArray(items)) {
    return <P color={"fg.subtle"}>{"-"}</P>;
  }

  return (
    <>
      <Tooltip content={"Klik untuk melihat detail seluruh daftar layer IGT"}>
        <VStack
          align={"start"}
          gap={"2xs"}
          w={"200px"}
          cursor={"pointer"}
          role={"button"}
          tabIndex={0}
          onClick={() => open()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              open();
            }
          }}
          {...restProps}
        >
          {/* Main Layer Names & Overflow Badge */}
          <HStack gap={"xs"} wrap={"wrap"} align={"center"} w={"full"}>
            <ClampedP>{displayedNames}</ClampedP>

            {remainingCount > 0 && (
              <Badge size={"xs"} variant={"subtle"} fontWeight={"semibold"}>
                {`+${remainingCount}`}
              </Badge>
            )}
          </HStack>
        </VStack>
      </Tooltip>

      {/* Modal View for Full Layer List */}
      <Modal.Root
        modalKey={modalKey}
        opened={isOpen}
        open={open}
        close={close}
        size={"lg"}
      >
        <OrderedIgtLayersPreviewModalContent
          items={items}
          orderNumber={orderNumber}
          coverageHa={coverageHa}
          bidangCoverageCount={bidangCoverageCount}
          close={close}
        />
      </Modal.Root>
    </>
  );
};

export const OrderedIgtLayersPreviewModalContent = (
  props: OrderedIgtLayersPreviewModalContentProps,
) => {
  // Props
  const { items, orderNumber, coverageHa, bidangCoverageCount } = props;

  // Stores
  const { theme } = useThemeStore();

  // States
  const [isZeroVolumeCollapsed, setIsZeroVolumeCollapsed] =
    useState<boolean>(true);

  // Derived Values
  const totalCount = items.length;
  const computedTotalBidang = useMemo(
    () =>
      items
        .filter((it) => (it.igtBasis ?? it.spatialBasis) === "bidang")
        .reduce((sum, it) => sum + (it.featuresCount ?? 0), 0),
    [items],
  );
  const effectiveTotalBidang =
    bidangCoverageCount !== undefined && bidangCoverageCount !== null
      ? bidangCoverageCount
      : computedTotalBidang;

  const nonZeroVolumeItems = useMemo(
    () => items.filter(hasOrderedLayerVolume),
    [items],
  );

  const zeroVolumeItems = useMemo(
    () => items.filter((it) => !hasOrderedLayerVolume(it)),
    [items],
  );

  return (
    <Modal.Content>
      <Modal.Header>
        <Modal.CloseButton />

        <VStack gap={"2xs"}>
          <Modal.Title>{`Daftar Layer IGT`}</Modal.Title>

          {orderNumber && (
            <P fontSize={"sm"} color={"fg.muted"}>
              {`No. Pesanan: ${orderNumber}`}
            </P>
          )}
        </VStack>
      </Modal.Header>

      <Modal.Body>
        <VStack align={"stretch"} gap={"md"}>
          {/* Summary */}
          <VStack gap={"xs"} p={"sm"} bg={"bg.subtle"} rounded={"md"}>
            <P
              fontWeight={"medium"}
            >{`${formatNumber(totalCount)} Total Layer IGT`}</P>

            {(effectiveTotalBidang > 0 ||
              (coverageHa != null && coverageHa > 0)) && (
              <HStack
                wrap={"wrap"}
                align={"center"}
                gap={"xs"}
                color={"fg.muted"}
              >
                {effectiveTotalBidang > 0 && (
                  <P
                    fontSize={"sm"}
                  >{`${formatNumber(effectiveTotalBidang)} Total Bidang`}</P>
                )}

                <P color={"fg.subtle"}>{"•"}</P>

                {coverageHa != null && coverageHa > 0 && (
                  <P fontSize={"sm"}>
                    {`${formatNumber(coverageHa, { maximumFractionDigits: 2 })} ha Luas Cakupan Kawasan`}
                  </P>
                )}
              </HStack>
            )}
          </VStack>

          {/* List of Ordered Layers (non-zero volume) */}
          {nonZeroVolumeItems.length > 0 && (
            <VStack align={"stretch"} gap={0}>
              {nonZeroVolumeItems.map((item, index) => {
                const displayName = item.sourceLayerTitle || "-";
                const basis = item.igtBasis ?? item.spatialBasis;
                const isBidang = basis === "bidang";
                const isKawasan = basis === "kawasan";

                let countOrAreaDetail = "-";
                if (isBidang && (item.featuresCount ?? 0) > 0) {
                  countOrAreaDetail = `${formatNumber(item.featuresCount ?? 0)} bidang`;
                } else if (isKawasan && (item.areaHa ?? 0) > 0) {
                  countOrAreaDetail = `${formatNumber(item.areaHa ?? 0, { maximumFractionDigits: 2 })} ha`;
                } else if ((item.featuresCount ?? 0) > 0) {
                  countOrAreaDetail = `${formatNumber(item.featuresCount ?? 0)} fitur`;
                } else if ((item.areaHa ?? 0) > 0) {
                  countOrAreaDetail = `${formatNumber(item.areaHa ?? 0, { maximumFractionDigits: 2 })} ha`;
                }

                return (
                  <VStack
                    key={item.id || item.sourceLayerId || index}
                    p={"sm"}
                    borderTop={index > 0 ? "1px solid" : undefined}
                    borderColor={index > 0 ? "border.subtle" : undefined}
                  >
                    <HStack justify={"space-between"} align={"start"} gap={"sm"}>
                      {/* Number & Title */}
                      <HStack align={"start"} gap={"sm"} flex={1} minW={0}>
                        <VStack align={"start"} gap={"xs"} flex={1} minW={0}>
                          <HStack align={"center"} gap={"xs"}>
                            <P wordBreak={"break-word"}>{displayName}</P>

                            {basis && (
                              <IgtBasisBadge size={"xs"}>{basis}</IgtBasisBadge>
                            )}
                          </HStack>

                          {item.sourceLayerId &&
                            item.sourceLayerId !== displayName && (
                              <P fontSize={"sm"} color={"fg.subtle"}>
                                {item.sourceLayerId}
                              </P>
                            )}
                        </VStack>
                      </HStack>

                      {/* Basis Badge & Quantities */}
                      <VStack align={"end"} gap={"xs"} flexShrink={0}>
                        <P
                          fontSize={"sm"}
                          fontWeight={"medium"}
                          color={"fg.muted"}
                        >
                          {countOrAreaDetail}
                        </P>
                      </VStack>
                    </HStack>
                  </VStack>
                );
              })}
            </VStack>
          )}

          {/* Collapsible Section for 0 Volume Layers */}
          {zeroVolumeItems.length > 0 && (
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
                    {`Layer tanpa data spasial (${formatNumber(zeroVolumeItems.length)})`}
                  </P>
                </HStack>

                <HStack gap={"2xs"} align={"center"}>
                  <P fontSize={"xs"} color={"fg.muted"}>
                    {isZeroVolumeCollapsed ? "Lihat Layer" : "Tutup"}
                  </P>
                  <AppIcon
                    icon={
                      isZeroVolumeCollapsed ? ChevronDownIcon : ChevronUpIcon
                    }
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
                  {zeroVolumeItems.map((item, idx) => {
                    const displayName =
                      item.sourceLayerTitle ||
                      item.title ||
                      item.sourceLayerId ||
                      "-";
                    const basis = item.igtBasis ?? item.spatialBasis;

                    return (
                      <HStack
                        key={item.id || item.sourceLayerId || idx}
                        p={"sm"}
                        justify={"space-between"}
                        align={"center"}
                        borderTop={idx > 0 ? "1px solid" : undefined}
                        borderColor={"border.subtle"}
                      >
                        <VStack align={"start"} gap={"2xs"} flex={1} minW={0}>
                          <P fontSize={"sm"} wordBreak={"break-word"}>
                            {displayName}
                          </P>
                          {item.sourceLayerId &&
                            item.sourceLayerId !== displayName && (
                              <P fontSize={"xs"} color={"fg.subtle"}>
                                {item.sourceLayerId}
                              </P>
                            )}
                        </VStack>

                        <HStack gap={"sm"} align={"center"} flexShrink={0}>
                          {basis && (
                            <IgtBasisBadge size={"xs"}>{basis}</IgtBasisBadge>
                          )}
                          <P fontSize={"xs"} color={"fg.muted"}>
                            {basis === "bidang" ? "0 bidang" : "0 ha"}
                          </P>
                        </HStack>
                      </HStack>
                    );
                  })}
                </VStack>
              </Collapsible.Content>
            </Collapsible.Root>
          )}
        </VStack>
      </Modal.Body>
    </Modal.Content>
  );
};
