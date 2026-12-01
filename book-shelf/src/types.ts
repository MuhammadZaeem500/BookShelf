/**
 * Central Types Export File
 * 
 * This file re-exports all types from the centralized /src/types/ folder
 * for backward compatibility and convenience.
 * 
 * MIGRATION PATH:
 * - Old: import { UserProfile } from "@/types";
 * - New: import { UserProfile } from "@/types";
 * 
 * Both now resolve to the same centralized types folder!
 * 
 * @deprecated Use @/types directly
 * @see /src/types/index.ts for the main types export
 */

// Re-export everything from centralized types folder
export * from "./types/index";

// Legacy support - keep React import for backward compatibility
import React from "react";
export type { ReactNode, ElementType } from "react";
