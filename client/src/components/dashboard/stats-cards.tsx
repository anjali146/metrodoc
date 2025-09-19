import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Zap, Clock, Brain } from "lucide-react";

export default function StatsCards() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const statsData = [
    {
      title: "Total Documents",
      value: stats?.totalDocuments || 0,
      icon: FileText,
      color: "from-kmrl-blue to-blue-600",
      change: "+12%",
      changeText: "from last month",
      textColor: "text-kmrl-blue",
    },
    {
      title: "Processed Today",
      value: stats?.processedToday || 0,
      icon: Zap,
      color: "from-kmrl-green to-green-600",
      change: "+8%",
      changeText: "vs yesterday",
      textColor: "text-kmrl-green",
    },
    {
      title: "Pending Review",
      value: stats?.pendingReview || 0,
      icon: Clock,
      color: "from-kmrl-orange to-orange-600",
      change: "Urgent",
      changeText: "requires attention",
      textColor: "text-kmrl-orange",
    },
    {
      title: "AI Processing",
      value: `${stats?.aiProcessingRate || 0}%`,
      icon: Brain,
      color: "from-purple-500 to-purple-600",
      change: "Excellent",
      changeText: "accuracy rate",
      textColor: "text-purple-600",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="shadow-sm border-border gradient-card">
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                    <div className="h-8 bg-gray-200 rounded w-16"></div>
                  </div>
                  <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="h-4 bg-gray-200 rounded w-12"></div>
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statsData.map((stat, index) => (
        <Card key={stat.title} className="shadow-sm border-border gradient-card hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className={`text-3xl font-bold ${stat.textColor}`} data-testid={`stat-${index}-value`}>
                  {stat.value.toLocaleString()}
                </p>
              </div>
              <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`${stat.textColor === 'text-kmrl-orange' ? 'text-kmrl-orange' : 'text-kmrl-green'} text-sm font-medium`}>
                {stat.change}
              </span>
              <span className="text-gray-600 text-sm">{stat.changeText}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
