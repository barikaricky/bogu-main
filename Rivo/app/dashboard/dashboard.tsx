"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./dashboard.module.css";

type Range = "7" | "30" | "90";
type PageKey =
  | "overview"
  | "audit"
  | "keywords"
  | "visibility"
  | "local"
  | "studio"
  | "calendar"
  | "library"
  | "competitors"
  | "feedback"
  | "profile"
  | "integrations"
  | "reports"
  | "billing"
  | "settings"
  | "help";

type Keyword = {
  kw: string;
  pos: number;
  chg: number;
  vol: number | null;
  loc: string;
  upd: string;
};

const groups: { label: string; items: [PageKey, string][] }[] = [
  {
    label: "MAIN",
    items: [
      ["overview", "Overview"],
      ["audit", "SEO Audit"],
      ["keywords", "Keyword Research"],
      ["visibility", "Search Visibility"],
      ["local", "Local SEO"],
    ],
  },
  {
    label: "CONTENT",
    items: [
      ["studio", "AI Content Studio"],
      ["calendar", "Content Calendar"],
      ["library", "Content Library"],
    ],
  },
  {
    label: "COMPETITIVE INTELLIGENCE",
    items: [
      ["competitors", "Competitor Analysis"],
      ["feedback", "Business Feedback"],
    ],
  },
  {
    label: "BUSINESS MANAGEMENT",
    items: [
      ["profile", "Business Profile"],
      ["integrations", "Integrations"],
      ["reports", "Reports"],
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      ["billing", "Billing & Plan"],
      ["settings", "Settings"],
      ["help", "Help & Support"],
    ],
  },
];

const pageDetails: Record<PageKey, { title: string; description: string }> = {
  overview: {
    title: "Overview",
    description: "Your online performance at a glance.",
  },
  audit: {
    title: "SEO Audit",
    description: "Technical issues, severity labels, audit scores, recommended fixes and audit history.",
  },
  keywords: {
    title: "Keyword Research",
    description: "Search for keywords and filter by intent and location to build keyword lists.",
  },
  visibility: {
    title: "Search Visibility",
    description: "Clicks, impressions, CTR, average position and ranking trends.",
  },
  local: {
    title: "Local SEO",
    description: "Listing information, profile completeness and location-specific keywords.",
  },
  studio: {
    title: "AI Content Studio",
    description: "Choose a content type, topic, target keywords and tone, then edit your generated draft.",
  },
  calendar: {
    title: "Content Calendar",
    description: "Calendar views, content statuses, scheduling and publishing history.",
  },
  library: {
    title: "Content Library",
    description: "Saved drafts, published items and templates, with search filters.",
  },
  competitors: {
    title: "Competitor Analysis",
    description: "Competitor comparisons, keyword gaps and content opportunities.",
  },
  feedback: {
    title: "Business Feedback",
    description: "Customer feedback, satisfaction trends, summaries and improvement opportunities.",
  },
  profile: {
    title: "Business Profile",
    description: "Business details, website, services, target audience and brand preferences.",
  },
  integrations: {
    title: "Integrations",
    description: "Connected services, connection status, permissions and synchronization.",
  },
  reports: {
    title: "Reports",
    description: "SEO, keyword, content, local visibility and feedback reports.",
  },
  billing: {
    title: "Billing & Plan",
    description: "Subscription status, renewal, invoices, usage and plan management.",
  },
  settings: {
    title: "Settings",
    description: "Account preferences, security, notifications, privacy and team permissions.",
  },
  help: {
    title: "Help & Support",
    description: "Searchable help articles, onboarding guidance and support contact options.",
  },
};

const keywords: Keyword[] = [
  { kw: "bakery in Lekki", pos: 3, chg: 2, vol: 1300, loc: "Lekki, Lagos", upd: "Today, 06:10" },
  { kw: "birthday cakes Lagos", pos: 7, chg: 4, vol: 2900, loc: "Lagos", upd: "Today, 06:10" },
  { kw: "cafe near me", pos: 5, chg: -1, vol: 4400, loc: "Lekki, Lagos", upd: "Today, 06:10" },
  { kw: "custom cake delivery", pos: 12, chg: 3, vol: 880, loc: "Lagos", upd: "Yesterday" },
  { kw: "best brunch Lekki", pos: 9, chg: 0, vol: 720, loc: "Lekki, Lagos", upd: "Today, 06:10" },
  { kw: "wedding cake makers Lagos", pos: 15, chg: -2, vol: 1000, loc: "Lagos", upd: "Yesterday" },
  { kw: "sourdough bread Lagos", pos: 6, chg: 1, vol: null, loc: "Lagos", upd: "Today, 06:10" },
  { kw: "coffee shop Victoria Island", pos: 21, chg: -4, vol: 1600, loc: "Victoria Island, Lagos", upd: "2 days ago" },
];

const recs = [
  {
    priority: "High",
    className: styles.high,
    category: "On-page SEO",
    title: "Fix 9 pages with missing page titles",
    description: "Pages without titles give search engines little to show. Affects Menu, Catering and 7 blog posts.",
    impact: "Estimated +5–12% impressions on affected pages",
    action: "View issue",
    page: "audit" as PageKey,
  },
  {
    priority: "High",
    className: styles.high,
    category: "Technical SEO",
    title: "Resolve 3 critical technical issues",
    description: "Broken internal links and a slow mobile homepage can limit how well Google crawls your site.",
    impact: "May improve crawl coverage and page speed scores",
    action: "View issue",
    page: "audit" as PageKey,
  },
  {
    priority: "Medium",
    className: styles.medium,
    category: "Local keywords",
    title: "Target “cake delivery Lekki” and 4 nearby searches",
    description: "Competitors rank for these terms and you have no dedicated page.",
    impact: "Estimated 120–300 more monthly searches within reach",
    action: "Take action",
    page: "keywords" as PageKey,
  },
  {
    priority: "Low",
    className: styles.low,
    category: "Business Profile",
    title: "Publish a business update this week",
    description: "Fresh posts keep your listing active and give customers a reason to visit.",
    impact: "Estimated modest lift in profile engagement",
    action: "Take action",
    page: "studio" as PageKey,
  },
];

function Icon({
  name,
  size = 18,
}: {
  name: string;
  size?: number;
}) {
  const paths: Record<string, string> = {
    overview: "M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z",
    audit: "M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6z M8.5 12l2.5 2.5 4.5-5",
    keywords: "M3 12V4h8l10 10-8 8z M7.5 8.5h.01",
    visibility: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z",
    local: "M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z M12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z",
    studio: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z",
    calendar: "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4",
    library: "M3 6h6l2 2h10v11H3z",
    competitors: "M5 20V10 M12 20V4 M19 20v-7",
    feedback: "M4 5h16v11H9l-5 4z",
    profile: "M3 8h18v12H3z M8 8V5h8v3 M3 13h18",
    integrations: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1 M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
    reports: "M6 3h8l4 4v14H6z M14 3v4h4 M9 13h6 M9 17h6",
    billing: "M3 6h18v12H3z M3 10h18 M7 15h3",
    settings: "M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 5v4 M8 15v4",
    help: "M12 3a9 9 0 100 18 9 9 0 000-18z M9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.5 1-1.5 2 M12 17h.01",
    search: "M11 4a7 7 0 100 14 7 7 0 000-14z M21 21l-4.5-4.5",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    close: "M6 6l12 12 M18 6L6 18",
    down: "M6 9l6 6 6-6",
    up: "M12 19V5 M6 11l6-6 6 6",
    arrow: "M7 17L17 7 M8 7h9v9",
    check: "M5 12l5 5 10-10",
    clock: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 7v5l3 2",
    bell: "M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7z M10 20a2 2 0 004 0",
  };

  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.overview} />
    </svg>
  );
}

function MetricCard({
  title,
  value,
  change,
  foot,
  icon,
  points,
}: {
  title: string;
  value: string;
  change: string;
  foot: string;
  icon: string;
  points: number[];
}) {
  const low = Math.min(...points);
  const high = Math.max(...points);
  const line = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 100;
      const y = 28 - ((point - low) / (high - low || 1)) * 24;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <article className={`${styles.card} ${styles.metric}`}>
      <div className={styles.metricHeader}>
        <span className={styles.metricIcon}>
          <Icon name={icon} size={17} />
        </span>
        <h2>{title}</h2>
        <span className={styles.tip} tabIndex={0} aria-label={`About ${title}`}>
          i
          <span role="tooltip">
            Illustrative sample data for design review. Connect your accounts to see your business results.
          </span>
        </span>
      </div>
      <div className={styles.metricValue}>{value}</div>
      <div className={styles.metricChange}>
        <span><Icon name="up" size={13} /> {change}</span>
        <span>vs previous period</span>
      </div>
      <svg
        viewBox="0 0 100 32"
        preserveAspectRatio="none"
        className={styles.spark}
        aria-hidden="true"
      >
        <path d={`${line} L100 32 L0 32 Z`} fill="rgba(65,105,225,.09)" />
        <path d={line} fill="none" stroke="#4169e1" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className={styles.metricFoot}>{foot}</p>
    </article>
  );
}

export default function Dashboard() {
  const [page, setPage] = useState<PageKey>("overview");
  const [customerName, setCustomerName] = useState("Adaeze");
  const [range, setRange] = useState<Range>("30");
  const [query, setQuery] = useState("");
  const [movement, setMovement] = useState<"all" | "up" | "down">("all");
  const [sort, setSort] = useState<{ key: keyof Keyword; direction: 1 | -1 }>({
    key: "pos",
    direction: 1,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const savedName = window.sessionStorage.getItem("rivo-customer-name");
    if (savedName?.trim()) {
      setCustomerName(savedName.trim().split(/\s+/)[0]);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredKeywords = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return keywords
      .filter((item) => {
        const matchesQuery =
          !normalized ||
          item.kw.toLowerCase().includes(normalized) ||
          item.loc.toLowerCase().includes(normalized);
        const matchesMovement =
          movement === "all" ||
          (movement === "up" && item.chg > 0) ||
          (movement === "down" && item.chg < 0);
        return matchesQuery && matchesMovement;
      })
      .sort((a, b) => {
        const first = a[sort.key];
        const second = b[sort.key];
        if (typeof first === "string" && typeof second === "string") {
          return first.localeCompare(second) * sort.direction;
        }
        if (first === null) return 1;
        if (second === null) return -1;
        return ((first as number) - (second as number)) * sort.direction;
      });
  }, [movement, query, sort]);

  const greetings: Record<Range, string> = {
    "7": "1,012",
    "30": "4,286",
    "90": "12,904",
  };

  function navigate(nextPage: PageKey) {
    setPage(nextPage);
    setDrawerOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function displayToast(message: string) {
    setToast(message);
  }

  const greeting =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <div className={styles.app}>
      {drawerOpen && (
        <button
          className={styles.scrim}
          aria-label="Close navigation"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.logoRow}>
          <span className={styles.logoMark} aria-hidden="true">R</span>
          <span className={styles.logoWord}>RIVO</span>
          <button
            className={`${styles.iconButton} ${styles.mobileOnly}`}
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav className={styles.navigation} aria-label="Main navigation">
          {groups.map((group) => (
            <div key={group.label}>
              <p className={styles.groupLabel}>{group.label}</p>
              {group.items.map(([key, label]) => (
                <button
                  className={`${styles.navButton} ${page === key ? styles.navActive : ""}`}
                  key={key}
                  aria-current={page === key ? "page" : undefined}
                  onClick={() => navigate(key)}
                >
                  <Icon name={key} />
                  <span>{label}</span>
                  {key === "studio" && <span className={styles.badge}>New</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <button
          className={styles.profile}
          onClick={() => navigate("billing")}
          aria-label={`${customerName}, Greenleaf Cafe and Bakery. Open billing`}
        >
          <span className={styles.avatar}>{customerName.slice(0, 1).toUpperCase()}</span>
          <span className={styles.profileCopy}>
            <strong>{customerName}</strong>
            <span>Greenleaf Café &amp; Bakery</span>
            <b>Growth plan</b>
          </span>
        </button>
      </aside>

      <div className={styles.main}>
        <div className={styles.sampleStrip}>
          Design preview — figures, names and dates are illustrative sample data, not real customer results.
        </div>
        <header className={styles.topbar}>
          <button
            className={`${styles.iconButton} ${styles.mobileOnly}`}
            aria-label="Open navigation menu"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" size={22} />
          </button>
          <button
            className={`${styles.workspaceButton} ${styles.hideSmall}`}
            onClick={() => displayToast("Your Growth plan includes 1 business location.")}
          >
            <span className={styles.workspaceMark}>G</span>
            <span>Greenleaf Café &amp; Bakery</span>
            <Icon name="down" size={16} />
          </button>
          <label className={`${styles.search} ${styles.hideSmall}`}>
            <Icon name="search" />
            <span className={styles.srOnly}>Search RIVO</span>
            <input
              placeholder="Search keywords, pages, reports…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className={styles.topSpacer} />
          <label className={`${styles.rangeSelect} ${styles.hideMedium}`}>
            <span>Reporting period</span>
            <select value={range} onChange={(event) => setRange(event.target.value as Range)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </label>
          <button
            className={styles.iconButton}
            aria-label="Notifications, 3 new"
            onClick={() => displayToast("3 new sample notifications: audit completed, draft saved, report ready.")}
          >
            <Icon name="bell" size={20} />
            <span className={styles.notificationDot} />
          </button>
          <button
            className={`${styles.iconButton} ${styles.hideSmall}`}
            aria-label="Help and support"
            onClick={() => navigate("help")}
          >
            <Icon name="help" size={20} />
          </button>
          <button className={`${styles.button} ${styles.primaryButton} ${styles.hideMedium}`} onClick={() => navigate("studio")}>
            + Create Content
          </button>
          <div className={styles.account}>
            <button
              className={styles.accountButton}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span className={styles.avatar}>{customerName.slice(0, 1).toUpperCase()}</span>
              <Icon name="down" size={16} />
            </button>
            {menuOpen && (
              <div className={styles.accountMenu} role="menu">
                <strong>{customerName}</strong>
                <span>Business account</span>
                {(["profile", "billing", "settings", "help"] as PageKey[]).map((key) => (
                  <button key={key} role="menuitem" onClick={() => navigate(key)}>
                    {pageDetails[key].title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        <main className={styles.page}>
          {page === "overview" ? (
            <>
              <section className={styles.welcome}>
                <div>
                  <h1>{greeting}, {customerName}</h1>
                  <p>Here’s how your business is performing online.</p>
                  <div className={styles.businessLine}>
                    <strong>Greenleaf Café &amp; Bakery</strong>
                    <span>· Lekki, Lagos, Nigeria</span>
                    <span className={`${styles.chip} ${styles.neutral}`}>Sample data</span>
                  </div>
                </div>
                <div className={styles.welcomeActions}>
                  <div className={styles.segment} role="group" aria-label="Date range">
                    {(["7", "30", "90"] as Range[]).map((option) => (
                      <button
                        className={range === option ? styles.segmentActive : ""}
                        key={option}
                        aria-pressed={range === option}
                        onClick={() => setRange(option)}
                      >
                        {option}D
                      </button>
                    ))}
                  </div>
                  <button className={`${styles.button} ${styles.ghostButton}`} onClick={() => navigate("audit")}>
                    Run SEO Audit
                  </button>
                  <button className={`${styles.button} ${styles.primaryButton}`} onClick={() => navigate("studio")}>
                    + Create Content
                  </button>
                </div>
              </section>

              <section className={styles.connection}>
                <span className={styles.connectionIcon}><Icon name="integrations" size={20} /></span>
                <div>
                  <strong>Connect your Google Business Profile</strong>
                  <p>See calls, website clicks and direction requests. Search Console is already connected.</p>
                </div>
                <button className={`${styles.button} ${styles.primaryButton}`} onClick={() => displayToast("Google Business Profile connection will be available when integrations are connected.")}>
                  Connect Google
                </button>
              </section>

              <section className={styles.metrics}>
                <MetricCard title="Visibility Score" value="78/100" change="+6 pts" foot="Based on 98 ranked keywords" icon="visibility" points={[62, 64, 63, 67, 69, 68, 72, 74, 73, 76, 77, 78]} />
                <MetricCard title="Organic Search Clicks" value={greetings[range]} change="+12.4%" foot="From Google Search Console" icon="overview" points={[30, 34, 33, 38, 36, 41, 40, 45, 47, 46, 50, 53]} />
                <MetricCard title="Tracked Keywords" value="126" change="+8 added" foot="98 have ranking data" icon="keywords" points={[100, 104, 104, 109, 112, 114, 114, 118, 120, 122, 124, 126]} />
                <MetricCard title="SEO Health" value="82/100" change="+3 pts" foot="3 critical · 11 warnings · 24 passed" icon="audit" points={[70, 72, 71, 75, 76, 78, 77, 79, 80, 80, 81, 82]} />
                <article className={`${styles.card} ${styles.metric} ${styles.lockedMetric}`}>
                  <div className={styles.metricHeader}>
                    <span className={styles.metricIcon}><Icon name="local" size={17} /></span>
                    <h2>Business Profile Actions</h2>
                    <span className={styles.tip} tabIndex={0}>i<span role="tooltip">Calls, clicks and direction requests from your Google Business Profile.</span></span>
                  </div>
                  <div className={styles.lockedValue}>—</div>
                  <p>Connect Google Business Profile to see calls, website clicks and direction requests.</p>
                  <button className={`${styles.button} ${styles.ghostButton} ${styles.smallButton}`} onClick={() => displayToast("Google Business Profile connection will be available when integrations are connected.")}>Connect Google</button>
                </article>
              </section>

              <section className={styles.split}>
                <article className={`${styles.card} ${styles.chartCard}`}>
                  <div className={styles.sectionHeading}>
                    <div><h2>Search Visibility Over Time</h2><p>Visibility index (0–100), weighted by keyword position and search volume.</p></div>
                    <div className={styles.segment} role="group" aria-label="Chart period">
                      {(["7", "30", "90"] as Range[]).map((option) => (
                        <button className={range === option ? styles.segmentActive : ""} key={option} onClick={() => setRange(option)}>{option}D</button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.chartLegend}><span><i /> This period</span><span><i /> Previous period</span></div>
                  <div className={styles.chart}>
                    <div className={styles.chartGrid}><span>100</span><span>85</span><span>70</span><span>55</span><span>40</span></div>
                    <svg viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label={`Search visibility rose from 66 to 78 over the last ${range} days.`}>
                      <path d="M0 116 C60 103 75 113 120 92 S190 98 235 75 S290 80 340 60 S400 66 450 45 S520 51 600 25 L600 180 L0 180Z" fill="rgba(65,105,225,.08)" />
                      <path d="M0 125 C60 130 88 108 130 110 S200 91 250 100 S310 72 370 82 S445 62 490 70 S550 60 600 52" fill="none" stroke="#98a2b3" strokeWidth="2" strokeDasharray="5 5" />
                      <path d="M0 116 C60 103 75 113 120 92 S190 98 235 75 S290 80 340 60 S400 66 450 45 S520 51 600 25" fill="none" stroke="#4169e1" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                    <div className={styles.chartDates}><span>Sep 13</span><span>Sep 20</span><span>Sep 27</span><span>Oct 5</span><span>Oct 12</span></div>
                  </div>
                  <div className={styles.chartStats}>
                    <div><span>Impressions</span><strong>128K</strong><b>▲ 9.2%</b></div>
                    <div><span>CTR</span><strong>3.3%</strong><b>▲ 0.2 pts</b></div>
                    <div><span>Avg. position</span><strong>12.4</strong><b>▲ 1.1 places</b></div>
                  </div>
                </article>
                <article className={`${styles.card} ${styles.recommendations}`}>
                  <div><h2>Recommended Next Steps</h2><p>Ranked by estimated impact. Estimates, not guarantees.</p></div>
                  {recs.map((rec) => (
                    <div className={styles.recommendation} key={rec.title}>
                      <div className={styles.recommendationMeta}><span className={`${styles.chip} ${rec.className}`}>{rec.priority} priority</span><span>{rec.category}</span></div>
                      <strong>{rec.title}</strong>
                      <p>{rec.description}</p>
                      <span className={styles.impact}>↗ {rec.impact}</span>
                      <button className={`${styles.button} ${styles.ghostButton} ${styles.smallButton}`} onClick={() => navigate(rec.page)}>{rec.action}</button>
                    </div>
                  ))}
                  <button className={styles.textButton} onClick={() => navigate("audit")}>View all recommendations <Icon name="arrow" size={14} /></button>
                </article>
              </section>

              <section className={styles.split}>
                <article className={`${styles.card} ${styles.tableCard}`}>
                  <div className={styles.cardHeading}>
                    <div><h2>Keyword Performance</h2><p>Sample rankings, updated from connected Search Console data.</p></div>
                    <button className={styles.textButton} onClick={() => navigate("keywords")}>Open Keyword Research <Icon name="arrow" size={14} /></button>
                  </div>
                  <div className={styles.tableControls}>
                    <label className={styles.tableSearch}><Icon name="search" size={16} /><span className={styles.srOnly}>Filter keywords</span><input placeholder="Filter keywords" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
                    <div className={styles.segment} role="group" aria-label="Movement filter">
                      {([["all", "All"], ["up", "Improved"], ["down", "Declined"]] as const).map(([key, label]) => (
                        <button className={movement === key ? styles.segmentActive : ""} aria-pressed={movement === key} key={key} onClick={() => setMovement(key)}>{label}</button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.tableScroll}>
                    <table>
                      <thead><tr>
                        {([["kw", "Keyword"], ["pos", "Position"], ["chg", "Change"], ["vol", "Search volume"], ["loc", "Target location"], ["upd", "Last updated"]] as [keyof Keyword, string][]).map(([key, label]) => (
                          <th key={key} aria-sort={sort.key === key ? (sort.direction === 1 ? "ascending" : "descending") : "none"}>
                            {["kw", "pos", "chg", "vol"].includes(key) ? (
                              <button onClick={() => setSort((current) => ({ key, direction: current.key === key ? (current.direction === 1 ? -1 : 1) : 1 }))}>{label} {sort.key === key ? (sort.direction === 1 ? "↑" : "↓") : "↕"}</button>
                            ) : label}
                          </th>
                        ))}
                      </tr></thead>
                      <tbody>
                        {filteredKeywords.map((item) => (
                          <tr key={item.kw}>
                            <td><strong>{item.kw}</strong></td><td><strong>#{item.pos}</strong></td>
                            <td className={item.chg > 0 ? styles.positive : item.chg < 0 ? styles.negative : ""}>{item.chg > 0 ? `↑ ${item.chg}` : item.chg < 0 ? `↓ ${Math.abs(item.chg)}` : "—"}</td>
                            <td>{item.vol?.toLocaleString("en-US") ?? "—"}</td><td>{item.loc}</td><td>{item.upd}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredKeywords.length === 0 && <p className={styles.noRows}>No keywords match this filter. Clear the search or choose “All”.</p>}
                  </div>
                  <div className={styles.tableFooter}>Showing {filteredKeywords.length} of {keywords.length} sample keywords (126 tracked in total)</div>
                </article>
                <article className={`${styles.card} ${styles.contentPlan}`}>
                  <div className={styles.cardHeading}><div><h2>Your Content Plan</h2><p>Next 7 days · 4 items</p></div><button className={`${styles.button} ${styles.primaryButton} ${styles.smallButton}`} onClick={() => navigate("studio")}>+ Create Content</button></div>
                  {[
                    ["5 reasons to order your cake early", "Blog (WordPress)", "Wed, Oct 14 · 09:00", "Scheduled", styles.low],
                    ["Weekend brunch menu update", "Google Business Profile", "Thu, Oct 15 · 12:30", "Draft", styles.neutral],
                    ["Behind the scenes: sourdough day", "Instagram", "Mon, Oct 12 · 17:00", "Failed", styles.high],
                    ["September customer favourites", "Facebook", "Fri, Oct 9 · 10:00", "Published", styles.good],
                  ].map(([title, platform, date, status, className]) => (
                    <div className={styles.planItem} key={title as string}>
                      <div><strong>{title}</strong><span>{platform} · {date}</span></div><span className={`${styles.chip} ${className}`}>{status}</span>
                    </div>
                  ))}
                  <button className={styles.textButton} onClick={() => navigate("calendar")}>Open Calendar <Icon name="arrow" size={14} /></button>
                </article>
              </section>

              <section className={styles.bottomGrid}>
                <article className={`${styles.card} ${styles.bottomCard}`}>
                  <div className={styles.cardHeading}><div><h2>Competitor Insights</h2><p>Estimated from public search data. Not confirmed measurements.</p></div><span className={`${styles.chip} ${styles.neutral}`}>Estimates</span></div>
                  {[
                    ["You", "Measured · 12 shared keywords", 78],
                    ["Harvest Table Café", "14 keyword gaps · high opportunity", 71],
                    ["Crumb & Co. Bakery", "9 keyword gaps · medium opportunity", 64],
                    ["Lagos Loaf House", "5 keyword gaps · low opportunity", 59],
                  ].map(([name, sub, score], index) => (
                    <div className={styles.competitor} key={name as string}><div><strong>{name}</strong><span>{sub}</span></div><div className={styles.progress}><i style={{ width: `${score}%`, background: index === 0 ? "#4169e1" : "#98a2b3" }} /></div><b>{index === 0 ? score : `est. ${score}`}</b></div>
                  ))}
                  <div className={styles.contentGap}><strong>Content gaps spotted</strong><p>Competitors publish about wedding cake guides and office catering menus. You have no matching pages yet.</p></div>
                  <button className={styles.textButton} onClick={() => navigate("competitors")}>Open Competitor Analysis <Icon name="arrow" size={14} /></button>
                </article>
                <article className={`${styles.card} ${styles.bottomCard}`}>
                  <div className={styles.cardHeading}><div><h2>Recent Activity</h2><p>What RIVO has done for your business lately.</p></div></div>
                  {[
                    ["SEO audit completed", "Score 82/100 · 3 critical issues found", "2 hours ago", "Completed", styles.good],
                    ["Content draft created", "Weekend brunch menu update", "5 hours ago", "Draft", styles.neutral],
                    ["Search Console connected", "Rankings and clicks now sync daily", "Yesterday, 16:42", "Connected", styles.good],
                    ["Monthly report generated", "September SEO summary", "Oct 1, 08:00", "Ready", styles.low],
                  ].map(([title, detail, time, status, className]) => (
                    <div className={styles.activity} key={title as string}><span className={styles.activityIcon}><Icon name="check" size={16} /></span><div><strong>{title}</strong><span>{detail}</span></div><div><b className={`${styles.chip} ${className}`}>{status}</b><time>{time}</time></div></div>
                  ))}
                </article>
              </section>
              <footer className={styles.footer}><strong>Be Seen. Grow Smarter.</strong><span>Sample data for design review only. Replace with live data when the backend is ready.</span></footer>
            </>
          ) : (
            <section className={styles.stubPage}>
              <button className={styles.textButton} onClick={() => navigate("overview")}>← Overview</button>
              <h1>{pageDetails[page].title}</h1>
              <p>{pageDetails[page].description}</p>
              <div className={`${styles.card} ${styles.stubCard}`}>
                <span className={styles.metricIcon}><Icon name={page} size={20} /></span>
                <div><strong>Planned for the next design phase</strong><p>This page will reuse the cards, tables, chips and states established on Overview.</p></div>
                <button className={`${styles.button} ${styles.primaryButton}`} onClick={() => navigate("overview")}>Back to Overview</button>
              </div>
            </section>
          )}
        </main>
      </div>
      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          <Icon name="check" size={18} /> <span>{toast}</span>
          <button aria-label="Dismiss notification" onClick={() => setToast("")}><Icon name="close" size={16} /></button>
        </div>
      )}
    </div>
  );
}
