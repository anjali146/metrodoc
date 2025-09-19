import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Zap } from "lucide-react";

export default function AIStatus() {
  const aiServices = [
    { name: "OCR Recognition", status: "active" },
    { name: "Malayalam Translation", status: "active" },
    { name: "Auto Classification", status: "active" },
    { name: "Smart Summarization", status: "active" },
  ];

  return (
    <Card className="shadow-sm border-border">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Zap className="w-5 h-5 text-purple-600" />
          <span>AI Processing</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {aiServices.map((service) => (
            <div key={service.name} className="flex items-center justify-between">
              <span className="text-sm text-gray-600">{service.name}</span>
              <Badge 
                variant="secondary" 
                className="bg-green-100 text-green-800 hover:bg-green-100"
              >
                Active
              </Badge>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-kmrl-green rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">System Running Optimally</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
