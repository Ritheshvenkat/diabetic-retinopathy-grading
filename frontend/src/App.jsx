import React, { useCallback, useEffect, useState } from "react";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import DashboardPage from "./pages/DashboardPage";
import DetectionPage from "./pages/DetectionPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import ResultsPage from "./pages/ResultsPage";
import SignupPage from "./pages/SignupPage";
import {
  clearAuthSession,
  deleteHistoryItem,
  fetchBenchmarks,
  fetchCurrentUser,
  fetchHealth,
  fetchHistory,
  fetchHistoryDetail,
  fetchSamples,
  getStoredToken,
  getStoredUser,
  logoutUser,
  updateStoredUser,
} from "./services/api";

const ROUTE_TO_PAGE = {
  "/": "home",
  "/about": "about",
  "/technology": "technology",
  "/detection": "detection",
  "/results": "results",
  "/contact": "contact",
  "/login": "login",
  "/signup": "signup",
  "/dashboard": "dashboard",
  "/history": "history",
  "/profile": "profile",
};

const PAGE_TO_ROUTE = Object.fromEntries(
  Object.entries(ROUTE_TO_PAGE).map(([path, page]) => [page, path])
);

const PROTECTED_PAGES = new Set(["dashboard", "history", "profile"]);

function getPageFromPath() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return ROUTE_TO_PAGE[path] || "home";
}

export default function App() {
  const [activePage, setActivePage] = useState(getPageFromPath);
  const [user, setUser] = useState(getStoredUser);
  const [health, setHealth] = useState(null);
  const [benchmarksData, setBenchmarksData] = useState(null);
  const [samples, setSamples] = useState([]);
  const [historyData, setHistoryData] = useState({ records: [], summary: null });
  const [currentResult, setCurrentResult] = useState(null);
  const [authNotice, setAuthNotice] = useState("");

  const navigate = useCallback((page) => {
    const targetPage = PROTECTED_PAGES.has(page) && !getStoredToken() ? "login" : page;
    setActivePage(targetPage);
    const targetPath = PAGE_TO_ROUTE[targetPage] || "/";
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ page: targetPage }, "", targetPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const next = getPageFromPath();
      if (PROTECTED_PAGES.has(next) && !getStoredToken()) {
        setActivePage("login");
      } else {
        setActivePage(next);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const refreshHistory = useCallback(async () => {
    if (!getStoredToken()) {
      setHistoryData({ records: [], summary: null });
      return;
    }
    try {
      const hist = await fetchHistory();
      setHistoryData(hist);
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        setUser(null);
        setHistoryData({ records: [], summary: null });
      }
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const [h, b, s] = await Promise.all([
          fetchHealth(),
          fetchBenchmarks(),
          fetchSamples(),
        ]);
        setHealth(h);
        setBenchmarksData(b);
        setSamples(s.samples || []);
      } catch (err) {
        console.warn("Backend health/benchmarks unavailable:", err.message);
      }

      if (getStoredToken()) {
        try {
          const meRes = await fetchCurrentUser();
          setUser(meRes.user);
          updateStoredUser(meRes.user);
          await refreshHistory();
        } catch {
          clearAuthSession();
          setUser(null);
          if (PROTECTED_PAGES.has(getPageFromPath())) {
            navigate("login");
          }
        }
      } else if (PROTECTED_PAGES.has(getPageFromPath())) {
        navigate("login");
      }
    };
    init();
  }, [navigate, refreshHistory]);

  const handleAuthSuccess = async (loggedInUser) => {
    setAuthNotice("");
    setUser(loggedInUser);
    await refreshHistory();
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      clearAuthSession();
    }
    setUser(null);
    setHistoryData({ records: [], summary: null });
    navigate("home");
  };

  const handlePredictionComplete = async (result, autoNavigate = false) => {
    setCurrentResult(result);
    if (getStoredToken()) {
      await refreshHistory();
    }
    if (autoNavigate) {
      navigate("results");
    }
  };

  const handleSelectHistory = async (id) => {
    try {
      const detail = await fetchHistoryDetail(id);
      setCurrentResult(detail);
      navigate("results");
    } catch (err) {
      console.error("Failed to load history detail:", err);
    }
  };

  const handleDeleteHistory = async (id) => {
    try {
      await deleteHistoryItem(id);
      if (currentResult?.id === id) {
        setCurrentResult(null);
      }
      await refreshHistory();
    } catch (err) {
      console.error("Failed to delete history record:", err);
    }
  };

  const effectivePage = PROTECTED_PAGES.has(activePage) && !user ? "login" : activePage;

  return (
    <div className="site-wrapper">
      <Navbar
        activePage={effectivePage}
        onNavigate={navigate}
        user={user}
        onLogout={handleLogout}
      />

      <main className="site-main">
        {effectivePage === "home" && (
          <HomePage benchmarksData={benchmarksData} onNavigate={navigate} />
        )}
        {effectivePage === "about" && <AboutPage onNavigate={navigate} />}
        {effectivePage === "technology" && (
          <TechnologyPage benchmarksData={benchmarksData} />
        )}
        {effectivePage === "detection" && (
          <DetectionPage
            health={health}
            samples={samples}
            user={user}
            onPredictionComplete={handlePredictionComplete}
            onNavigate={navigate}
          />
        )}
        {effectivePage === "results" && (
          <ResultsPage result={currentResult} onNavigate={navigate} />
        )}
        {effectivePage === "contact" && <ContactPage />}
        {effectivePage === "login" && (
          <LoginPage
            onNavigate={navigate}
            onAuthSuccess={handleAuthSuccess}
            notice={authNotice}
          />
        )}
        {effectivePage === "signup" && (
          <SignupPage
            onNavigate={navigate}
            onSignupSuccess={(msg) => setAuthNotice(msg)}
          />
        )}
        {(effectivePage === "dashboard" || effectivePage === "history") && user && (
          <DashboardPage
            user={user}
            historyData={historyData}
            onNavigate={navigate}
            onLogout={handleLogout}
            onSelectHistory={handleSelectHistory}
            onDeleteHistory={handleDeleteHistory}
            mode={effectivePage}
          />
        )}
        {effectivePage === "profile" && user && (
          <ProfilePage
            user={user}
            historyData={historyData}
            onNavigate={navigate}
            onLogout={handleLogout}
            onUserUpdated={setUser}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
