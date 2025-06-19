#!/usr/bin/env node

/**
 * Comprehensive HTTP Testing System for Fishing Platform
 * Tests all API endpoints and functionality as an authenticated user
 */

import fetch from 'node-fetch';
import fs from 'fs/promises';

class HTTPTestingSystem {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.bugs = [];
    this.testStats = { passed: 0, failed: 0, warnings: 0 };
    this.authToken = null;
    this.userId = null;
    this.isManualTest = false;
    this.manualTestConfig = null;
  }

  async initialize() {
    console.log('🚀 Initializing HTTP Testing System...');
    
    // Test basic connectivity
    try {
      const response = await fetch(this.baseUrl);
      if (!response.ok) {
        throw new Error(`Server not responding: ${response.status}`);
      }
      console.log('✅ Server connectivity confirmed');
      return true;
    } catch (error) {
      console.log('❌ Server connectivity failed:', error.message);
      return false;
    }
  }

  async authenticate() {
    console.log('🔐 Testing Authentication...');
    
    try {
      // Test login endpoint
      const loginResponse = await fetch(`${this.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'admin',
          password: 'admin123'
        })
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        this.authToken = loginData.token;
        this.userId = loginData.user?.id;
        
        if (this.authToken) {
          console.log('✅ Authentication successful');
          this.testStats.passed++;
          return true;
        }
      }
      
      this.reportBug('auth_failure', 'critical', 'Authentication endpoint failed or returned invalid token');
      this.testStats.failed++;
      return false;
      
    } catch (error) {
      this.reportBug('auth_error', 'critical', `Authentication test failed: ${error.message}`);
      this.testStats.failed++;
      return false;
    }
  }

  async testUserEndpoints() {
    console.log('👤 Testing User Endpoints...');
    
    const userTests = [
      { endpoint: '/api/user', method: 'GET', description: 'Get current user' },
      { endpoint: '/api/users/me/balance', method: 'GET', description: 'Get user balance' },
      { endpoint: '/api/notifications', method: 'GET', description: 'Get notifications' }
    ];

    for (const test of userTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          if (test.endpoint === '/api/user' && !data.username) {
            this.reportBug('user_data_incomplete', 'medium', 'User endpoint missing username');
          }
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('user_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('user_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testTournamentEndpoints() {
    console.log('🏆 Testing Tournament System...');
    
    const tournamentTests = [
      { endpoint: '/api/tournaments', method: 'GET', description: 'Get tournaments list' },
      { endpoint: '/api/tournaments/active', method: 'GET', description: 'Get active tournaments' },
      { endpoint: '/api/tournaments/upcoming', method: 'GET', description: 'Get upcoming tournaments' }
    ];

    for (const test of tournamentTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data)) {
            console.log(`✅ ${test.description} (${data.length} items)`);
          } else {
            console.log(`✅ ${test.description}`);
          }
          this.testStats.passed++;
        } else {
          this.reportBug('tournament_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('tournament_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }

    // Test tournament creation
    await this.testTournamentCreation();
  }

  async testTournamentCreation() {
    console.log('📝 Testing Tournament Creation...');
    
    try {
      const tournamentData = {
        name: 'Test Tournament',
        description: 'Automated test tournament',
        startDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        endDate: new Date(Date.now() + 172800000).toISOString(), // Day after tomorrow
        registrationStartDate: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
        registrationEndDate: new Date(Date.now() + 43200000).toISOString(), // 12 hours from now
        entryFee: 10.00,
        maxParticipants: 50,
        location: 'Test Location',
        tournamentType: 'standard'
      };

      const response = await this.makeAuthenticatedRequest('/api/tournaments', 'POST', tournamentData);
      
      if (response.ok) {
        const createdTournament = await response.json();
        console.log('✅ Tournament creation successful');
        this.testStats.passed++;
        
        // Test tournament update
        await this.testTournamentUpdate(createdTournament.id);
        
      } else {
        const errorText = await response.text();
        this.reportBug('tournament_creation_failed', 'high', `Tournament creation failed: ${response.status} - ${errorText}`);
        this.testStats.failed++;
      }
    } catch (error) {
      this.reportBug('tournament_creation_error', 'high', `Tournament creation error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testTournamentUpdate(tournamentId) {
    console.log('✏️ Testing Tournament Update...');
    
    try {
      const updateData = {
        title: 'Updated Test Tournament',
        description: 'Updated description'
      };

      const response = await this.makeAuthenticatedRequest(`/api/tournaments/${tournamentId}`, 'PUT', updateData);
      
      if (response.ok) {
        console.log('✅ Tournament update successful');
        this.testStats.passed++;
      } else {
        const errorText = await response.text();
        this.reportBug('tournament_update_failed', 'medium', `Tournament update failed: ${response.status} - ${errorText}`);
        this.testStats.failed++;
      }
    } catch (error) {
      this.reportBug('tournament_update_error', 'medium', `Tournament update error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testCreekEndpoints() {
    console.log('🌊 Testing Creek System...');
    
    const creekTests = [
      { endpoint: '/api/creeks', method: 'GET', description: 'Get creeks list' },
      { endpoint: '/api/creeks/popular', method: 'GET', description: 'Get popular creeks' },
      { endpoint: '/api/creek-favorites', method: 'GET', description: 'Get creek favorites' }
    ];

    for (const test of creekTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description} (${Array.isArray(data) ? data.length : 'OK'} items)`);
          this.testStats.passed++;
        } else {
          this.reportBug('creek_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('creek_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testCastEndpoints() {
    console.log('🎣 Testing Cast System...');
    
    const castTests = [
      { endpoint: '/api/casts', method: 'GET', description: 'Get casts list' },
      { endpoint: '/api/casts/recent', method: 'GET', description: 'Get recent casts' }
    ];

    for (const test of castTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description} (${Array.isArray(data) ? data.length : 'OK'} items)`);
          this.testStats.passed++;
        } else {
          this.reportBug('cast_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('cast_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testCommentingSystem() {
    console.log('💬 Testing Commenting System...');
    
    // First get some casts to comment on
    let testCastId = null;
    try {
      const castsResponse = await this.makeAuthenticatedRequest('/api/casts', 'GET');
      if (castsResponse.ok) {
        const casts = await castsResponse.json();
        if (casts && casts.length > 0) {
          testCastId = casts[0].id;
        }
      }
    } catch (error) {
      this.reportBug('comment_setup_error', 'high', `Failed to get casts for comment testing: ${error.message}`);
    }

    const commentTests = [
      { endpoint: '/api/comments', method: 'GET', description: 'Get comments list' },
      { endpoint: '/api/comments/recent', method: 'GET', description: 'Get recent comments' }
    ];

    // Test comment creation if we have a cast to comment on
    if (testCastId) {
      commentTests.push({
        endpoint: '/api/comments',
        method: 'POST',
        data: {
          castId: testCastId,
          content: 'Test comment from automated testing system',
          parentId: null
        },
        description: 'Create new comment'
      });
    }

    for (const test of commentTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
          
          // If we created a comment, test retrieval and voting
          if (test.method === 'POST' && data && data.id) {
            await this.testCommentInteractions(data.id);
          }
        } else {
          this.reportBug('comment_endpoint_error', 'high', `${test.description} failed: ${response.status} - ${await response.text()}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('comment_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }

    // Test comment voting endpoints
    await this.testCommentVoting();
  }

  async testCommentInteractions(commentId) {
    console.log(`💬 Testing Comment Interactions for comment ${commentId}...`);
    
    const interactionTests = [
      { endpoint: `/api/comments/${commentId}`, method: 'GET', description: 'Get specific comment' },
      { endpoint: `/api/comments/${commentId}/replies`, method: 'GET', description: 'Get comment replies' },
      { endpoint: `/api/comments/${commentId}/vote`, method: 'POST', data: { voteType: 'up' }, description: 'Upvote comment' },
      { endpoint: `/api/comments/${commentId}/vote`, method: 'POST', data: { voteType: 'down' }, description: 'Downvote comment' },
      { endpoint: `/api/comments/${commentId}/vote`, method: 'DELETE', description: 'Remove vote from comment' }
    ];

    for (const test of interactionTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.ok) {
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('comment_interaction_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('comment_interaction_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testCommentVoting() {
    console.log('🗳️ Testing Comment Voting System...');
    
    // Get a comment to test voting on
    try {
      const commentsResponse = await this.makeAuthenticatedRequest('/api/comments', 'GET');
      if (commentsResponse.ok) {
        const comments = await commentsResponse.json();
        if (comments && comments.length > 0) {
          const testComment = comments[0];
          await this.testCommentInteractions(testComment.id);
        }
      }
    } catch (error) {
      this.reportBug('comment_voting_setup_error', 'medium', `Failed to setup comment voting test: ${error.message}`);
    }
  }

  async testFollowSystem() {
    console.log('👥 Testing Follow System...');
    
    // First get some users to test following
    let testUserId = null;
    try {
      const usersResponse = await this.makeAuthenticatedRequest('/api/users', 'GET');
      if (usersResponse.ok) {
        const users = await usersResponse.json();
        if (users && users.length > 1) {
          // Find a user that's not the current user
          testUserId = users.find(user => user.id !== this.userId)?.id;
        }
      }
    } catch (error) {
      this.reportBug('follow_setup_error', 'high', `Failed to get users for follow testing: ${error.message}`);
    }

    const followTests = [
      { endpoint: '/api/follows', method: 'GET', description: 'Get follows list' },
      { endpoint: '/api/followers', method: 'GET', description: 'Get followers list' },
      { endpoint: '/api/following', method: 'GET', description: 'Get following list' },
      { endpoint: '/api/user/followers', method: 'GET', description: 'Get user followers' },
      { endpoint: '/api/user/following', method: 'GET', description: 'Get user following' }
    ];

    // Test follow/unfollow if we have a user to follow
    if (testUserId) {
      followTests.push(
        {
          endpoint: '/api/follow',
          method: 'POST',
          data: { userId: testUserId },
          description: 'Follow user'
        },
        {
          endpoint: `/api/follow/${testUserId}`,
          method: 'DELETE',
          description: 'Unfollow user'
        },
        {
          endpoint: `/api/user/${testUserId}/follow-status`,
          method: 'GET',
          description: 'Check follow status'
        }
      );
    }

    for (const test of followTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('follow_endpoint_error', 'high', `${test.description} failed: ${response.status} - ${await response.text()}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('follow_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testCreatorFollowSystem() {
    console.log('👨‍🎨 Testing Creator Follow System...');
    
    // Get creators to test following
    let testCreatorId = null;
    try {
      const creatorsResponse = await this.makeAuthenticatedRequest('/api/creators', 'GET');
      if (creatorsResponse.ok) {
        const creators = await creatorsResponse.json();
        if (creators && creators.length > 0) {
          testCreatorId = creators[0].id;
        }
      }
    } catch (error) {
      this.reportBug('creator_follow_setup_error', 'medium', `Failed to get creators for follow testing: ${error.message}`);
    }

    const creatorFollowTests = [
      { endpoint: '/api/creator-followers', method: 'GET', description: 'Get creator followers' },
      { endpoint: '/api/creators/followed', method: 'GET', description: 'Get followed creators' }
    ];

    if (testCreatorId) {
      creatorFollowTests.push(
        {
          endpoint: '/api/creator-follow',
          method: 'POST',
          data: { creatorId: testCreatorId },
          description: 'Follow creator'
        },
        {
          endpoint: `/api/creator-follow/${testCreatorId}`,
          method: 'DELETE',
          description: 'Unfollow creator'
        }
      );
    }

    for (const test of creatorFollowTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.ok) {
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('creator_follow_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('creator_follow_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testKnownProblematicAreas() {
    console.log('🔍 Testing Known Problematic Areas...');
    
    // Test specific endpoints that are known to have issues
    const problematicTests = [
      // Collection follow endpoints
      { endpoint: '/api/collection-follows', method: 'GET', description: 'Collection follows endpoint', severity: 'high' },
      { endpoint: '/api/collections/follow', method: 'POST', data: { collectionId: 1 }, description: 'Follow collection endpoint', severity: 'high' },
      { endpoint: '/api/collections/unfollow', method: 'POST', data: { collectionId: 1 }, description: 'Unfollow collection endpoint', severity: 'high' },
      
      // User following variations
      { endpoint: '/api/users/follow', method: 'POST', data: { targetUserId: 1 }, description: 'User follow endpoint', severity: 'high' },
      { endpoint: '/api/users/unfollow', method: 'POST', data: { targetUserId: 1 }, description: 'User unfollow endpoint', severity: 'high' },
      { endpoint: '/api/user-follows', method: 'GET', description: 'User follows list', severity: 'high' },
      { endpoint: '/api/follow-status', method: 'GET', description: 'Follow status check', severity: 'medium' },
      
      // Comment interaction endpoints (known issues)
      { endpoint: '/api/casts/1/comments', method: 'GET', description: 'Cast comments endpoint', severity: 'high' },
      { endpoint: '/api/comments/1/votes', method: 'GET', description: 'Comment votes endpoint', severity: 'medium' },
      { endpoint: '/api/comments/1/vote-status', method: 'GET', description: 'Comment vote status', severity: 'medium' },
      
      // Deep creek data testing (baseline depths issue)
      { endpoint: '/api/creeks/depths', method: 'GET', description: 'Creek depth data', severity: 'high' },
      { endpoint: '/api/creeks/baseline-depths', method: 'GET', description: 'Creek baseline depths (known missing)', severity: 'critical' },
      { endpoint: '/api/creek-reports/depths', method: 'GET', description: 'Creek report depths', severity: 'high' },
      
      // Award system endpoints
      { endpoint: '/api/awards', method: 'GET', description: 'Awards system', severity: 'medium' },
      { endpoint: '/api/award-items', method: 'GET', description: 'Award items', severity: 'medium' },
      { endpoint: '/api/awards/grant', method: 'POST', data: { userId: 1, awardId: 1 }, description: 'Grant award', severity: 'medium' },
      
      // Notification system edge cases
      { endpoint: '/api/notifications/mark-read', method: 'POST', data: { notificationId: 1 }, description: 'Mark notification read', severity: 'medium' },
      { endpoint: '/api/notifications/bulk-read', method: 'POST', data: { notificationIds: [1,2,3] }, description: 'Bulk mark notifications', severity: 'medium' },
      
      // Tournament edge cases
      { endpoint: '/api/tournaments/1/join', method: 'POST', description: 'Join tournament', severity: 'medium' },
      { endpoint: '/api/tournaments/1/leave', method: 'POST', description: 'Leave tournament', severity: 'medium' },
      { endpoint: '/api/tournaments/1/participants', method: 'GET', description: 'Tournament participants', severity: 'medium' },
      
      // BASS coins transaction edge cases
      { endpoint: '/api/bass-coins/transfer', method: 'POST', data: { toUserId: 1, amount: 10 }, description: 'Transfer BASS coins', severity: 'medium' },
      { endpoint: '/api/bass-coins/purchase', method: 'POST', data: { amount: 100 }, description: 'Purchase BASS coins', severity: 'medium' },
      { endpoint: '/api/bass-coins/history', method: 'GET', description: 'BASS coins history', severity: 'low' }
    ];

    for (const test of problematicTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description} - working properly`);
          this.testStats.passed++;
          
          // Additional validation for specific endpoints
          if (test.endpoint.includes('baseline-depths')) {
            if (!data || (Array.isArray(data) && data.length === 0)) {
              this.reportBug('missing_baseline_depths', 'critical', 'Creek baseline depths are missing or empty - this is a known issue');
            }
          }
          
          if (test.endpoint.includes('depths') && data) {
            if (Array.isArray(data)) {
              const depthsWithoutBaseline = data.filter(item => !item.baselineDepth);
              if (depthsWithoutBaseline.length > 0) {
                this.reportBug('incomplete_depth_data', 'high', `${depthsWithoutBaseline.length} creek records missing baseline depth data`);
              }
            }
          }
          
        } else {
          const errorText = await response.text();
          this.reportBug('known_problematic_endpoint', test.severity, `${test.description} failed: ${response.status} - ${errorText}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('known_problematic_exception', test.severity, `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }

    // Test complex comment workflows
    await this.testCommentWorkflows();
    
    // Test follow relationship consistency
    await this.testFollowConsistency();
  }

  async testCommentWorkflows() {
    console.log('💬 Testing Complex Comment Workflows...');
    
    try {
      // Get a cast to test comprehensive commenting on
      const castsResponse = await this.makeAuthenticatedRequest('/api/casts', 'GET');
      if (castsResponse.ok) {
        const casts = await castsResponse.json();
        if (casts && casts.length > 0) {
          const testCast = casts[0];
          
          // Test complete comment lifecycle
          const workflows = [
            {
              name: 'Create parent comment',
              endpoint: '/api/comments',
              method: 'POST',
              data: { castId: testCast.id, content: 'Parent comment test', parentId: null }
            },
            {
              name: 'Get cast comments',
              endpoint: `/api/casts/${testCast.id}/comments`,
              method: 'GET'
            },
            {
              name: 'Get comment count',
              endpoint: `/api/casts/${testCast.id}/comment-count`,
              method: 'GET'
            }
          ];
          
          let parentCommentId = null;
          
          for (const workflow of workflows) {
            try {
              const response = await this.makeAuthenticatedRequest(workflow.endpoint, workflow.method, workflow.data);
              
              if (response.ok) {
                const data = await response.json();
                console.log(`✅ ${workflow.name}`);
                this.testStats.passed++;
                
                if (workflow.name === 'Create parent comment' && data.id) {
                  parentCommentId = data.id;
                }
              } else {
                this.reportBug('comment_workflow_error', 'high', `${workflow.name} failed: ${response.status}`);
                this.testStats.failed++;
              }
            } catch (error) {
              this.reportBug('comment_workflow_exception', 'high', `${workflow.name} error: ${error.message}`);
              this.testStats.failed++;
            }
          }
          
          // Test reply workflow if we created a parent comment
          if (parentCommentId) {
            await this.testReplyWorkflow(testCast.id, parentCommentId);
          }
        }
      }
    } catch (error) {
      this.reportBug('comment_workflow_setup', 'high', `Comment workflow setup failed: ${error.message}`);
    }
  }

  async testReplyWorkflow(castId, parentCommentId) {
    console.log(`💬 Testing Reply Workflow for comment ${parentCommentId}...`);
    
    const replyWorkflows = [
      {
        name: 'Create reply comment',
        endpoint: '/api/comments',
        method: 'POST',
        data: { castId: castId, content: 'Reply comment test', parentId: parentCommentId }
      },
      {
        name: 'Get comment replies',
        endpoint: `/api/comments/${parentCommentId}/replies`,
        method: 'GET'
      },
      {
        name: 'Get comment thread',
        endpoint: `/api/comments/${parentCommentId}/thread`,
        method: 'GET'
      }
    ];
    
    for (const workflow of replyWorkflows) {
      try {
        const response = await this.makeAuthenticatedRequest(workflow.endpoint, workflow.method, workflow.data);
        
        if (response.ok) {
          console.log(`✅ ${workflow.name}`);
          this.testStats.passed++;
        } else {
          this.reportBug('reply_workflow_error', 'high', `${workflow.name} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('reply_workflow_exception', 'high', `${workflow.name} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testFollowConsistency() {
    console.log('👥 Testing Follow Relationship Consistency...');
    
    try {
      // Get current user's following/followers and check consistency
      const consistencyTests = [
        {
          name: 'Get following list',
          endpoint: '/api/user/following',
          method: 'GET'
        },
        {
          name: 'Get followers list', 
          endpoint: '/api/user/followers',
          method: 'GET'
        },
        {
          name: 'Get follow counts',
          endpoint: '/api/user/follow-counts',
          method: 'GET'
        }
      ];
      
      let followingData = null;
      let followersData = null;
      let countsData = null;
      
      for (const test of consistencyTests) {
        try {
          const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
          
          if (response.ok) {
            const data = await response.json();
            console.log(`✅ ${test.name}`);
            this.testStats.passed++;
            
            if (test.name.includes('following')) followingData = data;
            if (test.name.includes('followers')) followersData = data;
            if (test.name.includes('counts')) countsData = data;
            
          } else {
            this.reportBug('follow_consistency_error', 'medium', `${test.name} failed: ${response.status}`);
            this.testStats.failed++;
          }
        } catch (error) {
          this.reportBug('follow_consistency_exception', 'medium', `${test.name} error: ${error.message}`);
          this.testStats.failed++;
        }
      }
      
      // Validate consistency between lists and counts
      if (followingData && countsData && Array.isArray(followingData)) {
        if (followingData.length !== countsData.followingCount) {
          this.reportBug('follow_count_mismatch', 'medium', `Following list length (${followingData.length}) doesn't match count (${countsData.followingCount})`);
        }
      }
      
      if (followersData && countsData && Array.isArray(followersData)) {
        if (followersData.length !== countsData.followersCount) {
          this.reportBug('follower_count_mismatch', 'medium', `Followers list length (${followersData.length}) doesn't match count (${countsData.followersCount})`);
        }
      }
      
    } catch (error) {
      this.reportBug('follow_consistency_setup', 'medium', `Follow consistency test setup failed: ${error.message}`);
    }
  }

  async testAdminEndpoints() {
    console.log('⚙️ Testing Admin Endpoints...');
    
    const adminTests = [
      { endpoint: '/api/admin/users', method: 'GET', description: 'Get admin users list' },
      { endpoint: '/api/admin/tournaments', method: 'GET', description: 'Get admin tournaments' },
      { endpoint: '/api/admin/permissions', method: 'GET', description: 'Get admin permissions' }
    ];

    for (const test of adminTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else if (response.status === 403) {
          this.reportBug('admin_access_denied', 'high', `${test.description} access denied - check admin permissions`);
          this.testStats.failed++;
        } else {
          this.reportBug('admin_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('admin_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testPaymentEndpoints() {
    console.log('💳 Testing Payment System...');
    
    const paymentTests = [
      { endpoint: '/api/bass-coins/balance', method: 'GET', description: 'Get BASS coins balance' },
      { endpoint: '/api/bass-coins/transactions', method: 'GET', description: 'Get BASS coins transactions' }
    ];

    for (const test of paymentTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('payment_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('payment_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testValidationErrors() {
    console.log('🔍 Testing Input Validation...');
    
    const validationTests = [
      {
        endpoint: '/api/tournaments',
        method: 'POST',
        data: { title: '' }, // Empty title should fail
        description: 'Tournament creation with empty title'
      },
      {
        endpoint: '/api/tournaments',
        method: 'POST', 
        data: { title: 'Test', startDate: 'invalid-date' }, // Invalid date
        description: 'Tournament creation with invalid date'
      }
    ];

    for (const test of validationTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.status >= 400 && response.status < 500) {
          console.log(`✅ ${test.description} - validation working`);
          this.testStats.passed++;
        } else {
          this.reportBug('validation_missing', 'medium', `${test.description} - validation not working`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('validation_test_error', 'low', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testPerformance() {
    console.log('⚡ Testing Performance...');
    
    const performanceTests = [
      { endpoint: '/api/casts', description: 'Casts endpoint' },
      { endpoint: '/api/tournaments', description: 'Tournaments endpoint' },
      { endpoint: '/api/creeks', description: 'Creeks endpoint' }
    ];

    for (const test of performanceTests) {
      try {
        const startTime = Date.now();
        const response = await this.makeAuthenticatedRequest(test.endpoint, 'GET');
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        if (response.ok) {
          if (responseTime > 5000) {
            this.reportBug('slow_response', 'medium', `${test.description} slow response: ${responseTime}ms`);
          } else {
            console.log(`✅ ${test.description} response time: ${responseTime}ms`);
          }
          this.testStats.passed++;
        }
      } catch (error) {
        this.reportBug('performance_test_error', 'low', `${test.description} performance test error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async makeAuthenticatedRequest(endpoint, method = 'GET', data = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (this.authToken) {
      options.headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      options.body = JSON.stringify(data);
    }

    return fetch(`${this.baseUrl}${endpoint}`, options);
  }

  reportBug(type, severity, description) {
    const bug = {
      id: `BUG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      severity,
      description,
      timestamp: new Date().toISOString(),
      endpoint: 'HTTP API'
    };
    
    this.bugs.push(bug);
    console.log(`🐛 ${severity.toUpperCase()}: ${description}`);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      testResults: {
        ...this.testStats,
        total: this.testStats.passed + this.testStats.failed + this.testStats.warnings
      },
      bugSummary: {
        total: this.bugs.length,
        critical: this.bugs.filter(b => b.severity === 'critical').length,
        high: this.bugs.filter(b => b.severity === 'high').length,
        medium: this.bugs.filter(b => b.severity === 'medium').length,
        low: this.bugs.filter(b => b.severity === 'low').length
      },
      bugs: this.bugs,
      recommendations: this.generateRecommendations()
    };
    
    // Save report locally
    const filename = `http-test-${Date.now()}.json`;
    await fs.mkdir('testing-agent/reports', { recursive: true });
    await fs.writeFile(`testing-agent/reports/${filename}`, JSON.stringify(report, null, 2));
    
    // Submit to testing reports API
    await this.submitToReportsAPI(report);
    
    return report;
  }

  async submitToReportsAPI(report) {
    try {
      console.log('📤 Submitting test results to reports API...');
      
      const testConfig = this.manualTestConfig || {
        testId: `http-test-${Date.now()}`,
        testType: 'comprehensive_endpoint_testing',
        instructions: 'Comprehensive testing of all API endpoints, commenting system, follow functionality, and known problematic areas',
        timestamp: new Date().toISOString(),
        focusArea: 'api_endpoints_and_features'
      };

      const response = await fetch(`${this.baseUrl}/admin/api/submit-http-test-results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify({
          testResults: report,
          testConfig: testConfig
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Test results submitted successfully. Report: ${result.reportFile}`);
        console.log(`🐛 ${result.bugsFound} bugs logged in admin interface`);
      } else {
        console.log(`⚠️ Failed to submit test results: ${response.status}`);
      }
    } catch (error) {
      console.log(`⚠️ Error submitting test results: ${error.message}`);
    }
  }

  generateRecommendations() {
    const recommendations = [];
    
    const criticalBugs = this.bugs.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push({
        priority: 'Critical',
        action: 'Fix critical API failures immediately - these prevent core functionality',
        count: criticalBugs.length
      });
    }
    
    const authBugs = this.bugs.filter(b => b.type.includes('auth'));
    if (authBugs.length > 0) {
      recommendations.push({
        priority: 'High',
        action: 'Fix authentication and authorization issues',
        count: authBugs.length
      });
    }
    
    const validationBugs = this.bugs.filter(b => b.type.includes('validation'));
    if (validationBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Improve API input validation and error handling',
        count: validationBugs.length
      });
    }
    
    const performanceBugs = this.bugs.filter(b => b.type.includes('slow') || b.type.includes('performance'));
    if (performanceBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Optimize slow API endpoints for better performance',
        count: performanceBugs.length
      });
    }
    
    return recommendations;
  }

  async run() {
    try {
      console.log('🎯 Starting Comprehensive HTTP Testing Suite...');
      
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize testing system');
      }
      
      const authenticated = await this.authenticate();
      if (!authenticated) {
        console.log('⚠️ Authentication failed - continuing with limited tests');
      }
      
      // Run all test suites
      await this.testUserEndpoints();
      await this.testTournamentEndpoints();
      await this.testCreekEndpoints();
      await this.testCastEndpoints();
      
      // NEW: Comprehensive feature testing
      await this.testCommentingSystem();
      await this.testFollowSystem();
      await this.testCreatorFollowSystem();
      await this.testKnownProblematicAreas();
      
      await this.testAdminEndpoints();
      await this.testPaymentEndpoints();
      await this.testValidationErrors();
      await this.testPerformance();
      
      // Generate final report
      const report = await this.generateReport();
      
      console.log('\n🎯 Testing Complete!');
      console.log(`📊 Results: ${this.testStats.passed} passed, ${this.testStats.failed} failed`);
      console.log(`🐛 Bugs Found: ${this.bugs.length} total`);
      console.log(`   Critical: ${report.bugSummary.critical}, High: ${report.bugSummary.high}`);
      console.log(`   Medium: ${report.bugSummary.medium}, Low: ${report.bugSummary.low}`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Testing failed:', error.message);
      throw error;
    }
  }
}

// Load manual test configuration if provided
async function loadManualTestConfig() {
  try {
    const configPath = './manual-test-config.json';
    const configContent = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configContent);
  } catch (error) {
    return null;
  }
}

// Run tests if called directly
if (process.argv[1].includes('http-testing-system.js')) {
  const tester = new HTTPTestingSystem();
  
  // Check for manual test mode
  const isManualMode = process.argv.includes('--manual');
  const testId = process.argv[process.argv.indexOf('--manual') + 1] || null;
  
  if (isManualMode && testId) {
    loadManualTestConfig().then(config => {
      if (config && config.testId === testId) {
        tester.isManualTest = true;
        tester.manualTestConfig = config;
        console.log(`🎯 Running manual test: ${config.testType}`);
        console.log(`📋 Instructions: ${config.instructions}`);
      }
      
      return tester.run();
    }).then(report => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify(report, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(0);
    }).catch(error => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify({
        error: true,
        message: error.message,
        timestamp: new Date().toISOString(),
        testResults: { passed: 0, failed: 1, total: 1 },
        bugSummary: { total: 1, critical: 1, high: 0, medium: 0, low: 0 },
        bugs: [{
          id: 'SYSTEM-ERROR-' + Date.now(),
          type: 'system_failure',
          severity: 'critical',
          description: `Testing system failure: ${error.message}`,
          timestamp: new Date().toISOString()
        }]
      }, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(1);
    });
  } else {
    tester.run()
      .then(report => {
        console.log('\n=== JSON_REPORT_START ===');
        console.log(JSON.stringify(report, null, 2));
        console.log('=== JSON_REPORT_END ===');
        process.exit(0);
      })
      .catch(error => {
        console.log('\n=== JSON_REPORT_START ===');
        console.log(JSON.stringify({
          error: true,
          message: error.message,
          timestamp: new Date().toISOString(),
          testResults: { passed: 0, failed: 1, total: 1 },
          bugSummary: { total: 1, critical: 1, high: 0, medium: 0, low: 0 },
          bugs: [{
            id: 'SYSTEM-ERROR-' + Date.now(),
            type: 'system_failure',
            severity: 'critical',
            description: `Testing system failure: ${error.message}`,
            timestamp: new Date().toISOString()
          }]
        }, null, 2));
        console.log('=== JSON_REPORT_END ===');
        process.exit(1);
      });
  }
}

export default HTTPTestingSystem;