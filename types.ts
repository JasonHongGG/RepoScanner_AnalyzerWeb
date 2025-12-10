export interface LeakResult {
  repo: string;
  type: string;
  value: string;
  commit: string;
  location: string;
  file_url: string;
  start?: number;
  end?: number;
}

export interface GroupedFile {
  filePath: string;
  fileUrl: string;
  leaks: LeakResult[];
}

export interface GroupedRepo {
  repoUrl: string;
  repoName: string;
  files: Record<string, GroupedFile>;
  totalLeaks: number;
}

export interface DashboardStats {
  totalRepos: number;
  totalFiles: number;
  totalLeaks: number;
  leakTypes: { name: string; value: number }[];
}
