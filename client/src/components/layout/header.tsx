import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Bell, Plus } from "lucide-react";

interface HeaderProps {
  title: string;
  subtitle: string;
}

export default function Header({ title, subtitle }: HeaderProps) {
  const { data: alerts } = useQuery({
    queryKey: ["/api/alerts?isRead=false"],
  });

  const unreadCount = alerts?.filter((alert: any) => !alert.isRead).length || 0;

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" data-testid="header-title">
            {title}
          </h1>
          <p className="text-gray-600 mt-1" data-testid="header-subtitle">
            {subtitle}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="sm"
            className="relative p-2 text-gray-400 hover:text-gray-500 transition-colors"
            onClick={() => window.location.href = "/alerts"}
            data-testid="button-notifications"
          >
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 w-5 h-5 p-0 text-xs flex items-center justify-center rounded-full"
              >
                {unreadCount}
              </Badge>
            )}
          </Button>
          <Button 
            className="bg-gradient-to-r from-kmrl-blue to-kmrl-green text-white hover:opacity-90 transition-opacity"
            onClick={() => window.location.href = "/upload"}
            data-testid="button-new-document"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Document
          </Button>
        </div>
      </div>
    </header>
  );
}
