"use client"

import { useEffect, useState } from "react";
import ReportsList from "./reports_list";
import ProgressReport from "./progress_report";
import Loading from "../loading";
import BottomNavigationBar from "@/components/BottomNavigationBar";
import TopBar from "@/components/TopBar";
import { useAuth } from "../../services/AuthContext";
import { initialReportsTab, isProgressTabEnabled, ReportsTab } from "@/utils/cumulativeReport";

const TABS: { id: ReportsTab; label: string }[] = [
    { id: "progress", label: "My progress" },
    { id: "tests", label: "My tests" },
];

export default function ReportsPage() {
    const { loggedIn, userId, groupConfig } = useAuth();
    const showTabs = isProgressTabEnabled(groupConfig);
    const [tab, setTab] = useState<ReportsTab>("progress");
    // Each tab loads its data the first time it is opened, then stays mounted
    // so switching back does not load it again.
    const [opened, setOpened] = useState<Set<ReportsTab>>(new Set());

    useEffect(() => {
        const first = initialReportsTab(window.location.hash);
        setTab(first);
        setOpened(new Set([first]));
    }, []);

    const selectTab = (next: ReportsTab) => {
        setTab(next);
        setOpened((prev) => new Set(prev).add(next));
        window.history.replaceState(null, "", `#${next}`);
    };

    if (!loggedIn || !userId) {
        return (
            <main className="mx-auto bg-white lg:max-w-none lg:bg-transparent">
                <TopBar />
                <Loading showReportsOnly={true} />
            </main>
        );
    }

    return (
        <main className="mx-auto bg-white min-h-screen lg:max-w-none lg:bg-transparent">
            <TopBar />
            {/* The desktop header already names the page, so this band is for
                the phone layout only. */}
            <div className="bg-heading h-20 mb-4 lg:hidden">
                <h1 className="text-primary ml-4 font-semibold text-xl pt-6">
                    {showTabs ? "Report" : "Test Reports"}
                </h1>
            </div>
            <div className="lg:mx-auto lg:max-w-6xl lg:px-10 lg:pt-8 lg:pb-16">
                {showTabs ? (
                    <>
                        <p className="mx-4 mb-3 text-sm text-slate-600 lg:mx-0">
                            See how you are doing, and open any test you have taken
                        </p>
                        <div role="tablist" aria-label="Report" className="mx-4 mb-5 flex gap-6 border-b border-line lg:mx-0">
                            {TABS.map((t) => (
                                <button
                                    key={t.id}
                                    id={`reports-tab-${t.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === t.id}
                                    aria-controls={`reports-panel-${t.id}`}
                                    onClick={() => selectTab(t.id)}
                                    className={`-mb-px border-b-2 px-1 pb-2.5 text-[15px] font-semibold transition-colors ${tab === t.id
                                        ? "border-primary text-primary"
                                        : "border-transparent text-slate-500 hover:text-ink"
                                        }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                        {TABS.map((t) => (
                            <div
                                key={t.id}
                                id={`reports-panel-${t.id}`}
                                role="tabpanel"
                                aria-labelledby={`reports-tab-${t.id}`}
                                hidden={tab !== t.id}
                            >
                                {opened.has(t.id) && (t.id === "progress"
                                    ? <ProgressReport onShowTests={() => selectTab("tests")} />
                                    : <ReportsList userId={userId} />)}
                            </div>
                        ))}
                    </>
                ) : (
                    <ReportsList userId={userId} />
                )}
            </div>
            <BottomNavigationBar />
        </main>
    );
}
