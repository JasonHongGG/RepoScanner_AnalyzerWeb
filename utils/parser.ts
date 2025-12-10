import { LeakResult } from '../types';

export const parseJSON = (content: string): LeakResult[] => {
  try {
    return JSON.parse(content);
  } catch (e) {
    console.error("JSON Parse Error", e);
    return [];
  }
};

export const parseCSV = (content: string): LeakResult[] => {
  const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const results: LeakResult[] = [];

  // Simple CSV parser that handles quoted values containing commas
  const parseLine = (line: string): string[] => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          // Handle escaped quote ""
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current);
    return values;
  };

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    if (values.length !== headers.length) continue;

    const entry: any = {};
    headers.forEach((header, index) => {
      // Remove generic "file: " prefix if present in location for cleaner data
      let val = values[index];
      if (header === 'location' && val.startsWith('file: ')) {
         // keep it as is, or clean it up. Let's keep raw data but handle display later
      }
      // Handle the double quote artifact from CSV escaping if simple parser missed edge cases
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      entry[header] = val;
    });
    results.push(entry);
  }

  return results;
};

export const groupLeaks = (leaks: LeakResult[]) => {
  const grouped: Record<string, import('../types').GroupedRepo> = {};

  leaks.forEach(leak => {
    const repoUrl = leak.repo;
    // Extract a friendly name from URL
    const repoName = repoUrl.split('/').slice(-2).join('/');

    if (!grouped[repoUrl]) {
      grouped[repoUrl] = {
        repoUrl,
        repoName,
        files: {},
        totalLeaks: 0
      };
    }

    grouped[repoUrl].totalLeaks++;

    // Normalize file path from location field
    // Example: "file: cache\TEST\.env.test" -> ".env.test"
    // We try to extract just the relative path if possible, or use the raw string
    let displayPath = leak.location.replace(/^file:\s*/, '').replace(/\\/g, '/');
    // Try to remove the cache prefix part if it exists to make it look like repo root
    const parts = displayPath.split('/');
    if (parts.length > 2 && parts[0] === 'cache') {
        displayPath = parts.slice(2).join('/');
    }

    if (!grouped[repoUrl].files[displayPath]) {
      grouped[repoUrl].files[displayPath] = {
        filePath: displayPath,
        fileUrl: leak.file_url,
        leaks: []
      };
    }

    grouped[repoUrl].files[displayPath].leaks.push(leak);
  });

  return Object.values(grouped).sort((a, b) => b.totalLeaks - a.totalLeaks);
};
