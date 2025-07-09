import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, 
  Award, 
  TrendingUp, 
  History, 
  Gift, 
  Trophy, 
  Info, 
  Clock,
  Coins,
  Target,
  Crown,
  Zap,
  Calendar,
  ArrowUp,
  ArrowDown,
  Star,
  Users,
  Activity,
  Plus,
  Minus,
  Medal
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';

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
      <div className="relative w-full min-h-screen bg-gradient-to-br from-yellow-50 via-white to-orange-50">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-yellow-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        <div className="relative flex flex-col items-center justify-center min-h-screen px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <Card className="w-full max-w-md bg-white/80 backdrop-blur-sm shadow-xl border-white/20">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 p-4 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-full w-16 h-16 flex items-center justify-center">
                  <Coins className="h-8 w-8 text-yellow-600" />
                </div>
                <CardTitle className="text-2xl bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
                  Sign In Required
                </CardTitle>
                <CardDescription className="text-gray-600">
                  You need to sign in to view your Bass Coins and rewards
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button 
                  onClick={() => setLocation('/login')} 
                  className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700"
                >
                  Sign In to Continue
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  if (isLoadingBalance) {
    return (
      <div className="relative w-full min-h-screen bg-gradient-to-br from-yellow-50 via-white to-orange-50">
        <div className="relative flex justify-center items-center min-h-screen">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            <div className="mb-4 p-4 bg-white/80 backdrop-blur-sm rounded-full mx-auto w-16 h-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
            </div>
            <span className="text-lg text-gray-700">Loading your Bass Coins...</span>
          </motion.div>
        </div>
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
    <div className="relative w-full min-h-screen bg-gradient-to-br from-yellow-50 via-white to-orange-50">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative"
      >
      
      {/* Hero Section */}
      <div className="relative">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-yellow-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        {/* Hero Content */}
        <div className="relative px-4 py-16 md:py-24">
          <div className="max-w-7xl mx-auto">
            
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Column - Title & Stats */}
              <motion.div 
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent mb-4">
                    Bass Coins
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    Your fishing community currency. Earn coins by sharing catches, 
                    achieving milestones, and engaging with fellow anglers.
                  </p>
                  
                  {/* Current Balance Display */}
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-white/20 shadow-lg">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-semibold text-gray-700">Current Balance</span>
                      <Coins className="h-6 w-6 text-yellow-600" />
                    </div>
                    <div className="text-4xl font-bold text-gray-900 mb-2">
                      {formatNumber(balance)} BC
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <ArrowUp className="h-4 w-4 text-green-600" />
                        Earned: {totalEarned}
                      </span>
                      <span className="flex items-center gap-1">
                        <ArrowDown className="h-4 w-4 text-red-600" />
                        Spent: {totalSpent}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Trophy className="h-6 w-6 text-yellow-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{earnedAchievements.length}</div>
                    <div className="text-sm text-gray-600">Achievements</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Activity className="h-6 w-6 text-orange-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{transactions.length}</div>
                    <div className="text-sm text-gray-600">Transactions</div>
                  </motion.div>
                </div>
              </motion.div>

              {/* Right Column - Achievement Progress */}
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="space-y-6"
              >
                
                {/* Achievement Progress Card */}
                <Card className="bg-white/80 backdrop-blur-sm border-white/20 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Crown className="h-5 w-5 text-yellow-600" />
                      Achievement Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Completion</span>
                      <span className="text-sm font-semibold">{achievementProgress}%</span>
                    </div>
                    <Progress value={achievementProgress} className="h-3" />
                    <div className="text-xs text-gray-500 text-center">
                      {earnedAchievements.length} of {achievements.length} achievements unlocked
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Achievement */}
                {earnedAchievements.length > 0 && (
                  <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Star className="h-5 w-5 text-yellow-600" />
                        Latest Achievement
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-yellow-100 rounded-lg">
                          {getAchievementIcon(earnedAchievements[0].category)}
                        </div>
                        <div>
                          <h4 className="font-semibold">{earnedAchievements[0].name}</h4>
                          <p className="text-sm text-gray-600">{earnedAchievements[0].description}</p>
                          <Badge className={getTierColor(earnedAchievements[0].tier)} variant="secondary">
                            {earnedAchievements[0].tier}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Leaderboard Position */}
                {userRank > 0 && (
                  <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 rounded-xl">
                          <Users className="h-6 w-6 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Leaderboard Rank</h3>
                          <p className="text-sm text-gray-600">You're #{userRank} in the community</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="relative bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">

          <Tabs
            defaultValue="overview"
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-8"
          >
            <TabsList className="grid w-full grid-cols-4 lg:w-fit bg-white/80 backdrop-blur-sm border border-white/20">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="transactions" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                History
              </TabsTrigger>
              <TabsTrigger value="achievements" className="flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Achievements
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="flex items-center gap-2">
                <Crown className="h-4 w-4" />
                Leaderboard
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Earning Opportunities */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Ways to Earn Bass Coins</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  
                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <Target className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Share Your Catch</h3>
                          <p className="text-sm text-gray-600">50 BC per cast</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">
                        Post fishing reports with photos and details to earn Bass Coins
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-green-100 rounded-xl">
                          <Users className="h-6 w-6 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Engage Community</h3>
                          <p className="text-sm text-gray-600">10 BC per interaction</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">
                        Comment on posts, vote on content, and help fellow anglers
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-purple-100 rounded-xl">
                          <Calendar className="h-6 w-6 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Daily Check-in</h3>
                          <p className="text-sm text-gray-600">25 BC daily</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">
                        Visit the platform daily to maintain your fishing streak
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-gray-700" />
                      Recent Activity
                    </CardTitle>
                    <CardDescription>Your latest Bass Coins transactions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingTransactions ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
                      </div>
                    ) : transactions.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="mx-auto mb-4 p-4 bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center">
                          <History className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No transactions yet</h3>
                        <p className="text-gray-600 mb-6">
                          Start participating in community activities to earn Bass Coins
                        </p>
                        <Button className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700">
                          Get Started
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {transactions.slice(0, 5).map((transaction: BassCoinTransaction) => (
                          <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-4">
                              <div className={`p-2 rounded-full ${
                                transaction.type === 'earned' || transaction.type === 'awarded'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {transaction.type === 'earned' || transaction.type === 'awarded' ? (
                                  <Plus className="h-5 w-5" />
                                ) : (
                                  <Minus className="h-5 w-5" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{transaction.description}</p>
                                <p className="text-sm text-gray-600">
                                  {formatDistanceToNow(new Date(transaction.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-bold text-lg ${
                                transaction.type === 'earned' || transaction.type === 'awarded'
                                  ? 'text-green-600'
                                  : 'text-red-600'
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
                  {transactions.length > 5 && (
                    <CardFooter className="pt-6">
                      <Button 
                        variant="outline" 
                        onClick={() => setActiveTab('transactions')}
                        className="w-full"
                      >
                        View All Transactions
                      </Button>
                    </CardFooter>
                  )}
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="transactions" className="space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <History className="h-5 w-5 text-gray-700" />
                      Complete Transaction History
                    </CardTitle>
                    <CardDescription>
                      Detailed record of all your Bass Coins earnings and spending
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingTransactions ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
                      </div>
                    ) : transactions.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="mx-auto mb-4 p-4 bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center">
                          <History className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No transactions yet</h3>
                        <p className="text-gray-600">
                          Start participating in community activities to earn Bass Coins
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {transactions.map((transaction: BassCoinTransaction) => (
                          <div 
                            key={transaction.id} 
                            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div className={`p-2 rounded-full ${
                                transaction.type === 'earned' || transaction.type === 'awarded'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {transaction.type === 'earned' || transaction.type === 'awarded' ? (
                                  <Plus className="h-5 w-5" />
                                ) : (
                                  <Minus className="h-5 w-5" />
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-gray-900">{transaction.description}</p>
                                  {transaction.feature && (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger>
                                          <Info className="h-4 w-4 text-gray-400" />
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
                                <p className="text-sm text-gray-600">
                                  {new Date(transaction.createdAt).toLocaleDateString()} at {new Date(transaction.createdAt).toLocaleTimeString()}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-bold text-lg ${
                                transaction.type === 'earned' || transaction.type === 'awarded'
                                  ? 'text-green-600'
                                  : 'text-red-600'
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
              </motion.div>
            </TabsContent>

            <TabsContent value="achievements" className="space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="space-y-6"
              >
                {/* Earned Achievements */}
                <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-600" />
                      Earned Achievements
                    </CardTitle>
                    <CardDescription>
                      Achievements you've unlocked by participating on the platform
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingAchievements ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
                      </div>
                    ) : earnedAchievements.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="mx-auto mb-4 p-4 bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center">
                          <Trophy className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No achievements earned yet</h3>
                        <p className="text-gray-600 mb-6">
                          Complete activities on the platform to earn achievements and Bass Coins
                        </p>
                        <Button className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700">
                          Start Earning
                        </Button>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {earnedAchievements.map((achievement: Achievement) => (
                          <motion.div
                            key={achievement.id}
                            whileHover={{ scale: 1.02 }}
                            className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg border border-yellow-200 overflow-hidden"
                          >
                            <div className={`p-4 bg-gradient-to-r from-yellow-100 to-orange-100`}>
                              <div className="flex justify-between items-center">
                                <div className="flex items-center">
                                  <div className="p-2 bg-white rounded-lg">
                                    {getAchievementIcon(achievement.category)}
                                  </div>
                                  <span className="ml-2 font-medium capitalize text-gray-800">{achievement.tier} Tier</span>
                                </div>
                                <Badge className="bg-yellow-600 text-white">+{achievement.rewardAmount} BC</Badge>
                              </div>
                              <h3 className="font-bold mt-3 text-gray-900">{achievement.name}</h3>
                            </div>
                            <div className="p-4">
                              <p className="text-sm text-gray-600 mb-2">{achievement.description}</p>
                              <div className="text-xs text-gray-500">
                                Earned {formatDistanceToNow(new Date(achievement.earnedAt!), { addSuffix: true })}
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Available Achievements */}
                {availableAchievements.length > 0 && (
                  <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-gray-700" />
                        Available Achievements
                      </CardTitle>
                      <CardDescription>
                        Achievements you can still earn on the platform
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {availableAchievements.map((achievement: Achievement) => (
                          <motion.div
                            key={achievement.id}
                            whileHover={{ scale: 1.02, opacity: 1 }}
                            className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden opacity-75 hover:shadow-md transition-all duration-300"
                          >
                            <div className={`p-4 ${getTierColor(achievement.tier)}`}>
                              <div className="flex justify-between items-center">
                                <div className="flex items-center">
                                  <div className="p-2 bg-white rounded-lg">
                                    {getAchievementIcon(achievement.category)}
                                  </div>
                                  <span className="ml-2 font-medium capitalize">{achievement.tier} Tier</span>
                                </div>
                                <Badge variant="outline" className="bg-white/50">+{achievement.rewardAmount} BC</Badge>
                              </div>
                              <h3 className="font-bold mt-3">{achievement.name}</h3>
                            </div>
                            <div className="p-4">
                              <p className="text-sm text-gray-600">{achievement.description}</p>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            </TabsContent>

            <TabsContent value="leaderboard" className="space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Crown className="h-5 w-5 text-yellow-600" />
                      Bass Coins Leaderboard
                    </CardTitle>
                    <CardDescription>
                      See who has earned the most Bass Coins in the community
                    </CardDescription>
                    
                    {/* User Preference Notice */}
                    <div className="mt-4 p-4 bg-blue-50 text-blue-700 rounded-lg text-sm flex items-start">
                      <Info className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
                      <p>
                        We understand not everyone wants to participate in public leaderboards.
                        You can choose to exclude yourself from leaderboards in your profile settings.
                      </p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {(isLoadingLeaderboard || isLoadingUserRank) ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
                      </div>
                    ) : leaderboard.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="mx-auto mb-4 p-4 bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center">
                          <TrendingUp className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Leaderboard coming soon</h3>
                        <p className="text-gray-600">Community rankings will be available once more users start earning Bass Coins</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* User's rank - only show if participating in leaderboard */}
                        {userRank > 0 && userRankData && (
                          <>
                            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-200">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                  <div className="flex-shrink-0 font-bold text-lg w-8 text-center text-blue-600">
                                    #{userRank}
                                  </div>
                                  <div className="flex items-center ml-4">
                                    <Avatar className="h-10 w-10 mr-4">
                                      <AvatarImage src={user.avatarUrl || undefined} alt={user.username} />
                                      <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-semibold text-gray-900">{user.username}</p>
                                      <p className="text-xs text-blue-600">Your ranking</p>
                                    </div>
                                  </div>
                                </div>
                                <div className="font-semibold text-blue-600">{formatNumber(userRankData.totalEarned)} BC</div>
                              </div>
                            </div>
                            <div className="border-b border-gray-200"></div>
                          </>
                        )}
                        
                        {/* Top Performers */}
                        <div className="space-y-3">
                          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performers</h3>
                          {leaderboard.slice(0, 10).map((entry: LeaderboardEntry, index: number) => (
                            <motion.div
                              key={entry.userId}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.3, delay: index * 0.1 }}
                              className={`flex items-center justify-between p-4 rounded-lg transition-all duration-300 hover:shadow-md ${
                                index === 0 ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200' : 
                                index === 1 ? 'bg-gradient-to-r from-gray-50 to-slate-50 border border-gray-200' : 
                                index === 2 ? 'bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200' : 
                                'bg-gray-50 border border-gray-100'
                              }`}
                            >
                              <div className="flex items-center">
                                <div className={`flex-shrink-0 font-bold text-lg w-10 h-10 rounded-full flex items-center justify-center ${
                                  index === 0 ? 'bg-yellow-100 text-yellow-700' :
                                  index === 1 ? 'bg-gray-100 text-gray-700' :
                                  index === 2 ? 'bg-orange-100 text-orange-700' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  #{entry.rank}
                                </div>
                                <div className="flex items-center ml-4">
                                  <Avatar className="h-12 w-12 mr-4">
                                    <AvatarImage src={entry.avatarUrl} alt={entry.username} />
                                    <AvatarFallback>{entry.username.charAt(0).toUpperCase()}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-semibold text-gray-900">{entry.username}</p>
                                    {entry.userId === user?.id && (
                                      <p className="text-xs text-blue-600 font-medium">That's you!</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {index === 0 && <Crown className="h-5 w-5 text-yellow-600" />}
                                {index === 1 && <Medal className="h-5 w-5 text-gray-600" />}
                                {index === 2 && <Award className="h-5 w-5 text-orange-600" />}
                                <span className="font-bold text-lg text-gray-900">
                                  {formatNumber(entry.totalEarned)} BC
                                </span>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      </motion.div>
    </div>
  );
};

export default BassCoinsPage;