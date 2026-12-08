// src/features/internal/integrations/pages/internal.integrations-administrative-region.page.tsx

import { Alert } from "@/design-system/components/feedback/ui/alert";
import { Skeleton } from "@/design-system/components/feedback/ui/skeleton";
import { StateRetry } from "@/design-system/components/feedback/ui/state.retry";
import { Container } from "@/design-system/components/layout/ui/container";
import { VStack } from "@/design-system/components/layout/ui/flex-box";
import { AppContentContainer } from "@/design-system/components/layout/ui/page-container";
import { Separator } from "@/design-system/components/layout/ui/separator";
import { HeaderContainer } from "@/design-system/components/shell/ui/header-container";
import { toast } from "@/design-system/components/toast";
import { ClampedHeading } from "@/design-system/components/typography/ui/heading";
import { P } from "@/design-system/components/typography/ui/p";
import {
  fetchAdministrativeRegionConfig,
  resetAdministrativeRegionLayer,
  updateAdministrativeRegionMeta,
  uploadAdministrativeRegionShp,
} from "@/features/internal/integrations/api/administrative-region.api";
import { AdministrativeRegionSlotCard } from "@/features/internal/integrations/components/administrative-region-slot-card";
import type {
  AdministrativeRegionLevel,
  UpdateAdministrativeRegionPayload,
} from "@/features/internal/integrations/types/administrative-region.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const LEVEL_ORDER: AdministrativeRegionLevel[] = [
  "provinsi",
  "kabupaten",
  "kecamatan",
  "kelurahan",
];

export const InternalIntegrationsAdministrativeRegionPage = () => {
  // Hooks
  const queryClient = useQueryClient();

  // States
  const [busyLevel, setBusyLevel] =
    useState<AdministrativeRegionLevel | null>(null);

  // Queries
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["internal", "integrations", "administrative-region"],
    queryFn: ({ signal }) => fetchAdministrativeRegionConfig(signal),
  });

  // Mutations
  const uploadMutation = useMutation({
    mutationFn: ({
      level,
      file,
      meta,
    }: {
      level: AdministrativeRegionLevel;
      file: File;
      meta: UpdateAdministrativeRegionPayload;
    }) => uploadAdministrativeRegionShp(level, file, meta),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({
        queryKey: ["internal", "integrations", "administrative-region"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["administrative-catalog", "layers"],
      });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const saveMetaMutation = useMutation({
    mutationFn: ({
      level,
      meta,
    }: {
      level: AdministrativeRegionLevel;
      meta: UpdateAdministrativeRegionPayload;
    }) => updateAdministrativeRegionMeta(level, meta),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({
        queryKey: ["internal", "integrations", "administrative-region"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["administrative-catalog", "layers"],
      });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const resetMutation = useMutation({
    mutationFn: (level: AdministrativeRegionLevel) =>
      resetAdministrativeRegionLayer(level),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({
        queryKey: ["internal", "integrations", "administrative-region"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["administrative-catalog", "layers"],
      });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  // Handlers
  const handleUploadShp = async (
    level: AdministrativeRegionLevel,
    file: File,
    meta: UpdateAdministrativeRegionPayload,
  ) => {
    setBusyLevel(level);
    try {
      await uploadMutation.mutateAsync({ level, file, meta });
    } finally {
      setBusyLevel(null);
    }
  };

  const handleSaveMeta = async (
    level: AdministrativeRegionLevel,
    meta: UpdateAdministrativeRegionPayload,
  ) => {
    setBusyLevel(level);
    try {
      await saveMetaMutation.mutateAsync({ level, meta });
    } finally {
      setBusyLevel(null);
    }
  };

  const handleReset = async (level: AdministrativeRegionLevel) => {
    setBusyLevel(level);
    try {
      await resetMutation.mutateAsync(level);
    } finally {
      setBusyLevel(null);
    }
  };

  const config = data?.data;

  return (
    <AppContentContainer flex={1} minH={0} position={"relative"}>
      <Container.Root
        withContext={true}
        flex={1}
        w={"full"}
        minH={0}
        position={"relative"}
      >
        <Container.Body overflowY={"auto"}>
          <HeaderContainer justify={"space-between"} pr={"xs"}>
            <VStack align={"start"} gap={1} py={"sm"}>
              <ClampedHeading>{"Wilayah Administrasi"}</ClampedHeading>
              <P fontSize={"sm"} color={"fg.muted"}>
                {
                  "Kelola 4 layer batas wilayah administrasi (Provinsi hingga Kelurahan/Desa) pada GeoServer Volatil workspace 'administrative-region'."
                }
              </P>
            </VStack>
          </HeaderContainer>

          <Separator borderColor={"border.subtle"} />

          <VStack align={"stretch"} gap={"md"} p={"md"}>
            <Alert.Root status={"info"} colorPalette={"blue"}>
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>
                  {
                    "Unggah arsip .zip berisi Shapefile (.shp, .dbf, .shx, .prj) untuk mempublikasikan atau memperbarui layer secara otomatis ke workspace 'administrative-region' di GeoServer Volatil."
                  }
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>

            {isLoading ? (
              <VStack align={"stretch"} gap={"md"}>
                <Skeleton h={"160px"} w={"full"} />
                <Skeleton h={"160px"} w={"full"} />
                <Skeleton h={"160px"} w={"full"} />
                <Skeleton h={"160px"} w={"full"} />
              </VStack>
            ) : isError || !config ? (
              <StateRetry
                title={"Gagal Memuat Konfigurasi Wilayah Administrasi"}
                description={
                  error instanceof Error
                    ? error.message
                    : "Terjadi kesalahan saat memuat konfigurasi dari server."
                }
                onRetry={() => {
                  void refetch();
                }}
              />
            ) : (
              LEVEL_ORDER.map((level) => {
                const layer = config.layers[level];
                return (
                  <AdministrativeRegionSlotCard
                    key={`${level}-${layer.layerName}-${layer.updatedAt ?? "default"}`}
                    layer={layer}
                    isBusy={busyLevel === level}
                    onUploadShp={handleUploadShp}
                    onSaveMeta={handleSaveMeta}
                    onReset={handleReset}
                  />
                );
              })
            )}
          </VStack>
        </Container.Body>
      </Container.Root>
    </AppContentContainer>
  );
};
