import { useState } from "react";
import { AppSidebar } from "./AppSidebar";

export function SidebarWrapper() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-full bg-background">
      <div className={`relative h-full transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-64'}`}>
        <div className="absolute inset-0">
          <AppSidebar isCollapsed={isCollapsed} onCollapse={() => setIsCollapsed(!isCollapsed)} />
        </div>
      </div>
      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${isCollapsed ? 'ml-20' : 'ml-64'}`}>
        {/* This div will be replaced by the main content */}
        <div className="flex-1" />
      </div>
    </div>
  );
} 