import { useState } from 'react';
import { Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useGiveAward, useAwardTypes } from '@/hooks/use-awards';

interface AwardType {
  id: number;
  name: string;
  iconUrl: string;
  description?: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  bassCoinsPrice: number;
}

interface AwardButtonProps {
  resourceType: 'cast' | 'comment';
  resourceId: number;
  resourceOwnerId: number | null;
  variant?: 'ghost' | 'outline' | 'default';
  size?: 'sm' | 'default' | 'lg';
  className?: string;
  iconOnly?: boolean;
}

export default function AwardButton({
  resourceType,
  resourceId,
  resourceOwnerId,
  variant = 'ghost',
  size = 'default',
  className = '',
  iconOnly = false,
}: AwardButtonProps) {
  const [open, setOpen] = useState(false);
  const { user, isLoggedIn } = useUser();
  const { data: awardTypes, isLoading: isAwardTypesLoading } = useAwardTypes();
  const giveAward = useGiveAward();
  
  // If the user is not logged in, show a toast and redirect to login
  const handleAwardClick = () => {
    if (!isLoggedIn) {
      toast({
        title: 'Login Required',
        description: 'Please log in to give awards.',
      });
      return;
    }
    
    // Check if the user is trying to award their own content (admins are exempt)
    if (user?.id === resourceOwnerId && !user?.isAdmin) {
      toast({
        title: 'Cannot Award Your Own Content',
        description: 'You cannot give awards to your own content.',
        variant: 'destructive',
      });
      return;
    }
    
    setOpen(true);
  };
  
  const handleAwardSelect = (awardTypeId: number) => {
    if (resourceType === 'cast') {
      giveAward.mutate(
        { castId: resourceId, awardTypeId },
        {
          onSuccess: () => {
            setOpen(false);
          },
        }
      );
    } else if (resourceType === 'comment') {
      giveAward.mutate(
        { 
          resourceId, 
          resourceType: 'comment',
          awardTypeId 
        },
        {
          onSuccess: () => {
            setOpen(false);
            toast({
              title: 'Award Given',
              description: 'You successfully gave an award to this comment!',
            });
          },
        }
      );
    }
  };
  
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            onClick={handleAwardClick}
            variant={variant}
            size={size}
            className={`${className} flex items-center gap-1`}
          >
            <Award className="h-4 w-4 mr-1" />
            {!iconOnly && <span>Award</span>}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Give an Award</DialogTitle>
            <DialogDescription>
              Select an award to give. Awards cost Bass Coins.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            {awardTypes?.map((award: AwardType) => (
              <Button
                key={award.id}
                variant="outline"
                onClick={() => handleAwardSelect(award.id)}
                className="flex flex-col p-4 h-auto items-center justify-center"
                disabled={giveAward.isPending}
              >
                <span className="text-2xl mb-1">{getTierEmoji(award.tier)}</span>
                <span className="font-medium">{award.name}</span>
                <span className="text-xs text-muted-foreground mt-1">
                  {award.bassCoinsPrice} Bass Coins
                </span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Helper function to get an emoji based on the award tier
function getTierEmoji(tier: string): string {
  switch (tier) {
    case 'bronze':
      return '🥉';
    case 'silver':
      return '🥈';
    case 'gold':
      return '🥇';
    case 'platinum':
      return '💎';
    default:
      return '🏆';
  }
}