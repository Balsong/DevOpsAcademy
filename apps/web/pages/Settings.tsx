import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, HardDrive, Moon, Sun, Upload, WifiOff } from "lucide-react";
import { backupSchema } from "../../../packages/shared/schema";
import { db, download, exportBackup, importBackup } from "../storage";
import { PageTitle } from "../ui";
import { course } from "../data";
export function SettingsPage({ offlineReady }: { offlineReady: boolean }) {
  const prefs = useLiveQuery(() => db.settings.get("preferences"));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function theme(value: "light" | "dark" | "system") {
    try {
      await db.settings.put({
        id: "preferences",
        theme: value,
        minutes: prefs?.minutes ?? 10,
      });
    } catch {
      setMessage("Не удалось сохранить тему.");
    }
  }
  async function backup() {
    setBusy(true);
    try {
      download(
        `devops-academy-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(await exportBackup(), null, 2),
      );
      setMessage("Резервная копия подготовлена.");
    } catch {
      setMessage("Не удалось экспортировать данные.");
    } finally {
      setBusy(false);
    }
  }
  async function restore(selected: File | undefined) {
    if (!selected) return;
    setBusy(true);
    try {
      if (selected.size > 10000000)
        throw new Error("Максимальный размер файла — 10 MB.");
      const parsed = backupSchema.parse(JSON.parse(await selected.text()));
      if (
        !window.confirm(
          `Восстановить копию от ${new Date(parsed.exportedAt).toLocaleString("ru-RU")}? ${parsed.progress.length} записей прогресса, ${parsed.notes.length} заметок, ${parsed.reports.length} отчётов. Текущие учебные данные будут заменены.`,
        )
      )
        return;
      await importBackup(parsed);
      setMessage("Данные восстановлены.");
    } catch {
      setMessage(
        "Не удалось восстановить копию: проверьте формат и версию JSON. Текущие данные сохранены.",
      );
    } finally {
      setBusy(false);
    }
  }
  const controlled =
    typeof navigator.serviceWorker !== "undefined" &&
    Boolean(navigator.serviceWorker.controller);
  return (
    <>
      <PageTitle
        title="Настройки"
        description="Удобный интерфейс и ваши данные под вашим контролем."
      />
      <div className="settings-grid">
        <section className="panel">
          <h2>Внешний вид</h2>
          <p className="muted">Как вам удобнее заниматься?</p>
          <div className="theme-options">
            {(
              [
                { value: "light", label: "Светлая", icon: Sun },
                { value: "dark", label: "Тёмная", icon: Moon },
                { value: "system", label: "Системная", icon: HardDrive },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <button
                className={
                  (prefs?.theme ?? "system") === value ? "selected" : ""
                }
                key={value}
                aria-pressed={(prefs?.theme ?? "system") === value}
                onClick={() => void theme(value)}
              >
                <Icon size={22} />
                {label}
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>
            <WifiOff size={20} />
            Обучение без интернета
          </h2>
          <span
            className={`status-tag ${offlineReady || controlled ? "success" : ""}`}
          >
            {offlineReady || controlled
              ? "Приложение готово к офлайн"
              : "Ожидаем установку кеша"}
          </span>
          <p>
            Готовые уроки, карточки, вопросы и симулятор входят в загрузку
            приложения. В production-версии дождитесь готовности и один раз
            перезагрузите страницу.
          </p>
          <p className="small muted">
            На iPhone: Safari → Поделиться → На экран «Домой». Для лабораторий
            нужен включённый компьютер. В режиме разработки service worker
            отключён.
          </p>
        </section>
        <section className="panel">
          <h2>Резервная копия</h2>
          <p>
            Прогресс, ответы, карточки, конспекты, отчёты и настройки хранятся в
            этом браузере. Переносите их между телефоном и компьютером через
            JSON.
          </p>
          <div className="button-row">
            <button
              className="button primary"
              disabled={busy}
              onClick={() => void backup()}
            >
              <Download size={17} />
              Экспорт JSON
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              <Upload size={17} />
              Импорт JSON
            </button>
          </div>
          <input
            className="sr-only"
            aria-label="Файл резервной копии"
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              void restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <p className="small muted">
            GitHub Pages не синхронизирует устройства. Удаление данных браузера
            может очистить прогресс. Токен агента в копию не входит.
          </p>
        </section>
        <section className="panel">
          <h2>О программе</h2>
          <p>DevOps Academy 0.2 · По мотивам вашего English Metro.</p>
          <p>
            {course.lessons.length} уроков DevOps · {course.cards.length}{" "}
            карточки · {course.labs.filter((l) => l.type !== "Incident").length}{" "}
            лабораторий ·{" "}
            {course.labs.filter((l) => l.type === "Incident").length} файловых
            инцидентов.
          </p>
          <p className="small muted">{course.target}</p>
          <p className="small muted">
            В программе есть материалы всех 16 модулей. Новые авторские уроки
            проходят рецензию; самостоятельные практикумы не подменяют проверку
            настоящей инфраструктуры.
          </p>
        </section>
      </div>
      <p role="status" className="operation-message">
        {message}
      </p>
    </>
  );
}
