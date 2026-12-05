// src/routes/_private/internal/integrations.administrative-region.tsx

import { requireRoleGuard } from "@/features/auth/services/auth-guard.service";
import { InternalIntegrationsAdministrativeRegionPage } from "@/features/internal/integrations/pages/internal.integrations-administrative-region.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_private/internal/integrations/administrative-region",
)({
  beforeLoad: async () => {
    await requireRoleGuard("internal");
  },
  component: InternalIntegrationsAdministrativeRegionPage,
});
