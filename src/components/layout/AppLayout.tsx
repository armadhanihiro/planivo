import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import BottomNav from "./BottomNav";

export default function AppLayout() {
    return (
        <div className="min-h-dvh bg-canvas text-foreground transition-colors md:flex">
            <Sidebar />

            <main id="main-content" className="min-w-0 flex-1 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-6 md:h-dvh md:overflow-y-auto md:px-8 md:py-8 xl:px-10">
                <div className="mx-auto w-full max-w-[1440px]">
                    <Outlet />
                </div>
            </main>

            <BottomNav />
        </div>
    );
}