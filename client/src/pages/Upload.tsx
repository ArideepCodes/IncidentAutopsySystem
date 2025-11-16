import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload as UploadIcon, File, X, Loader2, Cloud } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { CloudProvider } from "@shared/schema";
import { Progress } from "@/components/ui/progress";

interface UploadFile {
  file: File;
  id: string;
}

export default function Upload() {
  const [selectedFiles, setSelectedFiles] = useState<UploadFile[]>([]);
  const [investigationName, setInvestigationName] = useState("");
  const [cloudProvider, setCloudProvider] = useState<CloudProvider>("aws");
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const uploadMutation = useMutation({
    mutationFn: async (data: { name: string; provider: CloudProvider; files: File[] }) => {
      const formData = new FormData();
      formData.append("name", data.name);
      formData.append("cloudProvider", data.provider);
      data.files.forEach((file) => {
        formData.append("files", file);
      });

      return await apiRequest("POST", "/api/investigations/upload", formData);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
      toast({
        title: "Upload Successful",
        description: "Your logs are being analyzed. This may take a few moments.",
      });
      setLocation(`/cases/${data.id}`);
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "There was an error uploading your files. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    addFiles(files);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFiles(files);
    }
  };

  const addFiles = (files: File[]) => {
    const newFiles: UploadFile[] = files.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
    }));
    setSelectedFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSubmit = () => {
    if (!investigationName.trim()) {
      toast({
        title: "Name Required",
        description: "Please provide a name for this investigation",
        variant: "destructive",
      });
      return;
    }

    if (selectedFiles.length === 0) {
      toast({
        title: "No Files Selected",
        description: "Please select at least one log file to upload",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({
      name: investigationName,
      provider: cloudProvider,
      files: selectedFiles.map((f) => f.file),
    });
  };

  const providerInfo: Record<CloudProvider, { name: string; description: string }> = {
    aws: { name: "AWS CloudTrail", description: "CloudTrail logs in JSON format" },
    azure: { name: "Azure Activity", description: "Azure Activity logs in JSON format" },
    gcp: { name: "Google Cloud Audit", description: "GCP Audit logs in JSON format" },
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
          Upload Cloud Logs
        </h1>
        <p className="text-muted-foreground">
          Upload log files from AWS, Azure, or GCP for forensic analysis
        </p>
      </div>

      <Card className="p-6 border-card-border space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="investigation-name">Investigation Name</Label>
            <Input
              id="investigation-name"
              placeholder="e.g., Suspicious IAM Activity - Jan 2024"
              value={investigationName}
              onChange={(e) => setInvestigationName(e.target.value)}
              data-testid="input-investigation-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cloud-provider">Cloud Provider</Label>
            <Select value={cloudProvider} onValueChange={(v) => setCloudProvider(v as CloudProvider)}>
              <SelectTrigger id="cloud-provider" data-testid="select-cloud-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="aws" data-testid="option-aws">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-destructive" />
                    <span>AWS CloudTrail</span>
                  </div>
                </SelectItem>
                <SelectItem value="azure" data-testid="option-azure">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-primary" />
                    <span>Azure Activity Logs</span>
                  </div>
                </SelectItem>
                <SelectItem value="gcp" data-testid="option-gcp">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-accent" />
                    <span>Google Cloud Audit</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {providerInfo[cloudProvider].description}
            </p>
          </div>
        </div>

        <div
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-all ${
            dragActive
              ? "border-primary bg-primary/5 shadow-neon"
              : "border-border hover:border-primary/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          data-testid="dropzone"
        >
          <UploadIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Drop your log files here</h3>
          <p className="text-sm text-muted-foreground mb-4">
            or click to browse from your computer
          </p>
          <Input
            type="file"
            multiple
            onChange={handleFileInput}
            className="hidden"
            id="file-input"
            accept=".json,.log,.txt"
            data-testid="input-file"
          />
          <Label htmlFor="file-input">
            <Button variant="outline" asChild data-testid="button-browse-files">
              <span>Browse Files</span>
            </Button>
          </Label>
        </div>

        {selectedFiles.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Selected Files ({selectedFiles.length})</h3>
            <div className="space-y-2">
              {selectedFiles.map((uploadFile) => (
                <div
                  key={uploadFile.id}
                  className="flex items-center gap-3 p-3 border border-border rounded-md"
                  data-testid={`file-item-${uploadFile.id}`}
                >
                  <File className="h-5 w-5 text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono truncate">{uploadFile.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(uploadFile.file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFile(uploadFile.id)}
                    data-testid={`button-remove-file-${uploadFile.id}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {uploadMutation.isPending && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Uploading and analyzing...</span>
              <span className="text-primary font-mono">Processing</span>
            </div>
            <Progress value={45} className="h-2" />
          </div>
        )}

        <Button
          onClick={handleSubmit}
          disabled={uploadMutation.isPending || selectedFiles.length === 0 || !investigationName.trim()}
          className="w-full shadow-neon"
          data-testid="button-start-analysis"
        >
          {uploadMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <UploadIcon className="mr-2 h-4 w-4" />
              Start Analysis
            </>
          )}
        </Button>
      </Card>
    </div>
  );
}
