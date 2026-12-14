import { Component, useEffect, useState, type ReactNode } from "react";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { useRegisterSW } from "virtual:pwa-register/react";
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  FileText,
  GraduationCap,
  House,
  Layers,
  ListTodo,
  Map,
  Menu,
  Monitor,
  PanelsTopLeft,
  RotateCcw,
  Settings,
  ShieldAlert,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { db } from "./storage";
import { HomePage, LearnPage, LessonPage, QuizPage } from "./pages/Learn";
import { RoadmapPage } from "./pages/Roadmap";
import {
  CardsPage,
  InterviewPage,
  KnowledgePage,
  StatsPage,
  PortfolioPage,
  BoardPage,
} from "./pages/Library";
import {
  LabListPage,
  LabPage,
  EnvironmentPage,
  TerminalPage,
} from "./pages/Practice";
import { SettingsPage } from "./pages/Settings";
const navigation = [
  { to: "/", label: "Сегодня", icon: House },
  { to: "/roadmap", label: "Карта развития", icon: Map },
  { to: "/learn", label: "Уроки", icon: BookOpen },
  { to: "/practice", label: "Практика", icon: Terminal },
  { to: "/environment", label: "Окружение", icon: Monitor },
  { to: "/incidents", label: "Инциденты", icon: ShieldAlert },
  { to: "/board", label: "Рабочая доска", icon: ListTodo },
  { to: "/interview", label: "Собеседование", icon: GraduationCap },
  { to: "/flashcards", label: "Карточки", icon: Layers },
  { to: "/knowledge", label: "База знаний", icon: FileText },
  { to: "/portfolio", label: "Портфолио", icon: PanelsTopLeft },
  { to: "/statistics", label: "Статистика", icon: ChartNoAxesCombined },
  { to: "/settings", label: "Настройки", icon: Settings },
];
function Shell() {
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const location = useLocation();
  const preferences = useLiveQuery(() => db.settings.get("preferences"));
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  useEffect(() => {
    document.documentElement.dataset.theme = preferences?.theme ?? "system";
  }, [preferences?.theme]);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    const on = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        setHelp(false);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">
        К содержимому
      </a>
      <header className="mobile-header">
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <Terminal size={20} />
          </span>
          DevOps Academy
        </Link>
        <button
          className="icon-button"
          aria-label={menu ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      {menu && (
        <button
          className="menu-backdrop"
          aria-label="Закрыть меню"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`sidebar ${menu ? "is-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <Terminal size={24} />
          </span>
          <span>
            DevOps<span className="brand-subtitle">Academy</span>
          </span>
        </Link>
        <nav aria-label="Основная навигация">
          {navigation.map(({ to, label, icon: Icon }, i) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `${isActive ? "active" : ""} ${i === 6 || i === 11 ? "nav-break" : ""}`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="online-state">
            {online ? <Wifi size={16} /> : <WifiOff size={16} />}{" "}
            {online ? "На устройстве" : "Без интернета"}
          </span>
          <button className="help-link" onClick={() => setHelp(true)}>
            <CircleHelp size={17} />
            Как устроено обучение
          </button>
          <div className="sidebar-profile">
            <span className="avatar">Вы</span>
            <div>
              <strong>Начинающий инженер</strong>
              <small>В своём темпе</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <div className="topbar">
          <span>Ваш путь в DevOps</span>
          <div>
            <span className="local-indicator" />
            {offlineReady ? "Доступно офлайн" : "Локальный прогресс"}
            <Link to="/settings" aria-label="Настройки">
              <Settings size={17} />
            </Link>
          </div>
        </div>
        {needRefresh && (
          <div className="update-bar">
            Доступна новая версия. Текущий прогресс сохранён.
            <button
              className="text-button"
              onClick={() => void updateServiceWorker(true)}
            >
              Обновить приложение
            </button>
          </div>
        )}
        <main id="main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route
              path="/lesson/:id"
              element={<LessonPage key={location.pathname} />}
            />
            <Route
              path="/diagnostic"
              element={<QuizPage key="diagnostic" diagnostic />}
            />
            <Route path="/quick" element={<QuizPage key={location.search} />} />
            <Route path="/practice" element={<LabListPage />} />
            <Route path="/incidents" element={<LabListPage incident />} />
            <Route
              path="/lab/:id"
              element={<LabPage key={location.pathname} />}
            />
            <Route path="/environment" element={<EnvironmentPage />} />
            <Route path="/terminal" element={<TerminalPage />} />
            <Route path="/flashcards" element={<CardsPage />} />
            <Route path="/interview" element={<InterviewPage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/statistics" element={<StatsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/board" element={<BoardPage />} />
            <Route
              path="/settings"
              element={<SettingsPage offlineReady={offlineReady} />}
            />
            <Route
              path="*"
              element={
                <>
                  <h1>Страница не найдена</h1>
                  <Link className="button primary" to="/">
                    Вернуться к занятиям <ChevronRight size={18} />
                  </Link>
                </>
              }
            />
          </Routes>
        </main>
        <footer className="page-footer">
          <span>DevOps Academy</span>
          <span>Маленькие шаги. Настоящие навыки.</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Мобильная навигация">
        {[navigation[0], navigation[1], navigation[3], navigation[8]].map(
          ({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon size={21} />
              <span>{label === "Карта развития" ? "Карта" : label}</span>
            </NavLink>
          ),
        )}
        <button onClick={() => setMenu(!menu)} aria-label="Все разделы">
          <Menu size={21} />
          <span>Ещё</span>
        </button>
      </nav>
      {help && (
        <div className="dialog-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Как устроено обучение"
            className="dialog"
          >
            <button
              autoFocus
              className="icon-button close-dialog"
              onClick={() => setHelp(false)}
              aria-label="Закрыть"
            >
              <X />
            </button>
            <BookOpen size={28} />
            <h2>Учитесь в своём ритме</h2>
            <p>
              В дороге — короткая теория, карточки и вопросы. За компьютером —
              настоящий Ubuntu и рабочие задачи.
            </p>
            <ol>
              <li>Проверьте основы во входной диагностике.</li>
              <li>Пройдите урок и проверьте себя.</li>
              <li>Подключите агент и выполните лабораторию.</li>
              <li>Возвращайтесь к карточкам, когда придёт время.</li>
            </ol>
            <p className="muted">
              Пропущенные дни не обнуляют прогресс. Профессиональный навык
              подтверждается практикой.
            </p>
            <button className="button primary" onClick={() => setHelp(false)}>
              Понятно
            </button>
          </section>
        </div>
      )}
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="fatal">
        <h1>Не удалось открыть приложение</h1>
        <p>
          Перезагрузите страницу. При повторной ошибке проверьте, разрешено ли
          браузеру локальное хранение.
        </p>
        <button
          className="button primary"
          onClick={() => window.location.reload()}
        >
          <RotateCcw size={18} />
          Перезагрузить
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export function App() {
  return (
    <Boundary>
      <HashRouter>
        <Shell />
      </HashRouter>
    </Boundary>
  );
}
