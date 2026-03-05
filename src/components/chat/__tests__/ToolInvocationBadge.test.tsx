import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolInvocationBadge } from "../ToolInvocationBadge";

afterEach(() => {
  cleanup();
});

test("str_replace_editor + create shows 'Creating App.jsx'", () => {
  render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "create", path: "src/App.jsx" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
});

test("str_replace_editor + str_replace shows 'Editing Button.tsx'", () => {
  render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "str_replace", path: "src/components/Button.tsx" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Editing Button.tsx")).toBeDefined();
});

test("str_replace_editor + insert shows 'Editing index.ts'", () => {
  render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "insert", path: "src/index.ts" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Editing index.ts")).toBeDefined();
});

test("str_replace_editor + view shows 'Viewing styles.css'", () => {
  render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "view", path: "src/styles.css" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Viewing styles.css")).toBeDefined();
});

test("file_manager + rename shows 'Renaming Card.tsx'", () => {
  render(
    <ToolInvocationBadge
      toolName="file_manager"
      args={{ command: "rename", path: "src/Card.tsx" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Renaming Card.tsx")).toBeDefined();
});

test("file_manager + delete shows 'Deleting old.tsx'", () => {
  render(
    <ToolInvocationBadge
      toolName="file_manager"
      args={{ command: "delete", path: "src/old.tsx" }}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("Deleting old.tsx")).toBeDefined();
});

test("unknown tool shows tool name as-is", () => {
  render(
    <ToolInvocationBadge
      toolName="some_unknown_tool"
      args={{}}
      state="result"
      result="ok"
    />
  );
  expect(screen.getByText("some_unknown_tool")).toBeDefined();
});

test("state !== 'result' shows spinner icon", () => {
  const { container } = render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "create", path: "App.jsx" }}
      state="call"
    />
  );
  const spinner = container.querySelector(".animate-spin");
  expect(spinner).toBeDefined();
  expect(spinner).not.toBeNull();
});

test("state === 'result' with result shows green dot", () => {
  const { container } = render(
    <ToolInvocationBadge
      toolName="str_replace_editor"
      args={{ command: "create", path: "App.jsx" }}
      state="result"
      result="ok"
    />
  );
  const dot = container.querySelector(".bg-emerald-500");
  expect(dot).toBeDefined();
  expect(dot).not.toBeNull();
  const spinner = container.querySelector(".animate-spin");
  expect(spinner).toBeNull();
});
