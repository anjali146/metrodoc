import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";

export default function DepartmentOverview() {
  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const departmentColors = {
    admin: "bg-blue-500",
    hr: "bg-purple-500",
    legal: "bg-red-500",
    safety: "bg-orange-500",
    engineering: "bg-green-500",
    procurement: "bg-yellow-500",
  };

  const departmentBreakdown = stats?.departmentBreakdown || [];

  return (
    <Card className="shadow-sm border-border">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Users className="w-5 h-5 text-kmrl-blue" />
          <span>Department Activity</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {departmentBreakdown.length > 0 ? (
            departmentBreakdown.map((dept: any) => (
              <div key={dept.department} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div 
                    className={`w-2 h-2 rounded-full ${
                      departmentColors[dept.department as keyof typeof departmentColors] || 'bg-gray-500'
                    }`}
                  />
                  <span className="text-sm text-gray-700 capitalize">{dept.department}</span>
                </div>
                <span className="text-sm font-medium">{dept.count} docs</span>
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-gray-500 text-sm">
              No department data available
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
