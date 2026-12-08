// src/features/internal/security-monitoring/components/security-users.table.tsx

import type { DataViewItemActionsGenerator } from "@/design-system/components/data-display/types/data-view.type";
import type {
  FormattedListItem,
  FormattedTableHeader,
} from "@/design-system/components/data-display/types/data-view-table.type";
import { DataViewFooter } from "@/design-system/components/data-display/ui/data-view-footer";
import { DEFAULT_PAGE_SIZE_OPTIONS } from "@/design-system/components/data-display/ui/data-view-page-size";
import { DataViewTable } from "@/design-system/components/data-display/ui/data-view-table";
import { Skeleton } from "@/design-system/components/feedback/ui/skeleton";
import { StateNoData } from "@/design-system/components/feedback/ui/state.no-data";
import { StateNoResult } from "@/design-system/components/feedback/ui/state.no-result";
import { SearchInput } from "@/design-system/components/input/ui/search-input";
import { ActionHeaderScrollContainer } from "@/design-system/components/layout/ui/action-header-scroll-container";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { Separator } from "@/design-system/components/layout/ui/separator";
import { Badge } from "@/design-system/components/typography/ui/badge";
import { P } from "@/design-system/components/typography/ui/p";
import {
  useExecuteSecurityAction,
  useSecurityUsersQuery,
} from "@/features/internal/security-monitoring/hooks/use-security-monitoring.query";
import type {
  SecurityUserQueryParams,
  UserRiskItem,
} from "@/features/internal/security-monitoring/types/security-monitoring.type";
import { formatUtcDateTime } from "@/shared/utils/formatter/date.formatter";
import { BanIcon, RotateCcwIcon, TimerIcon } from "lucide-react";
import type { ChangeEvent } from "react";
import { useMemo, useState } from "react";

export const SecurityUsersTable = () => {
  // States
  const [params, setParams] = useState<SecurityUserQueryParams>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE_OPTIONS[0],
    search: "",
  });

  // Queries & Mutations
  const { data, isLoading } = useSecurityUsersQuery(params);
  const { mutate: executeAction } = useExecuteSecurityAction();

  // Handlers
  const handlePageChange = (page: number) => {
    setParams((prev) => ({ ...prev, page }));
  };

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setParams((prev) => ({ ...prev, search: val, page: 1 }));
  };

  // Derived Values
  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const pagination = data?.pagination;

  // Derived Values - DataList Pattern (1 useMemo implicit return)
  const dataList = useMemo(() => {
    const headers: FormattedTableHeader[] = [
      { th: "Pengguna / Mitra", sortable: true, align: "start" },
      { th: "Meter Risiko", sortable: true, align: "start" },
      { th: "Status Standing", sortable: true, align: "start" },
      { th: "Faktor Kontribusi", sortable: false, align: "start" },
      { th: "Kalkulasi Terakhir", sortable: true, align: "start" },
    ];

    const formattedItems: FormattedListItem<UserRiskItem>[] = items.map(
      (item: UserRiskItem) => {
        const score = item.currentScore;
        const badgePalette =
          score >= 70 ? "red" : score >= 40 ? "orange" : "green";

        return {
          id: item.id,
          data: item,
          columns: [
            {
              value: item.user?.name || item.userId,
              td: (
                <VStack align={"start"} gap={0}>
                  <P fontWeight={"medium"}>{item.user?.name || item.userId}</P>
                  <P fontSize={"xs"} color={"fg.muted"}>
                    {item.user?.email || item.userId}
                  </P>
                </VStack>
              ),
              align: "start",
            },
            {
              value: score,
              td: (
                <HStack gap={"xs"} align={"center"}>
                  <Badge colorPalette={badgePalette} variant={"subtle"} size={"sm"}>
                    {`${score} / 100`}
                  </Badge>
                  <P fontSize={"xs"} fontWeight={"medium"}>
                    {item.riskLevel}
                  </P>
                </HStack>
              ),
              align: "start",
            },
            {
              value: item.standingStatus,
              td: (
                <Badge
                  colorPalette={
                    item.standingStatus === "SUSPENDED"
                      ? "red"
                      : item.standingStatus === "THROTTLED"
                        ? "orange"
                        : item.standingStatus === "MONITORED"
                          ? "yellow"
                          : "blue"
                  }
                  variant={"solid"}
                  size={"sm"}
                >
                  {item.standingStatus}
                </Badge>
              ),
              align: "start",
            },
            {
              value: `${item.sequentialScrapeScore}-${item.volumeScore}-${item.velocityScore}`,
              td: (
                <P fontSize={"xs"} color={"fg.muted"}>
                  {`Seq: ${item.sequentialScrapeScore} | Vol: ${item.volumeScore} | Vel: ${item.velocityScore}`}
                </P>
              ),
              align: "start",
            },
            {
              value: item.lastCalculatedAt || "",
              td: (
                <P fontSize={"xs"} color={"fg.muted"}>
                  {item.lastCalculatedAt
                    ? formatUtcDateTime(item.lastCalculatedAt)
                    : "-"}
                </P>
              ),
              align: "start",
            },
          ],
        };
      },
    );

    const itemActions: DataViewItemActionsGenerator<UserRiskItem>[] = [
      {
        key: "reset",
        label: "Reset Skor Risiko ke 0",
        icon: RotateCcwIcon,
        onClick: (raw: UserRiskItem) => {
          executeAction({
            userId: raw.userId,
            action: "RESET_SCORE",
            reason: "Reset manual oleh administrator",
          });
        },
      },
      {
        key: "throttle",
        label: "Terapkan Throttling (Delay 1500ms)",
        icon: TimerIcon,
        onClick: (raw: UserRiskItem) => {
          executeAction({
            userId: raw.userId,
            action: "THROTTLE",
            reason: "Throttling manual oleh administrator",
          });
        },
      },
      {
        key: "suspend",
        label: "Bekukan Akses Peta (Suspend)",
        icon: BanIcon,
        colorPalette: "red",
        onClick: (raw: UserRiskItem) => {
          executeAction({
            userId: raw.userId,
            action: "SUSPEND",
            reason: "Pemblokiran manual oleh administrator",
          });
        },
      },
    ];

    return {
      headers,
      items: formattedItems,
      batchActions: [],
      itemActions,
    };
  }, [items, executeAction]);

  return (
    <VStack w={"full"} align={"stretch"} gap={"md"}>
      {/* Search Header only */}
      <ActionHeaderScrollContainer px={"md"} py={"sm"}>
        <SearchInput
          value={params.search ?? ""}
          onChange={handleSearchChange}
          placeholder={"Cari nama atau email..."}
          w={"240px"}
        />
      </ActionHeaderScrollContainer>

      <Separator borderColor={"bg.canvas"} />

      {isLoading ? (
        <Skeleton minH={"300px"} w={"full"} />
      ) : items.length === 0 ? (
        params.search ? (
          <StateNoResult query={params.search} />
        ) : (
          <StateNoData title={"Belum ada data risiko pengguna"} />
        )
      ) : (
        <VStack w={"full"} align={"stretch"} gap={"sm"}>
          <DataViewTable.Root
            headers={dataList.headers}
            items={dataList.items}
            itemActions={dataList.itemActions}
            page={params.page}
            pageSize={params.limit}
            roundedTop={0}
          >
            <DataViewTable.Header />
            <DataViewTable.Body />
          </DataViewTable.Root>

          <Separator borderColor={"bg.canvas"} />

          {pagination && (
            <DataViewFooter
              page={pagination.currentPage}
              totalPage={pagination.totalPages}
              totalData={pagination.totalItems}
              currentDataLength={items.length}
              pageSize={pagination.limit}
              setPage={handlePageChange}
            />
          )}
        </VStack>
      )}
    </VStack>
  );
};
