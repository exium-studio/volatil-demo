// src/features/internal/integrations/components/administrative-region-slot-card.tsx

import { Button } from "@/design-system/components/button/ui/button";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { Field } from "@/design-system/components/input/ui/field";
import { Input } from "@/design-system/components/input/ui/input";
import { Box } from "@/design-system/components/layout/ui/box";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { Badge } from "@/design-system/components/typography/ui/badge";
import { Heading } from "@/design-system/components/typography/ui/heading";
import { P } from "@/design-system/components/typography/ui/p";
import { useThemeStore } from "@/design-system/stores/theme-store";
import type { AdministrativeRegionSlotCardProps } from "@/features/internal/integrations/types/administrative-region.type";
import {
  RotateCcwIcon,
  SaveIcon,
  UploadIcon,
} from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

export const AdministrativeRegionSlotCard = (
  props: AdministrativeRegionSlotCardProps,
) => {
  // Props
  const { layer, isBusy, onUploadShp, onSaveMeta, onReset } = props;

  // Stores
  const { theme } = useThemeStore();

  // States
  const [layerName, setLayerName] = useState<string>(layer.layerName);
  const [attributeKey, setAttributeKey] = useState<string>(layer.attributeKey);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handlers
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    await onUploadShp(layer.level, file, {
      layerName: layerName.trim() || layer.layerName,
      attributeKey: attributeKey.trim() || layer.attributeKey,
    });
  };

  const handleSaveMeta = async () => {
    await onSaveMeta(layer.level, {
      layerName: layerName.trim() || layer.layerName,
      attributeKey: attributeKey.trim() || layer.attributeKey,
    });
  };

  return (
    <Box
      p={"md"}
      bg={"bg.body"}
      borderWidth={"1px"}
      borderColor={"border.muted"}
      rounded={theme.radii.container}
    >
      <VStack align={"stretch"} gap={"md"}>
        <HStack justify={"space-between"} align={"center"} wrap={"wrap"} gap={"sm"}>
          <VStack align={"start"} gap={"2xs"}>
            <HStack gap={"sm"} align={"center"}>
              <Heading size={"md"}>{layer.label}</Heading>
              <Badge
                colorPalette={layer.isCustom ? "green" : "neutral"}
                variant={"subtle"}
              >
                {layer.isCustom ? "Terkonfigurasi" : "Default"}
              </Badge>
            </HStack>
            <P fontSize={"sm"} color={"fg.muted"}>
              {`Workspace: ${layer.workspace} | Store: ${layer.storeName}`}
            </P>
          </VStack>

          <HStack gap={"xs"}>
            <input
              ref={fileInputRef}
              type={"file"}
              accept={".zip,application/zip"}
              style={{ display: "none" }}
              onChange={(e) => {
                void handleFileChange(e);
              }}
            />
            <Button
              size={"sm"}
              primary={true}
              loading={isBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <AppIcon icon={UploadIcon} />
              {"Upload SHP (.zip)"}
            </Button>

            <Button
              size={"sm"}
              variant={"outline"}
              disabled={isBusy}
              onClick={() => {
                void handleSaveMeta();
              }}
            >
              <AppIcon icon={SaveIcon} />
              {"Simpan"}
            </Button>

            {layer.isCustom && (
              <Button
                size={"sm"}
                variant={"ghost"}
                colorPalette={"red"}
                disabled={isBusy}
                onClick={() => {
                  void onReset(layer.level);
                }}
              >
                <AppIcon icon={RotateCcwIcon} />
                {"Reset"}
              </Button>
            )}
          </HStack>
        </HStack>

        <HStack gap={"md"} align={"start"} wrap={"wrap"}>
          <Field label={"Nama Layer (GeoServer)"} flex={1} minW={"220px"}>
            <Input
              value={layerName}
              onChange={(e) => setLayerName(e.target.value)}
              placeholder={"Contoh: BATAS_ADMIN_PROVINSI"}
            />
          </Field>

          <Field label={"Kolom Atribut Nama"} flex={1} minW={"180px"}>
            <Input
              value={attributeKey}
              onChange={(e) => setAttributeKey(e.target.value)}
              placeholder={"Contoh: WADMPR"}
            />
          </Field>
        </HStack>

        {layer.fileName && (
          <P fontSize={"xs"} color={"fg.subtle"}>
            {`File terakhir: ${layer.fileName}${
              layer.updatedAt
                ? ` (${new Date(layer.updatedAt).toLocaleString("id-ID")})`
                : ""
            }`}
          </P>
        )}
      </VStack>
    </Box>
  );
};
