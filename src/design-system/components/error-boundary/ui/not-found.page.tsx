// src/design-system/components/error-boundary/ui/not-found.page.tsx

import { Button } from "@/design-system/components/button/ui/button";
import { ButtonGroup } from "@/design-system/components/button/ui/button-group";
import FeedbackState from "@/design-system/components/feedback/ui/feedback-state";
import { PageContainer } from "@/design-system/components/layout/ui/page-container";
import { NavLink } from "@/design-system/components/navigation/ui/link";
import { useThemeStore } from "@/design-system/stores/theme-store";
import { getUserSession } from "@/shared/utils/user/user-session.utils";
import { t } from "@/shared/libs/i18n";
import { back } from "@/shared/utils/client/navigation";
import { IconMoodPuzzled } from "@tabler/icons-react";

export const NotFoundPage = () => {
  // Stores
  const { theme } = useThemeStore();

  // Derived Values
  const userData = getUserSession();
  const dashboardPath = userData?.role === "internal" ? "/internal/home" : "/mitra/home";

  return (
    <PageContainer>
      <FeedbackState
        icon={IconMoodPuzzled}
        title={t["error_page.not_found.title"]()}
        description={t["error_page.not_found.description"]()}
      >
        <ButtonGroup>
          <Button
            colorPalette={theme.colorPalette}
            onClick={() => {
              back();
            }}
          >
            {t["action.back"]()}
          </Button>

          <NavLink to={dashboardPath}>
            <Button colorPalette={theme.colorPalette}>
              {t["action.back_to_main_page"]()}
            </Button>
          </NavLink>
        </ButtonGroup>
      </FeedbackState>
    </PageContainer>
  );
};
