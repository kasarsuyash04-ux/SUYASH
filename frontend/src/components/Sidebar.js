import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard, Users, GraduationCap, BookOpen,
  PenLine, BarChart3, LogOut, Menu, Moon, Sun
} from "lucide-react";

const navItems = {
  admin: [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/students", icon: Users, label: "Students" },
    { path: "/teachers", icon: GraduationCap, label: "Teachers" },
    { path: "/subjects", icon: BookOpen, label: "Subjects" },
    { path: "/marks", icon: PenLine, label: "Add Marks" },
    { path: "/results", icon: BarChart3, label: "Results" },
  ],
  teacher: [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/marks", icon: PenLine, label: "Add Marks" },
    { path: "/results", icon: BarChart3, label: "Results" },
  ],
  student: [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/results", icon: BarChart3, label: "My Results" },
  ],
};

function NavContent({ onClose }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const items = navItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <h1 className="font-chivo text-xl font-bold tracking-tight" data-testid="app-title">
          Marks Master
        </h1>
        <p className="text-xs text-muted-foreground mt-1 uppercase tracking-[0.2em] font-bold">
          Grading System
        </p>
      </div>
      <Separator />
      <nav className="flex-1 p-4 space-y-1" data-testid="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={onClose}
            data-testid={`nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between px-3">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Theme</span>
          <Button
            variant="ghost"
            size="icon"
            data-testid="theme-toggle-btn"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
        <Separator />
        <div className="px-3 py-2">
          <p className="text-sm font-medium truncate" data-testid="user-name">{user?.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={handleLogout}
          data-testid="logout-btn"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );
}

export const Sidebar = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 border-b bg-background/95 backdrop-blur-sm flex items-center px-4 pointer-events-auto">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" data-testid="mobile-menu-btn" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <NavContent onClose={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <h1 className="font-chivo text-lg font-bold ml-3">Marks Master</h1>
      </div>
      <aside className="hidden md:flex md:w-64 md:flex-col border-r bg-card h-screen sticky top-0 shrink-0">
        <NavContent onClose={() => {}} />
      </aside>
    </>
  );
};
