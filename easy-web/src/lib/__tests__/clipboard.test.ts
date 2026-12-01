// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { copyToClipboard } from "@/lib/clipboard";

const setSecureContext = (value: boolean) => Object.defineProperty(window, "isSecureContext", { value, configurable: true });
const setClipboard = (clipboard: unknown) => Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });

describe("copyToClipboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setClipboard(undefined);
    setSecureContext(true);
    document.body.innerHTML = "";
  });

  it("usa a API moderna em contexto seguro", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setSecureContext(true);
    setClipboard({ writeText });
    expect(await copyToClipboard("https://x/p/abc")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("https://x/p/abc");
  });

  it("em HTTP (sem navigator.clipboard) cai no método antigo e copia", async () => {
    setSecureContext(false);
    setClipboard(undefined);
    const exec = vi.fn().mockReturnValue(true);
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    expect(await copyToClipboard("http://54.83.131.77/p/abc")).toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    expect(document.querySelectorAll("textarea")).toHaveLength(0); // não deixa lixo na página
  });

  it("se a API moderna recusar, tenta o método antigo", async () => {
    setSecureContext(true);
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("negado")) });
    const exec = vi.fn().mockReturnValue(true);
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    expect(await copyToClipboard("abc")).toBe(true);
    expect(exec).toHaveBeenCalled();
  });

  it("devolve false quando nada funciona, para a tela orientar a cópia manual", async () => {
    setSecureContext(false);
    setClipboard(undefined);
    (document as unknown as { execCommand: unknown }).execCommand = vi.fn().mockReturnValue(false);
    expect(await copyToClipboard("abc")).toBe(false);
  });
});
