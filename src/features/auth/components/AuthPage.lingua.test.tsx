import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import { AuthPage } from "./AuthPage";

let params: URLSearchParams;
vi.mock("next/navigation", () => ({ useSearchParams: () => params, useRouter: () => ({}) }));
vi.mock("@/features/auth/contexts/AuthContext", () => ({ useAuth: () => ({}) }));
vi.mock("@/features/shared/hooks/useTheme", () => ({ useTheme: () => ({ theme: "dark" }) }));
vi.mock("@/features/marketplace/utils/authIntent", () => ({ setTrialLaunchIntent: vi.fn() }));
vi.mock("@/features/shared/components/Header/LocaleSwitcher", () => ({ LocaleSwitcher: () => null }));
vi.mock("./layout/AuthBackground", () => ({ AuthBackground: () => null }));
vi.mock("./layout/AuthPortalFlanks", () => ({ AuthPortalLeftFlank: () => null, AuthPortalRightFlank: () => null }));
vi.mock("./layout/AuthFooter", () => ({ AuthFooter: () => null }));
vi.mock("./layout/AuthFormContainer", () => ({ AuthFormContainer: () => null }));

function show(query: string, locale = "es") {
  params = new URLSearchParams(query);
  render(<NextIntlClientProvider locale={locale} messages={locale === "es" ? es : en} timeZone="UTC"><AuthPage /></NextIntlClientProvider>);
}

it.each(["es", "en"])("keeps the Lingua trial visible at signup (%s)", (locale) => {
  show("mode=signup&product=lingua&coupon=WELCOME", locale);
  expect(screen.getByText("LINGUA")).toBeTruthy();
  expect(screen.getByRole("heading").textContent).toMatch(/inglés|English/);
  expect(screen.getByText(/15 .*sin tarjeta|15 .*no card/i)).toBeTruthy();
});

it("keeps generic registration unchanged", () => {
  show("mode=signup");
  expect(screen.getByText("DASHBOARD")).toBeTruthy();
  expect(screen.getByText(es.auth.start_journey)).toBeTruthy();
});

it("does not advertise a new trial on login", () => {
  show("mode=signin&product=lingua");
  expect(screen.getByText(es.auth.welcome_back)).toBeTruthy();
  expect(screen.queryByText(/sin tarjeta/i)).toBeNull();
});
