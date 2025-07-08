/**
 * Bug Deduplication Utility
 * Prevents duplicate bug reports during test execution
 */

interface Bug {
  id?: string;
  description: string;
  location?: string;
  type: string;
  severity?: string;
  timestamp?: string;
  [key: string]: any;
}

interface BugRegistry {
  signatures: Set<string>;
  bugs: Map<string, Bug>;
}

class BugDeduplicator {
  private registry: BugRegistry = {
    signatures: new Set(),
    bugs: new Map()
  };

  /**
   * Create a unique signature for a bug
   */
  private createBugSignature(bug: Bug): string {
    const normalizedDescription = (bug.description || '').toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s]/g, '')
      .trim();
    
    const normalizedLocation = (bug.location || '').toLowerCase()
      .replace(/localhost:\d+/g, 'localhost')
      .replace(/:\d+/g, '')
      .replace(/https?:\/\//g, '')
      .trim();
    
    const type = (bug.type || '').toLowerCase().trim();
    const severity = (bug.severity || '').toLowerCase().trim();
    
    // Create signature from key components
    return `${type}|${normalizedLocation}|${normalizedDescription.substring(0, 150)}|${severity}`;
  }

  /**
   * Check if a bug is a duplicate
   */
  isDuplicate(bug: Bug): boolean {
    const signature = this.createBugSignature(bug);
    return this.registry.signatures.has(signature);
  }

  /**
   * Add a bug to the registry
   */
  addBug(bug: Bug): string {
    const signature = this.createBugSignature(bug);
    
    if (this.registry.signatures.has(signature)) {
      return signature; // Already exists
    }
    
    this.registry.signatures.add(signature);
    this.registry.bugs.set(signature, bug);
    
    return signature;
  }

  /**
   * Filter out duplicate bugs from an array
   */
  filterDuplicates(bugs: Bug[]): Bug[] {
    const uniqueBugs: Bug[] = [];
    const seenSignatures = new Set<string>();
    
    for (const bug of bugs) {
      const signature = this.createBugSignature(bug);
      
      if (!seenSignatures.has(signature)) {
        seenSignatures.add(signature);
        uniqueBugs.push(bug);
      }
    }
    
    return uniqueBugs;
  }

  /**
   * Load existing bugs from reports to build registry
   */
  async loadExistingBugs(reportsPath: string): Promise<void> {
    try {
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const files = await fs.readdir(reportsPath);
      const reportFiles = files.filter(f => f.startsWith('report-') && f.endsWith('.json'));
      
      for (const file of reportFiles) {
        try {
          const content = await fs.readFile(path.join(reportsPath, file), 'utf8');
          const report = JSON.parse(content);
          
          if (report.bugs && Array.isArray(report.bugs)) {
            for (const bug of report.bugs) {
              this.addBug(bug);
            }
          }
        } catch (error) {
          console.warn(`Failed to load bugs from ${file}:`, error);
        }
      }
      
      console.log(`Loaded ${this.registry.signatures.size} unique bug signatures for deduplication`);
    } catch (error) {
      console.warn('Failed to load existing bugs for deduplication:', error);
    }
  }

  /**
   * Get statistics about the registry
   */
  getStats(): { totalBugs: number; totalSignatures: number } {
    return {
      totalBugs: this.registry.bugs.size,
      totalSignatures: this.registry.signatures.size
    };
  }

  /**
   * Clear the registry
   */
  clear(): void {
    this.registry.signatures.clear();
    this.registry.bugs.clear();
  }

  /**
   * Process a new test report and remove duplicates
   */
  processBugReport(bugs: Bug[]): { uniqueBugs: Bug[]; duplicatesRemoved: number } {
    const originalCount = bugs.length;
    const uniqueBugs = this.filterDuplicates(bugs);
    
    // Update registry with new unique bugs
    for (const bug of uniqueBugs) {
      this.addBug(bug);
    }
    
    return {
      uniqueBugs,
      duplicatesRemoved: originalCount - uniqueBugs.length
    };
  }
}

// Global instance for the application
const globalDeduplicator = new BugDeduplicator();

export { BugDeduplicator, globalDeduplicator };
export type { Bug, BugRegistry };