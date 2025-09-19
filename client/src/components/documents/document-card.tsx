import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DocumentModal from "./document-modal";
import { FileText, MoreHorizontal, Calendar, User } from "lucide-react";

interface Document {
  id: string;
  filename: string;
  originalFilename: string;
  status: "uploading" | "processing" | "processed" | "failed" | "archived";
  department: string;
  createdAt: string;
  title?: string;
  summary?: string;
  uploadedBy?: string;
}

interface DocumentCardProps {
  document: Document;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "processed":
      return "bg-green-500";
    case "processing":
      return "bg-yellow-500";
    case "failed":
      return "bg-red-500";
    case "uploading":
      return "bg-blue-500";
    default:
      return "bg-gray-500";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "processed":
      return "Processed";
    case "processing":
      return "Processing";
    case "failed":
      return "Failed";
    case "uploading":
      return "Uploading";
    default:
      return status;
  }
};

const getDepartmentColor = (department: string) => {
  const colors = {
    admin: "bg-blue-500",
    hr: "bg-purple-500",
    legal: "bg-red-500", 
    safety: "bg-orange-500",
    engineering: "bg-green-500",
    procurement: "bg-yellow-500",
  };
  return colors[department as keyof typeof colors] || "bg-gray-500";
};

export default function DocumentCard({ document }: DocumentCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 48) return "Yesterday";
    return date.toLocaleDateString();
  };

  return (
    <>
      <div 
        className="flex items-center space-x-4 p-4 rounded-lg hover:bg-gray-50 transition-all cursor-pointer border border-gray-100 hover:border-gray-200 hover:shadow-sm"
        onClick={() => setIsModalOpen(true)}
        data-testid={`document-card-${document.id}`}
      >
        <div className={`w-10 h-10 ${getDepartmentColor(document.department)} rounded-lg flex items-center justify-center`}>
          <FileText className="w-5 h-5 text-white" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 truncate">
            {document.title || document.originalFilename}
          </h4>
          <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
            <span className="capitalize">{document.department}</span>
            <span>•</span>
            <div className="flex items-center space-x-1">
              <Calendar className="w-3 h-3" />
              <span>{formatDate(document.createdAt)}</span>
            </div>
          </div>
          {document.summary && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {document.summary}
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge 
            className={`${getStatusColor(document.status)} text-white text-xs`}
          >
            {getStatusLabel(document.status)}
          </Badge>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-gray-400 hover:text-gray-600 p-1"
            onClick={(e) => {
              e.stopPropagation();
              // Handle menu actions
            }}
          >
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <DocumentModal 
        document={document}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
