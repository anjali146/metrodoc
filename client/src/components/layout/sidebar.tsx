import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Train, 
  LayoutDashboard, 
  Upload, 
  FolderOpen, 
  Bell, 
  Settings,
  Menu,
  X
} from "lucide-react";

export default function Sidebar() {
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { data: alerts } = useQuery({
    queryKey: ["/api/alerts?isRead=false"],
  });

  const unreadCount = alerts?.filter((alert: any) => !alert.isRead).length || 0;

  const navigation = [
    {
      name: "Dashboard",
      href: "/",
      icon: LayoutDashboard,
      current: location === "/",
    },
    {
      name: "Upload",
      href: "/upload",
      icon: Upload,
      current: location === "/upload",
    },
    {
      name: "Repository",
      href: "/repository",
      icon: FolderOpen,
      current: location === "/repository",
    },
    {
      name: "Alerts",
      href: "/alerts",
      icon: Bell,
      current: location === "/alerts",
      badge: unreadCount > 0 ? unreadCount : null,
    },
    {
      name: "Settings",
      href: "/settings",
      icon: Settings,
      current: location === "/settings",
    },
  ];

  const SidebarContent = () => (
    <>
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-gradient-to-br from-kmrl-blue to-kmrl-green rounded-lg flex items-center justify-center">
            <Train className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">KMRL DMS</h1>
            <p className="text-xs text-gray-500">Document Management</p>
          </div>
        </div>
        
        {/* Navigation Menu */}
        <nav className="space-y-2">
          {navigation.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                navigate(item.href);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg font-medium transition-colors ${
                item.current
                  ? "bg-gradient-to-r from-kmrl-blue to-blue-600 text-white shadow-lg"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
              data-testid={`nav-${item.name.toLowerCase()}`}
            >
              <div className="flex items-center space-x-3">
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <Badge 
                  variant={item.current ? "secondary" : "destructive"} 
                  className="ml-2 text-xs"
                >
                  {item.badge}
                </Badge>
              )}
            </button>
          ))}
        </nav>
      </div>
      
      {/* User Profile */}
      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-kmrl-green to-kmrl-blue rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {user?.firstName?.[0] || 'U'}{user?.lastName?.[0] || 'S'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-sm text-gray-500 truncate capitalize">
              {user?.role} • {user?.department}
            </p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white shadow-lg border-r border-gray-200 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Menu Button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="bg-white shadow-lg border-gray-200"
          data-testid="button-mobile-menu"
        >
          {isMobileMenuOpen ? (
            <X className="w-4 h-4" />
          ) : (
            <Menu className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-gray-600 bg-opacity-75"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main content spacer for desktop */}
      <div className="hidden md:block md:w-64 md:flex-shrink-0" />
    </>
  );
}
