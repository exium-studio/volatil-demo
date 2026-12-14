// src/features/mitra/home/components/mitra.home.data-availability-modal.tsx

import { Button } from "@/design-system/components/button/ui/button";
import { toast } from "@/design-system/components/toast";
import { Skeleton } from "@/design-system/components/feedback/ui/skeleton";
import { StateRetry } from "@/design-system/components/feedback/ui/state.retry";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { Box } from "@/design-system/components/layout/ui/box";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import type { IgtLayerItem } from "@/design-system/components/map/types/map.type";
import { Modal } from "@/design-system/components/overlay/ui/modal";
import { Badge } from "@/design-system/components/typography/ui/badge";
import { P } from "@/design-system/components/typography/ui/p";
import { getIgtLayers } from "@/features/mitra/data-request/api/mitra.data-request-igt-layers.api";
import type {
  MitraDataAvailabilityFilter,
  MitraDataAvailabilityModalProps,
} from "@/features/mitra/home/types/mitra.home.data-availability.type";
import { IGT_BASIS_MAP } from "@/features/shared/constants/volatil.ssot-map";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import { useState } from "react";

const MODAL_TITLE_MAP: Record<MitraDataAvailabilityFilter, string> = {
  all: "Daftar Layer IGT Terintegrasi",
  bidang: "Daftar Layer IGT Berbasis Bidang",
  kawasan: "Daftar Layer IGT Berbasis Kawasan",
};

export const MitraHomeDataAvailabilityModal = (
  props: MitraDataAvailabilityModalProps,
) => {
  // Props
  const { filter, isOpen, onClose } = props;

  // States
  const [selectedLayer, setSelectedLayer] = useState<IgtLayerItem | null>(null);

  // Queries
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["mitra", "home", "igt-layers"],
    queryFn: ({ signal }) => getIgtLayers(signal),
    enabled: isOpen,
    staleTime: 1000 * 60 * 5,
  });

  // Derived Values
  const modalTitle = selectedLayer
    ? `Property: ${selectedLayer.title}`
    : filter
      ? MODAL_TITLE_MAP[filter]
      : "Daftar Layer IGT Tersedia";

  const filteredItems = (data?.items ?? []).filter((item) => {
    if (!filter || filter === "all") return true;
    return item.igtBasis === filter;
  });

  const handleClose = () => {
    setSelectedLayer(null);
    onClose();
  };

  const handleSelectLayer = (layer: IgtLayerItem) => {
    if (!layer.attributes || layer.attributes.length === 0) {
      toast.info("Tidak Ada Property", {
        id: "mitra-layer-no-properties",
        description: `Layer "${layer.title}" tidak memiliki data property/atribut.`,
        duplicateStrategy: "ignore",
      });
      return;
    }
    setSelectedLayer(layer);
  };

  return (
    <Modal.Root
      modalKey={"mitra-data-availability"}
      opened={isOpen}
      open={() => {}}
      close={handleClose}
      size={"lg"}
    >
      <Modal.Content>
        <Modal.Header>
          <HStack gap={"xs"} align={"center"} minW={0} flex={1}>
            {selectedLayer && (
              <Button
                variant={"ghost"}
                size={"xs"}
                onClick={() => {
                  setSelectedLayer(null);
                }}
              >
                <AppIcon icon={ArrowLeftIcon} />
              </Button>
            )}
            <Modal.Title truncate={true}>{modalTitle}</Modal.Title>
          </HStack>
          <Modal.CloseButton />
        </Modal.Header>

        <Modal.Body pb={"lg"}>
          {isLoading ? (
            <VStack gap={"sm"} w={"full"}>
              <Skeleton h={"48px"} w={"full"} />
              <Skeleton h={"48px"} w={"full"} />
              <Skeleton h={"48px"} w={"full"} />
            </VStack>
          ) : isError ? (
            <Box py={"lg"} w={"full"}>
              <StateRetry
                title={"Gagal Memuat Daftar Layer IGT"}
                description={
                  error?.message ||
                  "Terjadi kesalahan saat mengambil daftar layer IGT."
                }
                onRetry={() => {
                  void refetch();
                }}
              />
            </Box>
          ) : selectedLayer ? (
            <VStack
              gap={"xs"}
              w={"full"}
              align={"stretch"}
              maxH={"400px"}
              overflowY={"auto"}
            >
              {(selectedLayer.attributes ?? []).map((attr) => {
                return (
                  <HStack
                    key={attr.name}
                    justify={"space-between"}
                    align={"center"}
                    p={"sm"}
                    borderWidth={"1px"}
                    borderColor={"border.muted"}
                    borderRadius={"md"}
                    gap={"md"}
                  >
                    <VStack align={"start"} gap={0} flex={1} minW={0}>
                      <P fontWeight={"medium"} textStyle={"sm"} truncate={true}>
                        {attr.label || attr.name}
                      </P>
                      {attr.label && attr.label !== attr.name && (
                        <P color={"fg.muted"} textStyle={"xs"} truncate={true}>
                          {attr.name}
                        </P>
                      )}
                    </VStack>

                    {attr.type && (
                      <Badge colorPalette={"neutral"} size={"sm"}>
                        {attr.type}
                      </Badge>
                    )}
                  </HStack>
                );
              })}
            </VStack>
          ) : filteredItems.length === 0 ? (
            <Box py={"xl"} textAlign={"center"} w={"full"}>
              <P color={"fg.muted"} textStyle={"sm"}>
                {"Belum ada layer IGT yang tersedia untuk kategori ini."}
              </P>
            </Box>
          ) : (
            <VStack
              gap={"xs"}
              w={"full"}
              align={"stretch"}
              maxH={"400px"}
              overflowY={"auto"}
            >
              {filteredItems.map((layer) => {
                const basisInfo =
                  layer.igtBasis === "bidang"
                    ? IGT_BASIS_MAP.bidang
                    : IGT_BASIS_MAP.kawasan;

                return (
                  <HStack
                    key={layer.id}
                    justify={"space-between"}
                    align={"center"}
                    p={"sm"}
                    borderWidth={"1px"}
                    borderColor={"border.muted"}
                    borderRadius={"md"}
                    gap={"md"}
                    cursor={"pointer"}
                    transition={"background 0.15s"}
                    _hover={{ bg: "bg.subtle" }}
                    onClick={() => {
                      handleSelectLayer(layer);
                    }}
                  >
                    <VStack align={"start"} gap={0} flex={1} minW={0}>
                      <P fontWeight={"medium"} textStyle={"sm"} truncate={true}>
                        {layer.title}
                      </P>
                    </VStack>

                    <Badge colorPalette={basisInfo.colorPalette} size={"sm"}>
                      {basisInfo.label}
                    </Badge>
                  </HStack>
                );
              })}
            </VStack>
          )}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
};
