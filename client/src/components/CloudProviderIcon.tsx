import { CloudProvider } from "@shared/schema";
import { Cloud } from "lucide-react";

interface CloudProviderIconProps {
  provider: CloudProvider;
  className?: string;
}

export function CloudProviderIcon({ provider, className = "h-5 w-5" }: CloudProviderIconProps) {
  const colors: Record<CloudProvider, string> = {
    aws: "text-destructive",
    azure: "text-primary",
    gcp: "text-accent",
  };

  return <Cloud className={`${className} ${colors[provider]}`} />;
}
