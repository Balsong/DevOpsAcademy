import { useState } from "react";
/** Fetch through the service worker first: Safari downloads can bypass its cache. */
export function WorkspaceDownload({
  label = "Скачать учебный комплект",
}: {
  label?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <>
      <button
        className="button primary"
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const response = await fetch(
              `${import.meta.env.BASE_URL}labs/system-design/workspace.zip`,
            );
            if (!response.ok) throw Error("HTTP " + response.status);
            const blob = await response.blob(),
              url = URL.createObjectURL(blob),
              a = document.createElement("a");
            a.href = url;
            a.download = "workspace.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          } catch {
            setError(
              "Комплект не загружен. Подключитесь к сети, дождитесь готовности офлайн и повторите.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Подготовка файла…" : label}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
