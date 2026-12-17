import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { SignupForm } from "./SignupForm";

vi.unmock("next-intl");

it.each([
  ["es", es, "El nombre debe tener al menos 2 caracteres", "Correo electrónico no válido", "La contraseña debe tener al menos 6 caracteres"],
  ["en", en, "Name must be at least 2 characters", "Invalid email address", "Password must be at least 6 characters"],
] as const)("validates signup in %s", async (locale, messages, nameError, emailError, passwordError) => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const { container } = render(
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
      <SignupForm isDark={false} loading={false} onSubmit={onSubmit} />
    </NextIntlClientProvider>,
  );
  const change = (name: string, value: string) =>
    fireEvent.change(container.querySelector(`input[name="${name}"]`)!, { target: { value } });
  const submit = screen.getByRole("button", { name: messages.auth.create_account });
  change("email", "invalid");
  change("name", "A");
  change("password", "12345");
  fireEvent.click(submit);
  expect(await screen.findByText(nameError)).toBeInTheDocument();
  expect(screen.getByText(emailError)).toBeInTheDocument();
  expect(screen.getByText(passwordError)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();

  change("name", "Al");
  change("password", "123456");
  change("email", "al@example.com");
  fireEvent.click(submit);
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
});
