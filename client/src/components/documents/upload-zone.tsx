import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CloudUpload, Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";

interface UploadFile {
  file: File;
  id: string;
  progress: number;
  status: "pending" | "uploading" | "processing" | "completed" | "error";
  error?: string;
}

export default function UploadZone() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`${response.status}: ${errorData}`);
      }

      return response.json();
    },
    onSuccess: (data) => {
      setUploadFiles(prev => 
        prev.map(file => ({ ...file, status: "completed" as const }))
      );
      
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/documents/recent"] });
      
      toast({
        title: "Upload Successful",
        description: `${data.documents.length} document(s) uploaded and processing started.`,
      });

      // Clear upload files after 3 seconds
      setTimeout(() => {
        setUploadFiles([]);
      }, 3000);
    },
    onError: (error) => {
      console.error("Upload error:", error);
      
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

      setUploadFiles(prev => 
        prev.map(file => ({ 
          ...file, 
          status: "error" as const,
          error: error.message
        }))
      );

      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload documents.",
        variant: "destructive",
      });
    },
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    handleFileSelection(files);
  }, []);

  const handleFileSelection = (files: File[]) => {
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
      'text/plain',
      'application/json',
      'message/rfc822',
    ];

    const validFiles = files.filter(file => {
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: `${file.name} is not supported. Please upload PDF, Word, images, or text files.`,
          variant: "destructive",
        });
        return false;
      }
      if (file.size > 50 * 1024 * 1024) { // 50MB
        toast({
          title: "File Too Large",
          description: `${file.name} is too large. Maximum file size is 50MB.`,
          variant: "destructive",
        });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newUploadFiles: UploadFile[] = validFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      progress: 0,
      status: "pending",
    }));

    setUploadFiles(newUploadFiles);

    // Start upload
    uploadMutation.mutate(validFiles);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelection(Array.from(e.target.files));
      e.target.value = ''; // Reset input
    }
  };

  return (
    <Card className="shadow-sm border-border mb-6">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <CloudUpload className="w-5 h-5 text-kmrl-blue" />
          <span>Document Upload</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Upload Zone */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
            isDragOver
              ? "border-kmrl-green bg-green-50"
              : "border-kmrl-blue hover:border-kmrl-green hover:bg-green-50"
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          data-testid="upload-zone"
        >
          <div className="mb-4">
            <CloudUpload 
              className={`w-16 h-16 mx-auto mb-4 transition-colors ${
                isDragOver ? "text-kmrl-green" : "text-kmrl-blue"
              }`} 
            />
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Drag and drop your documents here
          </h4>
          <p className="text-gray-600 mb-4">or click to browse and select files</p>
          <Button 
            className="bg-gradient-to-r from-kmrl-blue to-kmrl-green text-white hover:opacity-90"
            onClick={() => document.getElementById('file-input')?.click()}
            disabled={uploadMutation.isPending}
            data-testid="button-select-files"
          >
            <Upload className="w-4 h-4 mr-2" />
            Select Files
          </Button>
          <input
            id="file-input"
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.txt,.json,.eml"
            onChange={handleFileInputChange}
            className="hidden"
            data-testid="input-file"
          />
          <p className="text-sm text-gray-500 mt-4">
            Supported formats: PDF, Word, Images, WhatsApp exports, Emails (Max 50MB each)
          </p>
        </div>

        {/* Upload Progress */}
        {uploadFiles.length > 0 && (
          <div className="mt-6 space-y-3" data-testid="upload-progress">
            {uploadFiles.map((uploadFile) => (
              <div key={uploadFile.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-700 truncate max-w-xs">
                      {uploadFile.file.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {uploadFile.status === "completed" && (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    )}
                    {uploadFile.status === "error" && (
                      <AlertCircle className="w-4 h-4 text-red-600" />
                    )}
                    <span className="text-sm text-gray-500 capitalize">
                      {uploadFile.status === "pending" && uploadMutation.isPending ? "uploading" : uploadFile.status}
                    </span>
                  </div>
                </div>
                
                {uploadFile.status !== "completed" && uploadFile.status !== "error" && (
                  <Progress 
                    value={uploadMutation.isPending ? 75 : 0} 
                    className="w-full h-2"
                  />
                )}
                
                {uploadFile.error && (
                  <p className="text-xs text-red-600">{uploadFile.error}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
