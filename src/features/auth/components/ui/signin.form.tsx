// src/features/auth/components/ui/signin.form.tsx

import { Button } from "@/design-system/components/button/ui/button";
import { AppIcon } from "@/design-system/components/icon/ui/app-icon";
import { Field } from "@/design-system/components/input/ui/field";
import { Fieldset } from "@/design-system/components/input/ui/fieldset";
import { Input } from "@/design-system/components/input/ui/input";
import { PasswordInput } from "@/design-system/components/input/ui/password-input";
import type { StackProps } from "@/design-system/components/layout/types/flex-box.type";
import { HStack, VStack } from "@/design-system/components/layout/ui/flex-box";
import { Separator } from "@/design-system/components/layout/ui/separator";
import { Badge } from "@/design-system/components/typography/ui/badge";
import { P } from "@/design-system/components/typography/ui/p";
import { ResetPasswordTrigger } from "@/features/auth/components/ui/reset-password-modal";
import { TotpSetupStep } from "@/features/auth/components/ui/totp-setup-step";
import { TotpVerifyStep } from "@/features/auth/components/ui/totp-verify-step";
import { UserSessionActions } from "@/features/auth/components/ui/user-session-actions";
import { UserSessionCard } from "@/features/auth/components/ui/user-session-card";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import {
  useInternalSigninStep1Mutation,
  useInternalTotpSetupMutation,
} from "@/features/auth/hooks/use-internal-auth.mutation";
import { useSsoSigninMutation } from "@/features/auth/hooks/use-sso-signin.mutation";
import { usePublicSsoStatusQuery } from "@/features/auth/hooks/use-sso-status.query";
import {
  createSigninSchema,
  zodResolver,
} from "@/features/auth/schemas/signin.schema";
import type {
  AdminSigninSearch,
  InternalAuthState,
  SigninFormValues,
} from "@/features/auth/types/signin.type";
import { isDevModeEnabled } from "@/shared/utils/env/env.utils";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  Code2Icon,
  HandshakeIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

export const MitraSignin = (props: StackProps) => {
  // States
  const [authState, setAuthState] = useState<InternalAuthState>({
    screen: "login",
    mfaToken: null,
    mfaTokenExpiresIn: 300,
    setupData: null,
    email: "",
  });

  // Hooks
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthSession();
  const step1Mutation = useInternalSigninStep1Mutation();
  const setupMutation = useInternalTotpSetupMutation();
  const ssoSigninMutation = useSsoSigninMutation("mitra");
  const { data: ssoStatus, isLoading: isSsoStatusLoading, isError: isSsoError } =
    usePublicSsoStatusQuery();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SigninFormValues>({
    resolver: zodResolver(createSigninSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Derived Values
  const isDevMode = isDevModeEnabled();
  const isSsoLoading = isSsoStatusLoading || ssoSigninMutation.isPending;
  const isSsoEnabled = Boolean(ssoStatus?.mitra?.isEnabled);
  const ssoDisabledTooltip = useMemo(() => {
    if (isSsoLoading || isSsoEnabled) return undefined;
    if (isSsoError) return "Tidak dapat terhubung ke server autentikasi SSO";
    return "Layanan SSO Mitra dinonaktifkan oleh administrator";
  }, [isSsoLoading, isSsoEnabled, isSsoError]);

  // Handlers
  const handleLogin = (values: SigninFormValues) => {
    step1Mutation.mutate(
      {
        email: values.email,
        password: values.password,
        role: "mitra",
      },
      {
        onSuccess: (data) => {
          if ("mfaRequired" in data && data.mfaRequired) {
            setAuthState({
              screen: "totp-verify",
              mfaToken: data.mfaToken,
              mfaTokenExpiresIn: data.mfaTokenExpiresIn || 300,
              setupData: null,
              email: values.email,
            });
            return;
          }

          if ("requiresTotpSetup" in data && data.requiresTotpSetup) {
            setupMutation.mutate(data.mfaToken, {
              onSuccess: (setupData) => {
                setAuthState({
                  screen: "totp-setup-qr",
                  mfaToken: data.mfaToken,
                  mfaTokenExpiresIn: data.mfaTokenExpiresIn || 300,
                  setupData,
                  email: values.email,
                });
              },
            });
            return;
          }

          if ("accessToken" in data && data.accessToken) {
            void navigate({ to: "/mitra/welcome" });
          }
        },
      },
    );
  };

  const handleBackToLogin = () => {
    setAuthState({
      screen: "login",
      mfaToken: null,
      mfaTokenExpiresIn: 300,
      setupData: null,
      email: "",
    });
  };

  const handleSsoClick = () => {
    if (!isSsoEnabled || isSsoLoading) return;
    ssoSigninMutation.mutate("mitra");
  };

  if (isAuthenticated && user && user.role === "mitra") {
    return (
      <VStack
        flex={1}
        justify={"space-between"}
        gap={"lg"}
        w={"full"}
        {...props}
      >
        <UserSessionCard user={user} portalType={"mitra"} />

        <UserSessionActions user={user} />
      </VStack>
    );
  }

  if (authState.screen === "totp-verify" && authState.mfaToken) {
    return (
      <TotpVerifyStep
        email={authState.email}
        mfaToken={authState.mfaToken}
        onSuccess={() => {}}
        onBackToLogin={handleBackToLogin}
        {...props}
      />
    );
  }

  if (authState.screen === "totp-setup-qr" && authState.mfaToken) {
    return (
      <TotpSetupStep
        mfaToken={authState.mfaToken}
        setupData={authState.setupData}
        onSuccess={() => {}}
        onBackToLogin={handleBackToLogin}
        {...props}
      />
    );
  }

  return (
    <VStack flex={1} justify={"space-between"} gap={"lg"} w={"full"} {...props}>
      <VStack align={"center"} gap={"lg"} w={"full"}>
        <Badge size={"lg"} colorPalette={"blue"}>
          <AppIcon icon={HandshakeIcon} size={"sm"} />

          <P fontSize={"xs"} fontWeight={"semibold"} letterSpacing={"wider"}>
            {"PORTAL MITRA"}
          </P>
        </Badge>

        <VStack align={"center"} gap={1}>
          <P fontSize={"2xl"} fontWeight={"semibold"} textAlign={"center"}>
            {"Selamat Datang Mitra 👋🏻"}
          </P>

          <P color={"fg.muted"} textAlign={"center"}>
            {"Masuk menggunakan akun Single Sign-On (SSO) Mitra Anda."}
          </P>
        </VStack>
      </VStack>

      {/* SSO Login Action */}
      <VStack w={"full"} gap={3}>
        <Button
          primary={true}
          type={"button"}
          w={"full"}
          size={"lg"}
          loading={isSsoLoading}
          disabled={!isSsoLoading && !isSsoEnabled}
          tooltip={ssoDisabledTooltip}
          onClick={handleSsoClick}
        >
          <AppIcon icon={HandshakeIcon} />
          {"Masuk dengan SSO Mitra"}
        </Button>
      </VStack>

      {/* Divider Dev / Fallback & Development / Fallback Login Form */}
      {isDevMode && (
        <>
          <HStack w={"full"} align={"center"} my={1}>
            <Separator flex={1} />
            <Badge
              size={"sm"}
              variant={"surface"}
              colorPalette={"amber"}
              px={2}
            >
              <AppIcon icon={Code2Icon} size={"xs"} />
              <P fontSize={"2xs"} fontWeight={"medium"}>
                {"DEVELOPMENT PURPOSE ONLY"}
              </P>
            </Badge>
            <Separator flex={1} />
          </HStack>

          <VStack
            as={"form"}
            onSubmit={handleSubmit(handleLogin)}
            w={"full"}
            gap={"md"}
          >
            <Fieldset>
              <Field
                label={"Email"}
                invalid={Boolean(errors.email)}
                errorText={errors.email?.message}
              >
                <Input
                  startElement={<AppIcon icon={MailIcon} color={"fg.subtle"} />}
                  placeholder={"mitra@instansi.go.id"}
                  {...register("email")}
                />
              </Field>

              <Field
                label={"Kata Sandi"}
                invalid={Boolean(errors.password)}
                errorText={errors.password?.message}
              >
                <PasswordInput
                  startElement={<AppIcon icon={LockIcon} color={"fg.subtle"} />}
                  {...register("password")}
                />
              </Field>
            </Fieldset>

            <Button
              variant={"outline"}
              type={"submit"}
              w={"full"}
              loading={step1Mutation.isPending || setupMutation.isPending}
            >
              {"Masuk dengan Kredensial (Dev Mode)"}
            </Button>
          </VStack>
        </>
      )}

      <VStack gap={2} align={"center"} w={"full"}>
        <HStack wrap={"wrap"} align={"center"} justify={"center"} gapX={"xs"}>
          <P fontSize={"sm"} color={"fg.muted"}>
            {"Belum bermitra dengan ATR/BPN? "}
          </P>

          <Link
            to={"/register"}
            style={{
              color: "var(--chakra-colors-blue-600)",
              textDecoration: "underline",
            }}
          >
            {"Daftar Mitra Baru"}
          </Link>
        </HStack>

        <HStack wrap={"wrap"} align={"center"} justify={"center"} gapX={"xs"}>
          <P fontSize={"sm"} color={"fg.muted"}>
            {"Sudah mendaftar? "}
          </P>

          <Link
            to={"/registration-status"}
            style={{
              color: "var(--chakra-colors-blue-600)",
              textDecoration: "underline",
            }}
          >
            {"Cek Status Pengajuan"}
          </Link>
        </HStack>
      </VStack>
    </VStack>
  );
};

export const InternalSignin = (props: StackProps) => {
  // Hooks
  const { user, isAuthenticated } = useAuthSession();
  const navigate = useNavigate();
  const step1Mutation = useInternalSigninStep1Mutation();
  const setupMutation = useInternalTotpSetupMutation();
  const ssoSigninMutation = useSsoSigninMutation("internal");
  const { data: ssoStatus, isLoading: isSsoStatusLoading, isError: isSsoError } =
    usePublicSsoStatusQuery();
  const search = useSearch({ strict: false }) as AdminSigninSearch;

  // States
  const [authState, setAuthState] = useState<InternalAuthState>({
    screen: "login",
    mfaToken: null,
    mfaTokenExpiresIn: 300,
    setupData: null,
    email: "",
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SigninFormValues>({
    resolver: zodResolver(createSigninSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Derived Values
  const isSsoLoading = isSsoStatusLoading || ssoSigninMutation.isPending;
  const isSsoEnabled = Boolean(ssoStatus?.internal?.isEnabled);
  const ssoDisabledTooltip = useMemo(() => {
    if (isSsoLoading || isSsoEnabled) return undefined;
    if (isSsoError) return "Tidak dapat terhubung ke server autentikasi SSO";
    return "Layanan SSO Pegawai dinonaktifkan oleh administrator";
  }, [isSsoLoading, isSsoEnabled, isSsoError]);

  const errorMessage =
    search.reason === "session_expired"
      ? "Sesi Anda telah berakhir. Silakan masuk kembali."
      : search.error;

  // Handlers
  const handleLogin = (values: SigninFormValues) => {
    step1Mutation.mutate(
      {
        email: values.email,
        password: values.password,
        role: "internal",
      },
      {
        onSuccess: (data) => {
          if ("mfaRequired" in data && data.mfaRequired) {
            setAuthState({
              screen: "totp-verify",
              mfaToken: data.mfaToken,
              mfaTokenExpiresIn: data.mfaTokenExpiresIn || 300,
              setupData: null,
              email: values.email,
            });
            return;
          }

          if ("requiresTotpSetup" in data && data.requiresTotpSetup) {
            setupMutation.mutate(data.mfaToken, {
              onSuccess: (setupData) => {
                setAuthState({
                  screen: "totp-setup-qr",
                  mfaToken: data.mfaToken,
                  mfaTokenExpiresIn: data.mfaTokenExpiresIn || 300,
                  setupData,
                  email: values.email,
                });
              },
            });
            return;
          }

          if ("accessToken" in data && data.accessToken) {
            void navigate({
              to:
                data.user?.role === "mitra"
                  ? "/mitra/welcome"
                  : "/internal/welcome",
            });
          }
        },
      },
    );
  };

  const handleBackToLogin = () => {
    setAuthState({
      screen: "login",
      mfaToken: null,
      mfaTokenExpiresIn: 300,
      setupData: null,
      email: "",
    });
  };

  const handleSsoClick = () => {
    if (!isSsoEnabled || isSsoLoading) return;
    ssoSigninMutation.mutate("internal");
  };

  if (isAuthenticated && user && user.role === "internal") {
    return (
      <VStack
        flex={1}
        justify={"space-between"}
        gap={"lg"}
        w={"full"}
        {...props}
      >
        <UserSessionCard user={user} portalType={"internal"} />

        <UserSessionActions user={user} />
      </VStack>
    );
  }

  if (authState.screen === "totp-verify" && authState.mfaToken) {
    return (
      <TotpVerifyStep
        email={authState.email}
        mfaToken={authState.mfaToken}
        onSuccess={() => void navigate({ to: "/internal/welcome" })}
        onBackToLogin={handleBackToLogin}
        {...props}
      />
    );
  }

  if (authState.screen === "totp-setup-qr" && authState.mfaToken) {
    return (
      <TotpSetupStep
        email={authState.email}
        mfaToken={authState.mfaToken}
        setupData={authState.setupData}
        onSuccess={() => void navigate({ to: "/internal/welcome" })}
        onBackToLogin={handleBackToLogin}
        {...props}
      />
    );
  }

  return (
    <VStack
      as={"form"}
      onSubmit={handleSubmit(handleLogin)}
      flex={1}
      justify={"space-between"}
      gap={"lg"}
      w={"full"}
      {...props}
    >
      <VStack align={"center"} gap={"lg"} w={"full"}>
        <Badge size={"lg"} colorPalette={"purple"}>
          <AppIcon icon={ShieldCheckIcon} size={"sm"} />

          <P fontSize={"xs"} fontWeight={"semibold"} letterSpacing={"wider"}>
            {"INTERNAL ATR/BPN"}
          </P>
        </Badge>

        <VStack align={"center"} gap={1}>
          <P fontSize={"2xl"} fontWeight={"semibold"} textAlign={"center"}>
            {"Selamat Datang Pegawai ATR/BPN 👋🏻"}
          </P>

          <P color={"fg.muted"} textAlign={"center"}>
            {"Masukkan email dan kata sandi kedinasan Anda untuk masuk."}
          </P>
        </VStack>
      </VStack>

      {errorMessage && (
        <HStack
          p={3}
          bg={"bg.error"}
          borderColor={"border.error"}
          borderWidth={"1px"}
          rounded={"md"}
          w={"full"}
          gap={3}
          align={"start"}
        >
          <AppIcon icon={AlertTriangleIcon} color={"fg.error"} size={"md"} />

          <P fontSize={"sm"} color={"fg.error"}>
            {errorMessage}
          </P>
        </HStack>
      )}

      {/* SSO Login Action */}
      <VStack w={"full"} gap={3}>
        <Button
          primary={true}
          type={"button"}
          w={"full"}
          size={"lg"}
          loading={isSsoLoading}
          disabled={!isSsoLoading && !isSsoEnabled}
          tooltip={ssoDisabledTooltip}
          onClick={handleSsoClick}
        >
          <AppIcon icon={UsersIcon} />
          {"Masuk dengan SSO Pegawai ATR/BPN"}
        </Button>

        {/* Divider */}
        <HStack w={"full"} align={"center"} my={1}>
          <Separator flex={1} />
          <P fontSize={"xs"} color={"fg.muted"} px={2}>
            {"atau gunakan akun lokal"}
          </P>
          <Separator flex={1} />
        </HStack>
      </VStack>

      {/* Standard Internal Email/Password Form */}
      <Fieldset>
        <Field
          label={"Email Pegawai"}
          invalid={Boolean(errors.email)}
          errorText={errors.email?.message}
        >
          <Input
            startElement={<AppIcon icon={MailIcon} color={"fg.subtle"} />}
            placeholder={"pegawai@atrbpn.go.id"}
            {...register("email")}
          />
        </Field>

        <Field
          label={"Kata Sandi"}
          invalid={Boolean(errors.password)}
          errorText={errors.password?.message}
        >
          <PasswordInput
            startElement={<AppIcon icon={LockIcon} color={"fg.subtle"} />}
            {...register("password")}
          />
        </Field>

        <HStack justify={"end"} w={"full"} mt={1}>
          <ResetPasswordTrigger>
            <Button
              variant={"ghost"}
              size={"xs"}
              type={"button"}
              color={"blue.fg"}
              px={1}
              h={"auto"}
            >
              {"Lupa kata sandi?"}
            </Button>
          </ResetPasswordTrigger>
        </HStack>
      </Fieldset>

      <Button
        primary={true}
        type={"submit"}
        w={"full"}
        mt={4}
        loading={step1Mutation.isPending || setupMutation.isPending}
      >
        {"Masuk ke Portal Internal"}
        <AppIcon icon={ArrowRightIcon} />
      </Button>

      <P fontSize={"xs"} color={"fg.subtle"} textAlign={"center"}>
        {"Akses terbatas hanya untuk pegawai dan administrator resmi ATR/BPN."}
      </P>
    </VStack>
  );
};
