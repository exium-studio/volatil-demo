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
  FileArchiveIcon,
  RotateCcwIcon,
  SaveIcon,
  UploadIcon,
  XIcon,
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
  const [attributeKey, setAttributeKey] = useState<string>(layer.attributeKey);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derived Values
  const normalizedAttr = attributeKey.trim();
  const isAttrChanged =
    normalizedAttr.length > 0 && normalizedAttr !== layer.attributeKey;
  const hasChanges = isAttrChanged || Boolean(selectedFile);

  // Handlers
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleSave = async () => {
    if (!hasChanges || isBusy) return;
    const meta = {
      layerName: layer.layerName,
      attributeKey: normalizedAttr || layer.attributeKey,
    };
    if (selectedFile) {
      await onUploadShp(layer.level, selectedFile, meta);
      setSelectedFile(null);
    } else {
      await onSaveMeta(layer.level, meta);
    }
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
              {`Layer: ${layer.typeName}`}
            </P>
          </VStack>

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

        <VStack align={"stretch"} gap={"md"} w={"full"}>
          <Field label={"Kolom Atribut Nama"} w={"full"}>
            <Input
              w={"full"}
              value={attributeKey}
              onChange={(e) => setAttributeKey(e.target.value)}
              placeholder={"Contoh: WADMPR"}
            />
          </Field>

          <Field label={"File Shapefile (.zip)"} w={"full"}>
            <input
              ref={fileInputRef}
              type={"file"}
              accept={".zip,application/zip"}
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <HStack
              w={"full"}
              p={"sm"}
              borderWidth={"1px"}
              borderStyle={"dashed"}
              borderColor={"border.emphasized"}
              rounded={theme.radii.component}
              justify={"space-between"}
              align={"center"}
              gap={"sm"}
              bg={"bg.subtle"}
            >
              <HStack gap={"sm"} align={"center"} minW={0} flex={1}>
                <AppIcon icon={FileArchiveIcon} color={"fg.muted"} />
                <P fontSize={"sm"} color={selectedFile ? "fg" : "fg.muted"} truncate={true}>
                  {selectedFile
                    ? selectedFile.name
                    : layer.fileName
                      ? `File terpasang: ${layer.fileName}`
                      : "Belum ada file SHP (.zip) dipilih"}
                </P>
              </HStack>

              <HStack gap={"xs"} flexShrink={0}>
                {selectedFile && (
                  <Button
                    size={"xs"}
                    variant={"ghost"}
                    disabled={isBusy}
                    onClick={() => setSelectedFile(null)}
                  >
                    <AppIcon icon={XIcon} />
                    {"Batal"}
                  </Button>
                )}
                <Button
                  size={"xs"}
                  variant={"outline"}
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <AppIcon icon={UploadIcon} />
                  {selectedFile ? "Ganti File" : "Pilih File (.zip)"}
                </Button>
              </HStack>
            </HStack>
          </Field>
        </VStack>

        <HStack justify={"space-between"} align={"center"} pt={"xs"}>
          <Box>
            {layer.updatedAt && (
              <P fontSize={"xs"} color={"fg.subtle"}>
                {`Terakhir diperbarui: ${new Date(layer.updatedAt).toLocaleString("id-ID")}`}
              </P>
            )}
          </Box>

          <Button
            size={"sm"}
            primary={true}
            loading={isBusy}
            disabled={!hasChanges || isBusy}
            onClick={() => {
              void handleSave();
            }}
          >
            <AppIcon icon={SaveIcon} />
            {"Simpan"}
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
};
