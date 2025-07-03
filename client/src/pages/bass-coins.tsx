import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Award, TrendingUp, History, Gift, Trophy, Info, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';

// Define types
interface BassCoinTransaction {
  id: number;
  amount: string;
  description: string;
  type: 'earned' | 'spent' | 'awarded' | 'deducted';
  createdAt: string;
  metadata?: Record<string, any>;
  feature?: {
    id: number;
    name: string;
    description?: string;
  };
}

interface Achievement {
  id: number;
  name: string;
  description: string;
  rewardAmount: string;
  tier: string;
  icon: string;
  category: string;
  earnedAt?: string;
}

interface LeaderboardEntry {
  userId: number;
  username: string;
  avatarUrl?: string;
  totalEarned: string;
  rank: number;
}

const BassCoinsPage: React.FC = () => {
  const { user, isLoggedIn } = useUser();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');

  // Check if user is truly logged in (not guest)
  const isTrulyLoggedIn = isLoggedIn && user && user.id !== -1;

  // Fetch balance
  const { data: balanceData, isLoading: isLoadingBalance } = useQuery({
    queryKey: ['/api/users/me/balance'],
    enabled: isTrulyLoggedIn,
  });

  // Fetch transactions
  const { data: transactionsData, isLoading: isLoadingTransactions } = useQuery({
    queryKey: ['/api/bass-coins/transactions'],
    enabled: isTrulyLoggedIn,
  });

  // Fetch achievements
  const { data: achievementsData, isLoading: isLoadingAchievements } = useQuery({
    queryKey: ['/api/bass-coins/achievements'],
    enabled: isTrulyLoggedIn,
  });

  // Fetch leaderboard (top 5 users only)
  const { data: leaderboardData, isLoading: isLoadingLeaderboard } = useQuery({
    queryKey: ['/api/bass-coins/leaderboard'],
    enabled: activeTab === 'leaderboard' && isTrulyLoggedIn,
  });

  // Fetch user rank (only if not excluded from leaderboard)
  const { data: userRankData, isLoading: isLoadingUserRank } = useQuery({
    queryKey: ['/api/bass-coins/leaderboard/user-rank'],
    enabled: activeTab === 'leaderboard' && isTrulyLoggedIn,
  });

  // Format number for display
  const formatNumber = (num: string | number) => {
    return parseFloat(num.toString()).toFixed(2);
  };

  // Display transaction type badge
  const getTransactionTypeBadge = (type: string) => {
    switch (type) {
      case 'earned':
        return <Badge className="bg-green-500">Earned</Badge>;
      case 'awarded':
        return <Badge className="bg-blue-500">Awarded</Badge>;
      case 'spent':
        return <Badge className="bg-orange-500">Spent</Badge>;
      case 'deducted':
        return <Badge className="bg-red-500">Deducted</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  // Get icon for achievement category
  const getAchievementIcon = (category: string) => {
    switch (category) {
      case 'engagement':
        return <TrendingUp className="h-5 w-5" />;
      case 'content':
        return <Award className="h-5 w-5" />;
      case 'community':
        return <Gift className="h-5 w-5" />;
      case 'streak':
        return <Clock className="h-5 w-5" />;
      default:
        return <Trophy className="h-5 w-5" />;
    }
  };

  // Get background color based on achievement tier
  const getTierColor = (tier: string) => {
    switch (tier.toLowerCase()) {
      case 'bronze':
        return 'bg-amber-100 text-amber-800';
      case 'silver':
        return 'bg-slate-200 text-slate-800';
      case 'gold':
        return 'bg-yellow-100 text-yellow-800';
      case 'platinum':
        return 'bg-cyan-100 text-cyan-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Card className="w-full max-w-md shadow-md">
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>You need to sign in to view your Bass Coins</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button onClick={() => setLocation('/login')} className="w-full">Sign In</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (isLoadingBalance) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading your Bass Coins...</span>
      </div>
    );
  }

  const balance = balanceData?.balance || '0.00';
  const transactions = transactionsData?.transactions || [];
  const achievements = achievementsData?.achievements || [];
  const earnedAchievements = achievements.filter((a: Achievement) => a.earnedAt);
  const availableAchievements = achievements.filter((a: Achievement) => !a.earnedAt);
  const leaderboard = leaderboardData || [];
  const userRank = userRankData?.rank || 0;

  // Calculate statistics
  const totalEarned = transactions
    .filter((t: BassCoinTransaction) => t.type === 'earned' || t.type === 'awarded')
    .reduce((sum: number, t: BassCoinTransaction) => sum + parseFloat(t.amount), 0)
    .toFixed(2);
  
  const totalSpent = transactions
    .filter((t: BassCoinTransaction) => t.type === 'spent' || t.type === 'deducted')
    .reduce((sum: number, t: BassCoinTransaction) => sum + parseFloat(t.amount), 0)
    .toFixed(2);

  // Calculate achievement progress
  const achievementProgress = earnedAchievements.length > 0 
    ? Math.round((earnedAchievements.length / achievements.length) * 100) 
    : 0;

  return (
    <div className="container mx-auto py-6 px-4 md:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Bass Coins Dashboard</h1>
        <p className="text-muted-foreground">
          Track your Bass Coins, see your achievements, and check the leaderboard
        </p>
      </div>

      <Tabs
        defaultValue="overview"
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-3 md:grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">History</TabsTrigger>
          <TabsTrigger value="achievements">Achievements</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Balance Card */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="col-span-3 md:col-span-1 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900">
              <CardHeader>
                <CardTitle className="text-xl flex justify-between items-center">
                  <span>Current Balance</span>
                  <Award className="h-6 w-6 text-primary" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold mb-2">{formatNumber(balance)}</div>
                <p className="text-sm text-muted-foreground">Bass Coins</p>
              </CardContent>
              <CardFooter className="flex justify-between text-sm text-muted-foreground">
                <div>Earned: +{totalEarned}</div>
                <div>Spent: -{totalSpent}</div>
              </CardFooter>
            </Card>

            {/* Achievements Summary */}
            <Card className="col-span-3 md:col-span-1">
              <CardHeader>
                <CardTitle className="text-xl flex justify-between items-center">
                  <span>Achievements</span>
                  <Trophy className="h-6 w-6 text-amber-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">{earnedAchievements.length} / {achievements.length}</div>
                <p className="text-sm text-muted-foreground mb-2">Achievements earned</p>
                <Progress value={achievementProgress} className="h-2" />
              </CardContent>
              <CardFooter>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab('achievements')} className="ml-auto">
                  View All
                </Button>
              </CardFooter>
            </Card>

            {/* Ranking Card */}
            <Card className="col-span-3 md:col-span-1">
              <CardHeader>
                <CardTitle className="text-xl flex justify-between items-center">
                  <span>Your Ranking</span>
                  <TrendingUp className="h-6 w-6 text-green-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">#{userRank}</div>
                <p className="text-sm text-muted-foreground mb-2">On the leaderboard</p>
                {isLoadingLeaderboard ? (
                  <div className="flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="text-sm">Loading ranking...</span>
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab('leaderboard')}
                    className="mt-2"
                  >
                    Check Leaderboard
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Recent Activity</CardTitle>
              <CardDescription>Your latest Bass Coins transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTransactions ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p>No transactions yet</p>
                  <p className="text-sm mt-2">
                    Start participating in community activities to earn Bass Coins
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transactions.slice(0, 5).map((transaction: BassCoinTransaction) => (
                    <div key={transaction.id} className="flex items-center justify-between py-2">
                      <div className="flex items-center">
                        <div className={`p-2 rounded-full ${
                          transaction.type === 'earned' || transaction.type === 'awarded'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}>
                          {transaction.type === 'earned' || transaction.type === 'awarded' ? (
                            <Award className="h-5 w-5" />
                          ) : (
                            <History className="h-5 w-5" />
                          )}
                        </div>
                        <div className="ml-4">
                          <p className="font-medium">{transaction.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(transaction.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <p className={`font-semibold ${
                          transaction.type === 'earned' || transaction.type === 'awarded'
                            ? 'text-green-600'
                            : 'text-orange-600'
                        }`}>
                          {transaction.type === 'earned' || transaction.type === 'awarded'
                            ? `+${formatNumber(transaction.amount)}`
                            : `-${formatNumber(transaction.amount)}`
                          }
                        </p>
                        {getTransactionTypeBadge(transaction.type)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button variant="ghost" onClick={() => setActiveTab('transactions')} className="ml-auto">
                View All Transactions
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>
                Complete record of your Bass Coins earnings and spending
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTransactions ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p>No transactions yet</p>
                  <p className="text-sm mt-2">
                    Start participating in community activities to earn Bass Coins
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transactions.map((transaction: BassCoinTransaction) => (
                    <div 
                      key={transaction.id} 
                      className="flex flex-col sm:flex-row sm:items-center justify-between py-4 border-b last:border-0"
                    >
                      <div className="flex items-start sm:items-center mb-2 sm:mb-0">
                        <div className={`p-2 rounded-full mr-4 ${
                          transaction.type === 'earned' || transaction.type === 'awarded'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}>
                          {transaction.type === 'earned' || transaction.type === 'awarded' ? (
                            <Award className="h-5 w-5" />
                          ) : (
                            <History className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center">
                            <p className="font-medium">{transaction.description}</p>
                            {transaction.feature && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Info className="h-4 w-4 ml-2 text-muted-foreground" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Feature: {transaction.feature.name}</p>
                                    {transaction.feature.description && (
                                      <p className="text-xs">{transaction.feature.description}</p>
                                    )}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {new Date(transaction.createdAt).toLocaleDateString()} at {new Date(transaction.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <p className={`font-semibold ${
                          transaction.type === 'earned' || transaction.type === 'awarded'
                            ? 'text-green-600'
                            : 'text-orange-600'
                        }`}>
                          {transaction.type === 'earned' || transaction.type === 'awarded'
                            ? `+${formatNumber(transaction.amount)}`
                            : `-${formatNumber(transaction.amount)}`
                          }
                        </p>
                        {getTransactionTypeBadge(transaction.type)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="achievements" className="space-y-6">
          {/* Earned Achievements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trophy className="h-5 w-5 mr-2 text-amber-500" />
                Earned Achievements
              </CardTitle>
              <CardDescription>
                Achievements you've unlocked by participating on the platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAchievements ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : earnedAchievements.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Trophy className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p>No achievements earned yet</p>
                  <p className="text-sm mt-2">
                    Complete activities on the platform to earn achievements and Bass Coins
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {earnedAchievements.map((achievement: Achievement) => (
                    <Card key={achievement.id} className="overflow-hidden">
                      <div className={`p-4 ${getTierColor(achievement.tier)}`}>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            {getAchievementIcon(achievement.category)}
                            <span className="ml-2 font-medium capitalize">{achievement.tier} Tier</span>
                          </div>
                          <Badge variant="outline" className="bg-white/50">+{achievement.rewardAmount} Coins</Badge>
                        </div>
                        <h3 className="font-bold mt-2">{achievement.name}</h3>
                      </div>
                      <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground mb-2">{achievement.description}</p>
                        <div className="text-xs text-muted-foreground mt-2">
                          Earned {formatDistanceToNow(new Date(achievement.earnedAt!), { addSuffix: true })}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Available Achievements */}
          {availableAchievements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Award className="h-5 w-5 mr-2 text-primary" />
                  Available Achievements
                </CardTitle>
                <CardDescription>
                  Achievements you can still earn on the platform
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {availableAchievements.map((achievement: Achievement) => (
                    <Card key={achievement.id} className="overflow-hidden opacity-75 hover:opacity-100 transition-opacity">
                      <div className={`p-4 ${getTierColor(achievement.tier)}`}>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            {getAchievementIcon(achievement.category)}
                            <span className="ml-2 font-medium capitalize">{achievement.tier} Tier</span>
                          </div>
                          <Badge variant="outline" className="bg-white/50">+{achievement.rewardAmount} Coins</Badge>
                        </div>
                        <h3 className="font-bold mt-2">{achievement.name}</h3>
                      </div>
                      <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground">{achievement.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-green-500" />
                Bass Coins Leaderboard
              </CardTitle>
              <CardDescription>
                See who has earned the most Bass Coins in the community
              </CardDescription>
              
              {/* User Preference Notice */}
              <div className="mt-4 p-3 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 rounded-md text-sm flex items-start">
                <Info className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
                <p>
                  We understand not everyone wants to participate in public leaderboards.
                  You can choose to exclude yourself from leaderboards in your profile settings.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {(isLoadingLeaderboard || isLoadingUserRank) ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p>Leaderboard data is not available</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* User's rank - only show if participating in leaderboard */}
                  {userRank > 0 && userRankData && (
                    <>
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 font-bold text-lg w-8 text-center">
                              #{userRank}
                            </div>
                            <div className="flex items-center ml-4">
                              <Avatar className="h-10 w-10 mr-4">
                                <AvatarImage src={user.avatarUrl || undefined} alt={user.username} />
                                <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-semibold">{user.username}</p>
                                <p className="text-xs text-muted-foreground">Your ranking</p>
                              </div>
                            </div>
                          </div>
                          <div className="font-semibold text-primary">{formatNumber(userRankData.totalEarned)} Coins</div>
                        </div>
                      </div>
                      <Separator />
                    </>
                  )}
                  
                  {/* Leaderboard tabs */}
                  <Tabs defaultValue="lifetime-earnings" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 mb-4">
                      <TabsTrigger value="lifetime-earnings">
                        Most Lifetime Earnings
                      </TabsTrigger>
                      <TabsTrigger value="lifetime-spending">
                        Most Lifetime Spending
                      </TabsTrigger>
                      <TabsTrigger value="current-balance">
                        Most Current Balance
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="lifetime-earnings" className="mt-0">
                      {/* Lifetime Earnings Leaderboard */}
                      <div className="space-y-2">
                        {leaderboard.slice(0, 5).map((entry: LeaderboardEntry, index: number) => (
                          <div 
                            key={entry.userId} 
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              index === 0 ? 'bg-amber-50 dark:bg-amber-950/20' : 
                              index === 1 ? 'bg-slate-50 dark:bg-slate-950/20' : 
                              index === 2 ? 'bg-orange-50 dark:bg-orange-950/20' : ''
                            }`}
                          >
                            <div className="flex items-center">
                              <div className="flex-shrink-0 font-bold text-lg w-8 text-center">
                                #{entry.rank}
                              </div>
                              <div className="flex items-center ml-4">
                                <Avatar className="h-10 w-10 mr-4">
                                  <AvatarImage src={entry.avatarUrl} alt={entry.username} />
                                  <AvatarFallback>{entry.username.charAt(0).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-semibold">{entry.username}</p>
                                  {entry.userId === user?.id && (
                                    <p className="text-xs text-muted-foreground">You</p>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="font-semibold">
                              {index === 0 && <Trophy className="inline-block h-4 w-4 mr-1 text-amber-500" />}
                              {formatNumber(entry.totalEarned)} Coins
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="lifetime-spending" className="mt-0">
                      {/* Lifetime Spending Leaderboard */}
                      <div className="space-y-2">
                        {/* For now, we'll show a message until we have spending data */}
                        <div className="text-center py-4 text-muted-foreground">
                          <p className="mb-2">Spending data will be available soon!</p>
                          <p className="text-sm">We're tracking how users spend their Bass Coins and will update this leaderboard in the future.</p>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="current-balance" className="mt-0">
                      {/* Current Balance Leaderboard */}
                      <div className="space-y-2">
                        {/* For now, we'll show the same data sorted by current balance */}
                        {leaderboard
                          .slice()
                          .sort((a, b) => parseFloat(b.totalEarned) - parseFloat(a.totalEarned))
                          .map((entry: LeaderboardEntry, index: number) => (
                            <div 
                              key={entry.userId} 
                              className={`flex items-center justify-between p-3 rounded-lg ${
                                index === 0 ? 'bg-amber-50 dark:bg-amber-950/20' : 
                                index === 1 ? 'bg-slate-50 dark:bg-slate-950/20' : 
                                index === 2 ? 'bg-orange-50 dark:bg-orange-950/20' : ''
                              }`}
                            >
                              <div className="flex items-center">
                                <div className="flex-shrink-0 font-bold text-lg w-8 text-center">
                                  #{index + 1}
                                </div>
                                <div className="flex items-center ml-4">
                                  <Avatar className="h-10 w-10 mr-4">
                                    <AvatarImage src={entry.avatarUrl} alt={entry.username} />
                                    <AvatarFallback>{entry.username.charAt(0).toUpperCase()}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-semibold">{entry.username}</p>
                                    {entry.userId === user?.id && (
                                      <p className="text-xs text-muted-foreground">You</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="font-semibold">
                                {index === 0 && <Trophy className="inline-block h-4 w-4 mr-1 text-amber-500" />}
                                {formatNumber(entry.totalEarned)} Coins
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BassCoinsPage;