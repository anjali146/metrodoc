import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, AlertTriangle, Info, CheckCircle, Eye } from "lucide-react";

export default function AlertsPanel() {
  const { data: alerts } = useQuery({
    queryKey: ["/api/alerts?limit=5"],
  });

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "safety":
        return <AlertTriangle className="w-4 h-4" />;
      case "system":
        return <Info className="w-4 h-4" />;
      case "compliance":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-50 border-red-200 text-red-800";
      case "high":
        return "bg-orange-50 border-orange-200 text-orange-800";
      case "medium":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "low":
        return "bg-blue-50 border-blue-200 text-blue-800";
      default:
        return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  const recentAlerts = alerts?.slice(0, 3) || [];

  return (
    <Card className="shadow-sm border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Bell className="w-5 h-5 text-kmrl-orange" />
            <span>Recent Alerts</span>
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => window.location.href = "/alerts"}
            data-testid="button-view-all-alerts"
          >
            <Eye className="w-4 h-4 mr-1" />
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentAlerts.length > 0 ? (
            recentAlerts.map((alert: any) => (
              <div 
                key={alert.id} 
                className={`p-3 rounded-lg border ${getAlertColor(alert.severity)}`}
              >
                <div className="flex items-start space-x-2">
                  {getAlertIcon(alert.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{alert.title}</p>
                    <p className="text-xs mt-1 line-clamp-2">{alert.message}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {alert.severity.toUpperCase()}
                      </Badge>
                      {!alert.isRead && (
                        <Badge className="text-xs bg-kmrl-blue">NEW</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-gray-500 text-sm">
              <Bell className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p>No recent alerts</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
