"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Lock, Envelope, User, Eye, EyeSlash, ArrowRight } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { createSignupSchema, type SignupFormValues } from "@/lib/validation/schemas/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { AuthActiveField } from "../layout/AuthPortalFlanks";

interface SignupFormProps {
  isDark: boolean;
  onSubmit: (data: SignupFormValues) => Promise<void>;
  loading: boolean;
  onActiveFieldChange?: (field: AuthActiveField) => void;
}

export const SignupForm: React.FC<SignupFormProps> = ({
  isDark,
  onSubmit,
  loading,
  onActiveFieldChange,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const tAuth = useTranslations("auth");
  const signupSchema = createSignupSchema({
    name: tAuth("signup_name_min"),
    email: tAuth("signup_email_invalid"),
    password: tAuth("signup_password_min"),
  });
  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-2 sm:space-y-2.5">
        {/* Name Field */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={`text-xs font-medium ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                {tAuth("full_name")}
              </FormLabel>
              <FormControl>
                <div className="relative mt-1">
                  <User
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                      isDark ? "text-gray-500" : "text-gray-400"
                    }`}
                  />
                  <Input
                    type="text"
                    className={`pl-9.5 sm:pl-10 h-9.5 text-sm rounded-xl ${
                      isDark
                        ? "bg-white/5 border-white/10 text-white focus:border-violet-500"
                        : "bg-gray-50 border-gray-300 focus:border-violet-500"
                    }`}
                    placeholder="John Doe"
                    {...field}
                    onFocus={() => onActiveFieldChange?.("name")}
                    onBlur={() => {
                      field.onBlur();
                      onActiveFieldChange?.(null);
                    }}
                  />
                </div>
              </FormControl>
              <FormMessage className="text-red-500 text-xs mt-1" />
            </FormItem>
          )}
        />

        {/* Email Field */}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={`text-xs font-medium ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                {tAuth("email_address")}
              </FormLabel>
              <FormControl>
                <div className="relative mt-1">
                  <Envelope
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                      isDark ? "text-gray-500" : "text-gray-400"
                    }`}
                  />
                  <Input
                    type="email"
                    className={`pl-9.5 sm:pl-10 h-9.5 text-sm rounded-xl ${
                      isDark
                        ? "bg-white/5 border-white/10 text-white focus:border-violet-500"
                        : "bg-gray-50 border-gray-300 focus:border-violet-500"
                    }`}
                    placeholder={tAuth("email_placeholder")}
                    {...field}
                    onFocus={() => onActiveFieldChange?.("email")}
                    onBlur={() => {
                      field.onBlur();
                      onActiveFieldChange?.(null);
                    }}
                  />
                </div>
              </FormControl>
              <FormMessage className="text-red-500 text-xs mt-1" />
            </FormItem>
          )}
        />

        {/* Password Field */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={`text-xs font-medium ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                {tAuth("password")}
              </FormLabel>
              <FormControl>
                <div className="relative mt-1">
                  <Lock
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                      isDark ? "text-gray-500" : "text-gray-400"
                    }`}
                  />
                  <Input
                    type={showPassword ? "text" : "password"}
                    className={`pl-9.5 sm:pl-10 pr-9.5 sm:pr-10 h-9.5 text-sm rounded-xl ${
                      isDark
                        ? "bg-white/5 border-white/10 text-white focus:border-violet-500"
                        : "bg-gray-50 border-gray-300 focus:border-violet-500"
                    }`}
                    placeholder="••••••••"
                    {...field}
                    onFocus={() => onActiveFieldChange?.("password")}
                    onBlur={() => {
                      field.onBlur();
                      onActiveFieldChange?.(null);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg cursor-pointer transition-colors ${
                      isDark
                        ? "text-gray-500 hover:text-gray-300 hover:bg-white/5"
                        : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {showPassword ? (
                      <EyeSlash className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    ) : (
                      <Eye className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    )}
                  </button>
                </div>
              </FormControl>
              <FormMessage className="text-red-500 text-xs mt-1" />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          disabled={loading}
          className={`w-full h-9.5 sm:h-10 text-sm font-semibold rounded-xl cursor-pointer active:scale-[0.99] transition-all duration-200 ${
            isDark
              ? "bg-linear-to-r from-violet-600 via-violet-500 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-[0_0_24px_rgba(167,139,250,0.35)]"
              : "bg-linear-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-md shadow-violet-500/25"
          }`}
        >
          {loading ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full"
            />
          ) : (
            <span className="flex items-center justify-center gap-2">
              {tAuth("create_account")}
              <ArrowRight className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </span>
          )}
        </Button>
      </form>
    </Form>
  );
};
