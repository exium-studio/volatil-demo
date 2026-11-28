// src/design-system/components/shell/ui/gis-app-shell.tsx

import { IgtLogo } from "@/design-system/components/branding/ui/igt-logo";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { AppPageContainer } from "@/design-system/components/layout/ui/page-container";
import { Avatar } from "@/design-system/components/media/ui/avatar";
import { Splitter } from "@/design-system/components/layout/ui/splitter";
import { useMapViewPadding } from "@/design-system/components/map/hooks/use-map-view-padding";
import { useMapInstanceStore } from "@/design-system/components/map/stores/map.instance.store";
import { useMapLayerStore } from "@/design-system/components/map/stores/map.layer.store";
import { fitBoundsSafe } from "@/design-system/components/map/utils/map-camera";
import {
  getWmsRasterConfigFromIgtLayer,
  type IgtLayerItem,
  type MapLayerConfig,
} from "@/design-system/components/map/types/map.type";
import { BaseMap, MapShell } from "@/design-system/components/map/ui/map";
import { NavLink } from "@/design-system/components/navigation/ui/link";
import { NavButton } from "@/design-system/components/navigation/ui/nav";
import { Sidebar } from "@/design-system/components/navigation/ui/sidebar";
import { HNavs } from "@/design-system/components/navigation/ui/h-navs";
import { VNavs } from "@/design-system/components/navigation/ui/v-navs";
import { getNavKeyFromPathname } from "@/design-system/components/navigation/utils/navs.utils";
import type {
  GisAppShellProps,
  GisContentProps,
} from "@/design-system/components/shell/types/gis-app-shell.type";
import { ClampedP, P } from "@/design-system/components/typography/ui/p";
import { APP_CONFIG } from "@/design-system/constants/_meta";
import { useIsSmallViewport } from "@/design-system/hooks/use-is-small-viewport";
import { useSidebarStore } from "@/design-system/stores/sidebar-store";
import { useSplitterStore } from "@/design-system/stores/splitter-store";
import { useThemeStore } from "@/design-system/stores/theme-store";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { UserProfilePopoverTrigger } from "@/features/auth/components/ui/user-profile-popover";
import { getIgtLayers } from "@/features/mitra/data-request/api/mitra.data-request-igt-layers.api";
import { useIgtLayerStore } from "@/features/mitra/data-request/stores/igt-layer.store";
import { useOrderReviewLayerStore } from "@/features/internal/order-review/stores/order-review-layer.store";
import {
  APP_NAV_GROUPS_LIST,
  APP_OTHER_NAV_GROUPS_LIST,
  INTERNAL_APP_NAV_GROUPS_LIST,
  INTERNAL_APP_OTHER_NAV_GROUPS_LIST,
} from "@/shared/constants/app.nav-groups";
import {
  APP_NAVS_MAP,
  INTERNAL_APP_NAVS_MAP,
} from "@/shared/constants/app.navs";
import { t } from "@/shared/libs/i18n";
import type { AdminAppNavKey, AppNavKey } from "@/shared/types/app-navs.type";
import type { NavGroup, NavItem, NavNode } from "@/shared/types/nav.type";
import { queryKeys } from "@/shared/libs/tanstack-query/query.keys";
import { getUserSession } from "@/shared/utils/user/user-session.utils";
import { Box } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { recordRecentNav } from "@/shared/utils/navigation/recent-nav.utils";
import { usePricingPolicy } from "@/features/mitra/data-request/hooks/use-pricing-policy";
import { UserIcon } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

// -------------------------------------------------------------------------------------

const DEFAULT_SIDEBAR_EXPANDED = false;
const SIDE_BAR_KEY = "gis-app";
const SIDEBAR_COLLAPSED_W = 64;
const SIDEBAR_EXPANDED_W = 240;
const DEFAULT_SPLITTER_SIZE = [50, 50];
const SPLITTER_KEY = "gis-app";

export const GisAppShell = (props: GisAppShellProps) => {
  // Props
  const { ...restProps } = props;

  // Hooks
  usePricingPolicy();
  const isSmallViewport = useIsSmallViewport();
  const pathname = useLocation().pathname;
  const { user } = useAuthSession();

  // Derived Values
  const userSession = user ?? getUserSession();
  const currentUserId = userSession?.id;

  // Effects
  useEffect(() => {
    const userData = getUserSession();
    const role = pathname.startsWith("/internal")
      ? "internal"
      : pathname.startsWith("/mitra")
        ? "mitra"
        : (userData?.role ?? "mitra");
    const navsMap = (
      role === "internal" ? INTERNAL_APP_NAVS_MAP : APP_NAVS_MAP
    ) as Record<string, NavItem>;
    const navKey = getNavKeyFromPathname(navsMap, pathname);
    const navItem = navKey ? navsMap[navKey] : undefined;
    if (navItem?.pathname && navItem?.titleKey) {
      recordRecentNav({
        pathname: navItem.pathname,
        titleKey: navItem.titleKey,
      });
    }
  }, [pathname]);

  // Reset all active map layers and filters when user/role changes
  useEffect(() => {
    useMapLayerStore.getState().resetLayers();
  }, [currentUserId]);

  return (
    <AppPageContainer
      flexDir={isSmallViewport ? "column" : "row"}
      pos={"relative"}
      overflow={"hidden"}
      {...restProps}
    >
      {!isSmallViewport && <GisAppSidebar />}

      <Content />

      {isSmallViewport && <MobileBottomNav />}
    </AppPageContainer>
  );
};

// -------------------------------------------------------------------------------------

const GisAppSidebar = () => {
  return (
    <Sidebar
      expandable={true}
      sidebarKey={SIDE_BAR_KEY}
      defaultExpanded={DEFAULT_SIDEBAR_EXPANDED}
      borderColor={"border.subtle"}
    >
      <SidebarHeader />

      <Sidebar.Separator />

      <SidebarBody />

      <Sidebar.Separator />

      <SidebarFooter />
    </Sidebar>
  );
};

const SidebarHeader = () => {
  // Stores
  const { theme } = useThemeStore();
  const expanded = useSidebarStore(
    (s) => s.expandedByKey[SIDE_BAR_KEY] ?? DEFAULT_SIDEBAR_EXPANDED,
  );

  // Hooks
  const pathname = useLocation().pathname;

  // Derived Values
  const userData = getUserSession();
  const role = pathname.startsWith("/internal")
    ? "internal"
    : pathname.startsWith("/mitra")
      ? "mitra"
      : (userData?.role ?? "mitra");
  const logoPath = role === "internal" ? "/internal/home" : "/mitra/home";

  return (
    <Sidebar.Header>
      <NavLink to={logoPath}>
        <HStack align={"center"} gap={"sm"}>
          <IgtLogo flexShrink={0} boxSize={"24px"} ml={1} />

          <ClampedP
            w={expanded ? "" : 0}
            fontWeight={"semibold"}
            color={`${theme.colorPalette}.fg`}
            lineHeight={1.2}
          >
            {APP_CONFIG.title}
          </ClampedP>
        </HStack>
      </NavLink>

      <ClampedP
        w={expanded ? "" : 0}
        mr={1}
        fontSize={"sm"}
        transition={"200ms"}
        color={"fg.subtle"}
        lineHeight={1}
      >
        v{APP_CONFIG.version}
      </ClampedP>
    </Sidebar.Header>
  );
};

const SidebarBody = () => {
  // Stores
  const expanded = useSidebarStore(
    (s) => s.expandedByKey[SIDE_BAR_KEY] ?? DEFAULT_SIDEBAR_EXPANDED,
  );

  // Hooks
  const pathname = useLocation().pathname;
  const navigate = useNavigate();

  // Derived Values
  const userData = getUserSession();
  const role = pathname.startsWith("/internal")
    ? "internal"
    : pathname.startsWith("/mitra")
      ? "mitra"
      : (userData?.role ?? "mitra");
  const navsMap = (role === "internal"
    ? INTERNAL_APP_NAVS_MAP
    : APP_NAVS_MAP) as unknown as Record<AdminAppNavKey | AppNavKey, NavItem>;
  const navGroups =
    role === "internal" ? INTERNAL_APP_NAV_GROUPS_LIST : APP_NAV_GROUPS_LIST;
  const activeKey = getNavKeyFromPathname(navsMap, pathname);

  return (
    <Sidebar.Body>
      <VNavs
        flex={1}
        groups={navGroups}
        navs={navsMap}
        activeKey={activeKey}
        expanded={expanded}
        onNavClick={(key) => {
          navigate({
            to: navsMap[key].pathname,
            resetScroll: false,
          });
        }}
        p={3}
      />
    </Sidebar.Body>
  );
};

const SidebarFooter = () => {
  // Stores
  const { theme } = useThemeStore();
  const expanded = useSidebarStore(
    (s) => s.expandedByKey[SIDE_BAR_KEY] ?? DEFAULT_SIDEBAR_EXPANDED,
  );

  // Hooks
  const pathname = useLocation().pathname;
  const navigate = useNavigate();

  // Derived Values
  const userData = getUserSession();
  const displayName = userData?.name ?? "";
  const role = pathname.startsWith("/internal")
    ? "internal"
    : pathname.startsWith("/mitra")
      ? "mitra"
      : (userData?.role ?? "mitra");
  const navsMap = (role === "internal"
    ? INTERNAL_APP_NAVS_MAP
    : APP_NAVS_MAP) as unknown as Record<AdminAppNavKey | AppNavKey, NavItem>;
  const otherNavGroups: NavGroup<AdminAppNavKey | AppNavKey>[] =
    role === "internal"
      ? INTERNAL_APP_OTHER_NAV_GROUPS_LIST
      : APP_OTHER_NAV_GROUPS_LIST;
  const activeKey = getNavKeyFromPathname(navsMap, pathname);

  return (
    <Sidebar.Footer>
      <VNavs
        groups={otherNavGroups}
        navs={navsMap}
        activeKey={activeKey}
        expanded={expanded}
        navNodeProps={{
          _hover: {
            bg: "bg.subtle",
          },
        }}
        onNavClick={(key) => {
          navigate({
            to: navsMap[key].pathname,
            resetScroll: false,
          });
        }}
      />

      <UserProfilePopoverTrigger>
        <NavButton
          aria-label={displayName || t["app.navs.profile"]()}
          variant={"ghost"}
          w={expanded ? "full" : undefined}
          h={"40px"}
          pl={"6px"}
          _hover={{
            bg: "bg.subtle",
          }}
        >
          <Avatar
            name={displayName || "User"}
            size={"2xs"}
            colorPalette={theme.colorPalette}
            flexShrink={0}
          />

          {expanded && (
            <VStack>
              <P fontWeight={"medium"} lineClamp={1}>
                {displayName || t["app.navs.profile"]()}
              </P>
            </VStack>
          )}
        </NavButton>
      </UserProfilePopoverTrigger>
    </Sidebar.Footer>
  );
};

// -------------------------------------------------------------------------------------

const Content = (_props: GisContentProps) => {
  // Refs
  const contentPanelRef = useRef<HTMLDivElement | null>(null);

  // Stores
  const splitterSize = useSplitterStore(
    (s) => s.sizesByKey[SPLITTER_KEY] ?? DEFAULT_SPLITTER_SIZE,
  );
  const setSplitterSize = useSplitterStore((s) => s.setSize);
  const wmsVisible = useMapLayerStore((s) => s.wmsVisible);
  const sidebarExpanded = useSidebarStore(
    (s) => s.expandedByKey[SIDE_BAR_KEY] ?? DEFAULT_SIDEBAR_EXPANDED,
  );
  const map = useMapInstanceStore((state) => state.map);

  // Hooks
  const isSmallViewport = useIsSmallViewport();
  const hasInitializedDefaultsRef = useRef(false);
  const location = useLocation();

  const userSession = getUserSession();
  const isAuthenticated = Boolean(userSession?.id);

  // Derived Values
  const isWorkspaceDetailRoute =
    location.pathname.startsWith("/mitra/my-data/") &&
    location.pathname.split("/").length > 3;

  // Derived Values — Build layer config from fetched layer list
  const { data: fetchedLayers } = useQuery({
    queryKey: queryKeys.map.layers(),
    queryFn: ({ signal }) => getIgtLayers(signal),
    staleTime: 1000 * 60 * 5,
    enabled: isAuthenticated,
  });

  const {
    enabledLayerIds,
    layerOpacities,
    customLayerConfigs,
    cqlFilter,
    globalOpacity,
    layerOrder,
  } = useIgtLayerStore();
  const {
    enabledLayerIds: previewEnabledLayerIds,
    layerConfigs: previewLayerConfigs,
  } = useOrderReviewLayerStore();

  // Auto-enable layers configured with defaultVisible on initial load and fit map camera
  useEffect(() => {
    const rawList = fetchedLayers?.items;
    if (rawList && rawList.length > 0 && !hasInitializedDefaultsRef.current) {
      hasInitializedDefaultsRef.current = true;
      const defaultActiveLayers = rawList.filter((l) =>
        Boolean(l.defaultVisible),
      );
      defaultActiveLayers.forEach((l) => {
        useMapLayerStore.getState().setLayerEnabled(l.id, true);
      });

      const targetLayer = defaultActiveLayers[0] ?? rawList[0];
      if (targetLayer?.bbox && map) {
        fitBoundsSafe(map, targetLayer.bbox, {
          padding: 80,
          maxZoom: 14,
          duration: 1200,
        });
      }
    }
  }, [fetchedLayers, map]);

  const mapLayers = useMemo<MapLayerConfig[]>(() => {
    const rawList = fetchedLayers?.items ?? [];
    const sorted = [...rawList].sort((a, b) => {
      if (layerOrder.length > 0) {
        const indexA = layerOrder.indexOf(a.id);
        const indexB = layerOrder.indexOf(b.id);
        if (indexA !== -1 && indexB !== -1) {
          // Bottom-to-top rendering: item with higher index in bottom or top
          // In MapLibre layer stack, earlier configs are added first (at the bottom).
          // If layer list shows top-to-bottom (0 is top-most visually), then 0 has highest z-index.
          // In reverse: layer at index 0 should be rendered on top (added last).
          return indexB - indexA;
        }
      }
      return (a.zIndex ?? 0) - (b.zIndex ?? 0);
    });
    const configs: MapLayerConfig[] = sorted
      .filter((layer: IgtLayerItem) =>
        Boolean(layer.wms?.wmsUrl || layer.wms?.layers || layer.id),
      )
      .map((layer: IgtLayerItem) => {
        const isEnabled = Boolean(enabledLayerIds[layer.id]);
        const individualOpacity = layerOpacities[layer.id] ?? 1.0;
        const customOverride = customLayerConfigs[layer.id];

        if (customOverride) {
          const baseConfig = getWmsRasterConfigFromIgtLayer(
            layer,
            wmsVisible && isEnabled,
            individualOpacity * globalOpacity,
          );
          return {
            ...baseConfig,
            ...customOverride,
            visible: wmsVisible && isEnabled,
            opacity: (layerOpacities[layer.id] ?? 1.0) * globalOpacity,
          };
        }

        const effectiveOpacity = individualOpacity * globalOpacity;
        return getWmsRasterConfigFromIgtLayer(
          layer,
          wmsVisible && isEnabled,
          effectiveOpacity,
        );
      });

    // Also include any layer in enabledLayerIds (e.g. My Data / custom workspace layers)
    const customConfigs: MapLayerConfig[] = [];
    Object.entries(enabledLayerIds).forEach(([layerId, isEnabled]) => {
      if (!configs.some((c) => c.id === layerId)) {
        const customOverride = customLayerConfigs[layerId];
        if (!customOverride?.wmsUrl || !customOverride?.layers) return;
        customConfigs.push({
          id: layerId,
          type: "wms-raster",
          spatialBasis: customOverride.spatialBasis ?? "bidang",
          visible: wmsVisible && Boolean(isEnabled),
          opacity: (layerOpacities[layerId] ?? 1.0) * globalOpacity,
          wmsUrl: customOverride.wmsUrl,
          layers: customOverride.layers,
          ...customOverride,
        });
      }
    });

    if (customConfigs.length > 0 && layerOrder.length > 0) {
      customConfigs.sort((a, b) => {
        const indexA = layerOrder.indexOf(a.id);
        const indexB = layerOrder.indexOf(b.id);
        if (indexA !== -1 && indexB !== -1) {
          // Bottom-to-top rendering: item with higher index rendered below (added earlier)
          return indexB - indexA;
        }
        return 0;
      });
    }

    configs.push(...customConfigs);

    // Include isolated Order Review preview layers
    Object.entries(previewEnabledLayerIds).forEach(([layerId, isEnabled]) => {
      if (isEnabled) {
        const previewConfig = previewLayerConfigs[layerId];
        configs.push({
          id: `order_preview:${layerId}`,
          type: "wms-raster",
          spatialBasis: previewConfig?.spatialBasis ?? "bidang",
          visible: wmsVisible && Boolean(isEnabled),
          opacity: 1.0,
          wmsUrl: previewConfig?.wmsUrl ?? "",
          layers: previewConfig?.layers ?? "",
          ...(previewConfig ?? {}),
        });
      }
    });

    return configs;
  }, [
    fetchedLayers,
    wmsVisible,
    enabledLayerIds,
    layerOpacities,
    customLayerConfigs,
    previewEnabledLayerIds,
    previewLayerConfigs,
    globalOpacity,
    layerOrder,
  ]);

  // Derived Values
  const sidebarPx = sidebarExpanded ? SIDEBAR_EXPANDED_W : SIDEBAR_COLLAPSED_W;

  // Sync map padding — ResizeObserver inside hook handles splitter drag,
  // sidebar toggle triggers a smooth animated transition
  useMapViewPadding(map, {
    referenceElementRef: contentPanelRef,
    referenceElementId: "gis-content-panel-a",
    sidebarPx,
    isVertical: isSmallViewport,
  });

  const contentPanel = (
    <Splitter.Panel
      key={"content"}
      id={"content"}
      domId={"gis-content-panel-a"}
      panelRole={"a"}
      minSize={isSmallViewport ? 80 : 50}
      elementRef={contentPanelRef}
      defaultSize={isSmallViewport ? splitterSize[1] : splitterSize[0]}
      alignItems={"end"}
      overflow={"auto"}
    >
      <VStack
        flex={1}
        overflowY={isSmallViewport ? "auto" : "auto"}
        minW={isSmallViewport ? 0 : [0, null, "360px"]}
        w={"full"}
        h={isSmallViewport ? "auto" : undefined}
        minH={isSmallViewport ? "100%" : "300px"}
        layerStyle={"frosted"}
        bg={"bg.canvasAlpha"}
        // bg={"bg.canvas"}
        pointerEvents={"auto"}
      >
        <Outlet />
      </VStack>
    </Splitter.Panel>
  );

  // Right Splitter panel — holds MapShell (MapOverlay controls, layer management, draw toolbar)
  const spacerPanel = (
    <Splitter.Panel
      key={"spacer"}
      id={"spacer"}
      panelRole={"b"}
      minSize={50}
      defaultSize={isSmallViewport ? splitterSize[0] : splitterSize[1]}
      minW={isSmallViewport ? "full" : "480px"}
      display={"flex"}
      flexDir={"column"}
      justifyContent={"end"}
      pointerEvents={"none"}
    >
      <VStack
        pos={"relative"}
        minH={"300px"}
        minW={isSmallViewport ? "full" : "480px"}
        w={"full"}
        h={"full"}
        flexShrink={0}
        pointerEvents={"none"}
      >
        <MapShell
          layers={mapLayers}
          cqlFilter={cqlFilter}
          showMasterIgtLayerSelect={true}
          showWorkspaceLayerSelect={isWorkspaceDetailRoute}
        />
      </VStack>
    </Splitter.Panel>
  );

  const resizeTrigger = (
    <Splitter.ResizeTrigger
      key={"trigger"}
      id={isSmallViewport ? "spacer:content" : "content:spacer"}
      pointerEvents={"auto"}
      onDoubleClick={() => {
        setSplitterSize(SPLITTER_KEY, DEFAULT_SPLITTER_SIZE);
      }}
    />
  );

  return (
    <>
      {/* Full-viewport basemap tile layer */}
      <Box pos={"fixed"} top={0} left={0} right={0} bottom={0} zIndex={0}>
        <BaseMap />
      </Box>

      {/* Splitter — content panel + transparent spacer (no map inside) */}
      <Splitter.Root
        variant={"plain"}
        flex={1}
        mode={isSmallViewport ? "snappy" : "free"}
        triggerAlwaysVisible={isSmallViewport}
        direction={isSmallViewport ? "vertical" : "horizontal"}
        defaultLayout={DEFAULT_SPLITTER_SIZE}
        onLayout={(layout: number[]) => {
          setSplitterSize(SPLITTER_KEY, layout);
        }}
        pos={"relative"}
        zIndex={2}
        pointerEvents={"none"}
      >
        {isSmallViewport
          ? [spacerPanel, resizeTrigger, contentPanel]
          : [contentPanel, resizeTrigger, spacerPanel]}
      </Splitter.Root>
    </>
  );
};

// -------------------------------------------------------------------------------------

const MobileBottomNav = () => {
  // Stores

  // Hooks
  const pathname = useLocation().pathname;
  const navigate = useNavigate();

  // Derived Values
  const userData = getUserSession();
  const role = pathname.startsWith("/internal")
    ? "internal"
    : pathname.startsWith("/mitra")
      ? "mitra"
      : (userData?.role ?? "mitra");
  const navsMap = (role === "internal"
    ? INTERNAL_APP_NAVS_MAP
    : APP_NAVS_MAP) as unknown as Record<AdminAppNavKey | AppNavKey, NavItem>;
  const mainGroups = (role === "internal"
    ? INTERNAL_APP_NAV_GROUPS_LIST
    : APP_NAV_GROUPS_LIST) as unknown as NavGroup<AdminAppNavKey | AppNavKey>[];
  const otherGroups = (role === "internal"
    ? INTERNAL_APP_OTHER_NAV_GROUPS_LIST
    : APP_OTHER_NAV_GROUPS_LIST) as unknown as NavGroup<
    AdminAppNavKey | AppNavKey
  >[];

  const allNavNodes = useMemo<NavNode<AdminAppNavKey | AppNavKey>[]>(() => {
    const mainNodes = mainGroups.flatMap((g) => g.items);
    const otherNodes = otherGroups.flatMap((g) => g.items);
    return [...mainNodes, ...otherNodes];
  }, [mainGroups, otherGroups]);

  const activeKey = getNavKeyFromPathname(navsMap, pathname);

  return (
    <HStack
      w={"full"}
      bg={"bg.body"}
      borderTop={"1px solid"}
      borderColor={"border.subtle"}
      pt={"sm"}
      pb={"md"}
      align={"center"}
      zIndex={2}
      pointerEvents={"auto"}
      flexShrink={0}
    >
      <Box flex={1} minW={0} overflow={"hidden"}>
        <HNavs<AdminAppNavKey | AppNavKey>
          navs={navsMap}
          items={allNavNodes}
          activeKey={activeKey}
          onNavClick={(key) => {
            const target = navsMap[key];
            if (target?.pathname) {
              navigate({
                to: target.pathname,
                resetScroll: false,
              });
            }
          }}
          px={"xs"}
        />
      </Box>

      {/* <Separator
        orientation={"vertical"}
        h={"52px"}
        borderColor={"border.subtle"}
      /> */}

      <UserProfilePopoverTrigger>
        <NavButton
          aria-label={t["app.navs.profile"]()}
          variant={"ghost"}
          size={"sm"}
          h={"auto"}
          p={"xs"}
          // ml={"2xs"}
          mr={"sm"}
          flexShrink={0}
        >
          <VStack align={"center"} justify={"center"} gap={"2xs"} minW={"50px"}>
            <AppIcon icon={UserIcon} color={"fg.muted"} />

            <ClampedP
              fontSize={"2xs"}
              fontWeight={"medium"}
              color={"fg.muted"}
              textAlign={"center"}
              lineHeight={"normal"}
              pb={"1px"}
            >
              {t["app.navs.profile"]()}
            </ClampedP>
          </VStack>
        </NavButton>
      </UserProfilePopoverTrigger>
    </HStack>
  );
};
