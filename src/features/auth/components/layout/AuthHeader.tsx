"use client";

import React from "react";
import { motion } from "motion/react";
import Logo from "@/components/icons/Logo";

interface AuthHeaderProps {
  isDark: boolean;
  isLingua?: boolean;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({ isDark, isLingua }) => {
  return (
    <motion.div
      className="flex items-center gap-2.5 mb-2.5 sm:mb-3 w-full pr-16 sm:pr-0"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center">
        <Logo
          className="w-full h-full"
          color={isDark ? "#a78bfa" : "#8b5cf6"}
        />
      </div>
      <div className="flex flex-col shrink-0 leading-none whitespace-nowrap">
        <span
          className={`text-lg sm:text-xl font-bold tracking-tight ${
            isDark
              ? "bg-linear-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent"
              : "bg-linear-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
          }`}
        >
          CELAEST
        </span>
        <span
          className={`text-[9px] sm:text-[10px] font-medium tracking-[0.21em] mt-0.5 ${
            isDark ? "text-violet-400/60" : "text-blue-500/60"
          }`}
        >
          {isLingua ? "LINGUA" : "DASHBOARD"}
        </span>
      </div>
    </motion.div>
  );
};
