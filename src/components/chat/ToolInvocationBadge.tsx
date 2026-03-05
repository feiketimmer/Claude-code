"use client";

import { Loader2 } from "lucide-react";

interface ToolInvocationBadgeProps {
  toolName: string;
  args: Record<string, unknown>;
  state: "call" | "partial-call" | "result";
  result?: unknown;
}

function getLabel(toolName: string, args: Record<string, unknown>): string {
  const filename = typeof args.path === "string"
    ? args.path.split("/").pop() ?? args.path
    : undefined;

  if (toolName === "str_replace_editor") {
    const cmd = args.command as string | undefined;
    switch (cmd) {
      case "create":
        return `Creating ${filename ?? "file"}`;
      case "str_replace":
      case "insert":
        return `Editing ${filename ?? "file"}`;
      case "view":
        return `Viewing ${filename ?? "file"}`;
      case "undo_edit":
        return `Undoing edit to ${filename ?? "file"}`;
    }
  }

  if (toolName === "file_manager") {
    const cmd = args.command as string | undefined;
    switch (cmd) {
      case "rename":
        return `Renaming ${filename ?? "file"}`;
      case "delete":
        return `Deleting ${filename ?? "file"}`;
    }
  }

  return toolName;
}

export function ToolInvocationBadge({ toolName, args, state, result }: ToolInvocationBadgeProps) {
  const label = getLabel(toolName, args);
  const isDone = state === "result" && result != null;

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
