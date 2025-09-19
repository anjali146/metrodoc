import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  X, 
  Download, 
  FileText, 
  Edit3, 
  Save,
  Bookmark,
  BookmarkCheck,
  Calendar,
  User,
  Brain,
  Languages,
  Tag
} from "lucide-react";

interface Document {
  id: string;
  filename: string;
  originalFilename: string;
  status: "uploading" | "processing" | "processed" | "failed" | "archived";
  department: string;
  createdAt: string;
  title?: string;
  description?: string;
  summary?: string;
  extractedText?: string;
  translatedText?: string;
  detectedLanguage?: string;
  tags?: string[];
  isBookmarked?: boolean;
  metadata?: any;
  uploadedBy?: string;
}

interface DocumentModalProps {
  document: Document;
  isOpen: boolean;
  onClose: () => void;
}

export default function DocumentModal({ document, isOpen, onClose }: DocumentModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: document.title || "",
    description: document.description || "",
    tags: document.tags?.join(", ") || "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateDocumentMutation = useMutation({
    mutationFn: async (updates: any) => {
      await apiRequest("PUT", `/api/documents/${document.id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setIsEditing(false);
      toast({
        title: "Success",
        description: "Document updated successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update document.",
        variant: "destructive",
      });
    },
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", `/api/documents/${document.id}`, {
        isBookmarked: !document.isBookmarked,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({
        title: "Success",
        description: document.isBookmarked ? "Bookmark removed." : "Bookmark added.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update bookmark.",
        variant: "destructive",
      });
    },
  });

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/documents/${document.id}/download`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Download failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = document.originalFilename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download document.",
        variant: "destructive",
      });
    }
  };

  const handleSave = () => {
    const updates = {
      title: editData.title || undefined,
      description: editData.description || undefined,
      tags: editData.tags ? editData.tags.split(",").map(tag => tag.trim()).filter(Boolean) : [],
    };
    
    updateDocumentMutation.mutate(updates);
  };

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

  const getDepartmentColor = (department: string) => {
    const colors = {
      admin: "bg-blue-100 text-blue-800",
      hr: "bg-purple-100 text-purple-800",
      legal: "bg-red-100 text-red-800",
      safety: "bg-orange-100 text-orange-800",
      engineering: "bg-green-100 text-green-800",
      procurement: "bg-yellow-100 text-yellow-800",
    };
    return colors[department as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
          <div className="flex-1">
            <DialogTitle className="text-xl font-semibold">
              {document.title || document.originalFilename}
            </DialogTitle>
            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <User className="w-4 h-4" />
                <span className="capitalize">{document.department}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{new Date(document.createdAt).toLocaleString()}</span>
              </div>
              <Badge className={`${getStatusColor(document.status)} text-white`}>
                {document.status}
              </Badge>
              <Badge className={getDepartmentColor(document.department)}>
                {document.department}
              </Badge>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleBookmarkMutation.mutate()}
              disabled={toggleBookmarkMutation.isPending}
              data-testid="button-toggle-bookmark"
            >
              {document.isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-kmrl-green" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              data-testid="button-download"
            >
              <Download className="w-4 h-4 mr-1" />
              Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
              data-testid="button-edit"
            >
              {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            </Button>
          </div>
        </DialogHeader>

        {/* Split Screen View */}
        <div className="flex h-[70vh] gap-6">
          {/* Left Side - Document Preview */}
          <div className="w-1/2 border-r pr-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">Original Document</h4>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            </div>
            <div className="bg-gray-100 rounded-lg h-full flex items-center justify-center">
              <div className="text-center text-gray-600">
                <FileText className="w-16 h-16 mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">Document Preview</p>
                <p className="text-sm">
                  {document.originalFilename}
                </p>
                {document.extractedText && (
                  <div className="mt-4 max-w-md">
                    <p className="text-xs text-gray-500 mb-2">Extracted Text Preview:</p>
                    <p className="text-xs bg-white p-3 rounded border text-left line-clamp-6">
                      {document.extractedText.substring(0, 300)}...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side - AI Analysis & Metadata */}
          <div className="w-1/2">
            <ScrollArea className="h-full">
              <div className="space-y-6">
                {/* Edit Mode */}
                {isEditing && (
                  <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900">Edit Document</h4>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">
                        Title
                      </label>
                      <Input
                        value={editData.title}
                        onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                        placeholder="Document title"
                        data-testid="input-title"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">
                        Description
                      </label>
                      <Textarea
                        value={editData.description}
                        onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                        placeholder="Document description"
                        rows={3}
                        data-testid="textarea-description"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">
                        Tags (comma-separated)
                      </label>
                      <Input
                        value={editData.tags}
                        onChange={(e) => setEditData({ ...editData, tags: e.target.value })}
                        placeholder="safety, compliance, important"
                        data-testid="input-tags"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={handleSave}
                        disabled={updateDocumentMutation.isPending}
                        className="bg-kmrl-green hover:bg-green-600"
                        data-testid="button-save"
                      >
                        <Save className="w-4 h-4 mr-1" />
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setIsEditing(false)}
                        data-testid="button-cancel"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {/* AI Summary */}
                {document.summary && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                      <Brain className="w-4 h-4 text-purple-600" />
                      <span>AI Summary</span>
                    </h5>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                      <p className="text-gray-700 text-sm leading-relaxed">{document.summary}</p>
                    </div>
                  </div>
                )}

                {/* Key Points */}
                {document.metadata?.aiResults?.summary?.keyPoints && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3">Key Points</h5>
                    <ul className="space-y-2">
                      {document.metadata.aiResults.summary.keyPoints.map((point: string, index: number) => (
                        <li key={index} className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-kmrl-blue rounded-full mt-2 flex-shrink-0" />
                          <span className="text-gray-700 text-sm">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Translation */}
                {document.translatedText && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                      <Languages className="w-4 h-4 text-kmrl-green" />
                      <span>Translation</span>
                    </h5>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-4 text-sm">
                        <span className="text-gray-600">Detected Language:</span>
                        <Badge variant="outline">{document.detectedLanguage || 'Unknown'}</Badge>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <p className="text-gray-700 text-sm leading-relaxed">
                          {document.translatedText}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Classification */}
                <div>
                  <h5 className="font-medium text-gray-900 mb-3">Classification</h5>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">Department:</span>
                      <Badge className={getDepartmentColor(document.department)}>
                        {document.department}
                      </Badge>
                    </div>
                    {document.metadata?.classificationConfidence && (
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">Confidence:</span>
                        <span className="text-sm font-medium">
                          {Math.round(document.metadata.classificationConfidence * 100)}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tags */}
                {document.tags && document.tags.length > 0 && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                      <Tag className="w-4 h-4 text-kmrl-orange" />
                      <span>Tags</span>
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {document.tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Processing Time */}
                {document.metadata?.processingTime && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Processing Details</h5>
                    <div className="text-sm text-gray-600">
                      <p>Processing time: {Math.round(document.metadata.processingTime / 1000)}s</p>
                    </div>
                  </div>
                )}

                {/* Description */}
                {document.description && !isEditing && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Description</h5>
                    <p className="text-gray-700 text-sm leading-relaxed">{document.description}</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
