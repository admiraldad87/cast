import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Block } from './types';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Download, Upload } from 'lucide-react';

interface BlockImporterProps {
  onImport: (blocks: Block[]) => void;
  currentBlocks: Block[];
}

export function BlockImporter({ onImport, currentBlocks }: BlockImporterProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleImport = () => {
    try {
      const parsedBlocks = JSON.parse(jsonInput);
      if (!Array.isArray(parsedBlocks)) {
        throw new Error('Imported content must be an array of blocks');
      }
      
      // Validate each block has required fields
      parsedBlocks.forEach((block: any) => {
        if (!block.id || !block.type) {
          throw new Error('Each block must have at least id and type properties');
        }
      });
      
      onImport(parsedBlocks);
      setOpen(false);
      setJsonInput('');
      
      toast({
        title: "Import successful",
        description: `Imported ${parsedBlocks.length} blocks`,
      });
    } catch (error) {
      toast({
        title: "Import failed",
        description: error instanceof Error ? error.message : "Invalid JSON format",
        variant: "destructive",
      });
    }
  };

  const handleExport = () => {
    // Format the JSON with indentation for better readability
    const formattedJson = JSON.stringify(currentBlocks, null, 2);
    setJsonInput(formattedJson);
    setOpen(true);
    
    // Also copy to clipboard for convenience
    navigator.clipboard.writeText(formattedJson).then(() => {
      toast({
        title: "Export successful",
        description: "Current blocks exported and copied to clipboard",
      });
    }).catch(err => {
      console.error("Failed to copy to clipboard:", err);
    });
  };

  return (
    <div className="flex space-x-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Import Blocks
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Import/Export Page Blocks</DialogTitle>
            <DialogDescription>
              Paste JSON block data below to import or copy the current blocks to use elsewhere.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <Textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="Paste JSON block data here..."
              className="min-h-[300px] font-mono text-sm"
            />
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleImport}>
              Import Blocks
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Button variant="outline" size="sm" onClick={handleExport}>
        <Download className="mr-2 h-4 w-4" />
        Export Blocks
      </Button>
    </div>
  );
}